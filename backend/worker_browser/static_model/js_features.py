"""Esprima AST -> fastText 토큰 변환 (학습/추론 공통 모듈).

학습(prepare_dataset.py)과 서버 추론(scorer.py)이 반드시 이 파일 하나만 쓰게 해야
학습 입력과 실제 입력의 전처리가 어긋나지 않는다.
"""
from __future__ import annotations

import re
import esprima

MAX_BYTES = 1_000_000      # 이보다 큰 파일은 분석 생략 (Python esprima는 1MB ≈ 2초)
MIN_BYTES = 100            # 너무 짧은 파일은 정보가 없음
TOKEN_CAP = 20_000         # 거대한 번들은 앞부분만 사용
LONG_STR = 200             # 이 길이를 넘는 문자열 리터럴은 STR_LONG 토큰 추가

# 노드 타입만으로는 놓치는 결정적 단서: 식별자/속성명/문자열에 등장하면 API_<이름> 토큰 추가
RISKY = {
    "eval", "Function", "unescape", "escape", "atob", "btoa", "fromCharCode",
    "charCodeAt", "charAt", "decodeURIComponent", "encodeURIComponent",
    "write", "writeln", "innerHTML", "outerHTML", "insertAdjacentHTML",
    "createElement", "appendChild", "setAttribute", "iframe", "script", "src",
    "setTimeout", "setInterval", "location", "href", "replace", "assign",
    "navigator", "userAgent", "cookie", "localStorage", "XMLHttpRequest", "fetch",
    "sendBeacon", "postMessage", "split", "reverse", "join", "parseInt",
    "String", "substr", "substring", "ActiveXObject", "WebSocket", "Image",
    "onload", "submit", "password", "form",
}

# 브라우저가 아니라 Windows Script Host에서 도는 드로퍼 표식 (악성 쪽 필터링 전용)
# ActiveXObject 단독은 옛날 정상 XHR 코드에도 있으므로 넣지 않음
WSH_RE = re.compile(
    r"WScript|Scripting\.FileSystemObject|ADODB\.Stream|Shell\.Application|"
    r"@cc_on|CreateObject|%TEMP%|\.ExpandEnvironmentStrings",
    re.I,
)

_SCRIPT_RE = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
_TYPE_RE = re.compile(r"""type\s*=\s*["']?([^"'\s>]+)""", re.I)
_JS_TYPES = {"", "text/javascript", "application/javascript", "module",
             "text/ecmascript", "application/ecmascript", "text/jscript"}


def is_wsh(code: str) -> bool:
    return bool(WSH_RE.search(code))


def extract_inline_scripts(html: str) -> list[str]:
    """HTML에서 JS 인라인 스크립트만 꺼낸다 (JSON-LD, 템플릿 등 제외)."""
    out = []
    for attrs, body in _SCRIPT_RE.findall(html):
        m = _TYPE_RE.search(attrs)
        if (m.group(1).lower() if m else "") not in _JS_TYPES:
            continue
        body = body.strip()
        if body.startswith("<!--"):
            body = body[4:]
        if body.endswith("-->"):
            body = body[:-3]
        if body.strip():
            out.append(body)
    return out


def _parse(code, visit):
    try:
        esprima.parseScript(code, {"tolerant": True}, visit)
    except Exception:
        esprima.parseModule(code, {"tolerant": True}, visit)  # import/export 문법 대비


def to_tokens(code: str):
    """코드 → 토큰 리스트. 파싱 실패/크기 범위 밖이면 None."""
    if not code or not (MIN_BYTES <= len(code.encode("utf-8", "ignore")) <= MAX_BYTES):
        return None
    toks = []

    def visit(node, meta):
        if len(toks) >= TOKEN_CAP:
            return
        t = node.type
        toks.append(t)
        if t == "Identifier":
            if node.name in RISKY:
                toks.append("API_" + node.name)
        elif t == "Literal" and isinstance(node.value, str):
            v = node.value
            if v in RISKY:
                toks.append("API_" + v)
            if len(v) > LONG_STR:
                toks.append("STR_LONG")
            if "<iframe" in v.lower() or "<script" in v.lower():
                toks.append("STR_HTML_TAG")
            if "%u" in v or "\\x" in v:
                toks.append("STR_ESCAPED")

    try:
        _parse(code, visit)
    except Exception:
        return None
    return toks if toks else None


def to_line(tokens: list[str], label: str | None = None) -> str:
    """fastText 입력 한 줄. label은 'bad' / 'good' / None(추론)."""
    body = " ".join(tokens)
    return f"__label__{label} {body}" if label else body
