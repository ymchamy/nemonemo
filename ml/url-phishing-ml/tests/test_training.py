"""Development-only regression tests; never open held-out CSV files."""
from pathlib import Path
import unittest
from unittest.mock import patch

import numpy as np
import pandas as pd

from src.data.training_data import ROOT, audit_training_data
from src.features.url_features import FEATURE_COLUMNS
from src.models.estimators import build_candidates
from src.models.train import selection_key, validation_metrics


class TrainingTests(unittest.TestCase):
    def test_threshold_positive_class_and_confusion_order(self):
        metrics, predicted = validation_metrics(np.array([0, 0, 1, 1]), np.array([0.1, 0.5, 0.4, 0.9]))
        np.testing.assert_array_equal(predicted, [0, 1, 0, 1])
        self.assertEqual([metrics[k] for k in ("tn", "fp", "fn", "tp")], [1, 1, 1, 1])
        self.assertEqual(metrics["f1"], 0.5)
        self.assertEqual(metrics["roc_auc"], 0.75)
        self.assertAlmostEqual(metrics["average_precision"], 5 / 6)

    def test_ties_use_recall_then_ap(self):
        candidates = [dict(f1=0.8, recall=0.7, average_precision=0.99),
                      dict(f1=0.8, recall=0.9, average_precision=0.85),
                      dict(f1=0.8, recall=0.9, average_precision=0.95)]
        self.assertIs(max(candidates, key=selection_key), candidates[2])

    def test_pipeline_feature_contract_and_train_only_scaling(self):
        # Synthetic unit-test settings; independent of active experiment config.
        settings = {"random_state": 42, "logistic_max_iter": 1000, "rf_n_jobs": 1}
        candidates = build_candidates(settings)
        self.assertEqual(len(candidates), 6)
        pipeline = candidates[0][1]
        rng = np.random.default_rng(42)
        frame = pd.DataFrame(rng.normal(size=(30, 71)), columns=FEATURE_COLUMNS)
        frame["url"] = "https://not-a-model-feature.example/"
        frame["status"] = "not-a-model-feature"
        pipeline.fit(frame, np.arange(30) % 2)
        np.testing.assert_allclose(pipeline.named_steps["scale"].mean_, frame[list(FEATURE_COLUMNS)].mean())
        before = pipeline.named_steps["scale"].mean_.copy()
        expected = pipeline.predict_proba(frame)
        modified = frame[frame.columns[::-1]].copy()
        modified["url"] = "changed"
        modified["status"] = "changed"
        np.testing.assert_array_equal(expected, pipeline.predict_proba(modified))
        pipeline.predict_proba(frame.assign(**{FEATURE_COLUMNS[0]: 10000}))
        np.testing.assert_array_equal(before, pipeline.named_steps["scale"].mean_)
        with self.assertRaises(ValueError):
            pipeline.predict_proba(frame.drop(columns=FEATURE_COLUMNS[0]))

    def test_audit_opens_only_train_and_validation_csv(self):
        opened = set()
        original_open = Path.open

        def guarded_open(path, *args, **kwargs):
            if path.suffix.lower() == ".csv":
                self.assertIn(path.name, {"train.csv", "validation.csv"})
                opened.add(path.name)
            return original_open(path, *args, **kwargs)

        with patch.object(Path, "open", guarded_open):
            _, report = audit_training_data()
        self.assertEqual(opened, {"train.csv", "validation.csv"})
        self.assertEqual(report["status"], "passed")


if __name__ == "__main__":
    unittest.main()
