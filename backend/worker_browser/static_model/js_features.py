"""JS → AST 토큰열 (자리 표시).

TODO: 기존 정적 모델 학습에 쓴 js_features.py 의 토큰화 함수로 교체할 것.
      반환값은 fastText에 넣을 공백 구분 문자열 한 줄.
"""
import esprima


def to_tokens(code):
    tree = esprima.parseScript(code, tolerant=True)
    out = []

    def walk(node):
        if isinstance(node, list):
            for n in node:
                walk(n)
            return
        if not hasattr(node, "type"):
            return
        out.append(node.type)
        for v in node.__dict__.values():
            if isinstance(v, (list,)) or hasattr(v, "type"):
                walk(v)

    walk(tree)
    return " ".join(out)
