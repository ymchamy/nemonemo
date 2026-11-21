import copy
import importlib.util
import io
import hashlib
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1] / "worker_android"
ID = "a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc"
URL = "https://fixture.test/"


class AndroidWorkerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if importlib.util.find_spec("imagehash") is None:
            raise unittest.SkipTest("requires worker_android image dependencies")
        # Load native dependencies before patch.dict restores sys.modules. Unloading
        # and then importing NumPy's extension again in one process is unsupported.
        import imagehash  # noqa: F401
        fake = types.ModuleType("common.celery_app")
        fake.app = Mock()
        fake.app.task.side_effect = lambda **kwargs: lambda f: f
        netguard = types.ModuleType("common.netguard")
        netguard.url_is_public = lambda url: True
        spec = importlib.util.spec_from_file_location("android_tasks_test", ROOT / "tasks.py")
        cls.tasks = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, {"common.celery_app": fake, "common.netguard": netguard}), \
                patch.object(sys, "path", [str(ROOT)] + sys.path):
            spec.loader.exec_module(cls.tasks)

    def report(self):
        from PIL import Image
        buffer = io.BytesIO(); Image.new("RGB", (360, 480), "white").save(buffer, "PNG")
        raw = buffer.getvalue(); sha = hashlib.sha256(raw).hexdigest()
        from test_cloaking import visits
        observations = visits()
        for v in observations:
            v.update(scan_id=ID, artifact_sha256=sha)
        return {"state": "done", "result": {"scan_id": ID, "url": URL, "visits": observations}}, raw

    def test_real_image_hashing_metadata_only_and_cleanup(self):
        report, raw = self.report()
        runner = Mock(last_report=None); runner.run.return_value = report; runner.request.return_value = raw
        with patch.object(self.tasks, "RunnerClient", return_value=runner):
            r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), URL)
        self.assertEqual(r["completion"], "complete")
        self.assertEqual(r["comparison"]["verdict"], "no_signal")
        self.assertTrue(all(len(v["phash"]) == 16 for v in r["visits"]))
        self.assertNotIn(raw, [v for v in r.values() if isinstance(v, bytes)])
        runner.request.assert_any_call("DELETE", f"/v1/jobs/{ID}")

    def test_partial_report_survives_connection_failure(self):
        report, raw = self.report(); report["state"] = "running"; report["result"]["visits"] = report["result"]["visits"][:2]
        runner = Mock(last_report=report); runner.run.side_effect = ConnectionError("secret must not escape")
        runner.request.return_value = raw
        with patch.object(self.tasks, "RunnerClient", return_value=runner):
            r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), URL)
        self.assertEqual(len(r["visits"]), 6)
        self.assertEqual(r["visits"][0]["status"], "ok")
        self.assertEqual(r["completion"], "partial")
        self.assertNotIn("secret", str(r))

    def test_invalid_hash_or_unknown_payload_never_becomes_no_signal(self):
        for change in (lambda v: v.update(screenshot_bytes="not allowed"),
                       lambda v: v.update(artifact_sha256="0"*64)):
            report, raw = self.report(); change(report["result"]["visits"][0])
            runner = Mock(last_report=None); runner.run.return_value = report; runner.request.return_value = raw
            with patch.object(self.tasks, "RunnerClient", return_value=runner):
                r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), URL)
            self.assertEqual(r["comparison"]["verdict"], "inconclusive")
            self.assertNotEqual(r["completion"], "complete")

    def test_worker_rechecks_ssrf_before_management_request(self):
        with patch.object(self.tasks, "url_is_public", return_value=False), patch.object(self.tasks, "RunnerClient") as client:
            r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), "http://127.0.0.1/")
        client.assert_not_called()
        self.assertEqual(r["completion"], "failed")

    def test_target_policy_rejection_is_reported_without_copying_arbitrary_errors(self):
        runner = Mock(last_report=None)
        runner.run.side_effect = self.tasks.RunnerError("runner_http_403")
        with patch.object(self.tasks, "RunnerClient", return_value=runner):
            r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), URL)
        self.assertEqual(r["error_code"], "runner_target_policy")
        self.assertEqual(r["completion"], "failed")
        self.assertTrue(all(v["error_code"] == "not_collected" for v in r["visits"]))

    def test_recovery_failure_does_not_report_complete_even_with_six_captures(self):
        report, raw = self.report()
        report["state"] = "failed"; report["result"]["device_recovered"] = False
        runner = Mock(last_report=None); runner.run.return_value = report; runner.request.return_value = raw
        with patch.object(self.tasks, "RunnerClient", return_value=runner):
            r = self.tasks.cloaking_scan(Mock(request=Mock(id=ID)), URL)
        self.assertEqual(r["completion"], "partial")
        self.assertEqual(r["comparison"]["verdict"], "inconclusive")


if __name__ == "__main__": unittest.main()
