"""피싱 URL 탐지 통합 성능 평가 (문자열 / JS 정적 / JS 동적, OR 결합).

worker-browser 이미지의 일회성 컨테이너에서 실행한다 (서비스 코드·모델·Redis·/shared를 그대로 사용).

    docker compose run --rm --no-deps -e PYTHONPATH=/app -v ./eval:/eval worker-browser \
        python /eval/run_eval.py run --mode snapshot [--limit N] [--ids a,b] [--workers 1]
    docker compose run ... python /eval/run_eval.py parse --mode live

run   : 검사 → raw.jsonl(샘플마다 한 줄, 즉시 기록, 이미 있는 샘플은 건너뜀) → results.csv
parse : raw.jsonl만으로 results.csv 재생성 (/shared를 다시 읽지 않음)

판정값: "1" 피싱 / "0" 정상 / "N/A" 분석할 JS 없음 / "ERROR" 접속 실패·타임아웃·모델 오류
OR    : 가용 결과(0/1) 중 1이 있으면 1, 1 없이 0이 있으면 0, 없으면 FAILED
"""
import argparse
import csv
import hashlib
import json
import shutil
import sys
import threading
import time
import traceback
import uuid
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, "/app")

HERE = Path(__file__).resolve().parent
LIVE_CSV = HERE / "data" / "test_dataset_200_20261123.csv"
SNAP_DIR = HERE / "data" / "phresh_final" / "phresh_final"
SHARED = Path("/shared")

DEEP_WAIT_SEC = 200      # browser.deep_scan time_limit=180 보다 약간 길게
URL_SCAN_WAIT_SEC = 30   # browser.url_scan time_limit=15

CSV_COLUMNS = [
    "sample_id", "url", "label", "bucket",
    "str_score", "str_pred", "str_error",
    "static_score", "static_pred", "static_error",
    "dyn_score", "dyn_pred", "dyn_error",
    "or_pred", "final_url",
    "total_ms", "str_ms", "collect_ms", "static_ms", "dyn_ms",
    "js_source",
]
TECHS = ("str", "static", "dyn")


def ms_since(t):
    return round((time.perf_counter() - t) * 1000, 1)


def err_text(e):
    msg = str(e).strip().splitlines()[0][:200] if str(e).strip() else ""
    return f"{type(e).__name__}: {msg}" if msg else type(e).__name__


# ---------------------------------------------------------------- 데이터셋

