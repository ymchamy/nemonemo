"""학습된 동적 RandomForest(/models/dynamic_rf.pkl)로 피싱 확률을 계산한다.

pkl 안에는 {"model", "features", "threshold", ...}가 함께 저장돼 있다 (train_dynamic.py가 만듦).
모델 파일이 없으면 에러 대신 {"status": "model_missing"}을 돌려준다 (프로젝트 규칙).
"""
import os
from pathlib import Path

MODEL_PATH = Path(os.environ.get("MODEL_DIR", "/models")) / "dynamic_rf.pkl"
_bundle = None


def _load():
    global _bundle
    if _bundle is None and MODEL_PATH.is_file():
        import joblib
        _bundle = joblib.load(MODEL_PATH)
    return _bundle


def score(features):
    bundle = _load()
    if bundle is None:
        return {"status": "model_missing"}
    import pandas as pd

    cols = bundle["features"]                       # 학습 때 순서 그대로
    X = pd.DataFrame([[features.get(c, 0) for c in cols]], columns=cols)
    proba = float(bundle["model"].predict_proba(X)[0, 1])
    threshold = float(bundle["threshold"])
    return {
        "status": "ok",
        "score": round(proba, 4),
        "threshold": round(threshold, 4),
        "phishing": proba >= threshold,
    }
