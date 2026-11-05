import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

import numpy as np
from threadpoolctl import threadpool_limits

BACKEND = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BACKEND / "worker_browser"))
import url_model


class FrozenUrlModelTests(unittest.TestCase):
    def setUp(self):
        self.model_path = BACKEND / "models/url_model.pkl"
        for name, value in (("MODEL_PATH", self.model_path), ("_model", None)):
            mock = patch.object(url_model, name, value)
            mock.start()
            self.addCleanup(mock.stop)

    def test_frozen_model_and_all_delivery_examples(self):
        fixtures = Path(__file__).parent / "fixtures"
        manifest = json.loads((fixtures / "frozen_model.json").read_text(encoding="utf-8"))
        cases = json.loads((fixtures / "smoke_cases.json").read_text(encoding="utf-8"))
        self.assertEqual(hashlib.sha256(self.model_path.read_bytes()).hexdigest(), manifest["model_sha256"])
        # Git may convert CRLF/LF across Windows and Linux; source content must remain identical.
        feature_source = Path(url_model.url_features.__file__).read_bytes().replace(b"\r\n", b"\n")
        self.assertEqual(hashlib.sha256(feature_source).hexdigest(), manifest["feature_source_lf_sha256"])
        with threadpool_limits(limits=1):
            for case in cases:
                with self.subTest(case=case["name"]):
                    result = url_model.score_url(case["url"])
                    self.assertEqual({key: result[key] for key in case["expected"]}, case["expected"])
                    self.assertEqual(result["threshold"], 0.5)
                    self.assertEqual(result["model_version"], manifest["run_id"])
                    self.assertEqual(result["model_sha256"], manifest["model_sha256"])

    def test_different_model_file_is_rejected_before_loading(self):
        with tempfile.TemporaryDirectory() as temporary:
            wrong_model = Path(temporary) / "url_model.pkl"
            wrong_model.write_bytes(b"old or corrupted model")
            with patch.object(url_model, "MODEL_PATH", wrong_model):
                self.assertEqual(url_model.score_url("https://example.com/"), {"score": None, "status": "error:ValueError"})

    def test_missing_model_never_means_benign(self):
        with tempfile.TemporaryDirectory() as temporary:
            with patch.object(url_model, "MODEL_PATH", Path(temporary) / "missing.pkl"):
                self.assertEqual(url_model.score_url("https://example.com/"), {"score": None, "status": "model_missing"})

    def test_threshold_uses_unrounded_probability(self):
        model = Mock(classes_=np.array([0, 1]))
        for score, expected in ((0.499999, False), (0.5, True), (0.500001, True)):
            with self.subTest(score=score), patch.object(url_model, "_load", return_value=model):
                model.predict_proba.return_value = np.array([[1 - score, score]])
                result = url_model.score_url("https://example.com/")
                self.assertIs(result["phishing"], expected)

    def test_invalid_probability_is_unavailable(self):
        model = Mock(classes_=np.array([0, 1]))
        for score in (float("nan"), float("inf"), -0.1, 1.1):
            with self.subTest(score=score), patch.object(url_model, "_load", return_value=model):
                model.predict_proba.return_value = np.array([[0, score]])
                self.assertEqual(url_model.score_url("https://example.com/"), {"score": None, "status": "error:ValueError"})


if __name__ == "__main__":
    unittest.main()
