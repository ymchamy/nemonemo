import importlib.util
import json
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, call, patch


# app.py imports the pure verdict module from server/.
sys.path.insert(0, str(Path(__file__).parent.parent / "server"))

# Load the Flask app without importing the real provider module, Celery/Redis, or DNS lookups.
provider_stub = types.ModuleType("url_reputation")
provider_stub.check = Mock(side_effect=AssertionError("Use a mocked provider"))

celery_stub = types.ModuleType("celery")
celery_result_stub = types.ModuleType("celery.result")
celery_result_stub.AsyncResult = Mock()
common_stub = types.ModuleType("common")
celery_app_stub = types.ModuleType("common.celery_app")
celery_app_stub.app = Mock()
netguard_stub = types.ModuleType("common.netguard")
netguard_stub.url_is_public = Mock(return_value=True)
# 기존 테스트는 DB 없이 실행한다 (DB 캐시 연결은 test_scan_cache.py에서 검사)
db_stub = types.ModuleType("db")
db_stub.enabled = Mock(return_value=False)
scan_cache_stub = types.ModuleType("scan_cache")
scan_cache_stub.lookup = Mock(side_effect=AssertionError("DB disabled"))
scan_cache_stub.save = Mock(side_effect=AssertionError("DB disabled"))

spec = importlib.util.spec_from_file_location(
    "backend_app_under_test", Path(__file__).parent.parent / "server" / "app.py"
)
backend_app = importlib.util.module_from_spec(spec)
with patch.dict(sys.modules, {
    "url_reputation": provider_stub,
    "celery": celery_stub,
    "celery.result": celery_result_stub,
    "common": common_stub,
    "common.celery_app": celery_app_stub,
    "common.netguard": netguard_stub,
    "db": db_stub,
    "scan_cache": scan_cache_stub,
}):
    spec.loader.exec_module(backend_app)


def reject_non_finite(value):
    raise ValueError(f"Non-finite JSON number: {value}")


