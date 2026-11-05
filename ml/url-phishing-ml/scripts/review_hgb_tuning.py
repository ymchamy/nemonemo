"""Review prepared candidates without fixing an operating FPR or retraining."""
import argparse
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import joblib
import numpy as np
import pandas as pd
from threadpoolctl import threadpool_limits

from src.data.training_data import audit_training_data, digest, load_training_weights
from src.features.url_features import FEATURE_COLUMNS
from src.models.thresholds import threshold_curve, select_threshold
from src.models.train import (write_json, validation_metrics, assert_training_context_matches,
                              require_sample_weight_only)
from src.models.tune import folders, phishing_probability


def review(run_id):
    out = folders(run_id)
    meta = json.loads((out["experiments"] / "run_metadata.json").read_text(encoding="utf-8"))
    details = json.loads((out["experiments"] / "candidate_details.json").read_text(encoding="utf-8"))
    datasets, audit = audit_training_data()
    assert audit["status"] == "passed"
    _, weight_info = load_training_weights(datasets, audit, root=ROOT)
    assert_training_context_matches(meta, audit, weight_info)
    x = pd.DataFrame(datasets["validation"])[list(FEATURE_COLUMNS)].astype(float)
    p_path = out["metrics"] / "validation_probabilities.npz"
    assert digest(p_path) == meta["probabilities_sha256"]
    assert all(digest(ROOT / p) == checksum for p, checksum in meta["source_sha256"].items())
    checks, rows, curves = [], [], {}
    with np.load(p_path) as stored, threadpool_limits(meta["config"]["native_threads"]):
        y = stored["y_true"]
        for d in details:
            name = d["candidate"]
            assert digest(d["model_path"]) == d["model_sha256"]
            restored = joblib.load(d["model_path"])
            require_sample_weight_only(restored)
            actual_p = phishing_probability(restored, x)
            saved_p = stored[name]
            assert np.array_equal(actual_p, saved_p)
            curve = threshold_curve(y, saved_p)
            curves[name] = curve
            for cap in (0.01, 0.03, 0.05, 0.10):
                best = select_threshold(curve, cap)
                metrics, pred = validation_metrics(y, actual_p, best["threshold"])
                assert all(metrics[k] == best[k] for k in ("tn", "fp", "fn", "tp"))
                assert best["fp"] <= best["allowed_fp"]
                assert np.array_equal(pred, (saved_p >= best["threshold"]).astype(int))
                rows.append({"candidate": name, **best,
                             "average_precision": metrics["average_precision"], "roc_auc": metrics["roc_auc"],
                             "fit_seconds": d["fit_seconds"], "warning_count": len(d["warnings"])})
            checks.append({"candidate": name, "probabilities_exactly_identical": True,
                           "max_absolute_probability_difference": 0.0, "rows": len(y),
                           "labels_identical_at_reviewed_thresholds": True})
    frame = pd.DataFrame(rows)
    frame.to_csv(out["metrics"] / "reviewed_candidates.csv", index=False, encoding="utf-8-sig")
    scenarios = []
    for cap in (0.01, 0.03, 0.05, 0.10):
        available = [r for r in rows if r["max_fpr"] == cap]
        best = max(available, key=lambda r: (r["tp"], -r["fp"], r["average_precision"]))
        baseline = next(r for r in available if r["candidate"] == "baseline_hgb_leaf31")
        scenarios.append({**best, "baseline_constrained_recall": baseline["recall"],
                          "baseline_constrained_threshold": baseline["threshold"],
                          "recall_gain_percentage_points": (best["recall"] - baseline["recall"]) * 100,
                          "additional_true_positives": best["tp"] - baseline["tp"]})
    pd.DataFrame(scenarios).to_csv(out["metrics"] / "scenario_leaders.csv", index=False, encoding="utf-8-sig")
    write_json(out["experiments"] / "all_candidates_reload_check.json", checks)
    write_json(out["experiments"] / "scenario_leaders.json", scenarios)
    os.environ.setdefault("MPLCONFIGDIR", str(out["experiments"] / "matplotlib_cache"))
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(9, 6))
    names = list(dict.fromkeys(["baseline_hgb_leaf31", *[r["candidate"] for r in scenarios]]))
    for name in names:
        c = curves[name]
        ax.step(c.fpr, c.recall, where="post", label=name, linewidth=1.4)
    for r in scenarios:
        ax.scatter(r["fpr"], r["recall"], color="black", s=25, zorder=4)
        ax.annotate(f"cap {r['max_fpr']:.0%}", (r["fpr"], r["recall"]), xytext=(5, 7), textcoords="offset points", fontsize=8)
    ax.set(xlim=(0, 0.12), ylim=(0.4, 1), xlabel="False positive rate on legitimate validation URLs",
           ylabel="Phishing recall", title="Validation: conditional leaders by FPR cap")
    ax.grid(alpha=0.25)
    ax.legend(fontsize=8, loc="lower right")
    fig.tight_layout()
    fig.savefig(out["figures"] / "fpr_recall_review.png", dpi=180)
    plt.close(fig)
    base = details[0]["at_threshold_0_5"]
    lines = ["HGB 소규모 튜닝 및 기존 예측 확률 임계값 검토", "",
             f"프로젝트: {ROOT}", f"실행 ID: {run_id}",
             "후보 학습: .\\.venv\\Scripts\\python.exe -m src.models.tune --prepare",
             f"결과 검토: .\\.venv\\Scripts\\python.exe scripts/review_hgb_tuning.py {run_id}",
             f"상한 확정 후 선택: .\\.venv\\Scripts\\python.exe -m src.models.tune --select-run {run_id} --max-fpr <상한비율>",
             "상태: 사용자 오탐률 상한 미확정. 아래는 조건별 후보 비교이며 최종 운영 모델/임계값을 선택하지 않았습니다.", "",
             "데이터: " + "; ".join(f"{split} {info['rows']} (정상 {info['labels']['legitimate']} / 피싱 {info['labels']['phishing']})" for split, info in audit["splits"].items()),
             "기존 로컬 PSL로 URL/도메인 중복 0 확인. 스키마/결측/무한대/숫자 변환/원본 해시 검사 통과.",
             "lex_ 특징 71개 유지. 원본 변경/재분할 없음. train만 fit, validation으로 임계값 및 후보 비교.",
             "기존 HGB leaf31 모델과 저장 확률을 재사용하고 사전 고정한 12개 후보만 추가 fit.",
             "학습률/반복 수/리프 수/최소 리프 샘플/L2 규제 비교. seed=42, early_stopping=False, native threads=8.",
             f"신규 후보 총 fit 시간: {sum(d['fit_seconds'] for d in details):.3f}초. 경고 {sum(len(d['warnings']) for d in details)}건.",
             "새 모델은 train에 balanced sample weights를 적용해 학습. 검증·임계값 평가는 가중치 없이 수행.",
             "통합 재학습/오버샘플링/교차검증 없음. 가중치 정책과 파일 해시는 실행 메타데이터에 기록.", "",
             f"FPR=FP/(TN+FP). 상한에 정상 {int(sum(y == 0))}개를 곱한 값을 내림하여 FP 예산 계산.",
             "관측된 모든 확률 경계를 검사, 같은 확률은 분리하지 않음. 확률 >= 임계값이면 피싱.",
             "선택 순서: Recall 최대, FP 최소, 모델 간 동률이면 AP 최대, 고정 후보 순서.",
             f"기존 모델 threshold=0.5: FPR {base['fpr']:.4%}, Recall {base['recall']:.4%}, FP {base['fp']}, FN {base['fn']}.", "",
             "상한 | 기존 임계값 조정 Recall | 후보 비교 최대 Recall | 변화(%p) | 실제 FPR | FP | FN | TP | 임계값 | 조건별 최상위 후보"]
    for r in scenarios:
        lines.append(f"{r['max_fpr']:.0%} | {r['baseline_constrained_recall']:.4%} | {r['recall']:.4%} | {r['recall_gain_percentage_points']:+.4f} | {r['fpr']:.4%} | {r['fp']} | {r['fn']} | {r['tp']} | {r['threshold']:.17g} | {r['candidate']}")
    lines += ["", "전체 후보별 결과(각 상한 안에서 Recall 최대화):",
              "상한 | 후보 | 임계값 | FPR | Recall | Precision | F1 | AP | FP | FN | fit 초"]
    for r in rows:
        lines.append(f"{r['max_fpr']:.0%} | {r['candidate']} | {r['threshold']:.9f} | {r['fpr']:.6f} | {r['recall']:.6f} | {r['precision']:.6f} | {r['f1']:.6f} | {r['average_precision']:.6f} | {r['fp']} | {r['fn']} | {r['fit_seconds']:.3f}")
    lines += ["", "기존 모델 행의 fit 시간 0은 재사용을 의미합니다.",
              f"모든 {len(checks)}개 Pipeline 재로드 후 검증 {len(y)}행의 확률이 정확히 일치했고 차이는 0입니다.",
              "검토한 각 상한의 임계값에서 라벨/혼동행렬/FP 예산도 검증했습니다.",
              "상한 확정 후에는 모델 폴더 decision_rule.json 임계값을 predict_proba에 적용해야 합니다.",
              "기본 pipeline.predict()는 조정된 임계값을 사용하지 않습니다.", "",
              "성능은 같은 validation으로 임계값/후보를 비교한 결과입니다. 개선은 잠정적이며 최종 테스트 성능이 아닙니다.",
              "이 FPR 제약은 검증 표본에서의 관측값이며 실제 운영 환경에서의 상한을 보장하지 않습니다.",
              "test.csv 및 external_test.csv는 이번에도 읽기/분석/평가하지 않았습니다.",
              "신규 특징 추출이나 Android 연동은 수행하지 않았습니다.", "",
              *[f"{k}: {v}" for k, v in out.items()]]
    (out["experiments"] / "threshold_tuning_review.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({"run_id": run_id, "scenarios": scenarios, "reloaded_pipelines": len(checks),
                      "report": str(out["experiments"] / "threshold_tuning_review.txt")}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id")
    review(parser.parse_args().run_id)
