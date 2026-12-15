"""JS 파일들을 Sandbox의 Chromium에서 실행하고 Dynamic Feature Vector를 만든다.

동작 순서
1. 분석용 HTML을 메모리에서 만든다. 방문 페이지 HTML이 있으면 그 DOM에서 <script>를 지우고
   (html_template.py), 없으면 가짜 로그인 폼 템플릿을 쓴다. JS 파일들을 순서대로 <script src>로 넣는다.
2. Chromium 컨텍스트를 만들고
   - monitor.js를 add_init_script로 주입 (분석 대상 JS보다 먼저 실행)
   - monitor.js가 남기는 console.debug(토큰+키)를 콘솔 이벤트로 받아 후킹 결과를 집계
   - NetworkMonitor로 모든 요청을 가로채 기록·차단
   - Playwright Listener(request, requestfailed, popup, framenavigated, console, pageerror) 등록
3. http://sandbox.local/__sandbox__/index.html 을 열고 OBSERVE_MS 동안 관찰한다.
4. 폼 입력 (기본 켬): 페이지의 input(+ JS가 만든 input)에 가짜 아이디·비밀번호를 한 글자씩
   입력하고 Enter로 제출한 뒤 INTERACT_OBSERVE_MS 동안 더 관찰한다.
   폼을 그냥 제출하면 /__sandbox__/submit(내부 주소, 피처에 안 셈)으로 가므로,
   가짜 값이 다른 곳으로 나가면 JS가 가로채 보낸 것이다 (credential_exfil_count).
5. 숫자를 FEATURES 순서의 딕셔너리로 돌려준다.

서비스(tasks.py)와 학습 데이터 생성(build_from_processed.py)이 모두 이 파일의
analyze_js_files()를 그대로 써야 학습 때와 실제 분석 때 피처 의미가 같아진다.

단독 실행 (컨테이너 안):
    python analyzer.py test_samples/test_fetch.js
    python analyzer.py /shared/<scan_id>/js
"""
import argparse
import json
import re
import secrets
import sys
import time
from collections import Counter
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import Error as PWError
from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

from features import (EXFIL_STRING_PATTERNS, EXP_FEATURES, EXP_HOOK_KEYS, FAKE_CLOCK_AFTER_MS,
                      FAKE_CLOCK_LOAD_MS, FEATURES, HOOK_KEYS, INTERACT_ACTION_TIMEOUT_MS,
                      INTERACT_OBSERVE_MS, LOAD_TIMEOUT_MS, LOCALE, MAX_CAPTURE_CHARS,
                      MAX_EVENT_TARGETS, MAX_FILL_INPUTS, MAX_JS_FILES, MAX_JS_TOTAL_BYTES,
                      OBSERVE_MS, PHP_ENDPOINT_PATTERN, SANDBOX_HOST, TELEGRAM_TOKEN_PATTERN,
                      MIN_INTERVAL_MS, TIMER_SCALE, TIMEZONE, TYPE_DELAY_MS, USER_AGENT, VIEWPORT)
import jslibs
from html_template import build_html_template
from network_monitor import NetworkMonitor

HERE = Path(__file__).resolve().parent
MONITOR_JS = (HERE / "monitor.js").read_text(encoding="utf-8")
INTERNAL_PREFIX = "/__sandbox__/"
ENTRY_URL = f"http://{SANDBOX_HOST}{INTERNAL_PREFIX}index.html"
SUBMIT_PATH = f"{INTERNAL_PREFIX}submit"
SUBMIT_URL = f"http://{SANDBOX_HOST}{SUBMIT_PATH}"

# 채울 input 종류 (체크박스·파일·버튼 등은 건드리지 않음)
FILLABLE_TYPES = {"", "text", "email", "password", "tel", "number", "search", "url"}
FILLABLE_SELECTOR = "input:not([type=hidden]):not([disabled]):not([readonly])"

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


LOGIN_FORM = (
    f'<form id="login" name="login" action="{SUBMIT_PATH}" method="post">'
    '<input type="email" id="email" name="email" autocomplete="username" placeholder="email">'
    '<input type="password" id="password" name="password" autocomplete="current-password"'
    ' placeholder="password">'
    '<button type="submit" id="login-btn">Login</button>'
    '</form>'
)


