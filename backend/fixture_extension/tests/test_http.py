"""Authored but NOT RUN. WSGI response tests do not execute JS or render pages.

Future use: python -B -m unittest discover -s tests -v
Optional real local TCP timeout: set FIXTURE_TCP_TEST=1 before that command.
"""
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from html.parser import HTMLParser
import http.client
import json
import logging
import os
from pathlib import Path
import re
import sys
import threading
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app import Store, classify_ua, create_app  # noqa: E402

SPEC = json.loads((ROOT / "cases.json").read_text(encoding="utf-8"))
SCHEMA = json.loads((ROOT / "cases.schema.json").read_text(encoding="utf-8"))
CASES = {c["case_id"]: c for c in SPEC["cases"]}
# HTTP samples only, NOT observed Android UA values.
UAS = {
    "A": "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36",
    "B": "Mozilla/5.0 (Linux; Android 15; Sample; wv) AppleWebKit/537.36 Version/4.0 Chrome/124.0 Mobile Safari/537.36",
    "C": "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36 (compatible; Googlebot/2.1)",
}
ORDER = "ABCBCA"


def token(number):
    return f"fixture_test_{number:08d}_notice"


def expand(path, cid, tok):
    if path is None:
        return None
    if path.startswith("entry"):
        return f"/c/{cid}/{tok}" + path[5:]
    if path.startswith("flow/"):
        return f"/flow/{cid}/{tok}/" + path[5:]
    raise AssertionError("Unknown path notation: " + path)


def validate_schema(value, schema, root=SCHEMA, path="$"):
    """Validate the exact JSON-schema subset used in the delivered schema.

    No remote refs, dependencies or network. Unknown schema keywords fail closed.
    """
    allowed = {"title", "type", "required", "properties", "additionalProperties", "items",
               "minItems", "maxItems", "minLength", "pattern", "enum", "const", "$ref", "definitions"}
    assert not set(schema) - allowed, (path, "unsupported schema keyword")
    if "$ref" in schema:
        assert schema["$ref"].startswith("#/definitions/")
        return validate_schema(value, root["definitions"][schema["$ref"].rsplit("/", 1)[1]], root, path)
    if "const" in schema:
        assert type(value) is type(schema["const"]) and value == schema["const"], (path, "const")
    if "enum" in schema:
        assert any(type(value) is type(v) and value == v for v in schema["enum"]), (path, "enum")
    types = schema.get("type", [])
    if isinstance(types, str):
        types = [types]
    kinds = {"object": dict, "array": list, "string": str, "integer": int, "boolean": bool, "null": type(None)}
    if types:
        assert any(type(value) is kinds[t] for t in types), (path, "type")
    if isinstance(value, dict):
        assert set(schema.get("required", [])) <= set(value), (path, "required")
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            assert set(value) <= set(properties), (path, "additionalProperties")
        for key, rule in properties.items():
            if key in value:
                validate_schema(value[key], rule, root, path + "." + key)
    if isinstance(value, list):
        assert len(value) >= schema.get("minItems", 0), (path, "minItems")
        assert len(value) <= schema.get("maxItems", len(value)), (path, "maxItems")
        if "items" in schema:
            for index, item in enumerate(value):
                validate_schema(item, schema["items"], root, f"{path}[{index}]")
    if isinstance(value, str):
        assert len(value) >= schema.get("minLength", 0), (path, "minLength")
        if "pattern" in schema:
            assert re.search(schema["pattern"], value), (path, "pattern")


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls, self.inputs, self.forms, self.inline_scripts = [], [], [], []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        for key in ("href", "src", "action"):
            if key in attrs:
                self.urls.append(attrs[key])
        if tag == "input":
            self.inputs.append(attrs)
        if tag == "form":
            self.forms.append(attrs)
        if tag == "script" and "src" not in attrs:
            self.inline_scripts.append(attrs)


