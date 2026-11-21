import importlib.util
import json
import os
from pathlib import Path
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("android_transport", Path(__file__).resolve().parents[1] / "worker_android" / "runner_client.py")
transport = importlib.util.module_from_spec(spec); spec.loader.exec_module(transport)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        self.server.requests += 1
        mode = self.server.mode
        self.send_response(302 if mode == "redirect" else 200)
        if mode == "redirect": self.send_header("Location", "/v1/jobs")
        data = b"x" * 4096 if mode == "large" else b'{}' if mode == "redirect" else b'{"state":"ready"}'
        self.send_header("Content-Length", str(len(data))); self.end_headers()
        try:
            if mode == "slow":
                for byte in data:
                    self.wfile.write(bytes([byte])); self.wfile.flush(); time.sleep(.02)
            else:
                self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


class AndroidTransportTests(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.server.mode, self.server.requests = "normal", 0
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True); self.thread.start()
        self.addCleanup(self.server.server_close); self.addCleanup(self.server.shutdown)
        with patch.dict(os.environ, {"ANDROID_RUNNER_URL": f"http://127.0.0.1:{self.server.server_port}",
                                     "ANDROID_RUNNER_TOKEN": "transport-test-token-" * 2}):
            self.client = transport.RunnerClient()

    def test_json_management_request_and_size_limit(self):
        self.assertEqual(self.client.request("GET", "/v1/health"), (200, {"state": "ready"}))
        self.server.mode = "large"
        with self.assertRaisesRegex(transport.RunnerError, "too_large"):
            self.client.request("GET", "/v1/health", limit=128)

    def test_management_redirects_do_not_forward_credentials(self):
        self.server.mode = "redirect"
        with self.assertRaisesRegex(transport.RunnerError, "runner_http_302"):
            self.client.request("GET", "/v1/health")
        self.assertEqual(self.server.requests, 1)

    def test_drip_response_cannot_extend_absolute_read_budget(self):
        self.server.mode = "slow"; self.client.read_timeout = .05
        start = time.monotonic()
        with self.assertRaises((transport.RunnerError, TimeoutError)):
            self.client.request("GET", "/v1/health")
        self.assertLess(time.monotonic() - start, .5)


if __name__ == "__main__": unittest.main()
