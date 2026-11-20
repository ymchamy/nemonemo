"""Dedicated Android queue. Only small metadata and 64-bit hashes enter Redis."""
import os
import re
import time
import json
from uuid import UUID

from common.celery_app import app
from common.netguard import url_is_public
from compare import compare
from evidence import hash_image, MAX_IMAGE
from runner_client import RunnerClient, RunnerError

SOFT = int(os.environ.get("ANDROID_CELERY_SOFT_SECONDS", "840"))
HARD = int(os.environ.get("ANDROID_CELERY_HARD_SECONDS", "900"))
TOTAL = int(os.environ.get("ANDROID_WORKER_SECONDS", "780"))
ORDER = ("A1", "B1", "C1", "B2", "C2", "A2")
VISIT_KEYS = {"scan_id", "visit_id", "profile", "order", "started_at", "finished_at", "elapsed_ms",
              "status", "error_code", "incomplete_reasons", "capture_consistent", "phash", "configuration",
              "versions", "ua", "final_url", "document_url", "document_response_url", "document_status", "document_status_source",
              "document_generation", "http_chains", "http_redirect_count", "client_navigations",
              "same_document_navigations", "trace_truncated", "fixture_observations", "interception",
              "capture", "artifact_sha256"}


def safe_error_code(exc):
    # The Runner's 403 has one meaning: the submitted URL failed its target
    # allowlist/DNS policy. Preserve that fixed semantic without copying
    # arbitrary exception strings (which may contain URLs or credentials).
    if isinstance(exc, RunnerError) and str(exc) == "runner_http_403":
        return "runner_target_policy"
    return type(exc).__name__


def validate_report(report, scan_id, url):
    result = report.get("result", {})
    if result.get("scan_id") != scan_id or result.get("url") != url:
        raise ValueError("invalid_runner_result")
    visits = result.get("visits", [])
    if not isinstance(visits, list) or len(visits) > 6:
        raise ValueError("invalid_runner_visits")
    ids = [v.get("visit_id") for v in visits]
    if len(set(ids)) != len(ids) or any(i not in ORDER for i in ids):
        raise ValueError("invalid_runner_visits")
    if any(v.get("scan_id") != scan_id or v.get("profile") != v["visit_id"][0] or
           set(v) - VISIT_KEYS for v in visits):
        raise ValueError("invalid_runner_visit_schema")
    # The protocol contains metadata only; never blindly copy unknown runner fields to Redis.
    clean = {k: result[k] for k in ("scan_id", "url", "order", "isolation", "device_recovered", "error_code") if k in result}
    clean["visits"] = visits
    if len(json.dumps(clean, allow_nan=False).encode()) > 1024 * 1024:
        raise ValueError("runner_metadata_limit")
    return clean


@app.task(name="android.cloaking_scan", bind=True, soft_time_limit=SOFT, time_limit=HARD)
def cloaking_scan(self, url):
    scan_id = self.request.id
    if str(UUID(scan_id)) != scan_id:
        raise ValueError("invalid_scan_id")
    if not 0 < TOTAL < SOFT < HARD:
        raise ValueError("invalid_time_budget")
    out = {"scan_id": scan_id, "url": url, "kind": "android_cloaking", "visits": []}
    client, report = None, None
    deadline = time.monotonic() + TOTAL
    try:
        if not url_is_public(url):
            raise ValueError("blocked_non_public_url")
        client = RunnerClient()
        report = client.run(scan_id, url, deadline)
    except Exception as exc:
        out["error_code"] = safe_error_code(exc)
        if client:
            report = client.last_report  # retain observations already received before a connection/soft timeout
    finally:
        if client:
            try:
                client.request("DELETE", f"/v1/jobs/{scan_id}")
            except Exception:
                pass  # runner lease/watchdog cancels independently; failed recovery quarantines the device
    try:
        if report:
            out.update(validate_report(report, scan_id, url))
        for visit in out["visits"]:
            visit["phash"] = None
            sha = visit.get("artifact_sha256")
            if not isinstance(sha, str) or not re.fullmatch(r"[a-f0-9]{64}", sha):
                if visit.get("status") == "ok":
                    visit.setdefault("incomplete_reasons", []).append("artifact_missing")
                continue
            try:
                if time.monotonic() >= deadline:
                    raise ValueError("artifact_deadline")
                raw = client.request("GET", f"/v1/jobs/{scan_id}/artifacts/{sha}", limit=MAX_IMAGE,
                                     timeout=max(.1, deadline-time.monotonic()))
                visit["phash"], dimensions = hash_image(raw, sha)
                if visit.get("capture", {}).get("pixels") != dimensions:
                    raise ValueError("image_dimensions_mismatch")
            except Exception:
                visit["phash"] = None
                visit.setdefault("incomplete_reasons", []).append("artifact_unavailable")
    except Exception as exc:
        # Never copy exception strings containing target URLs, headers or credentials.
        out["error_code"] = type(exc).__name__
    for order, visit_id in enumerate(ORDER):
        if not any(v["visit_id"] == visit_id for v in out["visits"]):
            out["visits"].append({"scan_id": scan_id, "visit_id": visit_id, "profile": visit_id[0],
                                  "order": order, "status": "unavailable", "capture_consistent": False,
                                  "error_code": "not_collected", "incomplete_reasons": ["not_collected"]})
    out["comparison"] = compare(out["visits"])
    out["runner_state"] = report.get("state") if isinstance(report, dict) else "unavailable"
    if out.get("error_code") or out["runner_state"] != "done" or out.get("device_recovered") is False:
        out["comparison"]["completion"] = "partial" if any(v.get("status") == "ok" for v in out["visits"]) else "failed"
        if out["comparison"]["verdict"] == "no_signal":
            out["comparison"]["verdict"] = "inconclusive"
    out["completion"] = out["comparison"]["completion"]
    return out