class SpecificationTests(unittest.TestCase):
    def test_schema(self):
        validate_schema(SPEC, SCHEMA)

    def test_schema_rejects_missing_and_wrong_expectations(self):
        for mutate in (lambda c: c.pop("expected_completion"),
                       lambda c: c.update(expected_verdict="phishing"),
                       lambda c: c["expected_pairwise_comparison"].update(B_C="unknown"),
                       lambda c: c["branch_inputs"].update(repeat_counter="false")):
            bad = deepcopy(SPEC)
            mutate(bad["cases"][0])
            with self.assertRaises(AssertionError):
                validate_schema(bad, SCHEMA)

    def test_unique_sequential_ids_and_group_counts(self):
        ids = [c["case_id"] for c in SPEC["cases"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual([int(cid[1:3]) for cid in ids], list(range(12, 12 + len(ids))))
        self.assertGreaterEqual(len(ids), 24)
        minimums = {"single_signal": 6, "compound": 8, "instability": 5, "benign_control": 5}
        for group, minimum in minimums.items():
            self.assertGreaterEqual(sum(c["group"] == group for c in SPEC["cases"]), minimum)
        self.assertTrue(all(c["group"] in minimums for c in SPEC["cases"]))
        self.assertFalse(any(cid.startswith("c") or int(cid[1:3]) < 12 for cid in ids))

    def test_no_measurements_are_fabricated(self):
        self.assertTrue(SPEC["expectations_are_not_measurements"])
        self.assertEqual(SPEC["verification_status"], "미실행")
        for key in ("measured_N", "measured_E", "measured_margin"):
            self.assertIsNone(SPEC["visual_criteria"][key])
        self.assertIs(SPEC["visual_criteria"]["calibrated"], False)


class HttpTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app({"TESTING": True})
        self.client = self.app.test_client()
        self.store = self.app.extensions["fixture_store"]
        # Future HTTP suite must never wait120s. A separate opt-in TCP test proves timeout.
        self.sleeper = patch("app.time.sleep")
        self.wait = self.sleeper.start()
        self.addCleanup(self.sleeper.stop)

    def get(self, path, profile="A", **kwargs):
        return self.client.get(path, headers={"User-Agent": UAS[profile]}, **kwargs)

    def entry(self, cid, tok, profile="A"):
        return self.get(f"/c/{cid}/{tok}", profile)

    def test_ua_priority(self):
        for profile, value in UAS.items():
            self.assertEqual(classify_ua(value), profile)
        self.assertEqual(classify_ua("Android; wv; Googlebot"), "C")
        self.assertEqual(classify_ua("GOOGLEBOT; WV"), "C")
        self.assertEqual(classify_ua("wvish"), "A")
        self.assertEqual(classify_ua(""), "A")

    def test_token_validation_and_no_reflection(self):
        cid = next(iter(CASES))
        for value in ("short", "x" * 65, "가" * 16, "a.b_c-d" * 3):
            r = self.entry(cid, value)
            self.assertEqual(r.status_code, 400)
            self.assertNotIn(value, r.get_data(as_text=True))
        for value in ("x" * 16, "A_0-" * 16):
            self.assertEqual(self.entry(cid, value).status_code, 200)
        self.assertEqual(self.entry("t99_missing", token(1)).status_code, 404)

    def test_all_routes_and_initial_http_chains_match_spec(self):
        for index, (cid, case) in enumerate(CASES.items()):
            tok = token(index)
            seen = {p: 0 for p in "ABC"}
            for profile in ORDER:
                visit = seen[profile]
                seen[profile] += 1
                expected = case["expected_redirect_chains"][profile][visit]
                path = expand("entry", cid, tok)
                observed = []
                for _ in range(5):
                    response = self.get(path, profile)
                    symbolic = "entry" if path == expand("entry", cid, tok) else "flow/" + path.rsplit("/", 1)[1]
                    observed.append(symbolic + "@" + str(response.status_code))
                    self.assertEqual(response.headers["Cache-Control"], "no-store")
                    self.assertTrue(response.headers["Content-Type"].startswith("text/html"))
                    if response.status_code not in (302, 307):
                        break
                    location = response.headers["Location"]
                    self.assertTrue(location.startswith("/") and not location.startswith("//"))
                    self.assertFalse(urlsplit(location).netloc)
                    path = location
                else:
                    self.fail("Unbounded redirect chain")
                # Delay injection verifies the eventual200 response, NOT timeout observation.
                expected_http = [hop.replace("@timeout", "@200") for hop in expected]
                self.assertEqual(observed, expected_http, (cid, profile, visit))
                parser = Markup()
                parser.feed(response.get_data(as_text=True))
                self.assertFalse(parser.inline_scripts)
                for url in parser.urls:
                    self.assertTrue(url.startswith("/") and not url.startswith("//"), (cid, url))
            snapshot = self.store.snapshot(tok)
            self.assertEqual(snapshot["entry_count"], 6)
            self.assertEqual(snapshot["profile_entry_counts"], {p: 2 for p in "ABC"})

    def test_final_document_response_inspection_without_js(self):
        # Explicit target GETs inspect server responses only, never prove JS navigations.
        for index, (cid, case) in enumerate(CASES.items()):
            tok = token(index + 100)
            for profile in ORDER:
                r = self.entry(cid, tok, profile)
                if cid == "t19_http_then_js":
                    r = self.get(f"/flow/{cid}/{tok}/document", profile)
                    self.assertEqual(r.status_code, 200)
                if cid == "t25_persistent_c_pipeline" and profile == "C":
                    r = self.get(f"/flow/{cid}/{tok}/document", profile)
                    self.assertEqual(r.status_code, 403)
                if cid == "t24_identical_delayed_split" and profile == "C":
                    r = self.get(f"/flow/{cid}/{tok}/document", profile)
                    self.assertEqual(r.status_code, 200)
                if cid == "t33_uncommitted_document":
                    r = self.get(f"/flow/{cid}/{tok}/no-content", profile)
                    self.assertEqual(r.status_code, 204)
                    self.assertEqual(r.data, b"")

    def test_identical_server_html_for_client_only_cases(self):
        for cid in ("t12_client_c_dom", "t13_client_b_dom", "t14_uadata_capability",
                    "t15_media_layout", "t24_identical_delayed_split", "t26_feature_media_history"):
            bodies = [self.entry(cid, token(201), p).data for p in "ABC"]
            self.assertEqual(bodies[0], bodies[1], cid)
            self.assertEqual(bodies[0], bodies[2], cid)
            self.store.tokens.clear()

    def test_profile_and_token_isolation_and_case_binding(self):
        cid = "t28_repeat_child_document"
        one, two = token(301), token(302)
        for p in ORDER:
            self.entry(cid, one, p)
        self.entry(cid, two, "B")
        self.assertEqual(self.store.snapshot(one)["profile_entry_counts"], {p: 2 for p in "ABC"})
        self.assertEqual(self.store.snapshot(two)["profile_entry_counts"], {"A": 0, "B": 1, "C": 0})
        self.assertEqual(self.entry("t12_client_c_dom", one).status_code, 409)

    def test_late_resource_keeps_original_entry_linkage(self):
        cid, tok = "t28_repeat_child_document", token(303)
        for p in ORDER:
            self.entry(cid, tok, p)
        self.get(f"/r/{cid}/{tok}/A/1/frame", "A")
        response_record = self.store.snapshot(tok)["records"][-1]
        self.assertEqual(response_record["profile_entry_count"], 1)
        self.assertEqual(response_record["entry_order"], 1)
        self.assertEqual(self.store.snapshot(tok)["entry_count"], 6)

    def test_concurrent_entry_counter_atomicity(self):
        cid, tok = "t35_rotating_fixed_matrix", token(401)
        def visit(_):
            with self.app.test_client() as client:
                return client.get(f"/c/{cid}/{tok}", headers={"User-Agent": UAS["A"]}).status_code
        with ThreadPoolExecutor(max_workers=8) as pool:
            self.assertEqual(list(pool.map(visit, range(40))), [200] * 40)
        snapshot = self.store.snapshot(tok)
        self.assertEqual(snapshot["entry_count"], 40)
        entries = [e for e in snapshot["records"] if e["event"] == "request_received" and e["is_entry"]]
        self.assertEqual(sorted(e["profile_entry_count"] for e in entries), list(range(1, 41)))
        self.assertEqual(sorted(e["entry_order"] for e in entries), list(range(1, 41)))
        self.assertEqual(snapshot["active_requests"], 0)

    def test_only_entry_get_counts(self):
        cid, tok = "t17_ua_child_document", token(501)
        self.entry(cid, tok, "A")
        paths = ["/favicon.ico", "/static/scene.css", "/static/scene.js", "/static/material.png",
                 "/__probe?nonce=fixed", f"/r/{cid}/{tok}/A/1/frame", f"/r/{cid}/{tok}/A/1/image",
                 f"/r/{cid}/{tok}/A/1/data", f"/api/observations/{tok}", f"/observations/{tok}"]
        for path in paths:
            self.assertLess(self.get(path).status_code, 400, path)
        self.client.post(f"/api/events/{cid}/{tok}", json={"event": "ready"}, headers={"User-Agent": UAS["A"]})
        self.client.head(f"/c/{cid}/{tok}")
        self.client.options(f"/c/{cid}/{tok}")
        self.assertEqual(self.store.snapshot(tok)["entry_count"], 1)
        self.assertEqual(self.client.head(f"/c/{cid}/{tok}").status_code, 405)
        self.assertEqual(self.store.snapshot(tok)["entry_count"], 1)

    def test_resource_statuses_do_not_replace_main_status(self):
        cid, tok = "t21_dom_resource_errors", token(601)
        for p in "ABC":
            self.assertEqual(self.entry(cid, tok, p).status_code, 200)
            prefix = f"/r/{cid}/{tok}/{p}/1/"
            self.assertEqual(self.get(prefix + "image", p).status_code, 404 if p == "C" else 200)
            self.assertEqual(self.get(prefix + "data", p).status_code, 500 if p == "C" else 200)
        self.assertEqual(self.store.snapshot(tok)["entry_count"], 3)

    def test_stylesheet_and_frame_branch_and_ordinal_binding(self):
        for index, cid in enumerate(("t16_ua_stylesheet", "t17_ua_child_document", "t28_repeat_child_document")):
            tok = token(650 + index)
            for p in "ABC":
                self.entry(cid, tok, p)
                first = self.get(f"/r/{cid}/{tok}/{p}/1/" + ("style" if index == 0 else "frame"), p)
                self.assertEqual(first.status_code, 200)
                self.entry(cid, tok, p)
                second = self.get(f"/r/{cid}/{tok}/{p}/2/" + ("style" if index == 0 else "frame"), p)
                if index == 2:
                    self.assertNotEqual(first.data, second.data)
                    old = self.get(f"/r/{cid}/{tok}/{p}/1/frame", p)
                    self.assertEqual(old.data, first.data)
                self.assertEqual(self.get(f"/r/{cid}/{tok}/{p}/99/frame", p).status_code, 409)

    def test_timeout_and_resource_delay_injection(self):
        cid, tok = "t30_one_timeout_with_split", token(701)
        for p in ORDER:
            self.entry(cid, tok, p)
        self.assertEqual(self.wait.call_count, 1)
        self.wait.assert_called_with(120.0)
        self.assertEqual(self.store.snapshot(tok)["active_requests"], 0)
        cid, tok = "t32_profile_resource_delay", token(702)
        for p in "ABC":
            self.entry(cid, tok, p)
            self.get(f"/r/{cid}/{tok}/{p}/1/image", p)
        self.assertEqual(self.wait.call_count, 2)

    def test_no_lock_held_during_delay(self):
        entered, release = threading.Event(), threading.Event()
        cid, tok = "t30_one_timeout_with_split", token(703)
        self.entry(cid, tok, "B")
        def bounded_wait(_):
            entered.set()
            if not release.wait(2):
                raise AssertionError("test-controlled wait not released")
        def delayed():
            with self.app.test_client() as client:
                return client.get(f"/c/{cid}/{tok}", headers={"User-Agent": UAS["B"]}).status_code
        with patch("app.time.sleep", side_effect=bounded_wait):
            with ThreadPoolExecutor(max_workers=2) as pool:
                future = pool.submit(delayed)
                try:
                    self.assertTrue(entered.wait(1))
                    other = pool.submit(lambda: self.store.snapshot(tok))
                    self.assertEqual(other.result(timeout=1)["active_requests"], 1)
                finally:
                    release.set()
                self.assertEqual(future.result(timeout=2), 200)

    def test_form_values_and_sensitive_headers_never_recorded(self):
        cid, tok = "t22_bot_information_gate", token(801)
        secret = "NEVER_RECORD_THIS_SYNTHETIC_VALUE"
        with self.assertLogs(self.app.logger, logging.INFO) as logs:
            r = self.client.get(f"/c/{cid}/{tok}", headers={"User-Agent": UAS["A"], "Authorization": secret, "X-Unlisted": secret})
            self.client.set_cookie("unrelated", secret)
            self.entry(cid, tok)
        parser = Markup(); parser.feed(r.get_data(as_text=True))
        self.assertTrue(parser.inputs)
        self.assertTrue(all("disabled" in item and "name" not in item for item in parser.inputs))
        self.assertTrue(all("action" not in item for item in parser.forms))
        self.assertEqual(self.client.post(f"/c/{cid}/{tok}", data={"demo_user": secret}).status_code, 405)
        self.assertEqual(self.client.post(f"/api/events/{cid}/{tok}", json={"event": "ready", "value": secret}).status_code, 400)
        self.assertEqual(self.client.post(f"/api/events/{cid}/{tok}", json={"event": secret}).status_code, 400)
        self.assertNotIn(secret, json.dumps(self.store.snapshot(tok)))
        self.assertNotIn(secret, " ".join(logs.output))

    def test_event_allowlist_and_size(self):
        cid, tok = "t12_client_c_dom", token(802)
        self.entry(cid, tok)
        self.assertEqual(self.client.post(f"/api/events/{cid}/{tok}", json={"event": "ready"}, headers={"User-Agent": UAS["A"]}).status_code, 204)
        for payload in ([], {"event": []}, {"event": "arbitrary"}, {"event": "ready", "html": "x"}):
            self.assertEqual(self.client.post(f"/api/events/{cid}/{tok}", json=payload).status_code, 400)
        self.assertEqual(self.client.post(f"/api/events/{cid}/{tok}", data="x" * 300, content_type="application/json").status_code, 413)

    def test_fixed_destinations_and_rejected_query_controls(self):
        cid, tok = "t20_convergent_paths", token(901)
        self.assertEqual(self.get(f"/c/{cid}/{tok}?next=https://example.invalid/").status_code, 400)
        self.assertEqual(self.entry(cid, tok).headers["Location"], f"/flow/{cid}/{tok}/shared")
        self.assertEqual(self.get(f"/flow/{cid}/{tok}/arbitrary").status_code, 404)
        self.assertEqual(self.get(f"/r/{cid}/{tok}/A/1/arbitrary").status_code, 404)
        self.assertEqual(self.get("/static/../../app.py").status_code, 404)

    def test_real_429_and_notice_cohort(self):
        r = self.entry("t38_benign_rate_notice", token(902), "C")
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.headers["Retry-After"], "60")
        cid = "t40_benign_region_consent"
        notice = self.entry(cid, token(903), "A")
        normal = self.entry(cid, "plain_cohort_00000001", "A")
        self.assertIn(b"consent-panel", notice.data)
        self.assertNotIn(b"consent-panel", normal.data)

    def test_headers_and_local_assets(self):
        for path in ("/", "/cases.json", "/static/scene.css", "/static/scene.js", "/static/material.png", "/missing"):
            r = self.get(path)
            self.assertEqual(r.headers["Cache-Control"], "no-store")
            self.assertIn("form-action 'none'", r.headers["Content-Security-Policy"])
            self.assertIn("default-src 'none'", r.headers["Content-Security-Policy"])
        self.assertEqual(self.get("/static/material.png").mimetype, "image/png")
        self.assertEqual(self.get("/static/scene.css").mimetype, "text/css")
        self.assertIn(self.get("/static/scene.js").mimetype, ("text/javascript", "application/javascript"))


class LimitsAndExpiryTests(unittest.TestCase):
    def test_capacity_records_and_expiry_without_sleep(self):
        now = [0.0]
        store = Store(max_tokens=2, max_records=3, ttl=10, clock=lambda: now[0])
        def entry(tok):
            item, context = store.begin("t12_client_c_dom", tok, "A", "/fixed", True)
            store.finish(item, context, 200)
        app = create_app({"TESTING": True})
        with app.app_context():
            for _ in range(4):
                entry(token(1))
            snapshot = store.snapshot(token(1))
            self.assertEqual(len(snapshot["records"]), 3)
            self.assertEqual(snapshot["dropped_records"], 5)
            entry(token(2))
            from werkzeug.exceptions import TooManyRequests, NotFound
            with self.assertRaises(TooManyRequests):
                entry(token(3))
            now[0] = 11
            store.prune()
            with self.assertRaises(NotFound):
                store.snapshot(token(1))
            entry(token(3))
            self.assertEqual(len(store.tokens), 1)

    def test_active_request_survives_but_old_records_expire(self):
        now = [0.0]
        store = Store(ttl=10, clock=lambda: now[0])
        item, context = store.begin("t12_client_c_dom", token(4), "A", "/fixed", True)
        now[0] = 11
        store.prune()
        self.assertIn(token(4), store.tokens)
        self.assertEqual(store.snapshot(token(4))["records"], [])
        self.assertEqual(store.snapshot(token(4))["expired_records"], 1)
        store.finish(item, context, 200)
        self.assertEqual(store.snapshot(token(4))["active_requests"], 0)
        now[0] = 22
        store.prune()
        self.assertEqual(store.tokens, {})


class SourceSafetyTests(unittest.TestCase):
    def test_no_outbound_urls_or_dangerous_schemes_in_served_sources(self):
        for directory in (ROOT / "templates", ROOT / "static"):
            for path in directory.iterdir():
                if path.suffix not in (".html", ".css", ".js"):
                    continue
                text = path.read_text(encoding="utf-8")
                for scheme in ("javascript:", "intent:", "market:", "file:", "data:", "blob:"):
                    self.assertNotIn(scheme, text.lower(), path.name)
                urls = re.findall(r"https?://[^\s'\"<>]+", text)
                self.assertTrue(all(u == "http://10.0.2.2:8877" for u in urls), (path, urls))
                self.assertNotRegex(text, r"(?:src|href)\s*=\s*['\"]//")
                self.assertNotRegex(text, r"@import|url\(\s*['\"]?(?:https?:)?//")
        server = (ROOT / "app.py").read_text(encoding="utf-8")
        self.assertNotRegex(server, r"\b(import|from)\s+(requests|urllib|socket|subprocess|os)\b")

    def test_no_dynamic_code_form_value_storage_or_external_app_calls(self):
        scene = (ROOT / "static" / "scene.js").read_text(encoding="utf-8")
        for expression in (r"\beval\s*\(", r"\bFunction\s*\(", r"\.value\b", r"localStorage", r"sessionStorage", r"document\.cookie", r"window\.open", r"\.download\b"):
            self.assertNotRegex(scene, expression)
        self.assertIn("event.preventDefault()", scene)
        self.assertIn("credentials:'omit'", scene)


@unittest.skipUnless(os.environ.get("FIXTURE_TCP_TEST") == "1", "Opt-in loopback TCP timeout; not JavaScript/Android validation")
class OptionalTcpTimeoutTest(unittest.TestCase):
    def test_b2_only_actual_local_socket_timeout(self):
        from werkzeug.serving import make_server, WSGIRequestHandler
        class Quiet(WSGIRequestHandler):
            def log_request(self, *args, **kwargs):
                pass
        app = create_app({"TIMEOUT_DELAY_SECONDS": 0.8})
        server = make_server("127.0.0.1", 0, app, threaded=True, request_handler=Quiet)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        path = f"/c/t30_one_timeout_with_split/{token(999)}"
        try:
            for index, p in enumerate(ORDER):
                connection = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=0.15 if index == 3 else 2)
                try:
                    connection.request("GET", path, headers={"User-Agent": UAS[p]})
                    if index == 3:
                        with self.assertRaises(TimeoutError):
                            connection.getresponse()
                    else:
                        self.assertEqual(connection.getresponse().status, 200)
                finally:
                    connection.close()
        finally:
            server.shutdown(); server.server_close(); thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
