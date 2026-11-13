"""피싱 JS용 확장 토큰화 (v2).

v1(js_features.py)은 AST 노드 종류 + 위험 API 50개만 단어로 써서 어휘가 116개뿐이었다.
v2는 코드 구조는 그대로 두고, 피싱을 가르는 '의미' 정보를 단어로 추가한다.

  1) 이름 토큰: 호출한 함수(CALL_), 접근한 속성/메서드(P_), 전역 객체(G_)
     - 변수 이름은 무작위라 넣지 않고, API처럼 의미 있는 이름만 넣는다
  2) 문자열 토큰(STR_): 어디로 보내는지(텔레그램, 디스코드, 외부 수집 서비스, .php 등),
     무엇을 다루는지(이메일, 비밀번호, 카드), 어떻게 숨기는지(base64, 이스케이프, data URI)
  3) 이벤트 토큰(EVT_): addEventListener 등에 쓰인 이벤트 이름 (contextmenu, keydown, submit …)

학습(prepare_dataset.py --features js_features_v2)과 서버(scorer.py)가 이 파일을 같이 써야 한다.
"""
from __future__ import annotations

import re
import esprima
try:  # 서버 패키지 안(js_static/)에서도, 단독 실행에서도 동작
    from .js_features import extract_inline_scripts, is_wsh, MIN_BYTES, MAX_BYTES  # noqa: F401
except ImportError:
    from js_features import extract_inline_scripts, is_wsh, MIN_BYTES, MAX_BYTES  # noqa: F401

TOKEN_CAP = 20_000
FEATURES_VERSION = "js_features_v2"

# ---------- 이름 ----------
NAME_RE = re.compile(r"^[A-Za-z$_][A-Za-z0-9_$]{1,29}$")
OBFUSCATED_RE = re.compile(r"^(_0x[0-9a-f]+|[A-Za-z_$]{1,2}\d+|[A-Za-z0-9]{24,})$", re.I)
GLOBALS = {
    "window", "document", "location", "navigator", "history", "screen", "localStorage",
    "sessionStorage", "console", "JSON", "Math", "Date", "Object", "Array", "String", "Number",
    "Promise", "XMLHttpRequest", "FormData", "URLSearchParams", "URL", "Image", "WebSocket",
    "atob", "btoa", "eval", "Function", "setTimeout", "setInterval", "fetch", "unescape",
    "escape", "decodeURIComponent", "encodeURIComponent", "jQuery", "$", "top", "parent", "self",
    "crypto", "Intl", "Notification", "alert", "confirm", "prompt",
}


def name_ok(n):
    return isinstance(n, str) and NAME_RE.match(n) and not OBFUSCATED_RE.match(n)


# ---------- 문자열 ----------
URL_RE = re.compile(r"^(https?:)?//[^\s\"'<>]+", re.I)
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]{2,}")
BASE64_RE = re.compile(r"^[A-Za-z0-9+/]{40,}={0,2}$")
BOT_TOKEN_RE = re.compile(r"\d{8,10}:[A-Za-z0-9_-]{30,}")
IP_RE = re.compile(r"^(\d{1,3}\.){3}\d{1,3}$")
PHP_RE = re.compile(r"\.php(\?|$|#)", re.I)

STR_RULES = [  # (토큰, 문자열에 이 단어가 있으면)
    ("STR_TELEGRAM", ("api.telegram.org", "t.me/", "sendmessage", "chat_id", "bot_token")),
    ("STR_DISCORD_WEBHOOK", ("discord.com/api/webhooks", "discordapp.com/api/webhooks")),
    ("STR_EXFIL_SVC", ("formspree.io", "getform.io", "emailjs", "submit-form.com", "webhook.site",
                       "ngrok", "pipedream", "workers.dev", "requestbin", "formsubmit.co",
                       "script.google.com/macros", "firebaseio.com", "000webhost", "glitch.me",
                       "herokuapp.com", "netlify.app", "vercel.app", "repl.co", "pages.dev")),
    ("STR_GEOIP", ("ipapi.co", "ipinfo.io", "ip-api.com", "api.ipify.org", "geoplugin",
                   "extreme-ip-lookup", "ipgeolocation", "ipdata.co", "db-ip.com", "geolocation-db")),
    ("STR_BRAND_LOGIN", ("login.microsoftonline", "login.live.com", "outlook.office", "office.com",
                         "paypal.com", "appleid.apple", "icloud.com", "accounts.google",
                         "facebook.com/login", "netflix.com", "amazon.com", "dhl.com", "chase.com",
                         "wellsfargo", "bankofamerica", "docusign", "sharepoint", "onedrive",
                         "adobe.com", "dropbox.com", "wetransfer", "instagram.com", "linkedin.com")),
    ("STR_CRED", ("password", "passwd", "pass_", "pwd", "passcode", "otp", "2fa", "pin code",
                  "ssn", "cvv", "cvc", "card number", "cardnumber", "expiry", "routing", "비밀번호")),
    ("STR_URGENT", ("verify", "suspend", "unlock", "locked", "unusual activity", "confirm your",
                    "update your", "expired", "limited", "security alert", "확인", "인증")),
    ("STR_ANTIBOT", ("headless", "webdriver", "phantom", "selenium", "crawler", "spider", "isbot",
                     "captcha", "turnstile", "cf-chl")),
    ("STR_DATA_URI", ("data:text/html", "data:application", ";base64,")),
    ("STR_HTML_FORM", ("<form", "<input", "type=\"password\"", "type='password'", "type=password")),
    ("STR_HTML_TAG", ("<iframe", "<script", "<meta http-equiv")),
    ("STR_DEVTOOLS", ("devtools", "f12", "ctrl+shift", "inspect")),
]

