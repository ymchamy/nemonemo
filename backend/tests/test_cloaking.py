import copy
import importlib.util
import io
import hashlib
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cloaking_compare", ROOT / "worker_android" / "compare.py")
cmp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cmp)


def visits():
    return [{"scan_id": "id", "visit_id": name, "profile": name[0], "status": "ok",
             "incomplete_reasons": [], "capture_consistent": True, "phash": "0000000000000000",
             "capture": {"pixels": [360, 480], "viewport": [360, 480], "dpr": 3},
             "final_url": "https://fixture.test/path?q=1", "document_status": 200,
             "http_chains": [{"hops": [{"url": "https://fixture.test/path?q=1", "status": 200}]}],
             "http_redirect_count": 0, "client_navigations": [], "same_document_navigations": []}
            for name in ("A1", "B1", "C1", "B2", "C2", "A2")]


class ComparisonTests(unittest.TestCase):
    def test_identical(self):
        r = cmp.compare(visits())
        self.assertEqual(r["verdict"], "no_signal")
        self.assertFalse(r["calibrated"])
        self.assertEqual(r["completion"], "complete")

    def test_stable_difference_uses_min_cross_and_max_within(self):
        v = visits()
        for x in v:
            if x["profile"] == "B":
                x["phash"] = "ffffffff00000000"
        r = cmp.compare(v)
        self.assertEqual(r["pairs"]["A-B"]["visual"], {"status": "difference", "N": 0, "E": 32, "margin": 32})
        self.assertEqual(r["verdict"], "difference")
        self.assertEqual(r["pairs"]["A-C"]["verdict"], "no_signal")

    def test_high_within_noise_is_inconclusive(self):
        v = visits()
        v[0]["phash"] = "ffffffffffffffff"
        self.assertEqual(cmp.compare(v)["verdict"], "inconclusive")

    def test_inclusive_thresholds_and_margin_boundary(self):
        v = visits()
        for x in v:
            if x["profile"] == "B":
                x["phash"] = f"{(1 << 18)-1:016x}"
        self.assertEqual(cmp.compare(v)["verdict"], "difference")
        self.assertEqual(cmp.compare(v, {"within_max": 6, "between_min": 19, "margin_min": 10})["verdict"], "no_signal")
        self.assertEqual(cmp.compare(v, {"within_max": 6, "between_min": 18, "margin_min": 19})["verdict"], "no_signal")

    def test_invalid_hashes_geometry_and_capture_never_mean_zero_distance(self):
        self.assertIsNone(cmp.distance(None, "0000000000000000"))
        for invalid in (None, "", "bogus", "0"*17, 0):
            v = visits(); v[0]["phash"] = invalid
            self.assertEqual(cmp.compare(v)["verdict"], "inconclusive")
        for key, value in (("capture_consistent", False), ("capture", {"pixels": [400, 480]}), ("incomplete_reasons", ["timeout"])):
            v = visits(); v[0][key] = value
            self.assertEqual(cmp.compare(v)["verdict"], "inconclusive")

    def test_stable_url_status_path_and_client_navigation_differences(self):
        for key, value in (("final_url", "https://sub.fixture.test/path?q=2"), ("document_status", 403),
                           ("http_chains", [{"hops": [{"url": "https://fixture.test/hop"}, {"url": "https://fixture.test/end"}]}]),
                           ("client_navigations", [{"kind": "client_or_unknown", "url": "https://fixture.test/next"}])):
            v = visits()
            for x in v:
                if x["profile"] == "C": x[key] = copy.deepcopy(value)
            self.assertEqual(cmp.compare(v)["verdict"], "difference", key)
        self.assertEqual(cmp.hostname("https://sub.example.co.uk/a"), "sub.example.co.uk")

    def test_unstable_features_do_not_produce_difference_or_no_signal(self):
        v = visits(); v[2]["final_url"] += "&nonce=changing"
        self.assertEqual(cmp.compare(v)["verdict"], "inconclusive")

    def test_partial_failure_preserves_valid_pair_difference(self):
        v = visits()
        for x in v:
            if x["profile"] == "B": x["document_status"] = 403
            if x["profile"] == "C": x["status"] = "unavailable"
        r = cmp.compare(v)
        self.assertEqual(r["verdict"], "difference")
        self.assertEqual(r["completion"], "partial")
        self.assertEqual(r["pairs"]["A-C"]["verdict"], "inconclusive")
        self.assertEqual(cmp.compare([])["verdict"], "inconclusive")
        self.assertEqual(cmp.compare(v[:3])["verdict"], "inconclusive")


class CloakingApiTests(unittest.TestCase):
    def test_new_endpoint_reuses_validation_and_has_its_own_queue_expiry(self):
        from test_app import backend_app
        client = backend_app.app.test_client()
        with patch.object(backend_app.celery, "send_task", return_value=Mock(id="id")) as send:
            r = client.post("/api/scan/cloaking", json={"url": "https://fixture.test/"})
            self.assertEqual(r.status_code, 202)
            self.assertEqual(send.call_args.args, ("android.cloaking_scan",))
            self.assertEqual(send.call_args.kwargs["args"], ["https://fixture.test/"])
            self.assertEqual(send.call_args.kwargs["expires"], 1800)
            self.assertFalse(send.call_args.kwargs["retry"])
            self.assertRegex(send.call_args.kwargs["task_id"], r"^[a-f0-9-]{36}$")
        with patch.object(backend_app, "url_is_public", return_value=False), patch.object(backend_app.celery, "send_task") as send:
            self.assertEqual(client.post("/api/scan/cloaking", json={"url": "http://10.0.2.2/"}).status_code, 400)
            send.assert_not_called()
        with patch.object(backend_app, "API_KEY", "test-only-key"):
            self.assertEqual(client.post("/api/scan/cloaking", json={"url": "https://fixture.test/"}).status_code, 401)

    def test_unconsumed_expired_android_job_is_not_pending_forever(self):
        from test_app import backend_app
        with patch.object(backend_app, "AsyncResult", return_value=Mock(state="PENDING")), \
                patch.object(backend_app.celery.backend.client, "get", return_value=b'{"queue_deadline":1}'):
            r = backend_app.app.test_client().get("/api/scan/a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc")
        self.assertEqual(r.status_code, 500)
        self.assertEqual(r.json["status"], "failed")


class EvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if importlib.util.find_spec("imagehash") is None:
            raise unittest.SkipTest("ImageHash not installed; run with worker_android requirements")
        spec = importlib.util.spec_from_file_location("cloaking_evidence", ROOT / "worker_android" / "evidence.py")
        cls.ev = importlib.util.module_from_spec(spec); spec.loader.exec_module(cls.ev)

    def test_real_png_phash_64_bits_and_validation(self):
        from PIL import Image, ImageDraw
        im = Image.new("RGB", (360, 480), "white")
        ImageDraw.Draw(im).rectangle((0, 0, 180, 220), fill="black")
        stream = io.BytesIO(); im.save(stream, format="PNG"); raw = stream.getvalue()
        digest = hashlib.sha256(raw).hexdigest()
        h, dimensions = self.ev.hash_image(raw, digest)
        self.assertRegex(h, r"^[a-f0-9]{16}$")
        self.assertEqual(dimensions, [360, 480])
        self.assertEqual(cmp.distance(h, self.ev.hash_image(raw, digest)[0]), 0)
        with self.assertRaises(ValueError): self.ev.hash_image(raw, "0"*64)
        with self.assertRaises(ValueError): self.ev.hash_image(b"x"*(2*1024*1024+1), "0"*64)


if __name__ == "__main__": unittest.main()
