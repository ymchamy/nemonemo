"""1차 검사 DB 캐시(server/scan_cache.py)와 /api/scan 연결 테스트.

실제 MySQL 없이 url_reputation 테이블 한 개를 흉내 낸 가짜 커서로 SQL 흐름을 검사한다.
"""
import contextlib
import importlib.util
import json
from datetime import datetime, timedelta
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import Mock, patch

SERVER = Path(__file__).parent.parent / "server"


class FakeTable:
    """url_reputation 테이블 (url_hash UNIQUE) 흉내."""

    def __init__(self):
        self.rows = {}
        self.now = datetime(2026, 11, 19, 12, 0, 0)

    @contextlib.contextmanager
    def cursor(self):
        yield FakeCursor(self)


class FakeCursor:
    def __init__(self, table):
        self.table = table
        self.result = None

    def execute(self, sql, params):
        sql = " ".join(sql.split())
        rows = self.table.rows
        if sql.startswith("UPDATE url_reputation SET recheck_required = 1"):
            self.assert_expiry_rule(sql)
            row = rows.get(params[0])
            if (row and row["is_malicious"] == 1 and row["recheck_required"] == 0
                    and row["checked_at"] < self.table.now - timedelta(days=14)):
                row["recheck_required"] = 1
        elif sql.startswith("SELECT"):
            row = rows.get(params[0])
            self.result = dict(row) if row else None
        elif sql.startswith("INSERT INTO url_reputation"):
            self.assertIn_upsert(sql)
            url, key, mal, threat, source, result_json, recheck = params
            rows[key] = dict(url=url, is_malicious=mal, threat_type=threat, source=source,
                             result_json=result_json, checked_at=self.table.now,
                             recheck_required=recheck)
        else:
            raise AssertionError(f"unexpected SQL: {sql}")

    @staticmethod
    def assert_expiry_rule(sql):
        assert "INTERVAL 14 DAY" in sql and "is_malicious = 1" in sql

    @staticmethod
    def assertIn_upsert(sql):
        assert "ON DUPLICATE KEY UPDATE" in sql and "checked_at = CURRENT_TIMESTAMP" in sql

    def fetchone(self):
        return self.result


def load_scan_cache(table):
    db_stub = types.ModuleType("db")
    db_stub.db_cursor = table.cursor
    spec = importlib.util.spec_from_file_location("scan_cache_under_test", SERVER / "scan_cache.py")
    module = importlib.util.module_from_spec(spec)
    with patch.dict(sys.modules, {"db": db_stub}):
        spec.loader.exec_module(module)
    return module


def ok(data):
    return {"status": "OK", "data": data}


CLEAN = {
    "linkshield": ok({"risk_score": 5, "domain_flagged": False, "url_flagged": False, "ai_flagged": False}),
    "apivoid": ok({"risk_score": 0, "detections": 0, "is_phishing_heuristic": False}),
    "webrisk": ok({"threat_detected": False, "threat_types": []}),
}
WEBRISK_HIT = {**CLEAN, "webrisk": ok({"threat_detected": True, "threat_types": ["SOCIAL_ENGINEERING"]})}


def scan_response(url, results):
    return {"status": "COMPLETED", "url": url, "message": "m", "results": results}


class JudgeTests(unittest.TestCase):
    def setUp(self):
        self.cache = load_scan_cache(FakeTable())

    def test_clean_results_are_not_malicious(self):
        self.assertEqual(self.cache.judge(CLEAN), (False, None, None))

    def test_any_single_detection_is_malicious(self):
        cases = {
            "webrisk": WEBRISK_HIT,
            "linkshield": {**CLEAN, "linkshield": ok({"risk_score": 90, "url_flagged": True,
                                                       "flagged_categories": ["phishing"]})},
            "apivoid": {**CLEAN, "apivoid": ok({"risk_score": 0, "detections": 2})},
        }
        for source, results in cases.items():
            with self.subTest(source=source):
                is_malicious, threat_type, found = self.cache.judge(results)
                self.assertTrue(is_malicious)
                self.assertEqual(found, source)
                self.assertTrue(threat_type)

    def test_failed_provider_is_not_a_detection(self):
        results = {**CLEAN, "webrisk": {"status": "ERROR", "message": "검사 결과 확인 불가"}}
        self.assertFalse(self.cache.judge(results)[0])


