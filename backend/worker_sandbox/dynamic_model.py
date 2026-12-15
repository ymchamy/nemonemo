"""학습된 동적 RandomForest(/models/dynamic_rf_form44.pkl)로 피싱 확률을 계산한다.
원본 HTML + 폼 입력 방식으로 추출한 44개 피처로 학습 (임계값 0.832 = Train 교차검증에서 오탐률 1% 기준).
예전 v40 모델(dynamic_rf.pkl)은 DYNAMIC_MODEL_FILE=dynamic_rf.pkl로 되돌릴 수 있지만 추출 방식이 달라 맞지 않는다.

pkl 안에는 {"model", "features", "threshold", ...}가 함께 저장돼 있다 (train_dynamic.py가 만듦).
모델 파일이 없으면 에러 대신 {"status": "model_missing"}을 돌려준다 (프로젝트 규칙).
"""
import os
from pathlib import Path

MODEL_PATH = Path(os.environ.get("MODEL_DIR", "/models")) / os.environ.get("DYNAMIC_MODEL_FILE", "dynamic_rf_form44.pkl")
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
