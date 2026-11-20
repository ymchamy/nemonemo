"""Bounded management channel; never use the target URL as the runner address."""
import http.client
import json
import os
import re
import ssl
import time
from urllib.parse import urlsplit


class RunnerError(Exception):
    pass


class RunnerClient:
    def __init__(self):
        self.base = urlsplit(os.environ.get("ANDROID_RUNNER_URL", "http://host.docker.internal:8765"))
        self.token = os.environ.get("ANDROID_RUNNER_TOKEN", "")
        if (self.base.scheme not in ("http", "https") or not self.base.hostname or
                self.base.username or self.base.password or self.base.path not in ("", "/") or
                self.base.query or self.base.fragment or len(self.token) < 32):
            raise RunnerError("runner_configuration")
        self.connect_timeout = float(os.environ.get("ANDROID_CONNECT_SECONDS", "5"))
        self.read_timeout = float(os.environ.get("ANDROID_READ_SECONDS", "10"))
        if not 0 < self.connect_timeout <= 30 or not 0 < self.read_timeout <= 30:
            raise RunnerError("invalid_runner_timeout")
        self.last_report = None

    def request(self, method, path, body=None, limit=1024 * 1024, timeout=None):
        if not re.fullmatch(r"/v1/(?:jobs(?:/[a-f0-9-]{36}(?:/artifacts/[a-f0-9]{64})?)?|health)", path):
            raise RunnerError("invalid_management_path")
        cls = http.client.HTTPSConnection if self.base.scheme == "https" else http.client.HTTPConnection
        kwargs = {"timeout": min(timeout or self.connect_timeout, self.connect_timeout)}
        if cls is http.client.HTTPSConnection:
            kwargs["context"] = ssl.create_default_context()
        conn = cls(self.base.hostname, self.base.port, **kwargs)
        deadline = time.monotonic() + min(timeout or self.read_timeout, self.read_timeout)
        try:
            conn.connect()
            transport = conn.sock
            transport.settimeout(max(.001, deadline - time.monotonic()))
            conn.request(method, path, json.dumps(body) if body is not None else None,
                         {"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
            response = conn.getresponse()
            chunks, size = [], 0
            while not response.isclosed():
                left = deadline - time.monotonic()
                if left <= 0:
                    raise RunnerError("runner_response_timeout")
                transport.settimeout(left)
                chunk = response.read1(min(65536, limit + 1 - size))
                if not chunk:
                    break
                chunks.append(chunk)
                size += len(chunk)
                if size > limit:
                    raise RunnerError("runner_result_too_large")
            data = b"".join(chunks)
            if response.status not in (200, 202, 409):
                raise RunnerError(f"runner_http_{response.status}")
            if "/artifacts/" in path:
                return data
            return response.status, json.loads(data)
        finally:
            conn.close()

    def run(self, scan_id, url, deadline):
        path = f"/v1/jobs/{scan_id}"
        while time.monotonic() < deadline:
            status, data = self.request("POST", "/v1/jobs", {"scan_id": scan_id, "url": url}, timeout=max(.1, deadline-time.monotonic()))
            if status != 409:
                break
            if data.get("error") != "busy":
                raise RunnerError("runner_conflict")
            time.sleep(min(2, max(0, deadline-time.monotonic())))
        else:
            raise RunnerError("runner_wait_timeout")
        while time.monotonic() < deadline:
            _, data = self.request("GET", path, timeout=max(.1, deadline-time.monotonic()))
            self.last_report = data
            if data.get("state") in ("done", "failed", "cancelled"):
                return data
            time.sleep(min(2, max(0, deadline-time.monotonic())))
        raise RunnerError("runner_scan_timeout")