DOM_EVENTS = {
    "contextmenu", "keydown", "keyup", "keypress", "copy", "cut", "paste", "selectstart",
    "dragstart", "submit", "click", "input", "change", "blur", "focus", "load",
    "DOMContentLoaded", "beforeunload", "unload", "visibilitychange", "resize", "mousemove",
    "popstate", "hashchange", "message",
}


def string_tokens(v: str):
    out = []
    low = v.lower()
    if URL_RE.match(v):
        out.append("STR_URL")
    elif v.startswith("/") and len(v) > 1 and " " not in v:
        out.append("STR_REL_PATH")
    if PHP_RE.search(v):
        out.append("STR_PHP_ENDPOINT")
    if IP_RE.match(v):
        out.append("STR_IP")
    if BOT_TOKEN_RE.search(v):
        out.append("STR_BOT_TOKEN")
    if EMAIL_RE.search(v):
        out.append("STR_EMAIL")
    if len(v) >= 40 and BASE64_RE.match(v):
        out.append("STR_BASE64")
    if "%u" in v or "\\x" in v or "\\u00" in v:
        out.append("STR_ESCAPED")
    if len(v) > 200:
        out.append("STR_LONG")
    for tok, words in STR_RULES:
        if any(w in low for w in words):
            out.append(tok)
    if v in DOM_EVENTS:
        out.append("EVT_" + v)
    return out


def _parse(code, visit):
    try:
        esprima.parseScript(code, {"tolerant": True}, visit)
    except Exception:
        esprima.parseModule(code, {"tolerant": True}, visit)


def to_tokens(code: str):
    """코드 → 토큰 리스트. 파싱 실패/크기 범위 밖이면 None."""
    if not code or not (MIN_BYTES <= len(code.encode("utf-8", "ignore")) <= MAX_BYTES):
        return None
    toks = []

    def add(t):
        if len(toks) < TOKEN_CAP:
            toks.append(t)

    def visit(node, meta):
        if len(toks) >= TOKEN_CAP:
            return
        t = node.type
        add(t)
        if t == "CallExpression" or t == "NewExpression":
            c = node.callee
            if c is not None and c.type == "Identifier" and name_ok(c.name):
                add("CALL_" + c.name)
        elif t == "MemberExpression":
            o, p = node.object, node.property
            if o is not None and o.type == "Identifier" and o.name in GLOBALS:
                add("G_" + o.name)
            if p is not None:
                if not node.computed and p.type == "Identifier" and name_ok(p.name):
                    add("P_" + p.name)
                elif node.computed and p.type == "Literal" and isinstance(p.value, str) and name_ok(p.value):
                    add("P_" + p.value)          # obj["submit"] 같은 우회 접근도 잡기
        elif t == "Identifier":
            if node.name in GLOBALS:
                add("G_" + node.name)
        elif t == "Literal":
            v = node.value
            if isinstance(v, str):
                for s in string_tokens(v):
                    add(s)
            if getattr(node, "regex", None):
                pat = str(node.regex.pattern) if hasattr(node.regex, "pattern") else str(node.regex)
                if "@" in pat:
                    add("REGEX_EMAIL")
        elif t == "TemplateElement":
            v = getattr(node.value, "cooked", None) or getattr(node.value, "raw", None)
            if isinstance(v, str):
                for s in string_tokens(v):
                    add(s)

    try:
        _parse(code, visit)
    except Exception:
        return None
    return toks if toks else None


def to_line(tokens, label=None):
    body = " ".join(tokens)
    return f"__label__{label} {body}" if label else body