def build_template(n_scripts, with_form=False):
    """분석용 HTML. 각 JS를 별도 <script>로 넣어서 하나가 에러 나도 다음 것은 실행된다.
    with_form: JS보다 앞에 가짜 로그인 폼을 둬서 JS가 실행될 때 폼이 이미 있게 한다
    (폼 입력 모드. 기본은 원본 HTML을 쓰고, HTML이 없을 때만 이 템플릿을 쓴다)."""
    tags = "\n".join(
        f'<script src="{INTERNAL_PREFIX}js/{i}.js"></script>' for i in range(n_scripts))
    return (
        "<!doctype html><html><head><meta charset=\"utf-8\">"
        f"<title>{escape('sandbox')}</title></head>"
        # 폼은 #app 밖에 둔다 (SPA가 #app 내용을 통째로 바꿔도 폼은 남도록)
        f"<body>{LOGIN_FORM if with_form else ''}<div id=\"app\"></div>\n"
        f"{tags}\n</body></html>"
    ).encode("utf-8")


def make_credentials():
    """분석마다 다른 가짜 값 (JS가 미리 알 수 없고, 요청에서 찾을 때 오탐이 없도록)."""
    return {
        "user": f"user{secrets.token_hex(4)}@example.com",
        "password": f"Pw{secrets.token_hex(5)}!9",
        "phone": "010" + "".join(secrets.choice("0123456789") for _ in range(8)),
    }


def _value_for(input_type, creds):
    if input_type == "password":
        return creds["password"]
    if input_type in ("tel", "number"):
        return creds["phone"]
    return creds["user"]


def fill_and_submit(page, creds):
    """보이는 input에 가짜 값을 한 글자씩 넣고 마지막 칸에서 Enter로 제출한다.
    요소가 사라지거나 페이지가 바뀌어도 분석 전체가 실패하지 않도록 동작마다 예외를 삼킨다."""
    info = {"filled": 0, "submitted": 0}
    t = INTERACT_ACTION_TIMEOUT_MS
    try:
        inputs = page.main_frame.locator(FILLABLE_SELECTOR)
        n = min(inputs.count(), MAX_FILL_INPUTS * 3)
    except PWError:
        return info

    last = None
    for i in range(n):
        if info["filled"] >= MAX_FILL_INPUTS:
            break
        loc = inputs.nth(i)
        try:
            if not loc.is_visible(timeout=t):
                continue
            input_type = (loc.get_attribute("type", timeout=t) or "").lower()
            if input_type not in FILLABLE_TYPES:
                continue
            # 화면 밖(예: 오른쪽으로 밀려난 폼)이면 먼저 스크롤, 클릭이 안 되면 focus만 하고 입력
            try:
                loc.scroll_into_view_if_needed(timeout=t)
            except PWError:
                pass
            try:
                loc.click(timeout=t)
            except PWError:
                loc.focus(timeout=t)
            loc.press_sequentially(_value_for(input_type, creds), delay=TYPE_DELAY_MS, timeout=t * 3)
            info["filled"] += 1
            last = loc
        except PWError:
            continue

    if last is not None:
        try:
            last.press("Enter", timeout=t)
            info["submitted"] = 1
        except PWError:
            pass
    return info


def _entry_for(page_url):
    """강화 모드: 원래 주소 → (scheme, host, path). 쓸 수 없으면 None."""
    try:
        parts = urlsplit(page_url or "")
    except ValueError:
        return None
    host = (parts.hostname or "").lower()
    if parts.scheme not in ("http", "https") or not host or host == SANDBOX_HOST:
        return None
    path = parts.path or "/"
    if path.startswith(INTERNAL_PREFIX):
        path = "/"
    return parts.scheme, host, path


EVENT_JS = """([key, max]) => {
  const list = (window[key] || []).slice();
  document.querySelectorAll('[onclick],[onchange],[onmousedown],[ontouchstart],button,'
    + 'input[type=submit],input[type=button],[role=button],a[href^="#"],a[href^="javascript"]')
    .forEach((el) => list.push([el, 'click']));
  const done = new Map();
  let n = 0;
  for (const [el, type] of list) {
    if (n >= max) break;
    if (!el || (el !== document && !el.isConnected)) continue;
    const seen = done.get(el) || new Set();
    if (seen.has(type)) continue;
    seen.add(type); done.set(el, seen);
    try {
      if (type === 'submit') {
        const f = el.tagName === 'FORM' ? el : el.form;
        if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        else continue;
      } else if (['keyup', 'keydown'].includes(type)) {
        el.dispatchEvent(new KeyboardEvent(type, { bubbles: true, key: 'a', code: 'KeyA' }));
      } else if (['input', 'change', 'blur', 'focusout'].includes(type)) {
        el.dispatchEvent(new Event(type, { bubbles: true }));
      } else {
        el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
      }
      n++;
    } catch (e) {}
  }
  return n;
}"""

