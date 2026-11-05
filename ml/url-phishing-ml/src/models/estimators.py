"""The six fixed candidates; all feature selection/preprocessing is persisted."""
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from src.features.url_features import FEATURE_COLUMNS


def build_candidates(settings):
    seed = settings["random_state"]
    models = []
    for c in (0.1, 1.0):
        models.append((f"logistic_c{c}", LogisticRegression(
            C=c, solver="lbfgs", max_iter=settings["logistic_max_iter"],
            tol=1e-4, class_weight=None, random_state=seed)))
    for depth in (20, None):
        models.append((f"random_forest_depth{depth}", RandomForestClassifier(
            n_estimators=200, max_depth=depth, n_jobs=settings["rf_n_jobs"],
            class_weight=None, random_state=seed)))
    for leaves in (15, 31):
        models.append((f"hist_gradient_boosting_leaves{leaves}", HistGradientBoostingClassifier(
            max_iter=200, max_leaf_nodes=leaves, early_stopping=False, random_state=seed)))
    result = []
    for name, model in models:
        selector = ColumnTransformer([("lexical", "passthrough", list(FEATURE_COLUMNS))],
                                     remainder="drop", verbose_feature_names_out=False)
        scaler = StandardScaler() if isinstance(model, LogisticRegression) else "passthrough"
        pipeline = Pipeline([("features", selector), ("scale", scaler), ("model", model)])
        result.append((name, pipeline))
    return result
