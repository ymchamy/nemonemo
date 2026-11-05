"""URL-only inference for the frozen HGB31 pipeline (threshold 0.5)."""
import hashlib
import math
import os
from pathlib import Path
import warnings

from .url_features import FEATURE_COLUMNS, extract_features

MODEL_PATH = Path(os.environ.get("MODEL_DIR", "/models")) / "url_model.pkl"
THRESHOLD = 0.5
MODEL_NAME = "hist_gradient_boosting_leaves31"
MODEL_VERSION = "20261105T080332_635688Z_4a9f7672"
MODEL_SHA256 = "a6d4225429b1d81a9af949ce673f1005f2a21eae4631fafe9888419b5101a91c"
_model = None


def _load():
    global _model
    if _model is None and MODEL_PATH.exists():
        if hashlib.sha256(MODEL_PATH.read_bytes()).hexdigest() != MODEL_SHA256:
            raise ValueError("Unexpected URL model file")
        import joblib
        from sklearn.exceptions import InconsistentVersionWarning

        with warnings.catch_warnings():
            warnings.simplefilter("error", InconsistentVersionWarning)
            model = joblib.load(MODEL_PATH)
        if list(model.feature_names_in_) != list(FEATURE_COLUMNS):
            raise ValueError("Unexpected URL feature schema")
        if list(model.classes_) != [0, 1]:
            raise ValueError("Unexpected URL model classes")
        _model = model
    return _model


def score_url(url):
    try:
        model = _load()
        if model is None:
            return {"score": None, "status": "model_missing"}
        import pandas as pd
        features = extract_features(url)
        frame = pd.DataFrame([features], columns=list(FEATURE_COLUMNS), dtype="float64")
        positive_index = list(model.classes_).index(1)
        score = float(model.predict_proba(frame)[0, positive_index])
        if not math.isfinite(score) or not 0 <= score <= 1:
            raise ValueError("Invalid phishing probability")
        return {
            "score": round(score, 4),
            "phishing": score >= THRESHOLD,
            "status": "ok",
            "threshold": THRESHOLD,
            "model": MODEL_NAME,
            "model_version": MODEL_VERSION,
            "model_sha256": MODEL_SHA256,
        }
    except Exception as exc:  # Match the worker's existing error response contract.
        return {"score": None, "status": f"error:{type(exc).__name__}"}
