"""JS 정적 모델 추론 (실행 없이 코드만 분석).

필요 파일
- /models/js_static.bin   : fastText 모델
- /models/js_static.json  : {"positive_label": "__label__malicious", "threshold": 0.5}
- static_model/js_features.py 의 to_tokens(code) : 학습 때와 같은 AST 토큰화

모델 파일이 없으면 수집 개수만 반환한다.
"""
import json
import os
from pathlib import Path

MODEL_DIR = Path(os.environ.get("MODEL_DIR", "/models"))
BIN = MODEL_DIR / "js_static.bin"
CFG = MODEL_DIR / "js_static.json"
_model, _cfg = None, None


def _load():
    global _model, _cfg
    if _model is None and BIN.exists():
        import fasttext
        _model = fasttext.load_model(str(BIN))
        _cfg = json.loads(CFG.read_text()) if CFG.exists() else {}
    return _model


def score_js_dir(js_dir):
    files = sorted(Path(js_dir).glob("*.js"))
    if _load() is None:
        return {"status": "model_missing", "files": len(files)}

    from .js_features import to_tokens

    pos = _cfg.get("positive_label", "__label__malicious")
    scores, failed = [], 0
    for f in files:
        try:
            tokens = to_tokens(f.read_text(errors="ignore"))
            labels, probs = _model.predict(tokens, k=-1)
            prob = dict(zip(labels, probs)).get(pos, 0.0)
            scores.append({"sha256": f.stem, "score": round(float(prob), 4)})
        except Exception:  # noqa: BLE001  (파싱 실패 등)
            failed += 1

    if not scores:
        return {"status": "no_scorable_js", "files": len(files), "failed": failed}

    vals = [s["score"] for s in scores]
    top = sorted(scores, key=lambda s: s["score"], reverse=True)[:5]
    return {
        "status": "ok",
        "score_max": max(vals),
        "score_mean": round(sum(vals) / len(vals), 4),
        "files": len(files),
        "failed": failed,
        "top_scripts": top,
    }
