import unittest
from unittest.mock import Mock, patch

from test_app import backend_app

SCAN_ID = "c5da2b73-a253-4c4c-92b6-5d16b8a22063"


class ModelApiTests(unittest.TestCase):
    def setUp(self):
        backend_app.app.config["TESTING"] = True
        self.client = backend_app.app.test_client()

    def test_model_scan_dispatches_only_url_queue_task(self):
        with patch.object(backend_app.celery, "send_task", return_value=Mock(id=SCAN_ID)) as send:
            response = self.client.post("/api/scan/url-model", json={"url": " https://example.com/ "})
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json, {"status": "queued", "scan_id": SCAN_ID, "url": "https://example.com/"})
        send.assert_called_once_with("url.scan", args=["https://example.com/"], expires=120, retry=False)

    def test_bad_input_and_private_addresses_never_enqueue(self):
        for path in ("/api/scan/url-model", "/api/scan/deep"):
            for body in ([], {}, None, {"url": "https://[bad"}, {"url": "ftp://example.com"},
                         {"url": "https://user:pass@example.com"}, {"url": "https://example.com:99999"}):
                with self.subTest(path=path, body=body), patch.object(backend_app.celery, "send_task") as send:
                    self.assertEqual(self.client.post(path, json=body).status_code, 400)
                    send.assert_not_called()
            with patch.object(backend_app, "url_is_public", return_value=False), \
                    patch.object(backend_app.celery, "send_task") as send:
                self.assertEqual(self.client.post(path, json={"url": "http://127.0.0.1"}).status_code, 400)
                send.assert_not_called()

    def test_broker_failure_returns_json_error(self):
        with patch.object(backend_app.celery, "send_task", side_effect=ConnectionError("secret")):
            with self.assertLogs(backend_app.app.logger, level="WARNING"):
                response = self.client.post("/api/scan/url-model", json={"url": "https://example.com"})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json["status"], "ERROR")
        self.assertNotIn("secret", response.get_data(as_text=True))

    def test_result_states_preserve_model_failure(self):
        model_result = {"url": "https://example.com", "url_model": {"status": "model_missing", "score": None}}
        for state, status, code in (("PENDING", "pending", 200), ("STARTED", "started", 200),
                                    ("SUCCESS", "done", 200), ("FAILURE", "failed", 500),
                                    ("REVOKED", "failed", 500)):
            with self.subTest(state=state), patch.object(backend_app, "AsyncResult", return_value=Mock(state=state, result=model_result)):
                response = self.client.get(f"/api/scan/{SCAN_ID}")
                self.assertEqual(response.status_code, code)
                self.assertEqual(response.json["status"], status)
                if state == "SUCCESS":
                    self.assertEqual(response.json["result"], model_result)

    def test_invalid_scan_id_never_queries_redis(self):
        with patch.object(backend_app, "AsyncResult") as result:
            self.assertEqual(self.client.get("/api/scan/not-a-uuid").status_code, 400)
            result.assert_not_called()
