"""Playwright로 URL을 방문해 JS를 수집한다.

저장 위치: /shared/{scan_id}/js/{sha256}.js
페이지 HTML: /shared/{scan_id}/page.html  (JS 실행 후 DOM. 학습 데이터 CompPhish HTML과 같은 종류)
실행 순서: /shared/{scan_id}/manifest.json  {"js_order": [sha256, ...], "html": "page.html"}  (sandbox 동적 분석용)
보안
- 모든 요청(리다이렉트, 하위 리소스 포함)을 가로채 내부망·로컬 주소면 차단 (SSRF 방지)
- WebSocket은 서버에 연결하지 않음, Service Worker 차단, 다운로드 거부
- 파일명은 내용 해시 (경로 조작 방지), 파일·전체 크기 상한
"""
import hashlib
import json
import os
import re
import shutil
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

from common.netguard import host_is_public

SHARED = Path(os.environ.get("SHARED_DIR", "/shared"))
MAX_FILE_BYTES = 1 * 1024 * 1024        # JS 파일 하나 1MB
MAX_HTML_BYTES = 3 * 1024 * 1024        # page.html 3MB (스크립트 내용 뺀 뒤. 학습 HTML의 99.8%가 이 안)
MAX_TOTAL_BYTES = 10 * 1024 * 1024      # 검사 하나당 10MB
MAX_FILES = 100
NAV_TIMEOUT_MS = 20_000
SETTLE_MS = 3_000
KEEP_SECONDS = 60 * 60                  # 수집 파일 1시간 보관
HTML_NAME = "page.html"                 # 고정 이름 (URL에서 온 문자열을 경로에 쓰지 않음)
# 스크립트 내용은 따로 JS 파일로 저장하고 sandbox도 HTML의 <script>는 지우고 쓰므로, HTML에서는 내용만 뺀다
SCRIPT_BODY = re.compile(r"(<script\b[^>]*>).*?(</script\s*>)", re.I | re.S)


def cleanup_old(now=None):
    """오래된 /shared/{scan_id} 삭제 (디스크 가득 참 방지)."""
    now = now or time.time()
    for d in SHARED.iterdir():
        try:
            if d.is_dir() and now - d.stat().st_mtime > KEEP_SECONDS:
                shutil.rmtree(d, ignore_errors=True)
        except OSError:
            pass


class _Store:
    def __init__(self, js_dir):
        self.js_dir, self.saved, self.total = js_dir, set(), 0
        self.order = []          # 저장한 순서 (해시)

    def save(self, content):
        """저장했거나 이미 있으면 해시를, 상한 초과 등으로 못 하면 None을 돌려준다."""
        if not content:
            return None
        h = hashlib.sha256(content).hexdigest()
        if h in self.saved:
            return h
        if (len(content) > MAX_FILE_BYTES or len(self.saved) >= MAX_FILES
                or self.total + len(content) > MAX_TOTAL_BYTES):
            return None
        (self.js_dir / f"{h}.js").write_bytes(content)
        self.saved.add(h)
        self.order.append(h)
        self.total += len(content)
        return h


def _save_html(scan_dir, store, html):
    """방문 페이지 DOM을 page.html로 저장. 스크립트 내용을 뺀 뒤 HTML 상한(3MB)·검사당 상한을 넘으면 저장 안 함."""
    if not html:
        return None
    data = SCRIPT_BODY.sub(r"\1\2", html).encode("utf-8", "replace")
    if len(data) > MAX_HTML_BYTES or store.total + len(data) > MAX_TOTAL_BYTES:
        return None
    (scan_dir / HTML_NAME).write_bytes(data)
    store.total += len(data)
    return HTML_NAME


def _write_manifest(scan_dir, store, dom_order, html_name=None):
    """DOM에 있던 <script> 순서를 먼저, 동적으로 들어왔다 사라진 스크립트는 뒤에 붙인다."""
    order = [h for h in dict.fromkeys(dom_order) if h in store.saved]
    order += [h for h in store.order if h not in order]
    data = {"js_order": order}
    if html_name:
        data["html"] = html_name
    (scan_dir / "manifest.json").write_text(json.dumps(data), encoding="utf-8")


def _guard(route):
    """모든 네트워크 요청 검사: 공인 주소가 아니면 차단."""
    url = route.request.url
    p = urlparse(url)
    if p.scheme in ("http", "https") and host_is_public(p.hostname):
        route.continue_()
    else:
        route.abort("blockedbyclient")


def collect(url, scan_id):
    js_dir = SHARED / scan_id / "js"
    js_dir.mkdir(parents=True, exist_ok=True)
    store = _Store(js_dir)
    out = {"js_dir": str(js_dir), "final_url": None, "status": None,
           "redirect_chain": [], "js_files": 0, "html_saved": False, "error": None}

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            ctx = browser.new_context(
                **p.devices["Pixel 5"],          # 모바일 크롬 환경
                accept_downloads=False,
                service_workers="block",         # SW 요청은 route를 우회하므로 차단
            )
            ctx.route("**/*", _guard)
            ctx.route_web_socket("**/*", lambda ws: None)   # 서버에 연결하지 않음
            page = ctx.new_page()

            script_responses = []
            page.on("response", lambda r: script_responses.append(r)
                    if r.request.resource_type == "script" else None)

            resp = None
            try:
                resp = page.goto(url, wait_until="load", timeout=NAV_TIMEOUT_MS)
                page.wait_for_timeout(SETTLE_MS)
            except PWTimeout:
                out["error"] = "timeout"
            except Exception as e:  # noqa: BLE001
                out["error"] = type(e).__name__
                return out

            url_to_hash = {}
            for r in script_responses:
                try:
                    size = int(r.headers.get("content-length", "0") or 0)
                    if r.ok and size <= MAX_FILE_BYTES:
                        h = store.save(r.body())
                        if h:
                            url_to_hash[r.url] = h
                except Exception:  # noqa: BLE001
                    pass

            # 페이지의 <script> 태그를 DOM 순서대로 읽어 인라인은 저장하고, 실행 순서를 기록
            dom_order = []
            try:
                scripts = page.eval_on_selector_all(
                    "script",
                    "els => els.map(e => e.src ? {src: e.src} : {code: e.textContent || ''})")
                for item in scripts:
                    if item.get("src"):
                        h = url_to_hash.get(item["src"])
                    elif item.get("code", "").strip():
                        h = store.save(item["code"].encode("utf-8", "ignore"))
                    else:
                        h = None
                    if h:
                        dom_order.append(h)
            except Exception:  # noqa: BLE001
                pass

            # 스크립트를 읽은 같은 시점의 DOM (JS 실행 후)
            html_name = None
            try:
                html_name = _save_html(js_dir.parent, store, page.content())
            except Exception:  # noqa: BLE001
                pass
            out["html_saved"] = html_name is not None

            try:
                _write_manifest(js_dir.parent, store, dom_order, html_name)
            except OSError:
                pass

            out["final_url"] = page.url
            if resp is not None:
                out["status"] = resp.status
                chain, req = [], resp.request
                while req is not None:
                    chain.append(req.url)
                    req = req.redirected_from
                out["redirect_chain"] = list(reversed(chain))
        finally:
            browser.close()

    out["js_files"] = len(store.saved)
    return out