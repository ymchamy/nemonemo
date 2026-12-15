"""원본 HTML을 분석용 페이지로 바꾼다 (원본 DOM 위에서 JS를 실행하기 위해).

- 원본의 <script>는 모두 지우고, 분석할 JS를 </body> 앞에 <script src>로 순서대로 넣는다.
  (원본 스크립트 내용은 JS 파일 목록으로 따로 들어오므로 두 번 실행되지 않게)
- HTML 자체가 일으키는 요청은 JS 행동이 아니므로 막는다:
  iframe·object·embed·link·base 삭제, src·srcset·poster 등은 data-nm-* 로 이름만 바꿈,
  CSS url()·@import 무력화, meta refresh 삭제.
- 폼 action은 내부 제출 주소로 바꾼다. 폼이 JS 없이 그대로 제출되면 내부로 가므로
  credential_exfil_count는 JS가 값을 가로채 보낸 경우만 센다.
"""
import re
from html import escape
from html.parser import HTMLParser

DROP_WITH_CONTENT = {"script", "iframe", "frame", "frameset", "object", "embed", "noscript"}
DROP_TAG = {"link", "base", "applet"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param",
        "source", "track", "wbr"}
NEUTRALIZE_ATTRS = {"src", "srcset", "poster", "background", "data", "lowsrc", "dynsrc",
                    "imagesrcset", "ping"}
CSS_URL = re.compile(r"url\s*\(|@import", re.I)


def _css(text):
    return CSS_URL.sub("nm-blocked(", text)


class _Sanitizer(HTMLParser):
    def __init__(self, submit_path):
        super().__init__(convert_charrefs=False)
        self.submit_path = submit_path
        self.out = []
        self.skip = []          # 지우는 중인 태그 스택
        self.in_style = False

    def _attrs(self, tag, attrs):
        parts = []
        for k, v in attrs:
            k = k.lower()
            if k in NEUTRALIZE_ATTRS:
                k = f"data-nm-{k}"
            elif k in ("action", "formaction"):
                v = self.submit_path
            elif k == "style" and v:
                v = _css(v)
            elif k == "href" and tag in ("image", "use"):      # SVG 외부 참조
                k = "data-nm-href"
            parts.append(k if v is None else f'{k}="{escape(v, quote=True)}"')
        if tag == "form" and not any(k.lower() == "action" for k, _ in attrs):
            parts.append(f'action="{self.submit_path}"')
        return (" " + " ".join(parts)) if parts else ""

    def handle_starttag(self, tag, attrs):
        if self.skip:
            if tag == self.skip[-1] and tag not in VOID:
                self.skip.append(tag)
            return
        if tag in DROP_WITH_CONTENT:
            if tag not in VOID:
                self.skip.append(tag)
            return
        if tag in DROP_TAG:
            return
        if tag == "meta":
            d = {k.lower(): (v or "") for k, v in attrs}
            if d.get("http-equiv", "").lower() in ("refresh", "content-security-policy") or "charset" in d:
                return
        if tag == "style":
            self.in_style = True
        self.out.append(f"<{tag}{self._attrs(tag, attrs)}>")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if self.skip and self.skip[-1] == tag and tag in DROP_WITH_CONTENT:
            self.skip.pop()

    def handle_endtag(self, tag):
        if self.skip:
            if tag == self.skip[-1]:
                self.skip.pop()
            return
        if tag in DROP_WITH_CONTENT or tag in DROP_TAG or tag in VOID:
            return
        if tag == "style":
            self.in_style = False
        if tag in ("body", "html"):
            return              # 스크립트를 마지막에 붙이기 위해 직접 닫는다
        self.out.append(f"</{tag}>")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(_css(data) if self.in_style else data)

    def handle_entityref(self, name):
        if not self.skip:
            self.out.append(f"&{name};")

    def handle_charref(self, name):
        if not self.skip:
            self.out.append(f"&#{name};")

    def handle_decl(self, decl):
        pass                    # doctype은 직접 넣는다


def build_html_template(html_text, script_urls, submit_path):
    p = _Sanitizer(submit_path)
    try:
        p.feed(html_text)
        p.close()
    except Exception:  # noqa: BLE001  (깨진 HTML이어도 지금까지 만든 부분은 쓴다)
        pass
    tags = "\n".join(f'<script src="{u}"></script>' for u in script_urls)
    body = "".join(p.out)
    return ('<!doctype html><meta charset="utf-8">' + body + "\n" + tags + "\n</body></html>"
            ).encode("utf-8")
