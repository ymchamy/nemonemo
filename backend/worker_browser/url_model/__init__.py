"""URL 문자열 모델 추론.

/models/url_model.pkl 이 없으면 점수 없이 model_missing 을 반환한다.
pkl 형식: joblib으로 저장한 sklearn 모델 (predict_proba 지원),
          또는 {"model": ..., "threshold": 0.5} 딕셔너리.
"""
import os
from pathlib import Path

from .url_features import extract

MODEL_PATH = Path(os.environ.get("MODEL_DIR", "/models")) / "url_model.pkl"
_bundle = None


def _load():
    global _bundle
    if _bundle is None and MODEL_PATH.exists():
        import joblib
        obj = joblib.load(MODEL_PATH)
        _bundle = obj if isinstance(obj, dict) else {"model": obj, "threshold": 0.5}
    return _bundle


def score_url(url):
    bundle = _load()
    if bundle is None:
        return {"score": None, "status": "model_missing"}
    try:
        x = [extract(url)]
        score = float(bundle["model"].predict_proba(x)[0][1])
        return {"score": round(score, 4), "phishing": score >= bundle["threshold"], "status": "ok"}
    except Exception as e:  # noqa: BLE001
        return {"score": None, "status": f"error:{type(e).__name__}"}
