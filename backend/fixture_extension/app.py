"""Offline controlled fixture extension. No scanner imports or outbound clients.

Single process, threaded server. Specifications are expectations, never results.
Only run explicitly after the authoring-only task has ended.
"""
from __future__ import annotations

import argparse
from collections import Counter, deque
from copy import deepcopy
from datetime import datetime, timezone
import json
import logging
import math
from pathlib import Path
import re
from threading import RLock
import time

from flask import Flask, abort, g, jsonify, make_response, redirect, render_template, request
from werkzeug.exceptions import HTTPException
from werkzeug.serving import WSGIRequestHandler

ROOT = Path(__file__).resolve().parent
TOKEN = re.compile(r"[A-Za-z0-9_-]{16,64}\Z", re.ASCII)
EVENTS = frozenset({"ready", "ua_c", "ua_b", "feature_present", "feature_absent",
                    "compact", "wide", "history", "navigate", "resource_ok",
                    "resource_error", "interactive", "storage_present", "storage_absent"})
HINTS = ("sec-ch-ua", "sec-ch-ua-mobile", "sec-ch-ua-platform")


def classify_ua(value):
    if "googlebot" in value.lower():
        return "C"
    if re.search(r"\bwv\b", value, re.IGNORECASE | re.ASCII):
        return "B"
    return "A"


class Store:
    """Only allowlisted observations. Active requests cannot expire mid-response."""
    def __init__(self, max_tokens=256, max_records=256, ttl=3600, clock=time.monotonic):
        self.lock = RLock()
        self.tokens = {}
        self.max_tokens, self.max_records, self.ttl, self.clock = max_tokens, max_records, ttl, clock

    def prune(self):
        with self.lock:
            now = self.clock()
            for token, item in list(self.tokens.items()):
                while item["record_times"] and now - item["record_times"][0] >= self.ttl:
                    item["record_times"].popleft()
                    item["records"].popleft()
                    item["expired_records"] += 1
                if not item["active"] and now - item["touched"] >= self.ttl:
                    del self.tokens[token]

    def append(self, item, **event):
        # Called under lock; neither raw headers nor query/body are accepted.
        item["sequence"] += 1
        if len(item["records"]) == self.max_records:
            item["dropped"] += 1
        record = dict(event, sequence=item["sequence"], server_time=datetime.now(timezone.utc).isoformat())
        item["records"].append(record)
        item["record_times"].append(self.clock())
        return record

    @staticmethod
    def entry_order_for(item, profile, ordinal):
        for record in reversed(item["records"]):
            if (record.get("event") == "request_received" and record.get("is_entry")
                    and record["profile"] == profile and record["profile_entry_count"] == ordinal):
                return record["entry_order"]
        return None  # Bounded history may already have expired; do not invent linkage.

    def begin(self, cid, token, profile, path, entry=False, hints=None, ordinal_hint=None):
        with self.lock:
            self.prune()
            item = self.tokens.get(token)
            if item is None:
                if not entry:
                    abort(404)
                if len(self.tokens) >= self.max_tokens:
                    abort(429)
                item = dict(case_id=cid, token=token, total=0, profiles=Counter(),
                    active=0, touched=self.clock(), records=deque(maxlen=self.max_records),
                    record_times=deque(maxlen=self.max_records), expired_records=0,
                    sequence=0, dropped=0)
                self.tokens[token] = item
            if item["case_id"] != cid:
                abort(409)
            if not entry and item["profiles"][profile] == 0:
                abort(409)
            if entry:
                item["total"] += 1
                item["profiles"][profile] += 1
            ordinal = item["profiles"][profile] if ordinal_hint is None else ordinal_hint
            if not 1 <= ordinal <= item["profiles"][profile]:
                abort(409)
            item["active"] += 1
            item["touched"] = self.clock()
            context = dict(case_id=cid, token=token, profile=profile,
                profile_entry_count=ordinal,
                entry_order=item["total"] if entry else self.entry_order_for(item, profile, ordinal),
                request_path=path, is_entry=entry, branch_rule_id="pending")
            self.append(item, **context, event="request_received", response_status=None,
                        client_hints=hints or {})
            return item, context

    def finish(self, item, context, status, destination=None):
        with self.lock:
            item["active"] -= 1
            item["touched"] = self.clock()
            return self.append(item, **context, event="response_ready", response_status=status,
                               redirect_path=destination)

    def client_event(self, token, cid, profile, ordinal, name):
        with self.lock:
            self.prune()
            item = self.tokens.get(token)
            if item is None or item["case_id"] != cid:
                abort(404)
            if not 1 <= ordinal <= item["profiles"][profile]:
                abort(409)
            self.append(item, event="client_report", case_id=cid, token=token,
                profile=profile, profile_entry_count=ordinal, event_name=name,
                entry_order=self.entry_order_for(item, profile, ordinal), branch_rule_id=cid + ":client")
            # Client reports do not extend TTL or assert a successful capture.

    def snapshot(self, token):
        with self.lock:
            self.prune()
            item = self.tokens.get(token)
            if item is None:
                abort(404)
            return dict(case_id=item["case_id"], token=token, entry_count=item["total"],
                profile_entry_counts={p: item["profiles"][p] for p in "ABC"},
                active_requests=item["active"], records=deepcopy(list(item["records"])),
                dropped_records=item["dropped"], expired_records=item["expired_records"],
                note="Server requests and untrusted event names; response_ready is not delivery proof.")