EXFIL_RE = re.compile("|".join(EXFIL_STRING_PATTERNS), re.I)
TELEGRAM_RE = re.compile(TELEGRAM_TOKEN_PATTERN)
PHP_RE = re.compile(PHP_ENDPOINT_PATTERN, re.I)
# 판정 보류(8) 계산에서 빼는 피처: 오류·요청 실패·URL 길이는 '행동'이 아님
NON_BEHAVIOR = {"page_error_count", "console_error_count", "request_failed_count", "max_url_length",
                "request_count"}


def _string_signals(strings):
    text = "\n".join(strings.values())
    code_len = len(strings.get("code", ""))
    return {"exfil_string_hits": len(EXFIL_RE.findall(text)),
            "telegram_token_hits": len(TELEGRAM_RE.findall(text)),
            "php_endpoint_hits": len(PHP_RE.findall(text)),
            "runtime_code_bytes": code_len}, sorted(set(m.group(0)[:80] for m in EXFIL_RE.finditer(text)))[:10]


def _simulate_user(page):
    try:
        page.mouse.move(40, 120)
        page.mouse.move(200, 420, steps=12)
        page.mouse.wheel(0, 500)
        page.mouse.move(120, 300, steps=6)
        page.mouse.wheel(0, -500)
    except PWError:
        pass


