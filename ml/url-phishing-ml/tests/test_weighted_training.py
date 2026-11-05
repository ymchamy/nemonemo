"""Synthetic/spy checks only: never fit or read an actual dataset CSV."""
import contextlib
import copy
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

import numpy as np
import pandas as pd

from src.features.url_features import FEATURE_COLUMNS
from src.models.estimators import build_candidates
from src.models import train, tune


class StopAfterValidation(Exception):
    pass


class ModelSpy:
    def get_params(self, deep=False):
        return {"class_weight": None}


class PipelineSpy:
    def __init__(self):
        self.named_steps = {"model": ModelSpy()}
        self.classes_ = np.array([0, 1])
        self.fit_calls, self.predict_calls = [], []

    def fit(self, x, y, **kwargs):
        self.fit_calls.append((x.copy(), y.copy(), kwargs))
        return self

    def predict_proba(self, x):
        self.predict_calls.append(x.copy())
        positive = np.array([0.1, 0.8, 0.2, 0.9])[:len(x)]
        return np.column_stack((1 - positive, positive))


def fixture(root):
    labels = {"train": [0, 0, 1, 1, 1, 1], "validation": [0, 0, 1, 1]}
    rows = {
        split: [{"url": f"https://{split}-{index}.example/article",
                 **{column: str(index + 1) for column in FEATURE_COLUMNS},
                 "status": "phishing" if label else "legitimate"}
                for index, label in enumerate(values)]
        for split, values in labels.items()
    }
    audit = {"status": "passed", "psl": {}, "splits": {
        split: {"sha256": split + "-hash", "path": str(root / (split + ".csv")),
                "rows": len(values), "labels": {"legitimate": values.count(0), "phishing": values.count(1)}}
        for split, values in labels.items()}}
    weights = [1.5, 1.5, 0.75, 0.75, 0.75, 0.75]
    info = {
        "status": "validated", "strategy": "balanced", "formula": "n_train / (n_classes * class_count)",
        "fit_split": "train", "apply_only_to_train": True, "combine_with_class_weight": False,
        "pipeline_fit_parameter": "model__sample_weight", "label_mapping": {"legitimate": 0, "phishing": 1},
        "train_rows": 6, "train_class_counts": {"legitimate": 2, "phishing": 4},
        "weights_by_status": {"legitimate": 1.5, "phishing": 0.75},
        "weights_by_encoded_label": {"0": 1.5, "1": 0.75},
        "weighted_class_mass": {"legitimate": 3.0, "phishing": 3.0},
        "weighted_mass_total": 6.0, "mean_sample_weight": 1.0,
        "validation_and_test_weighted": False, "resampling_performed": False,
        "files": {name: {"path": str(root / filename), "sha256": checksum}
                  for name, filename, checksum in (("train", "train.csv", "train-hash"),
                      ("train_sample_weights", "train_sample_weights.csv", "weights-hash"),
                      ("class_weights", "class_weights.json", "policy-hash"))},
    }
    return rows, audit, weights, info


