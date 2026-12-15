"""동적 분석 피처 정의 (서비스 분석과 학습 데이터 생성이 함께 사용).

여기 값을 바꾸면 이미 만든 CSV·모델과 의미가 달라지므로
바꾼 뒤에는 데이터셋 생성과 학습을 다시 해야 한다.
"""

# 모델 입력 순서 (바꾸지 말 것, 새 피처는 맨 끝에만 추가) — 44개
FEATURES = [
    # [Playwright Listener] 10
    "request_count",
    "request_failed_count",
    "popup_count",
    "navigation_count",
    "console_error_count",
    "page_error_count",
    "dialog_count",
    "frame_attached_count",
    "download_attempt_count",
    "worker_count",
    # [Monitoring Hook] 21
    "eval_count",
    "function_constructor_count",
    "atob_count",
    "fetch_count",
    "localstorage_read_count",
    "localstorage_write_count",
    "cookie_access_count",
    "location_change_count",
    "string_decode_count",
    "document_write_count",
    "dynamic_script_insert_count",
    "dynamic_iframe_insert_count",
    "large_html_write_count",
    "navigator_probe_count",
    "event_listener_count",
    "blob_url_count",
    "timer_string_count",
    "xhr_count",
    "fingerprint_count",
    "permission_request_count",
    "beacon_count",
    # [Sandbox Network] 9
    "outbound_connection_attempts",
    "unique_destination_count",
    "post_request_count",
    "post_body_bytes",
    "ip_lookup_request_count",
    "messenger_api_request_count",
    "ip_host_request_count",
    "websocket_attempt_count",
    "max_url_length",
    # [Form Interaction] 4 — 가짜 로그인 폼에 값을 넣고 제출한 뒤의 반응
    "input_value_read_count",          # (Hook) 분석 대상 JS가 input.value를 읽은 횟수
    "submit_listener_count",           # (Hook) submit 리스너/onsubmit 등록 횟수
    "post_interaction_request_count",  # (Network) 입력 시작 이후 나간 요청 수
    "credential_exfil_count",          # (Network) 입력한 가짜 값이 실린 요청 수
]

# monitor.js가 보고할 수 있는 키 (이 외의 값은 무시)
HOOK_KEYS = {
    "eval_count", "function_constructor_count", "atob_count", "fetch_count",
    "localstorage_read_count", "localstorage_write_count", "cookie_access_count",
    "location_change_count", "string_decode_count", "document_write_count",
    "dynamic_script_insert_count", "dynamic_iframe_insert_count", "large_html_write_count",
    "navigator_probe_count", "event_listener_count", "blob_url_count", "timer_string_count",
    "xhr_count", "fingerprint_count", "permission_request_count", "beacon_count",
    "input_value_read_count", "submit_listener_count",
}

# 목적지 분류 (같거나 하위 도메인이면 일치)
IP_LOOKUP_HOSTS = (
    "ipify.org", "ip-api.com", "ipapi.co", "ipinfo.io", "ipwho.is", "ipwhois.app",
    "freegeoip.app", "geolocation-db.com", "db-ip.com", "extreme-ip-lookup.com",
    "bigdatacloud.net", "seeip.org", "myexternalip.com", "ipgeolocation.io",
    "ip2location.io", "geoplugin.net", "icanhazip.com", "checkip.amazonaws.com",
)
MESSENGER_HOSTS = (
    "api.telegram.org", "discord.com", "discordapp.com", "hooks.slack.com",
)
LARGE_HTML_CHARS = 1000             # innerHTML 등에 이 이상 쓰면 large_html_write_count

