"""run_eval.py 결과(results.csv) 집계: 표(CSV) + 그래프(PNG). 로컬 Windows에서 실행.

    python aggregate.py --in-dir out_snapshot
    python aggregate.py --in-dir out_live

규칙
- 기법별 성능: N/A·ERROR는 계산에서 제외하고 개수만 센다.
- OR 성능: or_pred가 FAILED인 샘플은 제외하고 실험 5에서 따로 보고한다.
- 실험 2(벤 다이어그램·8패턴)는 세 기법이 모두 0/1인 샘플만 쓰고, 나머지는 "검사 불가"로 센다.
- raw.jsonl이 같은 폴더에 있으면 차단 사유(blocked_reason)와 정적 상위 스크립트 정보를 함께 읽는다.
"""
import argparse
import csv
import json
import re
import statistics
from collections import Counter
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Circle, FancyBboxPatch  # noqa: E402

plt.rcParams["font.family"] = "Malgun Gothic"
plt.rcParams["axes.unicode_minus"] = False

TECHS = ["str", "static", "dyn"]
NAMES = {"str": "문자열", "static": "JS 정적", "dyn": "JS 동적", "or": "OR 결합"}
COLORS = {"str": "#4C78A8", "static": "#F58518", "dyn": "#54A24B", "or": "#B279A2"}
TIME_COLS = ["total_ms", "str_ms", "collect_ms", "static_ms", "dyn_ms"]


# ---------------------------------------------------------------- 입력

