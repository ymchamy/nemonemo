"""Sandbox 네트워크 감시 (9개 피처).

Docker는 막힌 연결 시도를 기록하지 않으므로, Chromium이 소켓을 열기 전 단계
(Playwright route)에서 모든 요청을 가로채 기록하고 차단한다.
  1) sandbox.local → 우리 파일을 돌려줌 (JS가 상대경로로 보낸 POST도 여기서 셈)
  2) 그 밖의 모든 주소 → 목적지 기록 후 차단
Docker internal 네트워크는 두 번째 벽으로 그대로 유지된다.
"""
import ipaddress
from collections import Counter
from urllib.parse import urlsplit

from features import IP_LOOKUP_HOSTS, MESSENGER_HOSTS

DEFAULT_PORTS = {"http": 80, "https": 443, "ws": 80, "wss": 443}
INTERNAL_PREFIX = "/__sandbox__/"


def _match(host, suffixes):
    return any(host == s or host.endswith("." + s) for s in suffixes)


def _is_ip(host):
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        return False


class NetworkMonitor:
    def __init__(self, sandbox_host, serve_internal):
        """serve_internal : (path) -> (status, body_bytes, content_type)"""
        self.sandbox_host = sandbox_host
        self.serve_internal = serve_internal
        self.c = Counter()
        self.destinations = Counter()       # "host:port" -> 시도 횟수
        self.max_url_length = 0
        self.attempt_log = []               # 디버깅용 (최대 50개)

    def _record_outbound(self, url, kind):
        parts = urlsplit(url)
        host = (parts.hostname or "").lower()
        port = parts.port or DEFAULT_PORTS.get(parts.scheme, 0)
        self.c["outbound_connection_attempts"] += 1
        self.destinations[f"{host}:{port}" if host else parts.scheme] += 1
        if host:
            if _match(host, IP_LOOKUP_HOSTS):
                self.c["ip_lookup_request_count"] += 1
            if _match(host, MESSENGER_HOSTS):
                self.c["messenger_api_request_count"] += 1
            if _is_ip(host):
                self.c["ip_host_request_count"] += 1
        if len(self.attempt_log) < 50:
            self.attempt_log.append({"type": kind, "url": url[:200]})

    def handle_route(self, route):
        """context.route("**/*", ...)에 연결. 모든 http(s) 요청이 여기를 지난다."""
        req = route.request
        url = req.url
        parts = urlsplit(url)
        internal = (parts.hostname or "").lower() == self.sandbox_host
        try:
            if not (internal and parts.path.startswith(INTERNAL_PREFIX)):
                self.max_url_length = max(self.max_url_length, len(url))
                if req.method.upper() == "POST":
                    self.c["post_request_count"] += 1
                    try:
                        self.c["post_body_bytes"] += len(req.post_data_buffer or b"")
                    except Exception:  # noqa: BLE001
                        pass
            if internal:
                status, body, ctype = self.serve_internal(parts.path)
                route.fulfill(status=status, body=body, content_type=ctype)
                return
            self._record_outbound(url, req.resource_type)
            route.abort("blockedbyclient")
        except Exception:  # noqa: BLE001  (페이지가 이미 닫힌 경우 등)
            pass

    def handle_websocket(self, ws_route):
        """context.route_web_socket("**/*", ...)에 연결.
        connect_to_server()를 부르지 않으므로 실제 서버에는 연결되지 않는다.
        (ws_route.close()를 부르면 Playwright가 멈추는 문제가 있어 기록만 한다)"""
        try:
            self.c["websocket_attempt_count"] += 1
            self.max_url_length = max(self.max_url_length, len(ws_route.url))
            self._record_outbound(ws_route.url, "websocket")
        except Exception:  # noqa: BLE001
            pass

    def features(self):
        keys = ["outbound_connection_attempts", "post_request_count", "post_body_bytes",
                "ip_lookup_request_count", "messenger_api_request_count",
                "ip_host_request_count", "websocket_attempt_count"]
        out = {k: int(self.c.get(k, 0)) for k in keys}
        out["unique_destination_count"] = len(self.destinations)
        out["max_url_length"] = self.max_url_length
        return out

    def details(self):
        return {"destinations": dict(self.destinations.most_common(20)),
                "attempts": self.attempt_log}
