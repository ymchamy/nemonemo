"""Fixed, small HGB candidate set. No validation-dependent candidate generation."""
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.pipeline import Pipeline

from src.features.url_features import FEATURE_COLUMNS


def build_hgb_candidates(config):
    for candidate in config["candidates"]:
        parameters = {k: v for k, v in candidate.items() if k != "name"}
        model = HistGradientBoostingClassifier(
            **parameters, random_state=config["random_state"],
            early_stopping=False, class_weight=None)
        yield candidate["name"], Pipeline([
            ("features", ColumnTransformer([("lexical", "passthrough", list(FEATURE_COLUMNS))],
                                           remainder="drop", verbose_feature_names_out=False)),
            ("scale", "passthrough"), ("model", model),
        ])