class WeightedTrainingTests(unittest.TestCase):
    def test_all_six_candidates_receive_only_final_estimator_weights(self):
        candidates = build_candidates({"random_state": 42, "logistic_max_iter": 1000, "rf_n_jobs": 1})
        self.assertEqual(len(candidates), 6)
        x, y, weights = np.zeros((4, 71)), np.array([0, 1, 1, 1]), [2.0, 2 / 3, 2 / 3, 2 / 3]
        for name, pipeline in candidates:
            with self.subTest(candidate=name):
                pipeline.fit = Mock(return_value=pipeline)
                self.assertIs(train.fit_with_sample_weights(pipeline, x, y, weights), pipeline)
                self.assertEqual(set(pipeline.fit.call_args.kwargs), {"model__sample_weight"})
                np.testing.assert_array_equal(pipeline.fit.call_args.kwargs["model__sample_weight"], weights)

    def test_double_class_weighting_rejected_before_fit(self):
        pipeline = build_candidates({"random_state": 42, "logistic_max_iter": 1000, "rf_n_jobs": 1})[0][1]
        pipeline.named_steps["model"].set_params(class_weight="balanced")
        pipeline.fit = Mock()
        with self.assertRaisesRegex(ValueError, "class_weight=None"):
            train.fit_with_sample_weights(pipeline, np.zeros((2, 71)), [0, 1], [1, 1])
        pipeline.fit.assert_not_called()

    def test_invalid_or_misaligned_weights_rejected_before_fit(self):
        for weights in ([1], [1, 0], [1, -1], [1, np.nan], [1, np.inf], [[1, 1]]):
            with self.subTest(weights=weights):
                pipeline = PipelineSpy()
                with self.assertRaises(ValueError):
                    train.fit_with_sample_weights(pipeline, np.zeros((2, 71)), [0, 1], weights)
                self.assertEqual(pipeline.fit_calls, [])

    def test_training_context_requires_data_and_weight_policy_identity(self):
        _, audit, _, info = fixture(Path("synthetic"))
        metadata = {"data_sha256": {k: v["sha256"] for k, v in audit["splits"].items()},
                    "training_weighting": info, "validation_weighted": False}
        train.assert_training_context_matches(metadata, audit, info)
        changed = copy.deepcopy(metadata)
        changed["data_sha256"]["validation"] = "different"
        with self.assertRaisesRegex(ValueError, "Development data differ"):
            train.assert_training_context_matches(changed, audit, info)
        changed = copy.deepcopy(metadata)
        changed["training_weighting"]["files"]["train_sample_weights"]["sha256"] = "different"
        with self.assertRaisesRegex(ValueError, "weighting policy"):
            train.assert_training_context_matches(changed, audit, info)
        changed = copy.deepcopy(metadata)
        del changed["training_weighting"]
        with self.assertRaisesRegex(ValueError, "policy is missing"):
            train.assert_training_context_matches(changed, audit, info)
        changed = copy.deepcopy(metadata)
        changed["validation_weighted"] = True
        with self.assertRaisesRegex(ValueError, "unweighted"):
            train.assert_training_context_matches(changed, audit, info)

    def test_content_identical_project_move_does_not_change_weight_policy(self):
        _, audit, _, info = fixture(Path("first-location"))
        saved = copy.deepcopy(info)
        for details in saved["files"].values():
            details["path"] = "another-folder/" + Path(details["path"]).name
        metadata = {"data_sha256": {k: v["sha256"] for k, v in audit["splits"].items()},
                    "training_weighting": saved, "validation_weighted": False}
        train.assert_training_context_matches(metadata, audit, info)

    def test_weight_file_change_is_rejected(self):
        _, _, _, info = fixture(Path("synthetic"))
        with patch.object(train, "digest", return_value="changed"):
            with self.assertRaisesRegex(ValueError, "changed during the run"):
                train.verify_weighting_files_unchanged(info)

    def test_train_run_passes_weights_but_evaluates_validation_unweighted(self):
        with tempfile.TemporaryDirectory(prefix="weighted-train-test-", dir=train.ROOT) as temporary:
            root = Path(temporary).resolve()
            self.assertEqual(root.parent, train.ROOT.resolve())
            (root / "configs").mkdir()
            (root / "configs/training.json").write_text(json.dumps({"threshold": 0.5, "random_state": 42,
                "rf_n_jobs": 1, "native_threads": 1, "logistic_max_iter": 1000}), encoding="utf-8")
            (root / "configs/paths.json").write_text(json.dumps({"outputs": {
                "experiments_dir": "reports/experiments", "metrics_dir": "reports/metrics",
                "figures_dir": "reports/figures", "models_dir": "models"}}), encoding="utf-8")
            rows, audit, weights, info = fixture(root)
            pipeline = PipelineSpy()
            with patch.object(train, "ROOT", root), patch.object(train, "audit_training_data", return_value=(rows, audit)), \
                 patch.object(train, "load_training_weights", return_value=(weights, info)) as loader, \
                 patch.object(train, "build_candidates", return_value=[("synthetic_candidate", pipeline)]), \
                 patch.object(train, "validation_metrics", side_effect=StopAfterValidation) as metrics, \
                 contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaises(StopAfterValidation):
                    train.run()
            loader.assert_called_once_with(rows, audit, root=root)
            self.assertEqual(len(pipeline.fit_calls), 1)
            np.testing.assert_array_equal(pipeline.fit_calls[0][2]["model__sample_weight"], weights)
            self.assertEqual(len(pipeline.fit_calls[0][0]), 6)
            self.assertEqual(len(pipeline.predict_calls[0]), 4)
            self.assertEqual(metrics.call_args.kwargs, {})
            self.assertEqual(len(metrics.call_args.args), 3)
            np.testing.assert_array_equal(metrics.call_args.args[0], [0, 0, 1, 1])
            recorded = next((root / "reports/experiments").glob("*/training_weighting.json"))
            self.assertEqual(json.loads(recorded.read_text(encoding="utf-8")), info)

    def test_tuning_passes_weights_only_to_new_fit_and_keeps_thresholds_unweighted(self):
        with tempfile.TemporaryDirectory(prefix="weighted-tune-test-", dir=train.ROOT) as temporary:
            root = Path(temporary).resolve()
            self.assertEqual(root.parent, train.ROOT.resolve())
            (root / "configs").mkdir()
            (root / "configs/hgb_tuning.json").write_text(json.dumps({"baseline_run": "synthetic_baseline",
                "native_threads": 1, "random_state": 42}), encoding="utf-8")
            rows, audit, weights, info = fixture(root)
            baseline_model = root / "models/synthetic_baseline"
            baseline_metrics = root / "reports/metrics/synthetic_baseline"
            baseline_model.mkdir(parents=True); baseline_metrics.mkdir(parents=True)
            (baseline_model / "metadata.json").write_text(json.dumps({
                "model_sha256": "model-hash", "feature_names_in_order": list(FEATURE_COLUMNS),
                "data_sha256": {k: v["sha256"] for k, v in audit["splits"].items()},
                "training_weighting": info, "validation_weighted": False}), encoding="utf-8")
            with (baseline_metrics / "validation_predictions.csv").open("w", newline="", encoding="utf-8") as stream:
                writer = csv.DictWriter(stream, fieldnames=["url", "y_true", "phishing_probability"])
                writer.writeheader()
                for row, label, probability in zip(rows["validation"], [0, 0, 1, 1], [0.1, 0.8, 0.2, 0.9]):
                    writer.writerow({"url": row["url"], "y_true": label, "phishing_probability": probability})
            baseline, candidate = PipelineSpy(), PipelineSpy()
            calls = []
            def measured(*args, **kwargs):
                calls.append((args, kwargs))
                if len(calls) == 2:
                    raise StopAfterValidation()
                return train.validation_metrics(*args, **kwargs)
            with patch.object(tune, "ROOT", root), patch.object(tune, "audit_training_data", return_value=(rows, audit)), \
                 patch.object(tune, "load_training_weights", return_value=(weights, info)) as loader, \
                 patch.object(tune, "digest", return_value="model-hash"), \
                 patch.object(tune.joblib, "load", return_value=baseline), patch.object(tune.joblib, "dump"), \
                 patch.object(tune, "build_hgb_candidates", return_value=[("synthetic_hgb", candidate)]), \
                 patch.object(tune, "validation_metrics", side_effect=measured), \
                 patch.object(tune, "threshold_curve", wraps=tune.threshold_curve) as curve, \
                 contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaises(StopAfterValidation):
                    tune.prepare()
            loader.assert_called_once_with(rows, audit, root=root)
            self.assertEqual(baseline.fit_calls, [])
            self.assertEqual(len(candidate.fit_calls), 1)
            self.assertEqual(set(candidate.fit_calls[0][2]), {"model__sample_weight"})
            np.testing.assert_array_equal(candidate.fit_calls[0][2]["model__sample_weight"], weights)
            self.assertTrue(all(len(args) == 2 and not kwargs for args, kwargs in calls))
            curve.assert_called_once()
            self.assertEqual(len(curve.call_args.args), 2)
            self.assertEqual(curve.call_args.kwargs, {})


if __name__ == "__main__":
    unittest.main()
