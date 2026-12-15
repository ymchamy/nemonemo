"""Sandbox 네트워크 감시 (9개 + 폼 입력 관련 2개 피처).

Docker는 막힌 연결 시도를 기록하지 않으므로, Chromium이 소켓을 열기 전 단계
(Playwright route)에서 모든 요청을 가로채 기록하고 차단한다.
  1) sandbox.local → 우리 파일을 돌려줌 (JS가 상대경로로 보낸 POST도 여기서 셈)
  2) 그 밖의 모든 주소 → 목적지 기록 후 차단
Docker internal 네트워크는 두 번째 벽으로 그대로 유지된다.
"""
import base64
import ipaddress
from collections import Counter
from urllib.parse import quote, quote_plus, unquote_plus, urlsplit

from features import IP_LOOKUP_HOSTS, MESSENGER_HOSTS

GIF_1PX = base64.b64decode("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==")
FAKE_JSON = b'{"status":"ok","success":true,"result":true,"code":200,"message":"ok","data":{}}'
DEFAULT_PORTS = {"http": 80, "https": 443, "ws": 80, "wss": 443}
INTERNAL_PREFIX = "/__sandbox__/"


def _match(host, suffixes):
    return any(host == s or host.endswith("." + s) for s in suffixes)


def site_of(host):
    """대략적인 등록 도메인 (마지막 두 라벨, co.kr 같은 2단계 국가 도메인은 세 라벨)."""
    host = (host or "").lower().strip(".")
    if _is_ip(host):
        return host
    labels = host.split(".")
    if len(labels) >= 3 and len(labels[-1]) == 2 and labels[-2] in (
            "co", "com", "net", "org", "gov", "ac", "edu", "or", "ne", "go"):
        return ".".join(labels[-3:])
    return ".".join(labels[-2:])


