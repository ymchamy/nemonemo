"""외부 스크립트 주소가 자주 쓰는 라이브러리면 이미지에 넣어 둔 파일로 대신 준다 (강화 모드).

sandbox는 실행 중 인터넷이 없으므로 라이브러리는 Dockerfile 빌드 단계에서 /opt/jslibs에 받아 둔다.
플러그인(jquery.validate.js 등)은 코어로 바꾸면 $가 덮어써지므로 이름이 코어인 것만 맞춘다.
"""
import re
from functools import lru_cache
from pathlib import Path

from features import JSLIB_DIR

JQ_CORE = re.compile(r"^jquery(?:[.-]?v?\d+(?:\.\d+)*)?(?:\.slim)?(?:\.min)?\.js$")
BS_CORE = re.compile(r"^bootstrap(?:\.bundle)?(?:\.min)?\.js$")
MAJOR = re.compile(r"(?:jquery|bootstrap|migrate)[/@-]v?(\d+)\.|/(\d+)\.\d+(?:\.\d+)?/")


def _major(u):
    m = MAJOR.search(u)
    return (m.group(1) or m.group(2)) if m else None


def lib_name(url):
    u = url.lower().split("#", 1)[0].split("?", 1)[0]
    name = u.rsplit("/", 1)[-1]
    if "jquery" in u and ("jquery-ui" in u or "jquery.ui" in u or "/ui/" in u) and name.endswith(".js"):
        return "jquery-ui-1.13.2.min.js"
    if "jquery" in u and "migrate" in name:
        return "jquery-migrate-1.4.1.min.js" if _major(u) == "1" else "jquery-migrate-3.4.1.min.js"
    if JQ_CORE.match(name):
        v = _major(u) or (re.search(r"(\d)", name) or [None, None])[1]
        return {"1": "jquery-1.12.4.min.js", "2": "jquery-2.2.4.min.js"}.get(v, "jquery-3.7.1.min.js")
    if BS_CORE.match(name):
        v = _major(u)
        return {"3": "bootstrap-3.4.1.min.js", "4": "bootstrap-4.6.2.bundle.min.js"}.get(
            v, "bootstrap-5.3.3.bundle.min.js")
    return None


@lru_cache(maxsize=16)
def _read(name):
    p = Path(JSLIB_DIR) / name
    return p.read_bytes() if p.is_file() else None


def resolve(url):
    """→ (파일명, bytes) 또는 None"""
    name = lib_name(url)
    if not name:
        return None
    body = _read(name)
    return (name, body) if body else None
