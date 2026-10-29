"""Playwright로 URL을 방문해 JS를 수집한다.

저장 위치: /shared/{scan_id}/js/{sha256}.js
보안
- 모든 요청(리다이렉트, 하위 리소스 포함)을 가로채 내부망·로컬 주소면 차단 (SSRF 방지)
- WebSocket은 서버에 연결하지 않음, Service Worker 차단, 다운로드 거부
- 파일명은 내용 해시 (경로 조작 방지), 파일·전체 크기 상한
"""
import hashlib
import os
import shutil
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

from common.netguard import host_is_public

SHARED = Path(os.environ.get("SHARED_DIR", "/shared"))
MAX_FILE_BYTES = 1 * 1024 * 1024        # 파일 하나 1MB
MAX_TOTAL_BYTES = 10 * 1024 * 1024      # 검사 하나당 10MB
MAX_FILES = 100
NAV_TIMEOUT_MS = 20_000
SETTLE_MS = 3_000
KEEP_SECONDS = 60 * 60                  # 수집 파일 1시간 보관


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

    def save(self, content):
        if (not content or len(content) > MAX_FILE_BYTES or len(self.saved) >= MAX_FILES
                or self.total + len(content) > MAX_TOTAL_BYTES):
            return
        h = hashlib.sha256(content).hexdigest()
        if h in self.saved:
            return
        (self.js_dir / f"{h}.js").write_bytes(content)
        self.saved.add(h)
        self.total += len(content)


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
           "redirect_chain": [], "js_files": 0, "error": None}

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

            for r in script_responses:
                try:
                    size = int(r.headers.get("content-length", "0") or 0)
                    if r.ok and size <= MAX_FILE_BYTES:
                        store.save(r.body())
                except Exception:  # noqa: BLE001
                    pass

            try:
                inline = page.eval_on_selector_all(
                    "script:not([src])", "els => els.map(e => e.textContent || '')")
                for code in inline:
                    if code.strip():
                        store.save(code.encode("utf-8", "ignore"))
            except Exception:  # noqa: BLE001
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