def _run_clock(page, ms):
    """페이지 시간 ms만큼 진행. 시계는 실제로 흐르고, monitor.js가 setTimeout·setInterval 지연을
    TIMER_SCALE배 줄이므로 실제로는 ms / TIMER_SCALE만 기다린다.
    (page.clock은 실행 중 Date.now()가 멈춰 바쁜 대기 루프가 끝나지 않아 쓰지 않는다)"""
    page.wait_for_timeout(max(1, ms // TIMER_SCALE))


def analyze_js_files(browser, js_paths, observe_ms=OBSERVE_MS, load_timeout_ms=LOAD_TIMEOUT_MS,
                     interact_observe_ms=INTERACT_OBSERVE_MS, html=None, enhanced=False,
                     page_url=None, form_interaction=True):
    """JS 파일 목록을 한 페이지에서 실행하고 결과 딕셔너리를 반환한다.

    기본 동작(서비스와 학습 데이터 추출이 같음, 모델 dynamic_rf_form44.pkl):
      원본 HTML(html) 위에서 JS를 실행하고, 폼에 가짜 값을 입력·제출한 뒤 더 관찰한다.
    html: 방문 페이지의 HTML(JS 실행 후 DOM) 문자열. 없으면 가짜 로그인 폼 템플릿 위에서 실행한다.
    form_interaction: 폼 입력·제출 단계 (기본 켬). False는 예전 v40 방식 비교용으로만 남겨 둔다.
    enhanced (시험 중): 폼 입력을 항상 켠다. 원래 주소 흉내(page_url), 막은 요청에 가짜 응답, 공용 라이브러리 대체,
      setTimeout 지연 단축(TIMER_SCALE)으로 지연 실행 앞당기기, 사용자 동작·이벤트 발생, 실행 중 문자열 수집,
      비밀번호 추적. 결과는 result["exp"]에 따로 넣는다. js_paths에 "http..." 문자열을 넣으면
      코드가 없는 외부 스크립트 참조로 보고, 공용 라이브러리면 대신 실행한다.
    """
    form_interaction = form_interaction or enhanced
    entry = _entry_for(page_url) if enhanced else None
    if enhanced and entry is None:
        entry = ("http", SANDBOX_HOST, "/")
    host = entry[1] if enhanced else SANDBOX_HOST
    origin = f"{entry[0]}://{host}" if enhanced else f"http://{SANDBOX_HOST}"
    entry_path = entry[2] if enhanced else f"{INTERNAL_PREFIX}index.html"
    entry_url = origin + entry_path
    submit_url = origin + SUBMIT_PATH

    refs = {}
    items = []
    for p in js_paths:
        if isinstance(p, str) and p.startswith(("http://", "https://")):
            if enhanced:
                refs[len(items)] = p
                items.append(p)
        else:
            items.append(p)
    files = select_js_files([p for p in items if not isinstance(p, str)])
    # 참조와 파일을 원래 순서대로 다시 합친다 (상한은 파일에만 적용)
    chosen = set(map(str, files))
    ordered = [p for p in items if isinstance(p, str) or str(Path(p)) in chosen]
    counts = Counter()
    strings = {}
    result = {"js_files": len(files), "load_timeout": 0, "exec_error": 0, "error_message": "",
              "interaction": {"filled": 0, "submitted": 0}, "page_errors": []}
    started = time.monotonic()
    script_urls = [f"{INTERNAL_PREFIX}js/{i}.js" for i in range(len(ordered))]
    if html is None:
        template = build_template(len(ordered), with_form=form_interaction)
    else:
        template = build_html_template(html, script_urls, SUBMIT_PATH)

    # ---- 분석용 주소에서 돌려줄 내용 ----
    def serve_internal(path):
        if path == entry_path:
            return 200, template, "text/html; charset=utf-8"
        if path.startswith(f"{INTERNAL_PREFIX}js/") and path.endswith(".js"):
            try:
                idx = int(path[len(f"{INTERNAL_PREFIX}js/"):-3])
                item = ordered[idx]
                if isinstance(item, str):
                    lib = jslibs.resolve(item)
                    if lib:
                        net.libs_served[lib[0]] += 1
                    return 200, (lib[1] if lib else b"/* nm: missing */"), "application/javascript"
                return 200, Path(item).read_bytes(), "application/javascript"
            except (ValueError, IndexError, OSError):
                pass
        if path == SUBMIT_PATH:
            if enhanced:
                return 204, b"", "text/plain"   # 그대로 제출돼도 페이지가 바뀌지 않게
            # 폼이 그대로 제출된 경우 (JS가 가로채지 않음) → 빈 페이지
            return 200, b"<!doctype html><title>ok</title>", "text/html; charset=utf-8"
        # 분석 대상 JS가 상대경로로 요청한 것 (예: fetch('/login')) → 404
        return 404, b"", "text/plain"

    net = NetworkMonitor(host, serve_internal, enhanced=enhanced, lib_resolver=jslibs.resolve)
    net.entry_path = entry_path
    creds = make_credentials()
    net.set_credentials(creds.values())
    if enhanced:
        net.set_password(creds["password"])

    def is_internal(url):
        return url.startswith(f"{origin}{INTERNAL_PREFIX}") or (enhanced and url == entry_url)

    # ---- Monitoring Hook 보고 수신 + console 에러 집계 ----
    token = f"__nm_{secrets.token_hex(8)}__:"     # 분석마다 다른 토큰 (위조 방지)
    targets_key = f"__nmt_{secrets.token_hex(6)}"
    hook_keys = HOOK_KEYS | (EXP_HOOK_KEYS if enhanced else set())

    def on_console(msg):
        text = msg.text
        if text.startswith(token):
            key = text[len(token):]
            if key.startswith("S|"):
                _, kind, chunk = key.split("|", 2)
                if sum(map(len, strings.values())) < MAX_CAPTURE_CHARS:
                    strings[kind] = strings.get(kind, "") + chunk
            elif key in hook_keys:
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
        script = (MONITOR_JS.replace("__NM_TOKEN__", token)
                  .replace("__NM_ANALYZED__", f"{INTERNAL_PREFIX}js/" if enhanced else "http://sandbox.local/")
                  .replace("__NM_ENHANCED__", "1" if enhanced else "0")
                  .replace("__NM_FORM__", "1" if form_interaction else "0")
                  .replace("__NM_PW__", creds["password"] if enhanced else "")
                  .replace("__NM_TIMER_SCALE__", str(TIMER_SCALE) if enhanced else "1")
                  .replace("__NM_MIN_INTERVAL__", str(MIN_INTERVAL_MS))
                  .replace("__NM_MAX_CAPTURE__", str(MAX_CAPTURE_CHARS))
                  .replace("__NM_TARGETS__", targets_key))
        context.add_init_script(script=script)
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
                if not (enhanced and req.url.startswith(submit_url)):
                    counts["location_change_count"] += 1

        def on_request_failed(req):
            if not is_internal(req.url):
                counts["request_failed_count"] += 1

        def on_navigated(frame):
            # 실제로 이동이 완료된 경우만 센다 (pushState 같은 주소 변경 포함)
            # - 최초 분석 페이지 로드는 제외
            # - 차단된 이동 뒤에 뜨는 크롬 에러 페이지도 제외 (시도는 location_change_count가 셈)
            # - 우리가 넣은 폼이 그대로 제출돼 이동한 경우도 제외 (모든 샘플에 공통)
            if (frame == page.main_frame and frame.url not in (entry_url, submit_url)
                    and not (enhanced and frame.url.startswith(submit_url + "?"))
                    and not frame.url.startswith("chrome-error://")):
                counts["navigation_count"] += 1

        page.on("request", on_request)
        page.on("requestfailed", on_request_failed)
        page.on("popup", lambda _p: counts.update(["popup_count"]))
        page.on("framenavigated", on_navigated)

        def on_page_error(err):
            counts["page_error_count"] += 1
            if len(result["page_errors"]) < 5:
                result["page_errors"].append(str(err).splitlines()[0][:200])

        page.on("pageerror", on_page_error)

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
            page.goto(entry_url, wait_until="load", timeout=load_timeout_ms)
        except PWTimeout:
            result["load_timeout"] = 1
        if enhanced:
            page.wait_for_timeout(1000)
            _run_clock(page, FAKE_CLOCK_LOAD_MS)
            page.wait_for_timeout(500)
            _simulate_user(page)
        else:
            page.wait_for_timeout(observe_ms)

        # ---- 폼 입력 → 제출 → 추가 관찰 (폼 입력 모드만) ----
        if form_interaction:
            net.interaction_started = True
            result["interaction"] = fill_and_submit(page, creds)
            if enhanced:
                _run_clock(page, 3000)
                page.wait_for_timeout(500)
                try:
                    result["events_dispatched"] = int(page.evaluate(EVENT_JS, [targets_key, MAX_EVENT_TARGETS]))
                except PWError:
                    result["events_dispatched"] = 0
                _run_clock(page, FAKE_CLOCK_AFTER_MS)
                page.wait_for_timeout(1000)
            else:
                page.wait_for_timeout(interact_observe_ms)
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
    if enhanced:
        exp = {k: int(counts.get(k, 0)) for k in EXP_HOOK_KEYS}
        exp.update(net.exp_features())
        sig, hits = _string_signals(strings)
        exp.update(sig)
        exp["events_dispatched"] = result.get("events_dispatched", 0)
        result["exp"] = {k: exp.get(k, 0) for k in EXP_FEATURES}
        result["exfil_strings"] = hits
        strong = (exp["pw_exfil_cross_site"] or exp["telegram_token_hits"] or exp["exfil_string_hits"]
                  or exp["pw_js_encode"] or exp["pw_storage_write"] or exp["pw_ws_send"])
        behavior = sum(1 for k, v in feats.items() if v and k not in NON_BEHAVIOR)
        result["behavior_count"] = behavior
        # (8) 관찰된 행동이 거의 없으면 판정 보류
        result["inconclusive"] = int(bool(result["exec_error"]) or (behavior <= 1 and not strong))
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
    ap.add_argument("--interact-observe-ms", type=int, default=INTERACT_OBSERVE_MS)
    ap.add_argument("--html", default="", help="방문 페이지 HTML 파일 (없으면 템플릿)")
    ap.add_argument("--no-form", action="store_true", help="폼 입력·제출 단계 끄기 (v40 방식 비교용)")
    args = ap.parse_args()

    paths = list_js(args.target)
    if not paths:
        sys.exit(f"JS 파일이 없음: {args.target}")
    with sync_playwright() as p:
        browser = launch_browser(p)
        try:
            out = analyze_js_files(browser, paths, observe_ms=args.observe_ms,
                                   interact_observe_ms=args.interact_observe_ms,
                                   html=(Path(args.html).read_bytes().decode("utf-8", errors="replace")
                                         if args.html else None),
                                   form_interaction=not args.no_form)
        finally:
            browser.close()
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
