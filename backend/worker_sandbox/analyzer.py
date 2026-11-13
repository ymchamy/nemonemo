"""JS 파일들을 Sandbox의 Chromium에서 실행하고 Dynamic Feature Vector를 만든다.

동작 순서
1. 분석용 HTML(템플릿)을 메모리에서 만든다. JS 파일들을 순서대로 <script src>로 넣는다.
2. Chromium 컨텍스트를 만들고
   - monitor.js를 add_init_script로 주입 (분석 대상 JS보다 먼저 실행)
   - monitor.js가 남기는 console.debug(토큰+키)를 콘솔 이벤트로 받아 후킹 결과를 집계
   - NetworkMonitor로 모든 요청을 가로채 기록·차단
   - Playwright Listener(request, requestfailed, popup, framenavigated, console, pageerror) 등록
3. http://sandbox.local/__sandbox__/index.html 을 열고 OBSERVE_MS 동안 관찰한다.
4. 숫자를 FEATURES 순서의 딕셔너리로 돌려준다.

서비스(tasks.py)와 학습 데이터 생성(build_dataset.py)이 모두 이 파일의
analyze_js_files()를 그대로 써야 학습 때와 실제 분석 때 피처 의미가 같아진다.

단독 실행 (컨테이너 안):
    python analyzer.py test_samples/test_fetch.js
    python analyzer.py /shared/<scan_id>/js
"""
import argparse
import json
import secrets
import sys
import time
from collections import Counter
from html import escape
from pathlib import Path

from playwright.sync_api import Error as PWError
from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

from features import (FEATURES, HOOK_KEYS, LOAD_TIMEOUT_MS, LOCALE, MAX_JS_FILES,
                      MAX_JS_TOTAL_BYTES, OBSERVE_MS, SANDBOX_HOST, TIMEZONE,
                      USER_AGENT, VIEWPORT)
from network_monitor import NetworkMonitor

HERE = Path(__file__).resolve().parent
MONITOR_JS = (HERE / "monitor.js").read_text(encoding="utf-8")
INTERNAL_PREFIX = "/__sandbox__/"
ENTRY_URL = f"http://{SANDBOX_HOST}{INTERNAL_PREFIX}index.html"

# 차단한 요청 때문에 Chromium이 자동으로 찍는 콘솔 에러는 JS 행동이 아니므로 제외
IGNORED_CONSOLE_PREFIXES = ("Failed to load resource",)


def launch_browser(playwright):
    return playwright.chromium.launch(
        headless=True,
        args=["--disable-dev-shm-usage", "--disable-background-networking",
              "--no-first-run", "--disable-extensions"],
    )


def select_js_files(paths):
    """크기·개수 상한을 적용해 실행할 파일만 고른다 (순서 유지)."""
    chosen, total = [], 0
    for p in paths:
        p = Path(p)
        if not p.is_file():
            continue
        size = p.stat().st_size
        if len(chosen) >= MAX_JS_FILES or total + size > MAX_JS_TOTAL_BYTES:
            break
        chosen.append(p)
        total += size
    return chosen


def build_template(n_scripts):
    """분석용 HTML. 각 JS를 별도 <script>로 넣어서 하나가 에러 나도 다음 것은 실행된다."""
    tags = "\n".join(
        f'<script src="{INTERNAL_PREFIX}js/{i}.js"></script>' for i in range(n_scripts))
    return (
        "<!doctype html><html><head><meta charset=\"utf-8\">"
        f"<title>{escape('sandbox')}</title></head>"
        "<body><div id=\"app\"></div>\n"
        f"{tags}\n</body></html>"
    ).encode("utf-8")


