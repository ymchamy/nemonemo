import importlib.util
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, patch


class UrlWorkerTests(unittest.TestCase):
    def setUp(self):
        self.guard = Mock(return_value=True)
        self.score = Mock(return_value={"status": "ok", "score": 0.5587, "phishing": True, "threshold": 0.5})
        self.collect = Mock(side_effect=AssertionError("URL-only scan must not open pages"))
        self.cleanup = Mock(side_effect=AssertionError("URL-only scan must not touch collected files"))
        app = types.SimpleNamespace(task=lambda **kwargs: lambda fn: fn)
        modules = {
            "common": types.ModuleType("common"),
            "common.celery_app": types.SimpleNamespace(app=app),
            "common.netguard": types.SimpleNamespace(url_is_public=self.guard),
            "collect": types.SimpleNamespace(collect=self.collect, cleanup_old=self.cleanup),
            "static_model": types.SimpleNamespace(score_js_dir=Mock()),
            "url_model": types.SimpleNamespace(score_url=self.score),
        }
        spec = importlib.util.spec_from_file_location("url_worker_under_test", Path(__file__).parents[1] / "worker_browser/tasks.py")
        self.worker = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, modules):
            spec.loader.exec_module(self.worker)

    def test_lexical_task_returns_model_without_collecting_pages(self):
        result = self.worker.url_scan(types.SimpleNamespace(request=types.SimpleNamespace(id="task")), "https://example.com/")
        self.assertEqual(result["url_model"], self.score.return_value)
        self.assertEqual(result["scan_id"], "task")
        self.score.assert_called_once_with("https://example.com/")
        self.collect.assert_not_called()
        self.cleanup.assert_not_called()

    def test_non_public_url_does_not_reach_model(self):
        self.guard.return_value = False
        result = self.worker.url_scan(types.SimpleNamespace(request=types.SimpleNamespace(id="task")), "http://127.0.0.1/")
        self.assertEqual(result["url_model"]["status"], "blocked_non_public_url")
        self.score.assert_not_called()


if __name__ == "__main__":
    unittest.main()
