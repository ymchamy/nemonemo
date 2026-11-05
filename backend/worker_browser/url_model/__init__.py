"""Frozen sklearn pipeline inference, run by the Python 3.13 URL worker."""
import hashlib
import json
import logging
import math
import os
from pathlib import Path
import warnings

from . import url_features

MODEL_DIR = Path(os.environ.get("MODEL_DIR", "/models"))
CONFIG_PATH = MODEL_DIR / "url_model.json"
_bundle = None
logger = logging.getLogger(__name__)


def _load():
    global _bundle
    if _bundle is not None:
        return _bundle
    if not CONFIG_PATH.is_file():
        return None
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    filename = config["filename"]
    if Path(filename).name != filename:
        raise ValueError("Model filename must be a basename")
    model_path = MODEL_DIR / filename
    if not model_path.is_file():
        return None
    if hashlib.sha256(model_path.read_bytes()).hexdigest() != config["model_sha256"]:
        raise ValueError("Model checksum mismatch")
    if hashlib.sha256(Path(url_features.__file__).read_bytes()).hexdigest() != config["extractor_sha256"]:
        raise ValueError("Feature extractor checksum mismatch")
    columns = config["feature_names_in_order"]
    if columns != list(url_features.FEATURE_COLUMNS):
        raise ValueError("Feature schema mismatch")
    threshold = float(config["threshold"])
    if not math.isfinite(threshold) or not 0 <= threshold <= 1:
        raise ValueError("Invalid decision threshold")

    import joblib
    from sklearn.exceptions import InconsistentVersionWarning

    with warnings.catch_warnings():
        warnings.simplefilter("error", InconsistentVersionWarning)
        model = joblib.load(model_path)
    if list(model.feature_names_in_) != columns:
        raise ValueError("Pipeline columns do not match the extractor")
    positive_index = list(model.classes_).index(config["positive_class"])
    _bundle = model, config, positive_index, threshold
    return _bundle


def score_url(url):
    try:
        bundle = _load()
        if bundle is None:
            return {"score": None, "status": "model_missing"}
        model, config, positive_index, threshold = bundle
        import pandas as pd

        features = url_features.extract_features(url)
        frame = pd.DataFrame([features], columns=config["feature_names_in_order"])
        score = float(model.predict_proba(frame)[0][positive_index])
        if not math.isfinite(score) or not 0 <= score <= 1:
            raise ValueError("Invalid phishing probability")
        return {
            "status": "ok",
            "score": score,
            "phishing": score >= threshold,
            "threshold": threshold,
            "model": config["candidate"],
            "model_version": config["run_id"],
            "feature_count": len(config["feature_names_in_order"]),
        }
    except Exception as error:  # An unavailable model is never benign.
        logger.warning("URL model unavailable: %s", type(error).__name__)
        return {"score": None, "status": f"error:{type(error).__name__}"}
