"""Small HGB comparison with empirical validation-FPR-constrained decisions.

--prepare fits/saves the fixed candidates without choosing an operating FPR.
--select-run RUN --max-fpr CAP selects from a prepared run without fitting again.
--max-fpr CAP performs both stages in one command.
"""
import argparse
import csv
from datetime import datetime, timezone
import importlib.metadata
import json
import os
from pathlib import Path
import sys
from time import perf_counter
import uuid
import warnings

import joblib
import numpy as np
import pandas as pd
from threadpoolctl import threadpool_limits

from src.data.training_data import ROOT, LABEL_MAP, audit_training_data, digest, load_training_weights
from src.features.url_features import FEATURE_COLUMNS
from src.models.hgb_tuning import build_hgb_candidates
from src.models.thresholds import threshold_curve, select_threshold
from src.models.train import (validation_metrics, write_json, fit_with_sample_weights,
                              assert_training_context_matches, require_sample_weight_only,
                              verify_weighting_files_unchanged)


def folders(run_id):
    if Path(run_id).name != run_id or "/" in run_id or "\\" in run_id:
        raise ValueError("Invalid run ID")
    return {"models": ROOT / "models" / run_id,
            "metrics": ROOT / "reports/metrics" / run_id,
            "figures": ROOT / "reports/figures" / run_id,
            "experiments": ROOT / "reports/experiments" / run_id}


def phishing_probability(pipeline, x):
    return pipeline.predict_proba(x)[:, list(pipeline.classes_).index(1)]