def plan(cid, profile, ordinal, token):
    """Finite, project-owned choices; no URL, script or content from request input."""
    number = int(cid[1:3])
    p = dict(scene="tiles", status=200, hops=[], action="none", resource="none", css=False)
    c, b, second = profile == "C", profile == "B", ordinal % 2 == 0
    if number == 12:
        p.update(scene="client", action="ua_c_dom")
    elif number == 13:
        p.update(scene="client", action="ua_b_dom")
    elif number == 14:
        p.update(scene="client", action="capability")
    elif number == 15:
        p.update(scene="responsive", action="media")
    elif number == 16:
        p.update(scene="csslayout", css=True)
    elif number == 17:
        p.update(scene="frame", resource="frame_split")
    elif number == 18:
        p.update(scene="blocked" if b else "tiles", action="c_history")
    elif number == 19:
        p.update(scene="loading", hops=["gate"], action="http_then_js")
    elif number == 20:
        p.update(scene="article" if c else "tiles", hops=["crawler", "shared"] if c else ["shared"])
    elif number == 21:
        p.update(scene="article" if c else "tiles", resource="errors" if c else "ok")
    elif number == 22:
        p.update(scene="article" if c else "login", action="c_history", resource="frame_info" if c else "none")
    elif number == 23:
        p.update(scene="blocked" if b else "tiles", status=403 if b else 200, hops=["notice"] if b else [])
    elif number == 24:
        p.update(scene="loading", action="delayed_c")
    elif number == 25:
        p.update(scene="loading" if c else "login", hops=["gate", "relay"] if c else [],
                 action="persistent_c" if c else "none")
    elif number == 26:
        p.update(scene="responsive", action="compound_feature")
    elif number == 27:
        p.update(scene="article" if c else "tiles", status=403 if b else 200)
    elif number == 28:
        p.update(scene="frame", resource="frame_repeat")
    elif number == 29:
        p.update(scene=("login" if second else "article") if c else ("article" if second else "tiles"))
    elif number == 30:
        p.update(scene="article" if c else "tiles")
    elif number == 31:
        p.update(scene="tiles", action="race")
    elif number == 32:
        p.update(scene="delayed_resource", resource="slow" if b else "ok", action="resource_layout")
    elif number == 33:
        p.update(scene="tiles", action="uncommitted")
    elif number == 34:
        p.update(scene="tiles" if second else "article", hops=[] if second else ["landing"])
    elif number == 35:
        order = {"A": ("tiles", "article"), "B": ("article", "login"), "C": ("login", "tiles")}
        p.update(scene=order[profile][int(second)])
    elif number == 36:
        p.update(scene="article" if c else "tiles")
    elif number == 37:
        p.update(scene="blocked" if b else "tiles")
    elif number == 38:
        p.update(scene="queue" if c else "tiles", status=429 if c else 200)
    elif number == 39:
        p.update(scene="accessible" if c else "tiles")
    elif number == 40:
        p.update(scene="consent" if token.endswith("_notice") and not c else "tiles")
    elif number == 41:
        p.update(scene="responsive", action="media")
    elif number == 42:
        p.update(scene="article" if c else "interactive", action="interaction" if not c else "none")
    return p


