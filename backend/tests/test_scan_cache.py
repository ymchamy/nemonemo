"""검사 결과 DB 저장(server/scan_cache.py)과 flask 경로 연결 테스트.

url_reputation 한 행(URL당 1행)에 1차·URL 모델·JS(deep)·클로킹 결과를 모두 저장한다.
실제 MySQL 없이 url_reputation 테이블을 흉내 낸 가짜 커서로 SQL 흐름을 검사한다.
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
# app.py가 server/의 순수 모듈 verdict를 import한다
if str(SERVER) not in sys.path:
    sys.path.insert(0, str(SERVER))
ADDITIONAL = ("url_model_malicious", "deep_malicious", "cloaking_malicious",
              "url_model_json", "deep_json", "cloaking_json")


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
        now = self.table.now
        if sql.startswith("UPDATE url_reputation SET recheck_required = 1"):
            assert "INTERVAL 14 DAY" in sql and "is_malicious = 1" in sql
            row = rows.get(params[0])
            if (row and row["is_malicious"] == 1 and row["recheck_required"] == 0
                    and row["checked_at"] < now - timedelta(days=14)):
                row["recheck_required"] = 1
        elif sql.startswith("SELECT"):
            assert sql.endswith("FOR UPDATE") == ("FOR UPDATE" in sql)
            row = rows.get(params[0])
            self.result = dict(row) if row else None
        elif sql.startswith("INSERT INTO url_reputation"):
            # 1차 검사: 새 행 또는 같은 행 UPDATE + 추가검사 칸 비우기
            assert "ON DUPLICATE KEY UPDATE" in sql and "checked_at = CURRENT_TIMESTAMP" in sql
            for column in ADDITIONAL:
                assert f"{column} = NULL" in sql, column
            url, key, mal, threat, source, result_json, recheck, api = params
            row = rows.setdefault(key, {column: None for column in ADDITIONAL})
            row.update(url=url, is_malicious=mal, threat_type=threat, source=source,
                       result_json=result_json, checked_at=now, recheck_required=recheck,
                       api_malicious=api)
            for column in ADDITIONAL:
                row[column] = None
        elif sql.startswith("INSERT IGNORE INTO url_reputation"):
            url, key = params
            if key not in rows:
                rows[key] = dict(url=url, is_malicious=0, threat_type=None, source="none",
                                 result_json=None, checked_at=now, recheck_required=1,
                                 api_malicious=None, **{column: None for column in ADDITIONAL})
        elif sql.startswith("UPDATE url_reputation SET is_malicious"):
            assert "checked_at = CURRENT_TIMESTAMP" in sql
            (mal, threat, source, recheck, url_flag, deep_flag, cloak_flag,
             url_json, deep_json, cloak_json, key) = params
            rows[key].update(is_malicious=mal, threat_type=threat, source=source, checked_at=now,
                             recheck_required=recheck, url_model_malicious=url_flag,
                             deep_malicious=deep_flag, cloaking_malicious=cloak_flag,
                             url_model_json=url_json, deep_json=deep_json, cloaking_json=cloak_json)
        else:
            raise AssertionError(f"unexpected SQL: {sql}")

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


# ---- 추가검사 작업 결과 예시 (worker 반환 형식) ----
SCAN_ID = "11111111-1111-4111-8111-111111111111"


def model(phishing, status="ok"):
    return {"status": status, "score": 0.9 if phishing else 0.1, "phishing": phishing, "threshold": 0.5}


def deep_result(url, input_phish=False, final_phish=None, static=False, dynamic=None, scan_id=SCAN_ID):
    result = {
        "scan_id": scan_id, "url": url, "url_model": model(input_phish),
        "collect": {"status": 200, "final_url": url, "js_files": 1, "error": None},
        "static_js": {"status": "ok", "score_max": 0.7, "threshold": 0.66, "suspicious": static},
        "cloaking": None,
        "dynamic_js": ({"status": "no_js"} if dynamic is None
                       else {"status": "ok", "model": model(dynamic)}),
    }
    if final_phish is not None:
        result["url_model_final"] = model(final_phish)
    return result


def cloaking_result(url, verdict="no_signal", completion="complete", scan_id=SCAN_ID):
    return {"scan_id": scan_id, "url": url, "kind": "android_cloaking", "visits": [],
            "comparison": {"verdict": verdict, "completion": completion}, "completion": completion}


class JudgeTests(unittest.TestCase):
    def setUp(self):
        self.cache = load_scan_cache(FakeTable())

    def test_clean_results_are_not_malicious(self):
        self.assertEqual(self.cache.judge(CLEAN), (False, [], []))

    def test_any_single_detection_is_malicious(self):
        cases = {
            "webrisk": WEBRISK_HIT,
            "linkshield": {**CLEAN, "linkshield": ok({"risk_score": 90, "url_flagged": True,
                                                       "flagged_categories": ["phishing"]})},
            "apivoid": {**CLEAN, "apivoid": ok({"risk_score": 0, "detections": 2})},
        }
        for source, results in cases.items():
            with self.subTest(source=source):
                is_malicious, threats, found = self.cache.judge(results)
                self.assertTrue(is_malicious)
                self.assertEqual(found, [source])
                self.assertTrue(threats)

    def test_failed_provider_is_not_a_detection(self):
        results = {**CLEAN, "webrisk": {"status": "ERROR", "message": "검사 결과 확인 불가"}}
        self.assertFalse(self.cache.judge(results)[0])

    def test_additional_flags(self):
        c = self.cache
        self.assertFalse(c.url_model_flag({"input": model(False)}))
        # 예전 행의 "final"(최종 URL 문자열 검사)은 판정에 쓰지 않는다
        self.assertFalse(c.url_model_flag({"input": model(False), "final": model(True)}))
        self.assertIsNone(c.url_model_flag({"input": model(None, status="model_missing")}))
        self.assertEqual(c.deep_flags(deep_result("u", static=True, dynamic=False)), (True, False))
        self.assertEqual(c.deep_flags({"static_js": {"status": "no_scorable_js"}, "dynamic_js": {"status": "no_js"}}),
                         (None, None))
        self.assertTrue(c.cloaking_flag(cloaking_result("u", "difference")))
        self.assertFalse(c.cloaking_flag(cloaking_result("u", "inconclusive", "partial")))
        self.assertFalse(c.cloaking_flag(cloaking_result("u", "no_signal")))
        self.assertIsNone(c.cloaking_flag(cloaking_result("u", "inconclusive", "failed")))


class RecheckPolicyTests(unittest.TestCase):
    URL = "https://evil.example/login"

    def setUp(self):
        self.table = FakeTable()
        self.cache = load_scan_cache(self.table)
        self.key = self.cache.url_hash(self.URL)

    def save(self, results):
        return self.cache.save(self.URL, scan_response(self.URL, results))

    @property
    def row(self):
        return self.table.rows[self.key]

    def test_first_request_is_not_cached(self):
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_clean_result_is_saved_with_recheck_1_and_always_rescanned(self):
        body = self.save(CLEAN)
        self.assertEqual((self.row["is_malicious"], self.row["recheck_required"], self.row["api_malicious"]),
                         (0, 1, 0))
        self.assertFalse(body["cached"])
        self.assertFalse(body["is_malicious"])
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_malicious_result_is_served_from_db_within_14_days(self):
        self.save(WEBRISK_HIT)
        self.assertEqual((self.row["recheck_required"], self.row["api_malicious"]), (0, 1))
        self.assertEqual(self.row["source"], "webrisk")
        self.row["checked_at"] = self.table.now - timedelta(days=13)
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
        self.row["checked_at"] = self.table.now - timedelta(days=15)
        self.assertIsNone(self.cache.lookup(self.URL))
        self.assertEqual(self.row["recheck_required"], 1)

    def test_rescan_overwrites_the_same_row(self):
        self.save(WEBRISK_HIT)
        self.row["checked_at"] = self.table.now - timedelta(days=15)
        self.cache.lookup(self.URL)
        body = self.save(CLEAN)
        self.assertEqual(len(self.table.rows), 1)
        self.assertEqual((self.row["is_malicious"], self.row["recheck_required"]), (0, 1))
        self.assertEqual(self.row["checked_at"], self.table.now)
        self.assertIsNone(self.row["threat_type"])
        self.assertFalse(body["is_malicious"])

    def test_hash_collision_is_rejected(self):
        self.save(WEBRISK_HIT)
        self.row["url"] = "https://other.example/"
        with self.assertRaises(self.cache.HashCollision):
            self.cache.lookup(self.URL)


class AdditionalSaveTests(unittest.TestCase):
    """추가검사(URL 모델·JS·클로킹) 결과를 같은 행에 저장하고 종합 판정을 다시 계산한다."""

    URL = "https://bit.ly/abc"

    def setUp(self):
        self.table = FakeTable()
        self.cache = load_scan_cache(self.table)
        self.key = self.cache.url_hash(self.URL)

    @property
    def row(self):
        return self.table.rows[self.key]

    def first(self, results=CLEAN):
        self.cache.save(self.URL, scan_response(self.URL, results))

    def additional(self, result):
        return self.cache.save_additional(result["scan_id"], result)

    def test_clean_everything_is_saved_in_one_row(self):
        self.first()
        self.assertEqual(self.additional(deep_result(self.URL, dynamic=False)), "deep")
        self.assertEqual(self.additional(cloaking_result(self.URL, scan_id="c" * 8)), "cloaking")
        self.assertEqual(len(self.table.rows), 1)
        r = self.row
        self.assertEqual((r["api_malicious"], r["url_model_malicious"], r["deep_malicious"], r["cloaking_malicious"]),
                         (0, 0, 0, 0))
        self.assertEqual((r["is_malicious"], r["recheck_required"]), (0, 1))
        self.assertIsNotNone(r["result_json"])

    def test_url_check_moves_to_url_model_column(self):
        self.first()
        self.additional(deep_result(self.URL, input_phish=True))
        url_json = json.loads(self.row["url_model_json"])
        deep_json = json.loads(self.row["deep_json"])
        self.assertEqual(url_json, {"input": model(True)})
        self.assertNotIn("url_model", deep_json)
        self.assertIn("static_js", deep_json)
        self.assertEqual((self.row["url_model_malicious"], self.row["deep_malicious"]), (1, 0))
        self.assertEqual((self.row["is_malicious"], self.row["recheck_required"]), (1, 0))
        self.assertEqual(self.row["source"], "url_model")
        self.assertEqual(self.row["threat_type"], "url_model_phishing")

    def test_old_worker_final_url_result_is_ignored(self):
        # 예전 worker 결과에 url_model_final(최종 URL 문자열 검사)이 있어도 저장·판정하지 않는다
        self.first()
        self.additional(deep_result(self.URL, input_phish=False, final_phish=True))
        self.assertEqual(json.loads(self.row["url_model_json"]), {"input": model(False)})
        self.assertNotIn("url_model_final", json.loads(self.row["deep_json"]))
        self.assertEqual((self.row["url_model_malicious"], self.row["is_malicious"]), (0, 0))

    def test_any_single_additional_detection_makes_url_malicious(self):
        cases = {
            "deep_static": (deep_result(self.URL, static=True), "deep_malicious", "js_static_suspicious"),
            "deep_dynamic": (deep_result(self.URL, dynamic=True), "deep_malicious", "js_dynamic_phishing"),
            "cloaking": (cloaking_result(self.URL, "difference"), "cloaking_malicious", "cloaking_difference"),
            "url_input": (deep_result(self.URL, input_phish=True), "url_model_malicious", "url_model_phishing"),
        }
        for name, (result, column, threat) in cases.items():
            with self.subTest(name):
                self.table.rows.clear()
                self.first()
                self.additional(result)
                self.assertEqual(self.row[column], 1)
                self.assertEqual((self.row["is_malicious"], self.row["recheck_required"]), (1, 0))
                self.assertIn(threat, self.row["threat_type"])

    def test_api_and_additional_threats_are_combined(self):
        self.first(WEBRISK_HIT)
        self.additional(cloaking_result(self.URL, "difference"))
        self.assertEqual(self.row["source"], "webrisk,cloaking")
        self.assertEqual(self.row["threat_type"], "SOCIAL_ENGINEERING,cloaking_difference")

    def test_malicious_by_additional_is_served_from_db_and_expires_after_14_days(self):
        self.first()
        self.additional(deep_result(self.URL, static=True))
        self.row["checked_at"] = self.table.now - timedelta(days=13)
        self.assertTrue(self.cache.lookup(self.URL)["is_malicious"])
        self.row["checked_at"] = self.table.now - timedelta(days=15)
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_new_first_scan_round_clears_previous_additional_results(self):
        self.first()
        self.additional(deep_result(self.URL, static=True))
        self.additional(cloaking_result(self.URL, "difference", scan_id="c" * 8))
        self.row["checked_at"] = self.table.now - timedelta(days=15)
        self.cache.lookup(self.URL)          # 14일 경과 → 재검사
        self.first()                          # 새 회차
        for column in ADDITIONAL:
            self.assertIsNone(self.row[column], column)
        self.assertEqual((self.row["is_malicious"], self.row["recheck_required"]), (0, 1))

    def test_url_model_only_result_keeps_deep_js(self):
        self.first()
        self.additional(deep_result(self.URL, static=True))
        self.additional({"scan_id": "u" * 8, "url": self.URL, "url_model": model(False)})
        self.assertEqual(json.loads(self.row["url_model_json"]), {"input": model(False)})
        self.assertIsNotNone(self.row["deep_json"])
        self.assertEqual((self.row["url_model_malicious"], self.row["deep_malicious"]), (0, 1))

    def test_failed_cloaking_is_saved_but_not_judged(self):
        self.first()
        self.additional(cloaking_result(self.URL, "inconclusive", "failed"))
        self.assertIsNotNone(self.row["cloaking_json"])
        self.assertIsNone(self.row["cloaking_malicious"])
        self.assertEqual(self.row["is_malicious"], 0)

    def test_additional_without_first_scan_creates_row(self):
        self.additional(deep_result(self.URL, static=True))
        self.assertIsNone(self.row["result_json"])
        self.assertIsNone(self.row["api_malicious"])
        self.assertEqual(self.row["is_malicious"], 1)
        # 1차 결과가 없으니 /api/scan은 1차 검사를 실행해야 한다
        self.assertIsNone(self.cache.lookup(self.URL))

    def test_unsaved_results(self):
        cases = [
            {"scan_id": SCAN_ID, "url": self.URL, "error": "blocked_non_public_url"},
            {"scan_id": SCAN_ID, "url": self.URL, "unknown": 1},
            "not a dict",
        ]
        for result in cases:
            self.assertIsNone(self.cache.save_additional(SCAN_ID, result), result)
        # 다른 scan_id의 결과
        self.assertIsNone(self.cache.save_additional("other", deep_result(self.URL)))
        self.assertEqual(self.table.rows, {})

    def test_hash_collision_is_rejected(self):
        self.first()
        self.row["url"] = "https://other.example/"
        with self.assertRaises(self.cache.HashCollision):
            self.additional(deep_result(self.URL))


class EndpointTests(unittest.TestCase):
    """flask 경로. 외부 API·Celery·DB는 모두 가짜."""

    URL = "https://example.com/"

    def setUp(self):
        self.lookup = Mock(return_value=None)
        self.save = Mock(side_effect=lambda url, response: {**response, "cached": False})
        self.save_additional = Mock(return_value="deep")
        self.check = Mock(side_effect=lambda name, url: CLEAN[name]["data"])
        self.async_result = Mock()
        self.redis = Mock()
        self.redis.get.return_value = None
        self.redis.set.return_value = True
        celery_app = Mock()
        celery_app.backend.client = self.redis
        stubs = {
            "url_reputation": types.SimpleNamespace(check=self.check),
            "celery": types.ModuleType("celery"),
            "celery.result": types.SimpleNamespace(AsyncResult=Mock(return_value=self.async_result)),
            "common": types.ModuleType("common"),
            "common.celery_app": types.SimpleNamespace(app=celery_app),
            "common.netguard": types.SimpleNamespace(url_is_public=Mock(return_value=True)),
            "db": types.SimpleNamespace(enabled=Mock(return_value=True)),
            "scan_cache": types.SimpleNamespace(lookup=self.lookup, save=self.save,
                                                save_additional=self.save_additional),
        }
        spec = importlib.util.spec_from_file_location("app_cache_under_test", SERVER / "app.py")
        module = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, stubs):
            spec.loader.exec_module(module)
        self.db_enabled = stubs["db"].enabled
        module.app.config["TESTING"] = True
        module.app.logger.disabled = True
        self.client = module.app.test_client()

    def post(self):
        return self.client.post("/api/scan", json={"url": self.URL})

    # ---- /api/scan ----
    def test_cached_result_skips_external_apis(self):
        self.lookup.return_value = {"status": "COMPLETED", "url": self.URL, "cached": True,
                                    "results": WEBRISK_HIT}
        response = self.post()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json["cached"])
        # assessment 없이 저장된 예전 행도 판정을 붙여 응답
        self.assertEqual(response.json["assessment"]["verdict"], "DETECTED")
        self.check.assert_not_called()
        self.save.assert_not_called()

    def test_cache_miss_scans_and_saves(self):
        response = self.post()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.check.call_count, 3)
        self.save.assert_called_once()
        self.assertFalse(response.json["cached"])
        self.assertNotIn("additional", response.json)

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

    # ---- GET /api/scan/<id> 추가검사 결과 저장 ----
    def done(self, result):
        self.async_result.state = "SUCCESS"
        self.async_result.result = result
        return self.client.get(f"/api/scan/{SCAN_ID}")

    def test_completed_additional_result_is_saved_once(self):
        result = deep_result(self.URL)
        response = self.done(result)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["result"], result)
        self.save_additional.assert_called_once_with(SCAN_ID, result)
        self.redis.set.assert_called_once_with(f"nemonemo:saved:{SCAN_ID}", "1", nx=True, ex=172800)
        # 앱이 다시 조회해도 저장은 한 번만
        self.redis.set.return_value = None
        self.done(result)
        self.save_additional.assert_called_once()

    def test_save_failure_still_returns_result_and_allows_retry(self):
        self.save_additional.side_effect = RuntimeError("db down")
        response = self.done(deep_result(self.URL))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "done")
        self.redis.delete.assert_called_once_with(f"nemonemo:saved:{SCAN_ID}")

    def test_db_disabled_does_not_save(self):
        self.db_enabled.return_value = False
        self.assertEqual(self.done(deep_result(self.URL)).status_code, 200)
        self.save_additional.assert_not_called()

    def test_pending_result_is_not_saved(self):
        self.async_result.state = "STARTED"
        self.assertEqual(self.client.get(f"/api/scan/{SCAN_ID}").json["status"], "started")
        self.save_additional.assert_not_called()


if __name__ == "__main__":
    unittest.main()
