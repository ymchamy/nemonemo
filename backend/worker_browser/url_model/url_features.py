"""URL 특징 추출기 (자리 표시).

TODO: 학습 때 사용한 특징 추출 코드로 이 파일을 통째로 교체할 것.
      학습과 서버가 '같은 코드, 같은 특징 순서'를 써야 점수가 맞는다.
"""
from urllib.parse import urlparse


def extract(url):
    p = urlparse(url)
    host = p.hostname or ""
    return [
        len(url),
        len(host),
        url.count("."),
        url.count("-"),
        url.count("@"),
        sum(c.isdigit() for c in url) / max(len(url), 1),
    ]
