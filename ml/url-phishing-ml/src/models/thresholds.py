"""Exact empirical FPR-constrained threshold selection; ties stay together."""
from decimal import Decimal, ROUND_FLOOR

import numpy as np
import pandas as pd


def threshold_curve(y_true, probability):
    y, p = np.asarray(y_true), np.asarray(probability, dtype=float)
    if y.ndim != 1 or p.shape != y.shape or set(np.unique(y)) != {0, 1}:
        raise ValueError("Need aligned one-dimensional scores and both binary classes")
    if not np.isfinite(p).all() or ((p < 0) | (p > 1)).any():
        raise ValueError("Probabilities must be finite and within [0, 1]")
    order = np.argsort(-p, kind="stable")
    scores, labels = p[order], y[order]
    ends = np.r_[np.flatnonzero(scores[:-1] != scores[1:]), len(scores) - 1]
    tp = np.r_[0, np.cumsum(labels == 1)[ends]]
    fp = np.r_[0, np.cumsum(labels == 0)[ends]]
    positives, negatives = int(sum(y == 1)), int(sum(y == 0))
    # The first finite threshold represents rejecting every observed score.
    thresholds = np.r_[np.nextafter(scores[0], np.inf), scores[ends]]
    precision = np.divide(tp, tp + fp, out=np.zeros_like(tp, dtype=float), where=(tp + fp) > 0)
    return pd.DataFrame({
        "threshold": thresholds, "tn": negatives - fp, "fp": fp,
        "fn": positives - tp, "tp": tp, "fpr": fp / negatives,
        "recall": tp / positives, "precision": precision,
        "f1": 2 * tp / (positives + tp + fp),
        "accuracy": (tp + negatives - fp) / len(y),
    })


def select_threshold(curve, max_fpr):
    cap = Decimal(str(max_fpr))
    if not cap.is_finite() or not Decimal(0) <= cap <= Decimal(1):
        raise ValueError("max_fpr must be between 0 and 1")
    negatives = int(curve.iloc[0]["tn"] + curve.iloc[0]["fp"])
    budget = int((cap * negatives).to_integral_value(rounding=ROUND_FLOOR))
    feasible = curve.loc[curve.fp <= budget]
    # First maximize TP/recall, then minimize FP, then choose the highest threshold.
    best = feasible.sort_values(["tp", "fp", "threshold"], ascending=[False, True, False]).iloc[0]
    result = {k: int(best[k]) if k in ("tn", "fp", "fn", "tp") else float(best[k]) for k in curve.columns}
    return {**result, "max_fpr": float(cap), "allowed_fp": budget}
