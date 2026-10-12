import importlib.util
import json
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, call, patch


# Load the Flask app without importing the real provider module or its .env.
provider_stub = types.ModuleType("url_reputation")
provider_stub.check = Mock(side_effect=AssertionError("Use a mocked provider"))
spec = importlib.util.spec_from_file_location(
    "backend_app_under_test", Path(__file__).with_name("app.py")
)
backend_app = importlib.util.module_from_spec(spec)
with patch.dict(sys.modules, {"url_reputation": provider_stub}):
    spec.loader.exec_module(backend_app)


def reject_non_finite(value):
    raise ValueError(f"Non-finite JSON number: {value}")


class ScanResponseTests(unittest.TestCase):
    def setUp(self):
        backend_app.app.config["TESTING"] = True
        self.client = backend_app.app.test_client()

    def strict_json(self, response):
        return json.loads(
            response.get_data(as_text=True),
            parse_constant=reject_non_finite,
        )

    def scan(self, responses):
        with patch.object(
            backend_app,
            "check",
            side_effect=lambda provider, url: responses[provider],
        ) as provider_check:
            response = self.client.post(
                "/api/v1/scans", json={"url": "https://example.com/"}
            )
        provider_check.assert_has_calls(
            [
                call("linkshield", "https://example.com/"),
                call("apivoid", "https://example.com/"),
            ],
            any_order=True,
        )
        self.assertEqual(provider_check.call_count, 2)
        return response, self.strict_json(response)

    def test_valid_results_remain_complete(self):
        responses = {
            "linkshield": {"risk_score": 12.5, "reason": "mock reason"},
            "apivoid": {"risk_score": 10, "detections": 1},
        }
        response, body = self.scan(responses)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(body["status"], "COMPLETED")
        for provider, data in responses.items():
            self.assertEqual(body["results"][provider], {"status": "OK", "data": data})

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

    def test_both_non_finite_results_return_error(self):
        with self.assertLogs(backend_app.app.logger, level="WARNING"):
            response, body = self.scan({
                "linkshield": {"risk_score": float("nan")},
                "apivoid": {"risk_score": 10, "details": [float("inf")]},
            })
        self.assertEqual(response.status_code, 502)
        self.assertEqual(body["status"], "ERROR")
        for result in body["results"].values():
            self.assertEqual(result["status"], "ERROR")
            self.assertNotIn("data", result)

    def test_invalid_input_never_calls_a_provider(self):
        for body in ({}, {"url": ""}, {"url": 123}, {"url": "not-a-url"}, []):
            with self.subTest(body=body), patch.object(backend_app, "check") as provider_check:
                response = self.client.post("/api/v1/scans", json=body)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(self.strict_json(response)["status"], "ERROR")
                provider_check.assert_not_called()


if __name__ == "__main__":
    unittest.main()
