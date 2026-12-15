"""sandbox 큐 작업 (인터넷 차단 컨테이너).

- sandbox.dynamic_scan : /shared/{scan_id}/page.html(방문 페이지 DOM) 위에서 /shared/{scan_id}/js 의 JS를
                         Chromium으로 실행하고 폼에 가짜 값을 입력·제출해 동적 피처 + 모델 점수 반환
                         (학습 데이터 추출 build_from_processed.py와 같은 방식)
- sandbox.selftest     : 격리 자가진단
"""
import os
import re
import socket
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))   # Celery 작업 안에서 analyzer 등을 찾도록

from common.celery_app import app  # noqa: F401

SHARED = Path("/shared")
SCAN_ID_RE = re.compile(r"^[0-9a-f-]{36}$")      # Celery 작업 ID(UUID) 형식만 허용
HTML_NAME = "page.html"                         # collect.py가 쓰는 고정 이름
MAX_HTML_BYTES = 3 * 1024 * 1024                # collect.py의 page.html 상한과 같음


def read_page_html(scan_dir):
    """page.html → 문자열 (학습 추출과 같게 UTF-8, 깨진 바이트는 대체). 없거나 너무 크면 None (템플릿 사용)."""
    path = scan_dir / HTML_NAME
    try:
        if path.is_file() and path.stat().st_size <= MAX_HTML_BYTES:
            return path.read_bytes().decode("utf-8", errors="replace")
    except OSError:
        pass
    return None


# HTML+폼 입력 실측(CompPhish 9,275페이지): 평균 6.6초, 99.9% 22초, 60초 넘는 페이지 3개(0.03%)
@app.task(name="sandbox.dynamic_scan", time_limit=75, soft_time_limit=60)
def dynamic_scan(scan_id):
    # 무거운 import는 작업 안에서 (selftest는 Playwright 없이도 돌도록)
    from playwright.sync_api import sync_playwright

    from analyzer import analyze_js_files, launch_browser, list_js
    from dynamic_model import score

    if not SCAN_ID_RE.match(str(scan_id)):
        return {"status": "error", "error": "invalid_scan_id"}

    js_dir = SHARED / scan_id / "js"
    paths = list_js(js_dir) if js_dir.is_dir() else []
    if not paths:
        return {"status": "no_js", "js_files": 0}
    html = read_page_html(SHARED / scan_id)

    try:
        with sync_playwright() as p:
            browser = launch_browser(p)
            try:
                out = analyze_js_files(browser, paths, html=html, form_interaction=True)
            finally:
                browser.close()
    except Exception as e:  # noqa: BLE001  (브라우저 실행 실패 등)
        return {"status": "error", "error": type(e).__name__}

    if out["exec_error"]:
        return {"status": "error", "error": out["error_message"], "js_files": out["js_files"]}

    return {
        "status": "ok",
        "js_files": out["js_files"],
        "js_found": len(paths),
        "load_timeout": out["load_timeout"],
        "exec_time_ms": out["exec_time_ms"],
        "html_used": html is not None,
        "interaction": out["interaction"],
        "features": out["features"],
        "destinations": out["network"]["destinations"],
        "model": score({**out["features"], "load_timeout": out["load_timeout"]}),
    }


def _can_connect(host, port):
    try:
        socket.create_connection((host, port), timeout=3).close()
        return True
    except OSError:
        return False


@app.task(name="sandbox.selftest", time_limit=30)
def selftest():
    """격리가 제대로 됐는지 확인. 기대값: internet/dns/host_pc/shared_write/rootfs_write 모두 False."""
    try:
        socket.gethostbyname("google.com")
        dns = True
    except OSError:
        dns = False

    try:
        with open("/shared/.write_test", "w") as f:
            f.write("x")
        shared_write = True
    except OSError:
        shared_write = False

    try:
        with open("/app/.write_test", "w") as f:
            f.write("x")
        rootfs_write = True
    except OSError:
        rootfs_write = False

    result = {
        "internet": _can_connect("1.1.1.1", 443),
        "host_pc": _can_connect("host.docker.internal", 5000),   # 내 PC 접근
        "dns": dns,
        "redis": True,             # 이 작업이 실행됐다는 것 자체가 redis 연결 증거
        "shared_readable": os.access("/shared", os.R_OK),
        "shared_write": shared_write,
        "rootfs_write": rootfs_write,
        "uid": os.getuid(),
    }
    result["isolated_ok"] = (not result["internet"] and not result["dns"] and not result["host_pc"]
                             and not shared_write and not rootfs_write and result["uid"] != 0)
    return result