def analyze_js_files(browser, js_paths, observe_ms=OBSERVE_MS, load_timeout_ms=LOAD_TIMEOUT_MS):
    """JS 파일 목록을 한 페이지에서 실행하고 결과 딕셔너리를 반환한다."""
    files = select_js_files(js_paths)
    counts = Counter()
    result = {"js_files": len(files), "load_timeout": 0, "exec_error": 0, "error_message": ""}
    started = time.monotonic()
    template = build_template(len(files))

    # ---- 가상 주소 sandbox.local 에서 돌려줄 내용 ----
    def serve_internal(path):
        if path == f"{INTERNAL_PREFIX}index.html":
            return 200, template, "text/html; charset=utf-8"
        if path.startswith(f"{INTERNAL_PREFIX}js/") and path.endswith(".js"):
            try:
                idx = int(path[len(f"{INTERNAL_PREFIX}js/"):-3])
                return 200, files[idx].read_bytes(), "application/javascript"
            except (ValueError, IndexError, OSError):
                pass
        # 분석 대상 JS가 상대경로로 요청한 것 (예: fetch('/login')) → 404
        return 404, b"", "text/plain"

    net = NetworkMonitor(SANDBOX_HOST, serve_internal)

    def is_internal(url):
        return url.startswith(f"http://{SANDBOX_HOST}{INTERNAL_PREFIX}")

    # ---- Monitoring Hook 보고 수신 + console 에러 집계 ----
    token = f"__nm_{secrets.token_hex(8)}__:"     # 분석마다 다른 토큰 (위조 방지)

    def on_console(msg):
        text = msg.text
        if text.startswith(token):
            key = text[len(token):]
            if key in HOOK_KEYS:
                counts[key] += 1
        elif msg.type == "error" and not text.startswith(IGNORED_CONSOLE_PREFIXES):
            counts["console_error_count"] += 1

    context = browser.new_context(
        user_agent=USER_AGENT, viewport=VIEWPORT, is_mobile=True, has_touch=True,
        locale=LOCALE, timezone_id=TIMEZONE,
        service_workers="block",       # SW 요청은 route를 우회하므로 차단
        accept_downloads=False,
    )
    try:
        context.add_init_script(script=MONITOR_JS.replace("__NM_TOKEN__", token))
        context.on("console", on_console)      # 팝업 창의 후킹 결과까지 받기 위해 컨텍스트 단위
        context.route("**/*", net.handle_route)
        context.route_web_socket("**/*", net.handle_websocket)

        page = context.new_page()

        # ---- Playwright Listener ----
        def on_request(req):
            if is_internal(req.url):
                return                              # 우리가 넣은 템플릿·JS 로드는 제외
            counts["request_count"] += 1
            # 메인 프레임의 문서 이동 요청 = JS가 location.href 등으로 페이지를 바꾸려 한 것
            # (막힌 외부 주소로의 이동도 요청 단계에서 잡힌다)
            if req.is_navigation_request() and req.frame == page.main_frame:
                counts["location_change_count"] += 1

        def on_request_failed(req):
            if not is_internal(req.url):
                counts["request_failed_count"] += 1

        def on_navigated(frame):
            # 실제로 이동이 완료된 경우만 센다 (pushState 같은 주소 변경 포함)
            # - 최초 분석 페이지 로드는 제외
            # - 차단된 이동 뒤에 뜨는 크롬 에러 페이지도 제외 (시도는 location_change_count가 셈)
            if (frame == page.main_frame and frame.url != ENTRY_URL
                    and not frame.url.startswith("chrome-error://")):
                counts["navigation_count"] += 1

        page.on("request", on_request)
        page.on("requestfailed", on_request_failed)
        page.on("popup", lambda _p: counts.update(["popup_count"]))
        page.on("framenavigated", on_navigated)
        page.on("pageerror", lambda _e: counts.update(["page_error_count"]))

        def on_dialog(dialog):
            # 리스너를 달면 자동으로 닫히지 않으므로 직접 닫아야 실행이 멈추지 않는다
            counts["dialog_count"] += 1
            try:
                dialog.dismiss()
            except Exception:  # noqa: BLE001
                pass

        page.on("dialog", on_dialog)
        page.on("frameattached", lambda _f: counts.update(["frame_attached_count"]))
        page.on("download", lambda _d: counts.update(["download_attempt_count"]))
        page.on("worker", lambda _w: counts.update(["worker_count"]))

        try:
            page.goto(ENTRY_URL, wait_until="load", timeout=load_timeout_ms)
        except PWTimeout:
            result["load_timeout"] = 1
        page.wait_for_timeout(observe_ms)
    except PWError as e:
        result["exec_error"] = 1
        result["error_message"] = str(e).splitlines()[0][:300]
    finally:
        try:
            context.close()
        except Exception:  # noqa: BLE001
            pass

    feats = {f: int(counts.get(f, 0)) for f in FEATURES}
    feats.update(net.features())
    result["features"] = feats
    result["network"] = net.details()
    result["exec_time_ms"] = int((time.monotonic() - started) * 1000)
    return result


def list_js(target):
    """파일 하나 또는 폴더(manifest.json이 있으면 그 순서) → JS 경로 목록."""
    target = Path(target)
    if target.is_file():
        return [target]
    manifest = target.parent / "manifest.json"
    if manifest.is_file():
        try:
            order = json.loads(manifest.read_text(encoding="utf-8")).get("js_order", [])
            ordered = [target / f"{h}.js" for h in order if (target / f"{h}.js").is_file()]
            rest = sorted(p for p in target.glob("*.js") if p not in ordered)
            return ordered + rest
        except (ValueError, OSError):
            pass
    return sorted(target.glob("*.js"))


def main():
    ap = argparse.ArgumentParser(description="JS 동적 피처 추출")
    ap.add_argument("target", help="JS 파일 또는 JS 폴더")
    ap.add_argument("--observe-ms", type=int, default=OBSERVE_MS)
    args = ap.parse_args()

    paths = list_js(args.target)
    if not paths:
        sys.exit(f"JS 파일이 없음: {args.target}")
    with sync_playwright() as p:
        browser = launch_browser(p)
        try:
            out = analyze_js_files(browser, paths, observe_ms=args.observe_ms)
        finally:
            browser.close()
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