def load(in_dir):
    with open(in_dir / "results.csv", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["label"] = int(r["label"])
    raw = {}
    raw_path = in_dir / "raw.jsonl"
    if raw_path.exists():
        with open(raw_path, encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    d = json.loads(line)
                    raw[d["sample_id"]] = d
    return rows, raw


def dataset_name(rows, in_dir):
    src = {r.get("js_source") for r in rows}
    if "inline_only" in src or "snapshot" in in_dir.name:
        return "스냅샷 (인라인 JS 기준)"
    return "라이브"


def pred(r, tech):
    v = r[f"{tech}_pred"] if tech != "or" else r["or_pred"]
    return int(v) if v in ("0", "1") else None


# ---------------------------------------------------------------- 지표

def confusion(rows, tech):
    tp = tn = fp = fn = 0
    for r in rows:
        p = pred(r, tech)
        if p is None:
            continue
        if r["label"] == 1:
            tp += p == 1
            fn += p == 0
        else:
            fp += p == 1
            tn += p == 0
    return tp, tn, fp, fn


def div(a, b):
    return a / b if b else float("nan")


def metrics(tp, tn, fp, fn):
    n = tp + tn + fp + fn
    prec, rec = div(tp, tp + fp), div(tp, tp + fn)
    return {
        "TP": tp, "TN": tn, "FP": fp, "FN": fn, "N": n,
        "Accuracy": div(tp + tn, n), "Precision": prec, "Recall": rec,
        "FPR": div(fp, fp + tn), "FNR": div(fn, fn + tp),
        "F1": div(2 * prec * rec, prec + rec) if tp else (0.0 if n else float("nan")),
    }


def fmt(v):
    if isinstance(v, float):
        return "" if v != v else f"{v:.4f}"
    return v


def write_csv(path, rows, cols=None):
    cols = cols or list(rows[0].keys())
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for r in rows:
            w.writerow({k: fmt(r.get(k, "")) for k in cols})


def pct(v):
    return "-" if v != v else f"{v * 100:.1f}%"


def print_table(rows, cols):
    widths = {c: max(len(str(c)), *(len(str(fmt(r.get(c, "")))) for r in rows)) for c in cols}
    print("  " + "  ".join(f"{c:>{widths[c]}}" for c in cols))
    for r in rows:
        print("  " + "  ".join(f"{str(fmt(r.get(c, ''))):>{widths[c]}}" for c in cols))


# ---------------------------------------------------------------- 실험 1

def exp1(rows, out, title):
    print("\n[실험 1] 개별 기법 vs OR 결합 (N/A·ERROR·FAILED 제외)")
    table = []
    for t in TECHS + ["or"]:
        m = metrics(*confusion(rows, t))
        table.append({"기법": NAMES[t], **m})
    print_table(table, ["기법", "N", "TP", "TN", "FP", "FN", "Accuracy", "Precision", "Recall", "FPR", "FNR", "F1"])
    write_csv(out / "exp1_metrics.csv", table)

    fig, ax = plt.subplots(figsize=(9, 4.8))
    labels = [NAMES[t] for t in TECHS + ["or"]][::-1]
    rec = [r["Recall"] for r in table][::-1]
    fpr = [r["FPR"] for r in table][::-1]
    y = range(len(labels))
    h = 0.38
    b1 = ax.barh([i + h / 2 for i in y], [v * 100 for v in rec], h, label="탐지율 (Recall)", color="#4C78A8")
    b2 = ax.barh([i - h / 2 for i in y], [v * 100 for v in fpr], h, label="오탐률 (FPR)", color="#E45756")
    for bars, vals in ((b1, rec), (b2, fpr)):
        for b, v in zip(bars, vals):
            ax.text(b.get_width() + 1, b.get_y() + b.get_height() / 2, pct(v), va="center", fontsize=9)
    ax.set_yticks(list(y), labels)
    ax.set_xlim(0, 112)
    ax.set_xlabel("%")
    ax.set_title(f"[{title}] 기법별 탐지율·오탐률")
    ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(out / "exp1_recall_fpr.png", dpi=150)
    plt.close(fig)


# ---------------------------------------------------------------- 실험 2

def complete(r):
    return all(pred(r, t) is not None for t in TECHS)


def exclusion_reason(r):
    """세 기법 중 하나라도 0/1이 아닌 샘플의 제외 사유 (샘플당 하나, 앞 규칙 우선)."""
    se = r["static_error"]
    if r["str_error"] == "blocked_non_public_url" or se.startswith("deep:"):
        return "차단"
    if se.startswith("deep_scan_failed"):
        return "deep_scan 작업 실패"
    if se.startswith("collect:"):
        return "방문 실패"
    if se == "no_js":
        return "JS 없음"
    parts = []
    for t, name in (("str", "문자열"), ("static", "정적"), ("dyn", "동적")):
        v = r[f"{t}_pred"]
        if v == "ERROR":
            parts.append(f"{name} ERROR")
        elif v == "N/A":
            parts.append(f"{name} N/A")
    return "+".join(parts) or "기타"


def pattern(r):
    return tuple(pred(r, t) for t in TECHS)


def exp2(rows, out, title):
    print("\n[실험 2] 상호 보완 (세 기법 모두 0/1인 샘플만 사용)")
    full = [r for r in rows if complete(r)]
    unavailable = {lab: sum(1 for r in rows if r["label"] == lab and not complete(r)) for lab in (1, 0)}
    n_fp = sum(r["label"] == 1 for r in full)
    n_fb = sum(r["label"] == 0 for r in full)
    excluded = [r for r in rows if not complete(r)]
    print(f"  대상: 피싱 {n_fp}개 / 정상 {n_fb}개, 제외: {len(excluded)}개 "
          f"(피싱 {unavailable[1]} / 정상 {unavailable[0]})")
    ex_rows = []
    ex_count = Counter((exclusion_reason(r), r["label"]) for r in excluded)
    for reason in sorted({k[0] for k in ex_count}, key=lambda x: -(ex_count[(x, 1)] + ex_count[(x, 0)])):
        ex_rows.append({"제외 사유": reason, "피싱": ex_count[(reason, 1)], "정상": ex_count[(reason, 0)],
                        "합계": ex_count[(reason, 1)] + ex_count[(reason, 0)]})
    if ex_rows:
        print_table(ex_rows, ["제외 사유", "피싱", "정상", "합계"])
        write_csv(out / "exp2_excluded.csv", ex_rows)
    print()

    # 8패턴표
    pat_rows = []
    for lab, lab_name in ((1, "피싱"), (0, "정상")):
        c = Counter(pattern(r) for r in full if r["label"] == lab)
        for p in [(a, b, d) for a in (1, 0) for b in (1, 0) for d in (1, 0)]:
            pat_rows.append({"라벨": lab_name, "문자열": "O" if p[0] else "X", "JS 정적": "O" if p[1] else "X",
                             "JS 동적": "O" if p[2] else "X", "개수": c[p]})
        pat_rows.append({"라벨": lab_name, "문자열": "검사 불가", "JS 정적": "", "JS 동적": "",
                         "개수": unavailable[lab]})
    print("  (O = 피싱 판정)")
    print_table(pat_rows, ["라벨", "문자열", "JS 정적", "JS 동적", "개수"])
    write_csv(out / "exp2_patterns.csv", pat_rows)

    phish = [r for r in full if r["label"] == 1]
    benign = [r for r in full if r["label"] == 0]
    comp = []
    for i, t in enumerate(TECHS):
        others = [j for j in range(3) if j != i]
        misses = [r for r in phish if pattern(r)[i] == 0]
        rescued = sum(1 for r in misses if any(pattern(r)[j] == 1 for j in others))
        solo_tp = sum(1 for r in phish if pattern(r)[i] == 1 and all(pattern(r)[j] == 0 for j in others))
        solo_fp = sum(1 for r in benign if pattern(r)[i] == 1 and all(pattern(r)[j] == 0 for j in others))
        comp.append({
            "기법": NAMES[t],
            "미탐 수": len(misses), "다른 기법이 추가 탐지": rescued,
            "미탐 보완율": div(rescued, len(misses)),
            "단독 탐지 수": solo_tp, "단독 탐지 기여도": div(solo_tp, len(phish)),
            "단독 오탐 수": solo_fp, "단독 탐지 대 단독 오탐": f"{solo_tp} : {solo_fp}",
        })
    print(f"\n  분모: 피싱 {len(phish)}개 / 정상 {len(benign)}개 (검사 불가 피싱 {unavailable[1]}, 정상 {unavailable[0]})")
    print_table(comp, list(comp[0].keys()))
    write_csv(out / "exp2_complement.csv", comp)

    fig, axes = plt.subplots(1, 2, figsize=(13, 6.4))
    for ax, lab, sub, none_label in ((axes[0], 1, "피싱 탐지", "전체 미탐"),
                                     (axes[1], 0, "정상 오탐", "전체 정상 판정")):
        c = Counter(pattern(r) for r in full if r["label"] == lab)
        draw_venn(ax, c)
        ax.set_title(f"{sub} (n={sum(c.values())})", fontsize=12)
        box(ax, 0.02, 0.02, f"{none_label} {c[(0, 0, 0)]}개")
        box(ax, 0.60, 0.02, f"검사 불가 {unavailable[lab]}개", color="#DDDDDD")
    fig.suptitle(f"[{title}] 기법별 상호 보완 (O 판정 영역)\n"
                 f"대상: 피싱 {n_fp}개 / 정상 {n_fb}개 (세 기법 모두 판정된 샘플), 제외 {len(excluded)}개",
                 fontsize=13)
    fig.tight_layout()
    fig.savefig(out / "exp2_venn.png", dpi=150)
    plt.close(fig)


def box(ax, x, y, text, color="#FFF3C4"):
    ax.add_patch(FancyBboxPatch((x, y), 0.36, 0.08, boxstyle="round,pad=0.01",
                                transform=ax.transAxes, fc=color, ec="#888888"))
    ax.text(x + 0.18, y + 0.04, text, transform=ax.transAxes, ha="center", va="center", fontsize=10)


def draw_venn(ax, c):
    centers = {"str": (0.37, 0.62), "static": (0.63, 0.62), "dyn": (0.50, 0.40)}
    r = 0.22
    for t, (x, y) in centers.items():
        ax.add_patch(Circle((x, y), r, fc=COLORS[t], alpha=0.30, ec=COLORS[t], lw=2))
    ax.text(0.20, 0.88, NAMES["str"], ha="center", fontsize=11, color=COLORS["str"], weight="bold")
    ax.text(0.80, 0.88, NAMES["static"], ha="center", fontsize=11, color=COLORS["static"], weight="bold")
    ax.text(0.50, 0.12, NAMES["dyn"], ha="center", fontsize=11, color=COLORS["dyn"], weight="bold")
    spots = {
        (1, 0, 0): (0.27, 0.68), (0, 1, 0): (0.73, 0.68), (0, 0, 1): (0.50, 0.28),
        (1, 1, 0): (0.50, 0.72), (1, 0, 1): (0.38, 0.46), (0, 1, 1): (0.62, 0.46),
        (1, 1, 1): (0.50, 0.56),
    }
    for p, (x, y) in spots.items():
        ax.text(x, y, str(c[p]), ha="center", va="center", fontsize=13, weight="bold")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.set_aspect("equal")
    ax.axis("off")


# ---------------------------------------------------------------- 실험 3

def exp3(rows, out, title):
    print("\n[실험 3] 누적 효과 (OR 성능 계산 대상 기준, 아직 안 더한 기법·검사 불가는 미탐지로 봄)")
    pop = [r for r in rows if r["or_pred"] != "FAILED"]
    n_p = sum(r["label"] == 1 for r in pop)
    n_b = sum(r["label"] == 0 for r in pop)
    steps = [("문자열", ["str"]), ("+ JS 정적", ["str", "static"]), ("+ JS 동적", ["str", "static", "dyn"])]
    table, prev_tp, prev_fp = [], 0, 0
    for name, techs in steps:
        hit = [r for r in pop if any(pred(r, t) == 1 for t in techs)]
        tp = sum(r["label"] == 1 for r in hit)
        fp = sum(r["label"] == 0 for r in hit)
        table.append({"단계": name, "누적 TP": tp, "추가 TP": tp - prev_tp, "누적 FP": fp,
                      "추가 FP": fp - prev_fp, "탐지율": div(tp, n_p), "오탐률": div(fp, n_b)})
        prev_tp, prev_fp = tp, fp
    print(f"  분모: 피싱 {n_p}개 / 정상 {n_b}개")
    print_table(table, list(table[0].keys()))
    write_csv(out / "exp3_cumulative.csv", table)

    fig, ax = plt.subplots(figsize=(8, 5.2))
    x = range(len(steps))
    seg_cols = [COLORS["str"], COLORS["static"], COLORS["dyn"]]
    seg_names = ["문자열", "정적 추가", "동적 추가"]
    for k in range(len(steps)):          # k번째 막대는 0..k 구간을 쌓는다
        bottom = 0
        for s in range(k + 1):
            v = table[s]["추가 TP"] / n_p * 100 if n_p else 0
            ax.bar(k, v, bottom=bottom, color=seg_cols[s], label=seg_names[s] if k == len(steps) - 1 else None)
            bottom += v
        ax.text(k, bottom + 1.5, pct(table[k]["탐지율"]), ha="center", fontsize=10, weight="bold")
    ax.plot(list(x), [r["오탐률"] * 100 for r in table], "o-", color="#E45756", lw=2, label="오탐률 (FPR)")
    for k, r in enumerate(table):
        ax.text(k + 0.08, r["오탐률"] * 100 + 2, pct(r["오탐률"]), color="#E45756", fontsize=9)
    ax.set_xticks(list(x), [s[0] for s in steps])
    ax.set_ylim(0, 110)
    ax.set_ylabel("%")
    ax.set_title(f"[{title}] 누적 탐지율과 오탐률")
    ax.legend(loc="upper left")
    fig.tight_layout()
    fig.savefig(out / "exp3_cumulative.png", dpi=150)
    plt.close(fig)


# ---------------------------------------------------------------- 실험 4

def exp4(rows, out):
    print("\n[실험 4] 판정 기준 비교 (1로 나온 기법 수, N/A·ERROR는 표 없음, FAILED 제외)")
    pop = [r for r in rows if r["or_pred"] != "FAILED"]
    table = []
    for name, k in (("1개 이상 (OR)", 1), ("2개 이상", 2), ("3개 모두", 3)):
        tp = tn = fp = fn = 0
        for r in pop:
            votes = sum(pred(r, t) == 1 for t in TECHS)
            p = votes >= k
            if r["label"] == 1:
                tp += p
                fn += not p
            else:
                fp += p
                tn += not p
        m = metrics(tp, tn, fp, fn)
        table.append({"기준": name, **{c: m[c] for c in ("TP", "FP", "FN", "TN", "Recall", "FPR", "Precision", "F1")}})
    print_table(table, list(table[0].keys()))
    write_csv(out / "criteria_compare.csv", table)
    no_js = sum(1 for r in rows if r["static_error"] == "no_js")
    print(f"  JS가 없는 샘플: {no_js}개 (피싱 {sum(1 for r in rows if r['static_error'] == 'no_js' and r['label'] == 1)}, "
          f"정상 {sum(1 for r in rows if r['static_error'] == 'no_js' and r['label'] == 0)})")


# ---------------------------------------------------------------- 실험 5

def reason_key(s):
    """ERROR 원인 묶기: 괄호 안 숫자·예외 메시지 세부 내용 제거."""
    s = re.sub(r"\(.*?\)", "", s or "").strip()
    if s.startswith("deep_scan_failed:"):
        return "deep_scan_failed:" + s.split(":", 2)[1].strip()
    if s.startswith("exception:"):
        return "exception:" + s.split(":", 2)[1].strip()
    parts = s.split(":")
    return ":".join(parts[:2]) if len(parts) > 2 else s


def exp5(rows, raw, out):
    print("\n[실험 5] 서비스 적용성")
    n = len(rows)
    status_rows, reason_rows = [], []
    for t in TECHS:
        vals = Counter(r[f"{t}_pred"] for r in rows)
        done = vals["0"] + vals["1"]
        status_rows.append({"기법": NAMES[t], "전체": n, "완료(0/1)": done, "N/A": vals["N/A"],
                            "ERROR": vals["ERROR"], "검사 완료율": div(done, n)})
        for reason, cnt in Counter(reason_key(r[f"{t}_error"]) for r in rows
                                   if r[f"{t}_pred"] == "ERROR").most_common():
            reason_rows.append({"기법": NAMES[t], "원인": reason, "개수": cnt})
    print_table(status_rows, list(status_rows[0].keys()))
    write_csv(out / "exp5_status.csv", status_rows)
    print("\n  ERROR 원인별 개수")
    if reason_rows:
        print_table(reason_rows, ["기법", "원인", "개수"])
        write_csv(out / "exp5_error_reasons.csv", reason_rows)
    else:
        print("  (없음)")

    failed = [r for r in rows if r["or_pred"] == "FAILED"]
    miss_with_error = [r for r in rows if r["label"] == 1 and r["or_pred"] == "0"
                       and any(r[f"{t}_pred"] == "ERROR" for t in TECHS)]
    print(f"\n  OR FAILED 샘플: {len(failed)}개 (그중 실제 피싱 {sum(r['label'] == 1 for r in failed)}개)")
    print(f"  검사 실패로 놓친 피싱: FAILED {sum(r['label'] == 1 for r in failed)}개"
          f" + 일부 기법 ERROR 상태에서 OR=0 {len(miss_with_error)}개")

    blocked = [r for r in rows if r["str_error"] == "blocked_non_public_url"]
    reasons = Counter((raw.get(r["sample_id"]) or {}).get("blocked_reason", "unknown") for r in blocked)
    print(f"  차단된 URL(blocked_non_public_url): {len(blocked)}개 (그중 실제 피싱 {sum(r['label'] == 1 for r in blocked)}개)")
    for k, v in reasons.most_common():
        print(f"    - {k}: {v}개")

    time_rows = []
    for c in TIME_COLS:
        vals = [float(r[c]) for r in rows if r.get(c) not in ("", None)]
        time_rows.append({"단계": c, "n": len(vals),
                          "평균(ms)": f"{statistics.mean(vals):.1f}" if vals else "",
                          "중앙값(ms)": f"{statistics.median(vals):.1f}" if vals else ""})
    print("\n  단계별 시간")
    print_table(time_rows, list(time_rows[0].keys()))
    write_csv(out / "exp5_timing.csv", time_rows)


# ---------------------------------------------------------------- 오탐 목록

def fp_cases(rows, raw, out):
    fps = [r for r in rows if r["label"] == 0 and r["or_pred"] == "1"]
    out_rows = []
    for r in fps:
        rec = raw.get(r["sample_id"]) or {}
        tops = (rec.get("static_recheck") or {}).get("top_scripts") or []
        top = tops[0] if tops else {}
        static_fp = r["static_pred"] == "1"
        out_rows.append({
            "sample_id": r["sample_id"], "url": r["url"], "final_url": r["final_url"], "bucket": r["bucket"],
            "fp_techs": "+".join(NAMES[t] for t in TECHS if r[f"{t}_pred"] == "1"),
            "str_score": r["str_score"], "static_score": r["static_score"], "dyn_score": r["dyn_score"],
            "static_top_sha256": top.get("sha256", "") if static_fp else "",
            "static_top_bytes": top.get("bytes", "") if static_fp else "",
            "static_top_score": top.get("score", "") if static_fp else "",
            "static_top_head": (top.get("head") or "").replace("\r", " ").replace("\n", " ")[:300] if static_fp else "",
        })
    cols = ["sample_id", "url", "final_url", "bucket", "fp_techs", "str_score", "static_score", "dyn_score",
            "static_top_sha256", "static_top_bytes", "static_top_score", "static_top_head"]
    write_csv(out / "fp_cases.csv", out_rows, cols)
    print(f"\n[오탐 분석] OR 기준 오탐 {len(fps)}개 → fp_cases.csv")
    for t in TECHS:
        print(f"  {NAMES[t]} 오탐 포함: {sum(r[f'{t}_pred'] == '1' for r in fps)}개")
    buckets = Counter(r["bucket"] for r in fps if r["bucket"])
    if buckets:
        for b in ("benign_login", "benign_other"):
            total = sum(1 for r in rows if r["bucket"] == b)
            print(f"  {b}: {buckets[b]}개 / {total}개")


# ---------------------------------------------------------------- 미탐 목록

THRESHOLDS = {"str": 0.5, "static": 0.6588, "dyn": 0.75}   # 서비스 운영 임계값 (문자열 / 정적 max / 동적)
NEAR = 0.05                                                 # 임계값과 이 차이 이내면 "근소하게 못 미침"

ERROR_TEXT = {
    "blocked_non_public_url": "서비스가 방문 전에 차단",
    "deep:blocked_non_public_url": "서비스가 방문 전에 차단",
    "collect:timeout": "페이지 접속 시간 초과",
    "collect:Error": "페이지 접속 실패",
    "no_js": "페이지에 JS 없음",
    "recheck_unavailable": "재확인 불가",
}
BLOCK_TEXT = {"dns_fail": "도메인이 사라져 DNS 조회 실패", "private_ip": "내부망 주소", "blocked_host": "차단 대상 호스트",
              "scheme": "http/https 아님"}

FN_COLUMN_DOC = [
    {"열": "sample_id", "의미": "샘플 ID (라이브: S001~, 스냅샷: 페이지 sha256)"},
    {"열": "url", "의미": "검사한 URL (실제 피싱 URL이므로 공유 주의)"},
    {"열": "final_url", "의미": "리다이렉트 후 최종 URL (라이브만, 방문하지 못했으면 빈 값)"},
    {"열": "bucket", "의미": "스냅샷 데이터셋의 분류 (라이브는 빈 값)"},
    {"열": "miss_type", "의미": "missed = 판정은 했지만 세 기법 모두 정상으로 봄 / failed = 세 기법 모두 판정 불가 (OR 판정 FAILED)"},
    {"열": "해석", "의미": "이 샘플을 왜 놓쳤는지 기법별로 풀어 쓴 설명"},
    {"열": "blocked_reason", "의미": "서비스가 방문 전에 차단한 이유. dns_fail = 도메인이 사라져 DNS 조회 실패"},
    {"열": "str_score / static_score / dyn_score", "의미": "각 모델의 피싱 점수 (0~1). 정적은 페이지 스크립트 점수 중 최댓값"},
    {"열": "str_pred / static_pred / dyn_pred", "의미": "1 = 피싱 판정, 0 = 정상 판정, N/A = 분석할 JS 없음, ERROR = 접속 실패·차단·모델 오류"},
    {"열": "str_error / static_error / dyn_error", "의미": "N/A·ERROR일 때 원인 (no_js, collect:timeout, deep:blocked_non_public_url 등)"},
    {"열": "임계값", "의미": "문자열 0.5, JS 정적 0.6588, JS 동적 0.75 이상이면 피싱 (서비스 운영값)"},
    {"열": "static_top_score / static_top_bytes / static_top_head", "의미": "정적 점수가 가장 높았던 스크립트의 점수, 크기(바이트), 앞부분 300자"},
]


def _tech_note(x, t):
    name = NAMES[t]
    pred, err, score = x[f"{t}_pred"], x[f"{t}_error"], x[f"{t}_score"]
    if pred in ("N/A", "ERROR"):
        reason = ERROR_TEXT.get(reason_key(err), reason_key(err) or "원인 미상")
        return f"{name}: 판정 불가({reason})"
    thr = THRESHOLDS[t]
    s = float(score)
    gap = thr - s
    level = "근소하게 못 미침" if gap <= NEAR else "기준보다 낮음"
    return f"{name}: {s:.2f} < 기준 {thr:g} ({level})"


def interpret_miss(x):
    if x["miss_type"] == "failed":
        why = BLOCK_TEXT.get(x["blocked_reason"], x["blocked_reason"] or "원인 미상")
        return (f"검사 불가 - {why}. 서비스가 방문 전에 막아 문자열·JS 정적·JS 동적 모두 판정하지 못함 "
                "(사이트가 이미 사라진 피싱)")
    notes = [_tech_note(x, t) for t in TECHS]
    near = [NAMES[t] for t in TECHS if x[f"{t}_pred"] == "0"
            and THRESHOLDS[t] - float(x[f"{t}_score"]) <= NEAR]
    head = "판정은 했지만 세 기법 모두 정상으로 봄"
    if all(x[f"{t}_pred"] in ("N/A", "ERROR") for t in ("static", "dyn")):
        head += ". JS 분석이 불가해 문자열 모델 하나로만 판정됨"
    if near:
        head += f". {'·'.join(near)}은(는) 기준에 근소하게 못 미침"
    return head + " | " + " / ".join(notes)

def fn_cases(rows, raw, out):
    """피싱인데 놓친 샘플: OR=0(missed)과 판정 불가 FAILED(failed)를 함께, miss_type으로 구분."""
    cases = [r for r in rows if r["label"] == 1 and r["or_pred"] in ("0", "FAILED")]
    out_rows = []
    for r in cases:
        rec = raw.get(r["sample_id"]) or {}
        tops = (rec.get("static_recheck") or {}).get("top_scripts") or []
        top = tops[0] if tops else {}
        out_rows.append({
            "sample_id": r["sample_id"], "url": r["url"], "final_url": r["final_url"], "bucket": r["bucket"],
            "miss_type": "missed" if r["or_pred"] == "0" else "failed",
            "blocked_reason": rec.get("blocked_reason", ""),
            **{f"{t}_{k}": r[f"{t}_{k}"] for t in TECHS for k in ("score", "pred", "error")},
            "static_top_score": top.get("score", ""), "static_top_bytes": top.get("bytes", ""),
            "static_top_head": (top.get("head") or "").replace("\r", " ").replace("\n", " ")[:300],
        })
    for x in out_rows:
        x["해석"] = interpret_miss(x)
    cols = ["sample_id", "url", "final_url", "bucket", "miss_type", "해석", "blocked_reason"] + \
           [f"{t}_{k}" for t in TECHS for k in ("score", "pred", "error")] + \
           ["static_top_score", "static_top_bytes", "static_top_head"]
    write_csv(out / "fn_cases.csv", out_rows, cols)
    write_csv(out / "fn_cases_열설명.csv", FN_COLUMN_DOC, ["열", "의미"])
    c = Counter(x["miss_type"] for x in out_rows)
    print(f"\n[미탐 분석] 피싱 미탐 {c['missed']}개 + 검사 불가 {c['failed']}개 → fn_cases.csv")
    missed = [r for r in cases if r["or_pred"] == "0"]
    for t in TECHS:
        v = Counter(r[f"{t}_pred"] for r in missed)
        print(f"  미탐 중 {NAMES[t]}: 0={v['0']} N/A={v['N/A']} ERROR={v['ERROR']}")


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in-dir", required=True)
    args = ap.parse_args()
    in_dir = Path(args.in_dir)
    rows, raw = load(in_dir)
    title = dataset_name(rows, in_dir)

    pop = [r for r in rows if r["or_pred"] != "FAILED"]
    print(f"=== {title} 집계: 전체 {len(rows)}개 "
          f"(피싱 {sum(r['label'] == 1 for r in rows)} / 정상 {sum(r['label'] == 0 for r in rows)}) ===")
    print(f"성능 계산 대상(OR, FAILED 제외): 피싱 {sum(r['label'] == 1 for r in pop)}개 / "
          f"정상 {sum(r['label'] == 0 for r in pop)}개")
    for t in TECHS:
        avail = [r for r in rows if pred(r, t) is not None]
        print(f"  {NAMES[t]} 성능 계산 대상: 피싱 {sum(r['label'] == 1 for r in avail)}개 / "
              f"정상 {sum(r['label'] == 0 for r in avail)}개")

    exp1(rows, in_dir, title)
    exp2(rows, in_dir, title)
    exp3(rows, in_dir, title)
    exp4(rows, in_dir)
    exp5(rows, raw, in_dir)
    fp_cases(rows, raw, in_dir)
    fn_cases(rows, raw, in_dir)
    print(f"\n출력 폴더: {in_dir.resolve()}")


if __name__ == "__main__":
    main()
