"""Run in worker-url with /models mounted; verifies the actual frozen artifact."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "worker_browser"))
import url_model


class UrlModelTests(unittest.TestCase):
    def setUp(self):
        url_model._bundle = None

    def test_real_pipeline_matches_training_runtime_golden_predictions(self):
        samples = json.loads((Path(__file__).parent / "fixtures" / "url_model_predictions.json").read_text(encoding="utf-8"))
        for sample in samples:
            with self.subTest(url=sample["url"]):
                result = url_model.score_url(sample["url"])
                self.assertEqual(result["status"], "ok")
                self.assertAlmostEqual(result["score"], sample["score"], places=12)
                self.assertEqual(result["phishing"], sample["score"] >= 0.8)
                self.assertEqual(result["threshold"], 0.8)
                self.assertEqual(result["feature_count"], 71)

    def test_missing_config_is_not_benign(self):
        with patch.object(url_model, "CONFIG_PATH", Path("/not-present/url_model.json")):
            self.assertEqual(url_model.score_url("https://example.com"), {"score": None, "status": "model_missing"})

    def test_corrupt_config_and_wrong_schema_fail_closed(self):
        original = json.loads(url_model.CONFIG_PATH.read_text(encoding="utf-8"))
        for change in ({"model_sha256": "wrong"}, {"extractor_sha256": "wrong"},
                       {"feature_names_in_order": list(reversed(original["feature_names_in_order"]))},
                       {"threshold": float("nan")}, {"threshold": 2}):
            with self.subTest(change=change), tempfile.TemporaryDirectory() as temp:
                path = Path(temp) / "config.json"
                path.write_text(json.dumps({**original, **change}), encoding="utf-8")
                with patch.object(url_model, "CONFIG_PATH", path), self.assertLogs(url_model.logger, level="WARNING"):
                    result = url_model.score_url("https://example.com")
                self.assertEqual(result["score"], None)
                self.assertEqual(result["status"], "error:ValueError")
                self.assertNotIn("phishing", result)

    def test_non_finite_prediction_is_not_benign(self):
        from unittest.mock import Mock
        config = {"feature_names_in_order": list(url_model.url_features.FEATURE_COLUMNS)}
        for value in (float("nan"), float("inf"), -0.1, 1.1):
            model = Mock()
            model.predict_proba.return_value = [[0, value]]
            with patch.object(url_model, "_load", return_value=(model, config, 1, 0.8)), \
                    self.assertLogs(url_model.logger, level="WARNING"):
                self.assertEqual(url_model.score_url("https://example.com")["status"], "error:ValueError")