class ScanResponseTests(unittest.TestCase):
    def setUp(self):
        backend_app.app.config["TESTING"] = True
        self.client = backend_app.app.test_client()
        queue_patch = patch.object(backend_app.celery, "send_task", side_effect=AssertionError("First scan must not enqueue a model"))
        self.enqueue = queue_patch.start()
        self.addCleanup(queue_patch.stop)

    def strict_json(self, response):
        return json.loads(
            response.get_data(as_text=True),
            parse_constant=reject_non_finite,
        )

    def scan(self, responses):
        responses = {"webrisk": {"threat_detected": False, "threat_types": []}, **responses}
        with patch.object(
            backend_app,
            "check",
            side_effect=lambda provider, url: self.provider_result(responses[provider]),
        ) as provider_check:
            response = self.client.post(
                "/api/scan", json={"url": "https://example.com/"}
            )
        provider_check.assert_has_calls(
            [
                call("linkshield", "https://example.com/"),
                call("apivoid", "https://example.com/"),
                call("webrisk", "https://example.com/"),
            ],
            any_order=True,
        )
        self.assertEqual(provider_check.call_count, 3)
        self.enqueue.assert_not_called()
        self.assertNotIn("url_model", response.json)
        return response, self.strict_json(response)

    @staticmethod
    def provider_result(value):
        if isinstance(value, Exception):
            raise value
        return value

    def test_valid_results_remain_complete(self):
        responses = {
            "linkshield": {"risk_score": 12.5, "reason": "mock reason"},
            "apivoid": {"risk_score": 10, "detections": 1},
        }
        response, body = self.scan(responses)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(body["status"], "COMPLETED")
        self.assertIn("Google Web Risk: 위협 목록에서 미탐지", body["message"])
        for provider, data in responses.items():
            self.assertEqual(body["results"][provider], {"status": "OK", "data": data})
        # APIVoid detections=1 counts as a detection.
        self.assertEqual(body["assessment"]["verdict"], "DETECTED")

    def test_non_finite_provider_results_become_partial(self):
        for provider in ("linkshield", "apivoid"):
            other = "apivoid" if provider == "linkshield" else "linkshield"
            for number in (float("nan"), float("inf"), float("-inf")):
                for nested in (False, True):
                    with self.subTest(provider=provider, number=number, nested=nested):
                        invalid = (
                            {"risk_score": 10, "details": [{"value": number}]}
                            if nested
                            else {"risk_score": number}
                        )
                        valid = {"risk_score": 25}
                        with self.assertLogs(backend_app.app.logger, level="WARNING"):
                            response, body = self.scan({provider: invalid, other: valid})
                        self.assertEqual(response.status_code, 200)
                        self.assertEqual(body["status"], "PARTIAL")
                        self.assertEqual(body["results"][provider]["status"], "ERROR")
                        self.assertNotIn("data", body["results"][provider])
                        self.assertEqual(body["results"][other]["data"], valid)

    def test_all_failed_results_return_error(self):
        with self.assertLogs(backend_app.app.logger, level="WARNING"):
            response, body = self.scan({
                "linkshield": {"risk_score": float("nan")},
                "apivoid": {"risk_score": 10, "details": [float("inf")]},
                "webrisk": RuntimeError("Google unavailable"),
            })
        self.assertEqual(response.status_code, 502)
        self.assertEqual(body["status"], "ERROR")
        self.assertEqual(body["assessment"]["verdict"], "FAILED")
        for result in body["results"].values():
            self.assertEqual(result["status"], "ERROR")
            self.assertNotIn("data", result)

    def test_webrisk_failure_keeps_existing_results(self):
        with self.assertLogs(backend_app.app.logger, level="WARNING"):
            response, body = self.scan({
                "linkshield": {"risk_score": 0},
                "apivoid": {"risk_score": 0},
                "webrisk": RuntimeError("missing key"),
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(body["status"], "PARTIAL")
        self.assertEqual(body["results"]["webrisk"]["status"], "ERROR")
        self.assertIn("Google Web Risk: 검사 결과 확인 불가", body["message"])

    def test_webrisk_detection_is_displayed_even_when_others_fail(self):
        with self.assertLogs(backend_app.app.logger, level="WARNING"):
            response, body = self.scan({
                "linkshield": RuntimeError("unavailable"),
                "apivoid": RuntimeError("unavailable"),
                "webrisk": {
                    "threat_detected": True,
                    "threat_types": ["MALWARE", "SOCIAL_ENGINEERING"],
                },
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(body["status"], "PARTIAL")
        self.assertIn("Google Web Risk: 위협 탐지 (악성코드, 피싱·사회공학)", body["message"])
        self.assertEqual(body["assessment"]["verdict"], "DETECTED")

    def test_invalid_input_never_calls_a_provider(self):
        for body in ({}, {"url": ""}, {"url": 123}, {"url": "not-a-url"}, []):
            with self.subTest(body=body), patch.object(backend_app, "check") as provider_check:
                response = self.client.post("/api/scan", json=body)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(self.strict_json(response)["status"], "ERROR")
                provider_check.assert_not_called()
                self.enqueue.assert_not_called()

    def test_private_url_never_calls_a_provider(self):
        with patch.object(backend_app, "url_is_public", return_value=False), \
                patch.object(backend_app, "check") as provider_check:
            response = self.client.post("/api/scan", json={"url": "http://192.168.0.1/"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.strict_json(response)["status"], "ERROR")
        provider_check.assert_not_called()
        self.enqueue.assert_not_called()


class UrlModelQueueTests(unittest.TestCase):
    def setUp(self):
        backend_app.app.config["TESTING"] = True
        self.client = backend_app.app.test_client()
        self.url = "https://example.com/"
        self.model = {"status": "ok", "score": 0.5587, "phishing": True, "threshold": 0.5}

    def test_url_only_endpoint_never_submits_deep_scan(self):
        with patch.object(backend_app.celery, "send_task", return_value=Mock(id="task-id")) as send, \
                patch.object(backend_app, "check") as provider:
            response = self.client.post("/api/scan/url-model", json={"url": self.url})
        self.assertEqual(response.status_code, 202)
        send.assert_called_once_with("browser.url_scan", args=[self.url], expires=30, retry=False)
        provider.assert_not_called()
        send.return_value.get.assert_not_called()

    def test_unavailable_queue_returns_retryable_error(self):
        with patch.object(backend_app.celery, "send_task", side_effect=ConnectionError("private details")):
            response = self.client.post("/api/scan/url-model", json={"url": self.url})
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("private details", response.get_data(as_text=True))

    def test_non_public_url_is_not_queued(self):
        with patch.object(backend_app, "url_is_public", return_value=False), \
                patch.object(backend_app.celery, "send_task") as send:
            response = self.client.post("/api/scan/url-model", json={"url": "http://127.0.0.1/"})
        self.assertEqual(response.status_code, 400)
        send.assert_not_called()

    def test_invalid_input_never_queues_url_task(self):
        for body in ([], {}, {"url": "not-a-url"}, {"url": "https://user:pass@example.com/"}):
            with self.subTest(body=body), patch.object(backend_app.celery, "send_task") as send:
                response = self.client.post("/api/scan/url-model", json=body)
                self.assertEqual(response.status_code, 400)
                send.assert_not_called()

    def test_result_lookup_returns_model_and_handles_backend_failure(self):
        scan_id = "a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc"
        with patch.object(backend_app, "AsyncResult", return_value=Mock(state="SUCCESS", result={"url_model": self.model})):
            response = self.client.get(f"/api/scan/{scan_id}")
            self.assertEqual(response.json["result"]["url_model"], self.model)
            self.assertEqual(response.json["assessment"]["verdict"], "DETECTED")
        with patch.object(backend_app, "AsyncResult", side_effect=ConnectionError):
            self.assertEqual(self.client.get(f"/api/scan/{scan_id}").status_code, 503)
        self.assertEqual(self.client.get("/api/scan/not-a-uuid").status_code, 400)

    def test_polling_pending_and_failed_jobs(self):
        scan_id = "a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc"
        for state in ("PENDING", "STARTED", "RETRY"):
            with self.subTest(state=state), patch.object(backend_app, "AsyncResult", return_value=Mock(state=state)):
                response = self.client.get(f"/api/scan/{scan_id}")
                self.assertEqual(response.json["status"], state.lower())
        with patch.object(backend_app, "AsyncResult", return_value=Mock(state="FAILURE")):
            response = self.client.get(f"/api/scan/{scan_id}")
            self.assertEqual(response.status_code, 500)
            self.assertEqual(response.json["status"], "failed")


if __name__ == "__main__":
    unittest.main()