class RecheckPolicyTests(unittest.TestCase):
    URL = "https://evil.example/login"

    def setUp(self):
        self.table = FakeTable()
        self.cache = load_scan_cache(self.table)
        self.key = self.cache.url_hash(self.URL)

    def save(self, results):
        return self.cache.save(self.URL, scan_response(self.URL, results))

    def test_first_request_is_not_cached(self):
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_clean_result_is_saved_with_recheck_1_and_always_rescanned(self):
        body = self.save(CLEAN)
        self.assertEqual(self.table.rows[self.key]["recheck_required"], 1)
        self.assertEqual(self.table.rows[self.key]["is_malicious"], 0)
        self.assertFalse(body["cached"])
        self.assertFalse(body["is_malicious"])
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_malicious_result_is_served_from_db_within_14_days(self):
        self.save(WEBRISK_HIT)
        self.assertEqual(self.table.rows[self.key]["recheck_required"], 0)
        self.table.rows[self.key]["checked_at"] = self.table.now - timedelta(days=13)
        body = self.cache.lookup(self.URL)
        self.assertIsNotNone(body)
        self.assertTrue(body["cached"])
        self.assertTrue(body["is_malicious"])
        # 캐시 응답은 원래 /api/scan 응답 형식을 그대로 유지
        self.assertEqual(body["status"], "COMPLETED")
        self.assertEqual(body["results"], json.loads(json.dumps(WEBRISK_HIT)))
        self.assertEqual(body["checked_at"], "2026-11-06T12:00:00+00:00")

    def test_malicious_result_older_than_14_days_flips_to_1_and_is_rescanned(self):
        self.save(WEBRISK_HIT)
        self.table.rows[self.key]["checked_at"] = self.table.now - timedelta(days=15)
        self.assertIsNone(self.cache.lookup(self.URL))
        self.assertEqual(self.table.rows[self.key]["recheck_required"], 1)

    def test_rescan_overwrites_the_same_row(self):
        self.save(WEBRISK_HIT)
        self.table.rows[self.key]["checked_at"] = self.table.now - timedelta(days=15)
        self.cache.lookup(self.URL)
        body = self.save(CLEAN)
        self.assertEqual(len(self.table.rows), 1)
        row = self.table.rows[self.key]
        self.assertEqual((row["is_malicious"], row["recheck_required"]), (0, 1))
        self.assertEqual(row["checked_at"], self.table.now)
        self.assertIsNone(row["threat_type"])
        self.assertFalse(body["is_malicious"])

    def test_hash_collision_is_rejected(self):
        self.save(WEBRISK_HIT)
        self.table.rows[self.key]["url"] = "https://other.example/"
        with self.assertRaises(self.cache.HashCollision):
            self.cache.lookup(self.URL)


class ScanEndpointCacheTests(unittest.TestCase):
    """/api/scan이 DB 캐시를 쓰는 흐름. 외부 API·Celery·DB는 모두 가짜."""

    URL = "https://example.com/"

    def setUp(self):
        self.lookup = Mock(return_value=None)
        self.save = Mock(side_effect=lambda url, response: {**response, "cached": False})
        self.check = Mock(side_effect=self.provider)
        stubs = {
            "url_reputation": types.SimpleNamespace(check=self.check),
            "celery": types.ModuleType("celery"),
            "celery.result": types.SimpleNamespace(AsyncResult=Mock()),
            "common": types.ModuleType("common"),
            "common.celery_app": types.SimpleNamespace(app=Mock()),
            "common.netguard": types.SimpleNamespace(url_is_public=Mock(return_value=True)),
            "db": types.SimpleNamespace(enabled=Mock(return_value=True)),
            "scan_cache": types.SimpleNamespace(lookup=self.lookup, save=self.save),
        }
        spec = importlib.util.spec_from_file_location("app_cache_under_test", SERVER / "app.py")
        module = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, stubs):
            spec.loader.exec_module(module)
        module.app.config["TESTING"] = True
        module.app.logger.disabled = True
        self.client = module.app.test_client()

    @staticmethod
    def provider(name, url):
        return CLEAN[name]["data"]

    def post(self):
        return self.client.post("/api/scan", json={"url": self.URL})

    def test_cached_result_skips_external_apis(self):
        self.lookup.return_value = {"status": "COMPLETED", "url": self.URL, "cached": True}
        response = self.post()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json["cached"])
        self.check.assert_not_called()
        self.save.assert_not_called()

    def test_cache_miss_scans_and_saves(self):
        response = self.post()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.check.call_count, 3)
        self.save.assert_called_once()
        self.assertFalse(response.json["cached"])

    def test_db_failure_still_returns_scan_result(self):
        self.lookup.side_effect = RuntimeError("db down")
        self.save.side_effect = RuntimeError("db down")
        response = self.post()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "COMPLETED")
        self.assertNotIn("cached", response.json)

    def test_all_providers_failed_is_not_saved(self):
        self.check.side_effect = RuntimeError("down")
        response = self.post()
        self.assertEqual(response.status_code, 502)
        self.save.assert_not_called()


if __name__ == "__main__":
    unittest.main()
