"""Conservative repeat-aware comparisons. Differences are not phishing verdicts."""
import os
import re
from urllib.parse import urlsplit

RULE_VERSION = "android-cloaking-v1-uncalibrated"
HASH = re.compile(r"^[0-9a-fA-F]{16}$")


def distance(a, b):
    if not isinstance(a, str) or not isinstance(b, str) or not HASH.fullmatch(a) or not HASH.fullmatch(b):
        return None
    return (int(a, 16) ^ int(b, 16)).bit_count()


def hostname(url):
    try:
        return urlsplit(url).hostname if url else None
    except ValueError:
        return None


def feature(v, name):
    if v.get("status") != "ok" or v.get("incomplete_reasons"):
        return None
    if name == "final_hostname":
        return hostname(v.get("final_url"))
    if name in ("http_urls", "http_hostnames"):
        chains = v.get("http_chains")
        if chains is None:
            return None
        return [[hostname(h["url"]) if name == "http_hostnames" else h["url"]
                 for h in c["hops"]] for c in chains]
    if name == "client_navigations":
        moves = v.get(name)
        return None if moves is None else [(m["kind"], m["url"]) for m in moves]
    if name == "same_document_navigations":
        moves = v.get(name)
        return None if moves is None else [(m["kind"], m["url"]) for m in moves]
    return v.get(name)


def pair(x, y, thresholds):
    out = {"verdict": "inconclusive", "visual": {"status": "unavailable"}, "features": {}}
    if len(x) != 2 or len(y) != 2:
        out["reason"] = "missing_repeats"
        return out
    visits = x + y
    captures = [v.get("capture") for v in visits]
    comparable = (all(v.get("status") == "ok" and v.get("capture_consistent")
                      and not v.get("incomplete_reasons") for v in visits)
                  and all(captures) and all(c == captures[0] for c in captures))
    hashes = [v.get("phash") for v in visits]
    if comparable and all(distance(h, h) is not None for h in hashes):
        a, b, c, d = hashes
        noise = max(distance(a, b), distance(c, d))
        effect = min(distance(a, c), distance(a, d), distance(b, c), distance(b, d))
        stable = noise <= thresholds["within_max"]
        different = stable and effect >= thresholds["between_min"] and effect - noise >= thresholds["margin_min"]
        out["visual"] = {"status": "difference" if different else "stable" if stable else "unstable",
                         "N": noise, "E": effect, "margin": effect - noise}
    names = ("final_url", "final_hostname", "document_status", "http_urls", "http_hostnames",
             "http_redirect_count", "client_navigations", "same_document_navigations")
    for name in names:
        a, b, c, d = [feature(v, name) for v in visits]
        status = ("unavailable" if any(v is None for v in (a, b, c, d)) else
                  "unstable" if a != b or c != d else "difference" if a != c else "stable")
        out["features"][name] = {"status": status, "X": [a, b], "Y": [c, d]}
    statuses = [out["visual"]["status"]] + [v["status"] for v in out["features"].values()]
    out["verdict"] = ("difference" if "difference" in statuses else
                      "no_signal" if all(s == "stable" for s in statuses) else "inconclusive")
    return out


def compare(visits, thresholds=None):
    thresholds = thresholds or {
        "within_max": int(os.environ.get("CLOAKING_WITHIN_MAX", "6")),
        "between_min": int(os.environ.get("CLOAKING_BETWEEN_MIN", "18")),
        "margin_min": int(os.environ.get("CLOAKING_MARGIN_MIN", "10")),
    }
    if any(not isinstance(n, int) or not 0 <= n <= 64 for n in thresholds.values()):
        raise ValueError("invalid_thresholds")
    groups = {p: [v for v in visits if v.get("profile") == p] for p in "ABC"}
    pairs = {f"A-{p}": pair(groups["A"], groups[p], thresholds) for p in "BC"}
    verdicts = [p["verdict"] for p in pairs.values()]
    complete = (len(visits) == 6 and all(len(g) == 2 for g in groups.values())
                and all(v.get("status") == "ok" and not v.get("incomplete_reasons")
                        and v.get("capture_consistent") and v.get("capture")
                        and distance(v.get("phash"), v.get("phash")) is not None for v in visits))
    return {"verdict": "difference" if "difference" in verdicts else
            "no_signal" if complete and all(v == "no_signal" for v in verdicts) else "inconclusive",
            "completion": "complete" if complete else "partial" if any(v.get("status") == "ok" for v in visits) else "failed",
            "calibrated": False, "rule_version": RULE_VERSION, "thresholds": thresholds,
            "pairs": pairs, "is_phishing_verdict": False}