# ---- 실행 환경 (학습과 서비스에서 반드시 같게) ----
SANDBOX_HOST = "sandbox.local"     # 분석용 가상 주소. 실제 네트워크로 나가지 않음
OBSERVE_MS = 3000                  # 스크립트 로드 후 관찰 시간 (폼 입력 전)
INTERACT_OBSERVE_MS = 2000         # 폼 입력·제출 후 관찰 시간
INTERACT_ACTION_TIMEOUT_MS = 1000  # 입력 한 번에 기다리는 한도 (요소가 사라져도 멈추지 않게)
MAX_FILL_INPUTS = 10               # 채울 input 최대 개수
TYPE_DELAY_MS = 20                 # 키 입력 간격 (keydown 기반 키로거가 반응하도록 한 글자씩)
LOAD_TIMEOUT_MS = 10000            # 페이지 로드 대기 한도
MAX_JS_FILES = 30                  # 한 번에 실행할 JS 최대 개수
MAX_JS_TOTAL_BYTES = 3 * 1024 * 1024
USER_AGENT = (
    "Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
)
VIEWPORT = {"width": 393, "height": 851}
LOCALE = "ko-KR"
TIMEZONE = "Asia/Seoul"

# ---- 강화 모드 (시험 중, enhanced=True일 때만 사용. FEATURES에는 아직 넣지 않음) ----
# monitor.js가 강화 모드에서만 보고하는 키
EXP_HOOK_KEYS = {"pw_js_encode", "pw_storage_write", "pw_ws_send", "pw_postmessage"}
# 시험용 피처 (result["exp"])
EXP_FEATURES = [
    "pw_exfil_cross_site",     # 비밀번호가 실린 요청이 다른 사이트로 감
    "pw_exfil_same_site",      # 비밀번호가 실린 요청이 같은 사이트로 감
    "pw_js_encode",            # JS가 비밀번호를 btoa·JSON.stringify·encodeURIComponent에 넣음
    "pw_storage_write",        # 비밀번호를 localStorage·cookie에 씀
    "pw_ws_send",              # 비밀번호를 WebSocket으로 보냄
    "pw_postmessage",          # 비밀번호를 postMessage로 보냄
    "exfil_string_hits",       # 실행 중 풀린 문자열에 유출 경로(메신저·웹훅·폼 수집) 흔적
    "telegram_token_hits",     # 텔레그램 봇 토큰 형태
    "php_endpoint_hits",       # 실행 중 문자열에 .php 주소
    "runtime_code_bytes",      # eval·Function·동적 인라인 스크립트로 실행된 코드 길이
    "same_site_request_count", # 같은 사이트로 보낸 요청 (원래 주소 흉내)
    "fake_response_count",     # 가짜 응답을 준 요청 수
    "events_dispatched",       # 리스너가 달린 요소에 발생시킨 이벤트 수
    "lib_served",              # 이미지에 넣은 라이브러리로 대신 준 외부 스크립트 수
]
FAKE_CLOCK_LOAD_MS = 30000          # 로드 후 진행할 페이지 시간 (setTimeout 지연 실행 확인)
FAKE_CLOCK_AFTER_MS = 10000         # 입력·이벤트 뒤 진행할 페이지 시간
TIMER_SCALE = 10                    # setTimeout·setInterval 지연을 이만큼 나눔 (실제 대기 = 위 시간 / 10)
MIN_INTERVAL_MS = 50                # setInterval은 이 이하로 줄이지 않음 (CPU 폭주 방지)
MAX_EVENT_TARGETS = 40              # 이벤트를 발생시킬 요소 최대 수
MAX_CAPTURE_CHARS = 400_000         # 실행 중 문자열 수집 상한
EXFIL_STRING_PATTERNS = (
    r"api\.telegram\.org", r"discord(?:app)?\.com/api/webhooks", r"hooks\.slack\.com",
    r"formspree\.io", r"getform\.io", r"formsubmit\.co", r"submit-form\.com", r"formcarry\.com",
    r"script\.google\.com/macros", r"docs\.google\.com/forms", r"emailjs\.com", r"smtpjs\.com",
    r"workers\.dev", r"webhook\.site", r"pipedream\.net", r"ngrok",
)
TELEGRAM_TOKEN_PATTERN = r"\b\d{8,10}:[A-Za-z0-9_-]{35}\b"
PHP_ENDPOINT_PATTERN = r"[\w./-]+\.php\b"
JSLIB_DIR = "/opt/jslibs"