def load_samples(mode, source=None):
    if mode == "live":
        out = []
        with open(source or LIVE_CSV, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                label = {"피싱": 1, "정상": 0}[r["label"].strip()]
                out.append({"sample_id": r["sample_id"], "url": r["url"], "label": label, "bucket": ""})
        return out

    snap_dir = Path(source) if source else SNAP_DIR
    js_by_page = {}
    with open(snap_dir / "js_manifest.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            js_by_page.setdefault(r["sha256"], []).append((int(r["index"]), r["js_file"]))
    out = []
    with open(snap_dir / "page_manifest.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            label = {"phish": 1, "benign": 0}[r["label"].strip()]
            js = [name for _, name in sorted(js_by_page.get(r["sha256"], []))]
            out.append({"sample_id": r["sha256"], "url": r["url"], "label": label,
                        "bucket": r["bucket"], "js_files": js, "snap_dir": str(snap_dir),
                        "html_file": (r.get("html_file") or "").strip()})
    return out


# ---------------------------------------------------------------- 정적 재확인

HEAD_CHARS = 300


def static_recheck(js_dir, static=None):
    """score_js_dir와 같은 방식으로 파일을 읽어(중복 제거) 크기 범위 안 파일 수를 센다.
    no_scorable_js를 '전부 제외'(N/A)와 '파싱 실패 포함'(ERROR)으로 나누는 데 쓴다.
    score_js_dir는 크기 범위를 보기 전에 _skip_reason(300KB 초과, 외부 공용 스크립트, 데이터 전용)으로
    먼저 거르므로 같은 순서로 세야 한다. 거른 파일은 service_skipped로 따로 센다."""
    from static_model import _skip_reason
    from static_model.js_features import MAX_BYTES, MIN_BYTES

    js_dir = Path(js_dir)
    if not js_dir.is_dir():
        return {"available": False}
    seen, small, large, in_range = set(), 0, 0, 0
    service_skipped = Counter()
    files = sorted(js_dir.glob("*.js"))
    for f in files:
        try:
            code = f.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        reason = _skip_reason(code)
        if reason:
            service_skipped[reason] += 1
            continue
        b = code.encode("utf-8", "ignore")
        h = hashlib.sha256(b).hexdigest()
        if h in seen:
            continue
        seen.add(h)
        if len(b) < MIN_BYTES:
            small += 1
        elif len(b) > MAX_BYTES:
            large += 1
        else:
            in_range += 1
    # 오탐 분석용: 점수 상위 스크립트(top_scripts)의 크기와 앞부분(라이브러리 배너 확인용)
    top_info = []
    for t in (static or {}).get("top_scripts") or []:
        f = js_dir / f"{t.get('sha256')}.js"
        info = {"sha256": t.get("sha256"), "score": t.get("score")}
        try:
            info["bytes"] = f.stat().st_size
            info["head"] = f.read_text(encoding="utf-8", errors="ignore")[:HEAD_CHARS]
        except OSError:
            info["bytes"] = None
        top_info.append(info)
    return {"available": True, "files": len(files), "unique": len(seen),
            "too_small": small, "too_large": large, "in_range": in_range,
            "service_skipped": dict(service_skipped),
            "min_bytes": MIN_BYTES, "max_bytes": MAX_BYTES, "top_scripts": top_info}


# ---------------------------------------------------------------- 검사 (run)

def blocked_reason(url):
    """netguard.url_is_public이 차단한 이유 (기록용, 판정에는 쓰지 않음).
    netguard.host_is_public과 같은 순서로 확인한다."""
    import socket
    from urllib.parse import urlparse
    from common.netguard import BLOCKED_HOSTS, _ip_is_public
    p = urlparse(url)
    if p.scheme not in ("http", "https"):
        return "scheme"
    host = (p.hostname or "").strip("[]").lower().rstrip(".")
    if not host or host in BLOCKED_HOSTS or host.endswith((".internal", ".local", ".localhost")):
        return "blocked_host"
    try:
        addrs = {i[4][0] for i in socket.getaddrinfo(host, None)}
    except OSError:
        return "dns_fail"
    if not addrs:
        return "dns_fail"
    if not all(_ip_is_public(a) for a in addrs):
        return "private_ip"
    return "unknown(now_public)"


def run_live(sample, app):
    rec = {"mode": "live", "js_source": "collected", **{k: sample[k] for k in ("sample_id", "url", "label")}}
    t0 = time.perf_counter()
    deep, deep_error = None, None
    try:
        task = app.send_task("browser.deep_scan", args=[sample["url"]])
        rec["task_id"] = task.id
        deep = task.get(timeout=DEEP_WAIT_SEC, disable_sync_subtasks=False)
    except Exception as e:  # noqa: BLE001
        deep_error = err_text(e)
    rec["deep"] = deep
    rec["deep_error"] = deep_error

    # deep_scan이 실패했거나 URL 모델 결과가 없으면 url_scan으로 문자열 결과만이라도
    if not isinstance(deep, dict) or "url_model" not in deep:
        try:
            t = time.perf_counter()
            task = app.send_task("browser.url_scan", args=[sample["url"]])
            rec["url_scan"] = task.get(timeout=URL_SCAN_WAIT_SEC, disable_sync_subtasks=False)
            rec["url_scan_ms"] = ms_since(t)
        except Exception as e:  # noqa: BLE001
            rec["url_scan"] = None
            rec["url_scan_error"] = err_text(e)

    us_model = (rec.get("url_scan") or {}).get("url_model") if isinstance(rec.get("url_scan"), dict) else None
    if (isinstance(deep, dict) and deep.get("error") == "blocked_non_public_url") or             (isinstance(us_model, dict) and us_model.get("status") == "blocked_non_public_url"):
        rec["blocked_reason"] = blocked_reason(sample["url"])
    if isinstance(deep, dict) and deep.get("scan_id") and not deep.get("error"):
        rec["static_recheck"] = static_recheck(SHARED / deep["scan_id"] / "js", deep.get("static_js"))
    rec["total_ms"] = ms_since(t0)
    return rec


def warmup():
    """모델 로드 시간이 첫 샘플 측정에 섞이지 않도록 URL·정적 모델을 미리 불러 둔다."""
    import static_model
    from url_model import score_url
    t = time.perf_counter()
    score_url("https://example.com/")
    static_model._load()
    import tasks  # noqa: F401  (run_dynamic import 비용도 미리)
    print(f"  워밍업 완료 {ms_since(t)}ms", flush=True)


def run_snapshot(sample, app):
    from static_model import score_js_dir
    from tasks import run_dynamic          # 서비스 deep_scan과 같은 sandbox 호출·대기 시간
    from url_model import score_url

    rec = {"mode": "snapshot", "js_source": "inline_only",
           **{k: sample[k] for k in ("sample_id", "url", "label", "bucket")}}
    t0 = time.perf_counter()

    t = time.perf_counter()
    try:
        rec["url_model"] = score_url(sample["url"])
    except Exception as e:  # noqa: BLE001
        rec["url_model"], rec["url_model_error"] = None, err_text(e)
    rec["str_ms"] = ms_since(t)

    scan_id = str(uuid.uuid4())             # sandbox SCAN_ID_RE: ^[0-9a-f-]{36}$
    rec["scan_id"] = scan_id
    scan_dir = SHARED / scan_id
    js_dir = scan_dir / "js"
    try:
        # 서비스 수집과 같은 형식: js/<내용 sha256>.js, 중복은 한 번만, manifest.json의 js_order
        js_dir.mkdir(parents=True)
        from collect import (HTML_NAME, MAX_FILE_BYTES, MAX_FILES, MAX_HTML_BYTES,  # 서비스 수집 상한
                             MAX_TOTAL_BYTES, SCRIPT_BODY)
        order, missing, dup, total = [], [], 0, 0
        cap = {"file_too_large": 0, "max_files": 0, "total_bytes": 0}
        for name in sample["js_files"]:
            src = Path(sample["snap_dir"]) / "js" / name
            if not src.is_file():
                missing.append(name)
                continue
            data = src.read_bytes()
            if not data:
                continue
            h = hashlib.sha256(data).hexdigest()
            if h in order:
                dup += 1
                continue
            # collect._Store.save와 같은 순서로 검사 (넘으면 그 파일만 건너뜀)
            if len(data) > MAX_FILE_BYTES:
                cap["file_too_large"] += 1
                continue
            if len(order) >= MAX_FILES:
                cap["max_files"] += 1
                continue
            if total + len(data) > MAX_TOTAL_BYTES:
                cap["total_bytes"] += 1
                continue
            (js_dir / f"{h}.js").write_bytes(data)
            order.append(h)
            total += len(data)
        # 페이지 HTML: collect._save_html과 같게 <script> 내용만 빼고 page.html로 (동적 분석이 이 DOM 위에서 JS 실행)
        html_name, html_status = None, "no_html_file"
        hsrc = Path(sample["snap_dir"]) / "html" / sample["html_file"] if sample.get("html_file") else None
        if hsrc and hsrc.is_file():
            html = hsrc.read_bytes().decode("utf-8", errors="replace")
            hdata = SCRIPT_BODY.sub(r"\1\2", html).encode("utf-8", "replace") if html else b""
            if not hdata:
                html_status = "empty"
            elif len(hdata) > MAX_HTML_BYTES or total + len(hdata) > MAX_TOTAL_BYTES:
                html_status = "skipped_by_cap"
            else:
                (scan_dir / HTML_NAME).write_bytes(hdata)
                total += len(hdata)
                html_name, html_status = HTML_NAME, "saved"
        elif hsrc:
            html_status = "missing"
        manifest = {"js_order": order}
        if html_name:
            manifest["html"] = html_name
        (scan_dir / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
        rec["js_copy"] = {"listed": len(sample["js_files"]), "copied": len(order),
                          "duplicates": dup, "missing": missing, "bytes": total,
                          "skipped_by_cap": sum(cap.values()), "cap_detail": cap,
                          "html": html_status}

        t = time.perf_counter()
        try:
            rec["static_js"] = score_js_dir(str(js_dir))
        except Exception as e:  # noqa: BLE001
            rec["static_js"], rec["static_exception"] = None, err_text(e)
        rec["static_ms"] = ms_since(t)
        rec["static_recheck"] = static_recheck(js_dir, rec["static_js"])

        t = time.perf_counter()
        rec["dynamic_js"] = run_dynamic(scan_id) if order else {"status": "no_js"}
        rec["dyn_ms"] = ms_since(t)
    except Exception as e:  # noqa: BLE001
        rec["setup_error"] = err_text(e)
    finally:
        shutil.rmtree(scan_dir, ignore_errors=True)
    rec["total_ms"] = ms_since(t0)
    return rec


# ---------------------------------------------------------------- 판정 (parse, raw만 사용)

def judge_url_model(model, fallback_reason=None):
    if isinstance(model, dict) and model.get("status") == "ok" \
            and isinstance(model.get("phishing"), bool) and model.get("score") is not None:
        return model["score"], int(model["phishing"]), ""
    if isinstance(model, dict):
        return "", "ERROR", str(model.get("status") or "invalid_result")
    return "", "ERROR", fallback_reason or "no_result"


def judge_static(static, recheck, exception=None):
    if exception:
        return "", "ERROR", f"exception:{exception}"
    if not isinstance(static, dict):
        return "", "ERROR", "no_result"
    status = static.get("status")
    if status == "ok" and isinstance(static.get("suspicious"), bool):
        return static.get("score_max", ""), int(static["suspicious"]), ""
    if status == "no_scorable_js":
        if not (recheck or {}).get("available"):
            return "", "ERROR", "recheck_unavailable"
        if recheck.get("in_range", 0) > 0:
            return "", "ERROR", f"parse_fail(in_range={recheck['in_range']})"
        skipped = sum((recheck.get("service_skipped") or {}).values())
        return "", "N/A", (f"no_scorable_js(too_small={recheck.get('too_small')},"
                           f"too_large={recheck.get('too_large')},service_skipped={skipped})")
    return "", "ERROR", str(status or "invalid_result")


def judge_dynamic(dyn):
    if not isinstance(dyn, dict):
        return "", "ERROR", "no_result"
    status = str(dyn.get("status") or "")
    if status == "no_js":
        return "", "N/A", "no_js"
    if status.startswith("error"):
        detail = dyn.get("error")
        return "", "ERROR", f"{status}:{detail}" if detail else status
    if status != "ok":
        return "", "ERROR", status or "invalid_result"
    model = dyn.get("model")
    if isinstance(model, dict) and model.get("status") == "ok" \
            and isinstance(model.get("phishing"), bool) and model.get("score") is not None:
        return model["score"], int(model["phishing"]), ""
    return "", "ERROR", f"model:{(model or {}).get('status') if isinstance(model, dict) else 'missing'}"


def or_pred(preds):
    avail = [p for p in preds if p in (0, 1)]
    if 1 in avail:
        return 1
    if 0 in avail:
        return 0
    return "FAILED"


def to_row(rec):
    row = {c: "" for c in CSV_COLUMNS}
    row.update(sample_id=rec["sample_id"], url=rec["url"], label=rec["label"],
               bucket=rec.get("bucket", ""), js_source=rec.get("js_source", ""),
               total_ms=rec.get("total_ms", ""))

    if rec["mode"] == "live":
        deep, deep_error = rec.get("deep"), rec.get("deep_error")
        # 문자열
        if isinstance(deep, dict) and "url_model" in deep:
            s = judge_url_model(deep["url_model"])
        else:
            us = rec.get("url_scan")
            s = judge_url_model(us.get("url_model") if isinstance(us, dict) else None,
                                rec.get("url_scan_error") or "url_scan_failed")
        # 정적·동적
        if not isinstance(deep, dict):
            reason = f"deep_scan_failed:{deep_error}"
            st = dy = ("", "ERROR", reason)
        elif deep.get("error"):
            st = dy = ("", "ERROR", f"deep:{deep['error']}")
        else:
            col = deep.get("collect") or {}
            row["final_url"] = col.get("final_url") or ""
            # 수집 에러(예: load 이벤트 타임아웃)여도 JS를 모았으면 서비스는 정적·동적 결과로 판정한다
            # (deep_malicious). JS가 하나도 없을 때만 수집 실패로 본다.
            if col.get("error") and not col.get("js_files"):
                st = dy = ("", "ERROR", f"collect:{col['error']}")
            elif not col.get("js_files"):
                st = dy = ("", "N/A", "no_js")
            else:
                st = judge_static(deep.get("static_js"), rec.get("static_recheck"))
                dy = judge_dynamic(deep.get("dynamic_js"))
        timing = (deep or {}).get("timing") or {} if isinstance(deep, dict) else {}
        row.update(str_ms=timing.get("url_ms", rec.get("url_scan_ms", "")),
                   collect_ms=timing.get("collect_ms", ""),
                   static_ms=timing.get("static_ms", ""),
                   dyn_ms=timing.get("dynamic_ms", ""))
    else:
        s = judge_url_model(rec.get("url_model"), rec.get("url_model_error"))
        if rec.get("setup_error"):
            st = dy = ("", "ERROR", f"setup:{rec['setup_error']}")
        elif not (rec.get("js_copy") or {}).get("copied"):
            st = dy = ("", "N/A", "no_js")
        else:
            st = judge_static(rec.get("static_js"), rec.get("static_recheck"), rec.get("static_exception"))
            dy = judge_dynamic(rec.get("dynamic_js"))
        row.update(str_ms=rec.get("str_ms", ""), static_ms=rec.get("static_ms", ""),
                   dyn_ms=rec.get("dyn_ms", ""))

    for tech, (score, pred, reason) in zip(TECHS, (s, st, dy)):
        row[f"{tech}_score"], row[f"{tech}_pred"], row[f"{tech}_error"] = score, pred, reason
    row["or_pred"] = or_pred([s[1], st[1], dy[1]])
    return row


# ---------------------------------------------------------------- 입출력

def read_raw(path):
    recs = {}
    if path.exists():
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    rec = json.loads(line)
                    recs[rec["sample_id"]] = rec
    return recs


def write_csv(out_dir, samples, recs):
    order = {s["sample_id"]: i for i, s in enumerate(samples)}
    rows = [to_row(r) for r in sorted(recs.values(), key=lambda r: order.get(r["sample_id"], 1e9))]
    with open(out_dir / "results.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=CSV_COLUMNS)
        w.writeheader()
        w.writerows(rows)
    return rows


def summarize(mode, rows):
    title = "스냅샷 (인라인 JS 기준)" if mode == "snapshot" else "라이브"
    print(f"\n=== {title}: {len(rows)}개 ===")
    for tech, name in zip(TECHS, ("문자열", "JS 정적", "JS 동적")):
        c = Counter(str(r[f"{tech}_pred"]) for r in rows)
        print(f"  {name:6s}  1={c['1']:3d}  0={c['0']:3d}  N/A={c['N/A']:3d}  ERROR={c['ERROR']:3d}")
    c = Counter(str(r["or_pred"]) for r in rows)
    print(f"  {'OR':6s}  1={c['1']:3d}  0={c['0']:3d}  FAILED={c['FAILED']:3d}")


def select(samples, args):
    if args.ids:
        want = [x.strip() for x in args.ids.split(",") if x.strip()]
        samples = [s for s in samples if any(s["sample_id"] == w or s["sample_id"].startswith(w) for w in want)]
    if args.limit:
        samples = samples[:args.limit]
    return samples


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["run", "parse"])
    ap.add_argument("--mode", choices=["live", "snapshot"], required=True)
    ap.add_argument("--out-dir")
    ap.add_argument("--workers", type=int, default=1)
    ap.add_argument("--limit", type=int)
    ap.add_argument("--input", help="데이터셋 대신 쓸 입력 (live: CSV, snapshot: 폴더). 경로 테스트용")
    ap.add_argument("--ids", help="쉼표로 구분한 sample_id (스냅샷은 sha256 앞부분도 가능)")
    args = ap.parse_args()

    out_dir = Path(args.out_dir) if args.out_dir else HERE / f"out_{args.mode}"
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_path = out_dir / "raw.jsonl"
    all_samples = load_samples(args.mode, args.input)

    if args.cmd == "run":
        from common.celery_app import app
        done = read_raw(raw_path)
        todo = [s for s in select(all_samples, args) if s["sample_id"] not in done]
        print(f"[{args.mode}] 대상 {len(todo)}개 (이미 완료 {len(done)}개 건너뜀)", flush=True)
        runner = run_live if args.mode == "live" else run_snapshot
        if args.mode == "snapshot" and todo:
            warmup()
        lock = threading.Lock()
        counter = {"n": 0}

        def work(sample):
            try:
                rec = runner(sample, app)
            except Exception as e:  # noqa: BLE001  (한 샘플 실패가 전체를 멈추지 않게)
                rec = {"mode": args.mode, "sample_id": sample["sample_id"], "url": sample["url"],
                       "label": sample["label"], "bucket": sample.get("bucket", ""),
                       "js_source": "inline_only" if args.mode == "snapshot" else "collected",
                       "runner_error": err_text(e), "traceback": traceback.format_exc()[-2000:]}
            with lock:
                with open(raw_path, "a", encoding="utf-8") as f:
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                counter["n"] += 1
                row = to_row(rec)
                print(f"  [{counter['n']}/{len(todo)}] {rec['sample_id'][:16]} label={rec['label']} "
                      f"str={row['str_pred']} static={row['static_pred']} dyn={row['dyn_pred']} "
                      f"or={row['or_pred']} {rec.get('total_ms', '')}ms", flush=True)

        with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
            list(ex.map(work, todo))

    rows = write_csv(out_dir, all_samples, read_raw(raw_path))
    summarize(args.mode, rows)
    print(f"\n결과: {out_dir / 'results.csv'}")


if __name__ == "__main__":
    main()