def _b64_needles(raw):
    """더 긴 문자열 안에서 base64로 인코딩돼도 찾을 수 있게 정렬 3가지의 안정 구간."""
    out = set()
    for k in range(3):
        enc = base64.b64encode(b"\0" * k + raw).decode()
        start = -(-(8 * k) // 6)
        end = (8 * (k + len(raw))) // 6
        if end - start >= 8:
            out.add(enc[start:end])
    return out


def _is_ip(host):
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        return False


class NetworkMonitor:
    def __init__(self, sandbox_host, serve_internal, enhanced=False, lib_resolver=None):
        """serve_internal : (path) -> (status, body_bytes, content_type)
        enhanced: sandbox_host를 원래 페이지 도메인으로 쓰고, 막은 요청에도 가짜 응답을 준다."""
        self.sandbox_host = sandbox_host
        self.enhanced = enhanced
        self.site = site_of(sandbox_host)
        self.lib_resolver = lib_resolver
        self.pw_needles = ()
        self.libs_served = Counter()
        self.serve_internal = serve_internal
        self.c = Counter()
        self.destinations = Counter()       # "host:port" -> 시도 횟수
        self.max_url_length = 0
        self.attempt_log = []               # 디버깅용 (최대 50개)
        self.interaction_started = False    # 폼 입력을 시작한 뒤부터 True
        self.entry_path = None              # 강화 모드: 분석 페이지 경로 (원래 주소의 경로)
        self.needles = ()                   # 폼에 넣은 가짜 값 (여러 인코딩)

    def set_credentials(self, values):
        """폼에 입력할 가짜 값을 알려 준다. 요청 URL·본문에 실리면 credential_exfil_count."""
        needles = set()
        for v in values:
            if not v:
                continue
            raw = v.encode("utf-8")
            needles.update({v, quote(v, safe=""), quote_plus(v),
                            base64.b64encode(raw).decode().rstrip("=")})
        self.needles = tuple(n for n in needles if len(n) >= 6)

    def set_password(self, pw):
        """강화 모드: 비밀번호 값만 따로 추적 (여러 인코딩, 긴 문자열 안의 base64 포함)."""
        raw = pw.encode("utf-8")
        needles = {pw, quote(pw, safe=""), quote_plus(pw), raw.hex()} | _b64_needles(raw)
        self.pw_needles = tuple(needles)

    def _carries_pw(self, url, body):
        if not self.pw_needles:
            return False
        text = url + "\n" + (body or b"").decode("latin-1")
        hay = (text, unquote_plus(text))
        return any(n in h for n in self.pw_needles for h in hay)

    def _fake_fulfill(self, route, req, url):
        """강화 모드: 실제로 보내지 않고 그럴듯한 응답을 준다 (다음 코드가 계속 실행되도록)."""
        rtype = req.resource_type
        if rtype == "document":
            if req.frame.parent_frame is None:
                route.abort("blockedbyclient")      # 메인 프레임 이동은 막아 관찰을 이어감
                return
            route.fulfill(status=200, body=b"<!doctype html><title></title>", content_type="text/html")
        elif rtype == "script":
            lib = self.lib_resolver(url) if self.lib_resolver else None
            if lib:
                self.libs_served[lib[0]] += 1
            route.fulfill(status=200, body=lib[1] if lib else b"/* nm */",
                          content_type="application/javascript")
        elif rtype in ("xhr", "fetch", "eventsource", "other", "ping"):
            route.fulfill(status=200, body=FAKE_JSON, content_type="application/json",
                          headers={"Access-Control-Allow-Origin": req.headers.get("origin", "*"),
                                   "Access-Control-Allow-Credentials": "true"})
        elif rtype == "image":
            route.fulfill(status=200, body=GIF_1PX, content_type="image/gif")
        elif rtype == "stylesheet":
            route.fulfill(status=200, body=b"", content_type="text/css")
        else:
            route.fulfill(status=204, body=b"")
        self.c["fake_response_count"] += 1

    def _carries_credential(self, url, body):
        if not self.needles:
            return False
        text = url + "\n" + (body or b"").decode("latin-1")
        hay = (text, unquote_plus(text))
        return any(n in h for n in self.needles for h in hay)

    def _after_interaction(self, url, body):
        if not self.interaction_started:
            return
        self.c["post_interaction_request_count"] += 1
        if self._carries_credential(url, body):
            self.c["credential_exfil_count"] += 1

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
                try:
                    body = req.post_data_buffer or b""
                except Exception:  # noqa: BLE001
                    body = b""
                if req.method.upper() == "POST":
                    self.c["post_request_count"] += 1
                    self.c["post_body_bytes"] += len(body)
                self._after_interaction(url, body)
                if self.enhanced and self._carries_pw(url, body):
                    host = (parts.hostname or "").lower()
                    self.c["pw_exfil_same_site" if site_of(host) == self.site
                           else "pw_exfil_cross_site"] += 1
            if internal and (not self.enhanced or parts.path.startswith(INTERNAL_PREFIX)
                             or parts.path == self.entry_path):
                status, body, ctype = self.serve_internal(parts.path)
                route.fulfill(status=status, body=body, content_type=ctype)
                return
            if self.enhanced:
                host = (parts.hostname or "").lower()
                if site_of(host) == self.site:
                    self.c["same_site_request_count"] += 1
                else:
                    self._record_outbound(url, req.resource_type)
                self._fake_fulfill(route, req, url)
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
            self._after_interaction(ws_route.url, b"")
        except Exception:  # noqa: BLE001
            pass

    def features(self):
        keys = ["outbound_connection_attempts", "post_request_count", "post_body_bytes",
                "ip_lookup_request_count", "messenger_api_request_count",
                "ip_host_request_count", "websocket_attempt_count",
                "post_interaction_request_count", "credential_exfil_count"]
        out = {k: int(self.c.get(k, 0)) for k in keys}
        out["unique_destination_count"] = len(self.destinations)
        out["max_url_length"] = self.max_url_length
        return out

    def exp_features(self):
        keys = ["pw_exfil_cross_site", "pw_exfil_same_site", "same_site_request_count",
                "fake_response_count"]
        out = {k: int(self.c.get(k, 0)) for k in keys}
        out["lib_served"] = sum(self.libs_served.values())
        return out

    def details(self):
        return {"destinations": dict(self.destinations.most_common(20)),
                "attempts": self.attempt_log}