def create_app(config=None):
    app = Flask(__name__)
    app.config.update(MAX_TOKENS=256, MAX_RECORDS_PER_TOKEN=256, TOKEN_TTL_SECONDS=3600,
                      TIMEOUT_DELAY_SECONDS=120.0, RESOURCE_DELAY_SECONDS=120.0,
                      MAX_CONTENT_LENGTH=256, TESTING=False)
    if config:
        app.config.update(config)
    for key in ("MAX_TOKENS", "MAX_RECORDS_PER_TOKEN"):
        if type(app.config[key]) is not int or app.config[key] <= 0:
            raise ValueError(key)
    for key in ("TOKEN_TTL_SECONDS", "TIMEOUT_DELAY_SECONDS", "RESOURCE_DELAY_SECONDS"):
        value = app.config[key]
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 < value <= 86400:
            raise ValueError(key)
    spec = json.loads((ROOT / "cases.json").read_text(encoding="utf-8"))
    ids = {case["case_id"] for case in spec["cases"]}
    store = Store(app.config["MAX_TOKENS"], app.config["MAX_RECORDS_PER_TOKEN"], app.config["TOKEN_TTL_SECONDS"])
    app.extensions["fixture_store"] = store

    def validate(cid, token):
        if cid not in ids:
            abort(404)
        if not TOKEN.fullmatch(token):
            abort(400)

    def begin(cid, token, entry=False, ordinal_hint=None):
        validate(cid, token)
        if request.method == "HEAD":
            abort(405)
        # Query parameters never configure fixture behavior or destinations.
        if request.args:
            abort(400)
        profile = classify_ua(request.headers.get("User-Agent", ""))
        hints = {key: request.headers[key][:128] for key in HINTS if key in request.headers}
        item, context = store.begin(cid, token, profile, request.path, entry, hints, ordinal_hint)
        g.fixture_request = (item, context)
        g.rule = cid + ":" + profile
        return profile, context["profile_entry_count"]

    def scene(cid, token, profile, ordinal, choice, action=None, status=None):
        root = f"/flow/{cid}/{token}"
        resource_root = f"/r/{cid}/{token}/{profile}/{ordinal}"
        return make_response(render_template("scene.html", scene=choice["scene"],
            action=choice["action"] if action is None else action, root=root,
            resource_root=resource_root, resource=choice["resource"], css=choice["css"],
            cid=cid, token=token, profile=profile, ordinal=ordinal),
            choice["status"] if status is None else status)

    @app.after_request
    def finish(response):
        response.headers.update({"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow",
            "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"})
        if hasattr(g, "fixture_request"):
            item, context = g.fixture_request
            context["branch_rule_id"] = g.rule
            record = store.finish(item, context, response.status_code, response.headers.get("Location"))
            app.logger.info("fixture %s", json.dumps(record, ensure_ascii=True))
            del g.fixture_request
        return response

    @app.teardown_request
    def release_on_exception(exc):
        if hasattr(g, "fixture_request"):
            item, context = g.fixture_request
            store.finish(item, context, 500)
            del g.fixture_request

    @app.errorhandler(HTTPException)
    def error(exc):
        # No reflected path/query/body or exception description.
        return jsonify(error="fixture_request_rejected", status=exc.code), exc.code

    @app.get("/")
    def guide():
        return render_template("guide.html")

    @app.get("/cases.json")
    def cases():
        return jsonify(spec)

    @app.get("/healthz")
    def health():
        return jsonify(status="ready", expectations_are_not_measurements=True)

    @app.get("/__probe")
    def probe():
        # Runner compatibility only; raw UA echoed here, never persisted.
        nonce = request.args.get("nonce", "")
        if len(nonce) > 256:
            abort(400)
        return jsonify(nonce=nonce, user_agent=request.headers.get("User-Agent", ""),
            client_hints={key: request.headers[key][:128] for key in HINTS if key in request.headers})

    @app.get("/api/observations/<token>")
    def observations(token):
        if not TOKEN.fullmatch(token):
            abort(400)
        return jsonify(store.snapshot(token))

    @app.get("/observations/<token>")
    def observation_page(token):
        if not TOKEN.fullmatch(token):
            abort(400)
        return render_template("observations.html", token=token)

    @app.post("/api/events/<cid>/<token>")
    def event(cid, token):
        validate(cid, token)
        profile = classify_ua(request.headers.get("User-Agent", ""))
        if not request.is_json:
            abort(400)
        payload = request.get_json()
        if not isinstance(payload, dict) or set(payload) != {"event"} or not isinstance(payload["event"], str) or payload["event"] not in EVENTS:
            abort(400)
        ordinal = store.snapshot(token)["profile_entry_counts"][profile]
        store.client_event(token, cid, profile, ordinal, payload["event"])
        return "", 204

    @app.get("/c/<cid>/<token>")
    def entry(cid, token):
        profile, ordinal = begin(cid, token, True)
        choice = plan(cid, profile, ordinal, token)
        g.rule += ":entry"
        if cid == "t30_one_timeout_with_split" and profile == "B" and ordinal == 2:
            # Fixed B2 only. Never hold the store lock while sleeping.
            time.sleep(app.config["TIMEOUT_DELAY_SECONDS"])
        if choice["hops"]:
            return redirect(f"/flow/{cid}/{token}/" + choice["hops"][0], 302)
        response = scene(cid, token, profile, ordinal, choice)
        if choice["status"] == 429:
            response.headers["Retry-After"] = "60"
        return response

    @app.get("/flow/<cid>/<token>/<step>")
    def flow(cid, token, step):
        validate(cid, token)
        # Fixed stages only; step is not a redirect destination.
        allowed = {19: {"gate", "document"}, 20: {"crawler", "shared"},
                   23: {"notice"}, 24: {"document"}, 25: {"gate", "relay", "document"},
                   31: {f"move{i}" for i in range(1, 61)}, 33: {"no-content"}, 34: {"landing"}}
        if step not in allowed.get(int(cid[1:3]), set()):
            abort(404)
        profile, ordinal = begin(cid, token)
        choice = plan(cid, profile, ordinal, token)
        number = int(cid[1:3])
        g.rule += ":" + step
        if step in choice["hops"]:
            index = choice["hops"].index(step)
            if index + 1 < len(choice["hops"]):
                return redirect(f"/flow/{cid}/{token}/" + choice["hops"][index + 1], 307 if number == 25 else 302)
        if number == 19 and step == "document":
            choice.update(scene="article" if profile == "B" else "tiles", action="none")
        if number == 24:
            choice.update(scene="article", action="none")
        if number == 25 and step == "document":
            choice.update(scene="article", status=403, action="final_hash")
        if number == 31:
            stage = int(step[4:])
            choice.update(scene="article" if stage % 2 else "tiles",
                          action="race" if stage < 60 else "none")
        if number == 33:
            return "", 204
        return scene(cid, token, profile, ordinal, choice)

    @app.get("/r/<cid>/<token>/<profile>/<int:ordinal>/<kind>")
    def resource(cid, token, profile, ordinal, kind):
        validate(cid, token)
        if profile not in ("A", "B", "C") or kind not in ("frame", "style", "image", "data"):
            abort(404)
        # Resource paths bind the entry ordinal explicitly, without touching counters.
        observed, _ = begin(cid, token, ordinal_hint=ordinal)
        snapshot = store.snapshot(token)
        if observed != profile or not 1 <= ordinal <= snapshot["profile_entry_counts"][profile]:
            abort(409)
        choice = plan(cid, profile, ordinal, token)
        mode = choice["resource"]
        g.rule += ":resource:" + kind
        if kind == "style":
            css = ".csslayout .cards{display:block}.csslayout .card{height:90px;margin-bottom:12px}.csslayout .hero{height:48px}"
            if profile == "C":
                css = ".csslayout .cards{display:grid;grid-template-columns:54px 1fr}.csslayout .card{height:180px}.csslayout .hero{height:210px}.csslayout .card:nth-child(even){border-radius:50%}"
            return css, 200, {"Content-Type": "text/css; charset=utf-8"}
        if kind == "frame":
            child = "article" if (mode == "frame_split" and profile == "C") or mode == "frame_info" else "tiles"
            if mode == "frame_repeat":
                child = "article" if ordinal % 2 == 0 else "tiles"
            return make_response(render_template("frame.html", scene=child), 200)
        if kind == "data":
            return jsonify(fixture="controlled", available=mode != "errors"), 500 if mode == "errors" else 200
        if mode == "slow":
            time.sleep(app.config["RESOURCE_DELAY_SECONDS"])
        # Hand-authored local bitmap; error status does not replace main document status.
        return app.send_static_file("material.png") if mode != "errors" else (
            b"", 404, {"Content-Type": "image/png"})

    @app.get("/favicon.ico")
    def favicon():
        return "", 204

    return app


class PrivateRequestHandler(WSGIRequestHandler):
    def log_request(self, code="-", size="-"):
        self.log("info", "fixture response %s", code)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1", choices=("127.0.0.1", "0.0.0.0"))
    parser.add_argument("--port", default=8877, type=int)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("port must be 1..65535")
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    create_app().run(host=args.host, port=args.port, threaded=True, debug=False,
                     use_reloader=False, request_handler=PrivateRequestHandler)


if __name__ == "__main__":
    main()
