"""동적 분석 피처 정의 (서비스 분석과 학습 데이터 생성이 함께 사용).

여기 값을 바꾸면 이미 만든 CSV·모델과 의미가 달라지므로
바꾼 뒤에는 데이터셋 생성과 학습을 다시 해야 한다.
"""

# 모델 입력 순서 (바꾸지 말 것) — 40개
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
]

# monitor.js가 보고할 수 있는 키 (이 외의 값은 무시)
HOOK_KEYS = {
    "eval_count", "function_constructor_count", "atob_count", "fetch_count",
    "localstorage_read_count", "localstorage_write_count", "cookie_access_count",
    "location_change_count", "string_decode_count", "document_write_count",
    "dynamic_script_insert_count", "dynamic_iframe_insert_count", "large_html_write_count",
    "navigator_probe_count", "event_listener_count", "blob_url_count", "timer_string_count",
    "xhr_count", "fingerprint_count", "permission_request_count", "beacon_count",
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
OBSERVE_MS = 3000                  # 스크립트 로드 후 관찰 시간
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