def prepare():
    config_path = ROOT / "configs/hgb_tuning.json"
    if not config_path.is_file():
        raise SystemExit("Tuning settings were reset. Train a new baseline and create configs/hgb_tuning.json before tuning. See README.txt.")
    config = json.loads(config_path.read_text(encoding="utf-8"))
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S_%fZ") + "_hgb_" + uuid.uuid4().hex[:8]
    out = folders(run_id)
    for folder in out.values():
        folder.mkdir(parents=True, exist_ok=False)
    print(f"Preparing run: {run_id}", flush=True)
    write_json(out["experiments"] / "config.json", config)
    rows, audit = audit_training_data()
    write_json(out["experiments"] / "data_audit.json", audit)
    if audit["status"] != "passed":
        raise ValueError("Data audit failed; no model was fitted")
    sample_weights, weight_info = load_training_weights(rows, audit, root=ROOT)
    write_json(out["experiments"] / "training_weighting.json", weight_info)
    frames = {k: pd.DataFrame(v) for k, v in rows.items()}
    x = {k: v[list(FEATURE_COLUMNS)].astype(float) for k, v in frames.items()}
    y = {k: v.status.map(LABEL_MAP).to_numpy(dtype=int) for k, v in frames.items()}
    baseline = folders(config["baseline_run"])
    previous = json.loads((baseline["models"] / "metadata.json").read_text(encoding="utf-8"))
    baseline_path = baseline["models"] / "pipeline.joblib"
    if digest(baseline_path) != previous["model_sha256"]:
        raise ValueError("Baseline model hash mismatch")
    if previous["feature_names_in_order"] != list(FEATURE_COLUMNS):
        raise ValueError("Baseline feature order mismatch")
    assert_training_context_matches(previous, audit, weight_info)
    predictions_path = baseline["metrics"] / "validation_predictions.csv"
    # Python float parsing preserves the exact serialized binary64 values.
    with predictions_path.open(encoding="utf-8-sig", newline="") as stream:
        previous_rows = list(csv.DictReader(stream))
    baseline_p = np.array([float(r["phishing_probability"]) for r in previous_rows])
    if ([r["url"] for r in previous_rows] != frames["validation"].url.tolist()
            or not np.array_equal([int(r["y_true"]) for r in previous_rows], y["validation"])):
        raise ValueError("Baseline prediction rows/labels are not aligned")
    with threadpool_limits(config["native_threads"]):
        baseline_pipeline = joblib.load(baseline_path)
        require_sample_weight_only(baseline_pipeline)
        if not np.array_equal(phishing_probability(baseline_pipeline, x["validation"]), baseline_p):
            raise ValueError("Stored baseline probabilities differ from reloaded model")
    summaries, all_p, curves = [], {}, []
    specs = [("baseline_hgb_leaf31", baseline_pipeline), *list(build_hgb_candidates(config))]
    for name, pipeline in specs:
        is_baseline = name == "baseline_hgb_leaf31"
        with threadpool_limits(config["native_threads"]), warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            seconds = 0.0
            if not is_baseline:
                print(f"Fitting {name}", flush=True)
                start = perf_counter()
                fit_with_sample_weights(pipeline, x["train"], y["train"], sample_weights)
                seconds = perf_counter() - start
            start = perf_counter()
            p = baseline_p if is_baseline else phishing_probability(pipeline, x["validation"])
            predict_seconds = 0.0 if is_baseline else perf_counter() - start
        metrics, _ = validation_metrics(y["validation"], p)
        curve = threshold_curve(y["validation"], p)
        curves.append(curve.assign(candidate=name))
        all_p[name] = p
        path = out["models"] / (name + ".joblib")
        joblib.dump(pipeline, path, compress=3)
        summary = {"candidate": name, "baseline_reused": is_baseline,
                   "training_weighted": True, "validation_weighted": False,
                   "fit_seconds": seconds, "validation_predict_seconds": predict_seconds,
                   "at_threshold_0_5": {**metrics, "fpr": metrics["fp"] / (metrics["fp"] + metrics["tn"])},
                   "model_parameters": pipeline.named_steps["model"].get_params(deep=False),
                   "warnings": [{"category": w.category.__name__, "message": str(w.message)} for w in caught],
                   "model_path": str(path), "model_sha256": digest(path)}
        summaries.append(summary)
        write_json(out["experiments"] / "candidate_details.json", summaries)
        print(f"  fit={seconds:.3f}s, warnings={len(caught)}, AUC={metrics['roc_auc']:.6f}", flush=True)
    np.savez_compressed(out["metrics"] / "validation_probabilities.npz", y_true=y["validation"], **all_p)
    pd.DataFrame({"csv_line": np.arange(2, len(y["validation"]) + 2),
                  "url": frames["validation"].url, "y_true": y["validation"],
                  **all_p}).to_csv(out["metrics"] / "all_validation_probabilities.csv", index=False, encoding="utf-8-sig")
    all_curves = pd.concat(curves, ignore_index=True)
    all_curves.to_csv(out["metrics"] / "threshold_curves.csv", index=False, encoding="utf-8-sig")
    profiles = [{"candidate": name, **select_threshold(threshold_curve(y["validation"], p), cap)}
                for name, p in all_p.items() for cap in (0.01, 0.03, 0.05, 0.1)]
    pd.DataFrame(profiles).to_csv(out["metrics"] / "fpr_profiles.csv", index=False, encoding="utf-8-sig")
    baseline_review = [r for r in profiles if r["candidate"] == "baseline_hgb_leaf31"]
    write_json(out["experiments"] / "baseline_threshold_review.json", baseline_review)
    versions = {d.metadata["Name"]: d.version for d in importlib.metadata.distributions()}
    (out["experiments"] / "requirements.lock.txt").write_text(
        "\n".join(f"{k}=={v}" for k, v in sorted(versions.items())) + "\n", encoding="utf-8")
    data_hashes = {k: digest(v["path"]) for k, v in audit["splits"].items()}
    if any(v["sha256"] != data_hashes[k] for k, v in audit["splits"].items()):
        raise ValueError("Data changed during the run")
    verify_weighting_files_unchanged(weight_info)
    metadata = {
        "run_id": run_id, "status": "prepared_without_operating_cap_selection", "config": config,
        "project_root": str(ROOT), "python": sys.version, "python_executable": sys.executable,
        "library_versions": versions, "data_sha256": data_hashes,
        "feature_names_in_order": list(FEATURE_COLUMNS), "label_mapping": LABEL_MAP,
        "fit_splits": ["train"], "selection_split": "validation", "refit_on_train_plus_validation": False,
        "training_weighting": weight_info, "validation_weighted": False,
        "threshold_selection_weighted": False,
        "test_csv_loaded": False, "external_test_csv_loaded": False,
        "baseline_model_sha256": previous["model_sha256"],
        "baseline_predictions_sha256": digest(predictions_path),
        "probabilities_sha256": digest(out["metrics"] / "validation_probabilities.npz"),
        "source_sha256": {p: digest(ROOT / p) for p in ["configs/hgb_tuning.json",
            "src/models/tune.py", "src/models/train.py", "src/models/thresholds.py", "src/models/hgb_tuning.py",
            "src/data/training_data.py", "src/data/split_combined_datasets.py",
            "src/data/registered_domain.py", "src/features/url_features.py"]},
        "outputs": {k: str(v) for k, v in out.items()},
    }
    write_json(out["experiments"] / "run_metadata.json", metadata)
    print(f"Prepared {run_id}: baseline reused plus {len(specs)-1} fitted candidates", flush=True)
    return run_id


