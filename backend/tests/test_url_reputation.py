import contextlib
import importlib.util
import io
import os
from pathlib import Path
import unittest
from unittest.mock import Mock, patch

import requests


# Tests never load real credentials or send network requests.
spec = importlib.util.spec_from_file_location(
    "url_reputation_under_test", Path(__file__).parent.parent / "server" / "url_reputation.py"
)
provider = importlib.util.module_from_spec(spec)
with patch("dotenv.load_dotenv"):
    spec.loader.exec_module(provider)


class WebRiskTests(unittest.TestCase):
    def setUp(self):
        env = patch.dict(os.environ, {"GOOGLE_WEB_RISK_API_KEY": "test-only-secret"}, clear=True)
        env.start()
        self.addCleanup(env.stop)
        get = patch.object(provider.requests, "get")
        self.get = get.start()
        self.addCleanup(get.stop)
        post = patch.object(provider.requests, "post", side_effect=AssertionError("Unexpected POST"))
        post.start()
        self.addCleanup(post.stop)

    def respond(self, data, status=200):
        self.get.return_value = Mock(status_code=status)
        self.get.return_value.json.return_value = data

    def test_no_match_and_request_contract(self):
        self.respond({})
        url = "https://example.com/path?a=1&b=한글"
        result = provider.check("webrisk", url)
        self.assertFalse(result["threat_detected"])
        self.assertEqual(result["threat_types"], [])
        self.assertIsNone(result["expire_time"])
        self.assertEqual(result["http_status"], 200)
        self.get.assert_called_once()
        args, kwargs = self.get.call_args
        self.assertEqual(args, ("https://webrisk.googleapis.com/v1/uris:search",))
        self.assertEqual(kwargs["headers"]["X-Goog-Api-Key"], "test-only-secret")
        self.assertEqual(kwargs["params"]["uri"], url)
        self.assertEqual(set(kwargs["params"]["threatTypes"]), {
            "MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE",
        })
        self.assertNotIn("key", kwargs["params"])
        self.assertFalse(kwargs["allow_redirects"])
        self.assertEqual(kwargs["timeout"], (10, 30))

    def test_threat_matches(self):
        self.respond({"threat": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING"],
            "expireTime": "2026-10-25T00:00:00Z",
        }})
        result = provider.check("webrisk", "https://example.com/")
        self.assertTrue(result["threat_detected"])
        self.assertEqual(result["threat_types"], ["MALWARE", "SOCIAL_ENGINEERING"])
        self.assertEqual(result["expire_time"], "2026-10-25T00:00:00Z")

    def test_malformed_responses_do_not_become_no_match(self):
        for data in (
            None, [], {"error": {}}, {"unexpected": True}, {"threat": None},
            {"threat": {}}, {"threat": {"threatTypes": []}},
            {"threat": {"threatTypes": "MALWARE"}},
            {"threat": {"threatTypes": ["MALWARE"]}},
            {"threat": {"threatTypes": ["UNKNOWN"], "expireTime": "later"}},
            {"threat": {"threatTypes": [None], "expireTime": "later"}},
        ):
            with self.subTest(data=data):
                self.respond(data)
                with self.assertRaises(RuntimeError):
                    provider.check("webrisk", "https://example.com/")

    def test_http_errors_do_not_expose_response_or_key(self):
        for status in (301, 400, 401, 403, 429, 500):
            with self.subTest(status=status):
                self.respond({"error": "test-only-secret"}, status)
                with self.assertRaises(RuntimeError) as caught:
                    provider.check("webrisk", "https://example.com/")
                self.assertIn(f"HTTP {status}", str(caught.exception))
                self.assertNotIn("test-only-secret", str(caught.exception))
                self.get.return_value.json.assert_not_called()

    def test_network_and_json_errors_are_sanitized(self):
        for error in (requests.Timeout("test-only-secret"), requests.ConnectionError("test-only-secret")):
            with self.subTest(error=type(error)):
                self.get.side_effect = error
                with self.assertRaises(RuntimeError) as caught:
                    provider.check("webrisk", "https://example.com/")
                self.assertNotIn("test-only-secret", str(caught.exception))
        self.get.side_effect = None
        self.respond({})
        self.get.return_value.json.side_effect = ValueError("test-only-secret")
        with self.assertRaises(RuntimeError) as caught:
            provider.check("webrisk", "https://example.com/")
        self.assertNotIn("test-only-secret", str(caught.exception))

    def test_missing_key_and_invalid_urls_never_send_request(self):
        with patch.dict(os.environ, {"GOOGLE_WEB_RISK_API_KEY": " "}):
            with self.assertRaisesRegex(RuntimeError, "GOOGLE_WEB_RISK_API_KEY"):
                provider.check("webrisk", "https://example.com/")
        for url in (None, "", "ftp://example.com", "https://user:password@example.com"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                provider.check("webrisk", url)
        self.get.assert_not_called()

    def test_cli_redacts_web_risk_key(self):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            provider.print_safe({"error": "contains test-only-secret"})
        self.assertNotIn("test-only-secret", output.getvalue())
        self.assertIn("[REDACTED]", output.getvalue())


if __name__ == "__main__":
    unittest.main()