def select(run_id, max_fpr):
    out = folders(run_id)
    meta = json.loads((out["experiments"] / "run_metadata.json").read_text(encoding="utf-8"))
    # Refuse overwrites so an earlier selection/threshold remains reviewable.
    if (out["models"] / "pipeline.joblib").exists():
        raise FileExistsError("This run already has a selected model; start a new run to preserve it")
    details = json.loads((out["experiments"] / "candidate_details.json").read_text(encoding="utf-8"))
    probability_path = out["metrics"] / "validation_probabilities.npz"
    if digest(probability_path) != meta["probabilities_sha256"]:
        raise ValueError("Saved validation probabilities changed")
    with np.load(probability_path) as stored:
        y = stored["y_true"].copy()
        probability = {d["candidate"]: stored[d["candidate"]].copy() for d in details}
    rows = []
    for detail in details:
        name = detail["candidate"]
        selected = select_threshold(threshold_curve(y, probability[name]), max_fpr)
        measured, _ = validation_metrics(y, probability[name], selected["threshold"])
        if any(measured[k] != selected[k] for k in ("tn", "fp", "fn", "tp")):
            raise AssertionError("Threshold curve and actual decisions disagree")
        rows.append({"candidate": name, **selected, "roc_auc": measured["roc_auc"],
                     "average_precision": measured["average_precision"], "fit_seconds": detail["fit_seconds"],
                     "validation_predict_seconds": detail["validation_predict_seconds"],
                     "warning_count": len(detail["warnings"])})
    best = max(rows, key=lambda r: (r["tp"], -r["fp"], r["average_precision"]))
    name, threshold = best["candidate"], best["threshold"]
    detail = next(d for d in details if d["candidate"] == name)
    if digest(detail["model_path"]) != detail["model_sha256"]:
        raise ValueError("Candidate model hash changed")
    pipeline = joblib.load(detail["model_path"])
    # Re-audit only train/validation; this stage never calls fit.
    data, audit = audit_training_data()
    if audit["status"] != "passed" or any(v["sha256"] != meta["data_sha256"][k] for k, v in audit["splits"].items()):
        raise ValueError("Development data no longer match preparation")
    _, weight_info = load_training_weights(data, audit, root=ROOT)
    assert_training_context_matches(meta, audit, weight_info)
    require_sample_weight_only(pipeline)
    frame = pd.DataFrame(data["validation"])
    x = frame[list(FEATURE_COLUMNS)].astype(float)
    model_path = out["models"] / "pipeline.joblib"
    joblib.dump(pipeline, model_path, compress=3)
    with threadpool_limits(meta["config"]["native_threads"]):
        restored = joblib.load(model_path)
        restored_p = phishing_probability(restored, x)
    original_p = probability[name]
    original_labels = (original_p >= threshold).astype(int)
    restored_labels = (restored_p >= threshold).astype(int)
    reload_check = {"labels_identical": bool(np.array_equal(original_labels, restored_labels)),
                    "probabilities_exactly_identical": bool(np.array_equal(original_p, restored_p)),
                    "max_absolute_probability_difference": float(np.max(np.abs(original_p - restored_p))),
                    "rows": len(y), "threshold": threshold}
    if not reload_check["labels_identical"] or not reload_check["probabilities_exactly_identical"]:
        raise AssertionError("Reload predictions differ")
    decision = {"threshold": threshold, "rule": "phishing_probability >= threshold", "positive_class": 1,
                "max_fpr": float(max_fpr), "allowed_fp": best["allowed_fp"],
                "notice": "Use predict_proba and this threshold. Pipeline.predict uses the estimator's default decision rule."}
    write_json(out["models"] / "decision_rule.json", decision)
    pd.DataFrame(rows).to_csv(out["metrics"] / "constrained_candidates.csv", index=False, encoding="utf-8-sig")
    pd.DataFrame({"csv_line": np.arange(2, len(y) + 2), "url": frame.url, "y_true": y,
                  "y_pred": original_labels, "phishing_probability": original_p}).to_csv(
                      out["metrics"] / "validation_predictions.csv", index=False, encoding="utf-8-sig")
    write_json(out["metrics"] / "best_validation_metrics.json", best)
    write_json(out["experiments"] / "reload_check.json", reload_check)
    command = f'.\\.venv\\Scripts\\python.exe -m src.models.tune --max-fpr {max_fpr}'
    selected_meta = {**meta, "status": "completed", "command": command,
                     "selected_candidate": name, "threshold": threshold, "max_fpr": float(max_fpr),
                     "decision_rule": decision, "model_parameters": detail["model_parameters"],
                     "selection_rule": meta["config"]["selection_rule"], "reload_check": reload_check,
                     "model_sha256": digest(model_path), "metrics": best,
                     "completed_at_utc": datetime.now(timezone.utc).isoformat(),
                     "limitation": "Empirical FPR constraint on reused selection validation; not a population guarantee or final test score"}
    verify_weighting_files_unchanged(weight_info)
    write_json(out["models"] / "metadata.json", selected_meta)
    write_json(out["experiments"] / "selection_metadata.json", selected_meta)
    os.environ.setdefault("MPLCONFIGDIR", str(out["experiments"] / "matplotlib_cache"))
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from sklearn.metrics import ConfusionMatrixDisplay
    fig, ax = plt.subplots(figsize=(7, 5.5))
    ConfusionMatrixDisplay(np.array([[best["tn"], best["fp"]], [best["fn"], best["tp"]]]),
                           display_labels=["Legitimate (0)", "Phishing (1)"]).plot(ax=ax, cmap="Blues", colorbar=False)
    ax.set_title(f"Validation: {name}\nFPR cap={float(max_fpr):.1%}, threshold={threshold:.6f}", fontsize=10)
    fig.tight_layout()
    fig.savefig(out["figures"] / "confusion_matrix.png", dpi=180)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 5.5))
    for candidate in dict.fromkeys(["baseline_hgb_leaf31", name]):
        curve = threshold_curve(y, probability[candidate])
        ax.step(curve.fpr, curve.recall, where="post", label=candidate)
    ax.axvline(float(max_fpr), color="gray", linestyle="--", label="FPR cap")
    ax.scatter([best["fpr"]], [best["recall"]], color="black", zorder=5)
    ax.set(xlabel="False positive rate (legitimate URLs)", ylabel="Phishing recall",
           xlim=(0, min(1, max(0.12, float(max_fpr) * 1.2))), ylim=(0, 1), title="Validation operating trade-off")
    ax.legend(fontsize=8)
    ax.grid(alpha=0.25)
    fig.tight_layout()
    fig.savefig(out["figures"] / "fpr_recall.png", dpi=180)
    plt.close(fig)
    base_detail = details[0]["at_threshold_0_5"]
    base_constrained = rows[0]
    lines = ["HGB 소규모 튜닝 및 오탐률 제한 임계값 선택 보고서", "",
             f"프로젝트: {ROOT}", f"실행: {run_id}", f"재실행: {command}",
             f"목표: 검증 정상 URL 오탐률 <= {float(max_fpr):.2%}에서 피싱 Recall 최대화.",
             f"정상 {best['tn'] + best['fp']}개 중 허용 FP: {best['allowed_fp']}개. FPR=FP/(TN+FP).",
             "임계값은 관측 확률의 모든 결정 경계를 검사하며 동점 확률은 함께 분류합니다.",
             "임계값 동률: Recall 최대, FP 최소, 임계값 최대. 모델 동률: Recall 최대, FP 최소, AP 최대, 후보 순서.",
             "기존 모델/예측 확률 재사용 1개 + 사전 고정 HGB 후보 12개. 학습률/반복/리프 수/최소 리프 샘플/L2 규제 비교.",
             f"train {audit['splits']['train']['rows']}개에만 fit. validation {len(y)}개로 임계값 및 모델 선택. seed={meta['config']['random_state']}, early_stopping=False, native threads={meta['config']['native_threads']}.",
             "특징 71개 유지. train에서 산출한 balanced 가중치를 최종 분류기 model__sample_weight로 한 번만 적용합니다.",
             f"학습 클래스 가중치: {json.dumps(weight_info['weights_by_status'], ensure_ascii=False)}. 정책·해시: training_weighting.json.",
             "검증 지표·FPR·임계값 선택은 모두 가중치 없이 계산합니다. 데이터 수정/재분할/오버샘플링/교차검증/통합 재학습 없음.", "",
             f"기존 모델 @0.5: FPR={base_detail['fpr']:.6f}, Recall={base_detail['recall']:.6f}, FP={base_detail['fp']}, TP={base_detail['tp']}",
             f"기존 모델 임계값 조정: threshold={base_constrained['threshold']:.17g}, FPR={base_constrained['fpr']:.6f}, Recall={base_constrained['recall']:.6f}, FP={base_constrained['fp']}, TP={base_constrained['tp']}",
             f"최종 선택: {name}, threshold={threshold:.17g}, FPR={best['fpr']:.6f}, Recall={best['recall']:.6f}, FP={best['fp']}, TP={best['tp']}",
             f"동일 오탐률 상한에서 임계값 조정만 한 기존 모델 대비 Recall 변화: {(best['recall']-base_constrained['recall'])*100:.4f}%p; TP 변화: {best['tp']-base_constrained['tp']}개.", "",
             "후보 | 임계값 | FPR | Recall | Precision | F1 | AP | FP | FN | 학습 초 | 경고"]
    for r in rows:
        lines.append(f"{r['candidate']} | {r['threshold']:.9f} | {r['fpr']:.6f} | {r['recall']:.6f} | {r['precision']:.6f} | {r['f1']:.6f} | {r['average_precision']:.6f} | {r['fp']} | {r['fn']} | {r['fit_seconds']:.3f} | {r['warning_count']}")
    lines += ["", "전체 파라미터/경고: candidate_details.json. 기존 모델 재사용 행의 학습/예측 시간은 0(재학습/재예측 시간 아님).",
              "실제 판정은 pipeline.predict_proba의 피싱 열에 decision_rule.json 임계값을 적용해야 합니다.",
              "pipeline.predict()의 기본 판정은 이번 선택 임계값을 적용하지 않습니다. predict_selected() 헬퍼를 사용하세요.",
              f"재로드 검증: {json.dumps(reload_check, ensure_ascii=False)}", "",
              "중요: 이번 FPR 상한은 검증 표본에서 관측한 값이며 실제 운영 환경에서의 상한을 보장하지 않습니다.",
              "같은 validation으로 모델과 임계값을 선택했으므로 선택 편향이 있을 수 있고 최종 테스트 성능이 아닙니다.",
              "test.csv 및 external_test.csv는 읽거나 분석/평가하지 않았습니다. Android 연동 없음.", "",
              *[f"{k}: {v}" for k, v in out.items()]]
    (out["experiments"] / "report.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({"run_id": run_id, "best": best, "baseline_constrained": base_constrained,
                      "reload_check": reload_check, "report": str(out["experiments"] / "report.txt")}, indent=2), flush=True)
    return selected_meta


def predict_selected(model_directory, x):
    """Apply the persisted operating threshold; does not fit or read datasets."""
    directory = Path(model_directory)
    rule = json.loads((directory / "decision_rule.json").read_text(encoding="utf-8"))
    pipeline = joblib.load(directory / "pipeline.joblib")
    p = phishing_probability(pipeline, x)
    return (p >= rule["threshold"]).astype(int), p


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-fpr", type=float, help="Required for selection; e.g. 0.05 means 5 percent")
    parser.add_argument("--prepare", action="store_true", help="Fit fixed candidates without choosing a cap")
    parser.add_argument("--select-run", help="Select from an existing prepared run without retraining")
    args = parser.parse_args()
    if args.prepare and (args.select_run or args.max_fpr is not None):
        parser.error("--prepare must be used alone")
    if not args.prepare and args.max_fpr is None:
        parser.error("--max-fpr is required unless --prepare is used")
    if args.max_fpr is not None and (not np.isfinite(args.max_fpr) or not 0 <= args.max_fpr <= 1):
        parser.error("--max-fpr must be in [0, 1]")
    run_id = args.select_run or prepare()
    if not args.prepare:
        select(run_id, args.max_fpr)
