"""Train six fixed candidates on train; select using validation only."""
import argparse
from datetime import datetime, timezone
import importlib.metadata
import json
import os
from pathlib import Path
import platform
import sys
from time import perf_counter
import uuid
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.exceptions import ConvergenceWarning
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, average_precision_score, classification_report,
                             confusion_matrix, precision_recall_fscore_support, roc_auc_score)
from threadpoolctl import threadpool_info, threadpool_limits

from src.data.training_data import ROOT, LABEL_MAP, audit_training_data, digest, load_training_weights
from src.features.url_features import FEATURE_COLUMNS
from src.models.estimators import build_candidates


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def validation_metrics(y_true, probability, threshold=0.5):
    prediction = (probability >= threshold).astype(int)
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, prediction, average="binary", pos_label=1, zero_division=0)
    tn, fp, fn, tp = confusion_matrix(y_true, prediction, labels=[0, 1]).ravel()
    return {
        "accuracy": float(accuracy_score(y_true, prediction)),
        "precision": float(precision), "recall": float(recall), "f1": float(f1),
        "roc_auc": float(roc_auc_score(y_true, probability)),
        "average_precision": float(average_precision_score(y_true, probability)),
        "tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp),
    }, prediction


def selection_key(result):
    return result["f1"], result["recall"], result["average_precision"]


def require_sample_weight_only(pipeline):
    """Prevent applying both saved sample weights and estimator class weights."""
    model = pipeline.named_steps["model"]
    if model.get_params(deep=False).get("class_weight") is not None:
        raise ValueError("Saved training sample weights require model class_weight=None; do not apply class balancing twice")


def fit_with_sample_weights(pipeline, x, y, sample_weights):
    """Weight only the final estimator's training loss, not preprocessing/evaluation."""
    require_sample_weight_only(pipeline)
    values = np.asarray(sample_weights, dtype=np.float64)
    if values.ndim != 1 or len(values) != len(y) or len(x) != len(y):
        raise ValueError("Training sample weights must align one-to-one with training rows")
    if not np.all(np.isfinite(values)) or np.any(values <= 0):
        raise ValueError("Training sample weights must be finite and positive")
    return pipeline.fit(x, y, model__sample_weight=values)


def weighting_signature(info):
    """Compare policy and content hashes while allowing a project-folder move."""
    if not isinstance(info, dict) or not isinstance(info.get("files"), dict):
        raise ValueError("Recorded training weighting policy is missing or invalid")
    return {**info, "files": {name: {key: value for key, value in details.items() if key != "path"}
                             for name, details in info["files"].items()}}


def assert_training_context_matches(metadata, audit, weight_info):
    expected = {split: details["sha256"] for split, details in audit["splits"].items()}
    if metadata.get("data_sha256") != expected:
        raise ValueError("Development data differ from the saved baseline/preparation")
    if weighting_signature(metadata.get("training_weighting")) != weighting_signature(weight_info):
        raise ValueError("Training weighting policy or file hashes differ from the saved baseline/preparation")
    if metadata.get("validation_weighted") is not False:
        raise ValueError("Saved validation must use unweighted metrics")


def verify_weighting_files_unchanged(weight_info):
    for name, info in weight_info["files"].items():
        if digest(info["path"]) != info["sha256"]:
            raise ValueError(f"Training weighting input changed during the run: {name}")


def run(rf_n_jobs=None):
    config_path = ROOT / "configs/training.json"
    if not config_path.is_file():
        raise SystemExit("Training settings were reset. Prepare the new dataset/split manifest and create configs/training.json before training. See README.txt.")
    settings = json.loads(config_path.read_text(encoding="utf-8"))
    paths = json.loads((ROOT / "configs/paths.json").read_text(encoding="utf-8"))
    if rf_n_jobs is not None:
        settings["rf_n_jobs"] = rf_n_jobs
    if settings["threshold"] != 0.5 or settings["random_state"] != 42:
        raise ValueError("This fixed comparison requires threshold=0.5 and random_state=42")
    if settings["rf_n_jobs"] == 0 or settings["native_threads"] < 1:
        raise ValueError("rf_n_jobs must be nonzero; native_threads must be positive")
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S_%fZ") + "_" + uuid.uuid4().hex[:8]
    directories = {key: ROOT / value / run_id for key, value in paths["outputs"].items()}
    for directory in directories.values():
        directory.mkdir(parents=True, exist_ok=False)
    experiment = directories["experiments_dir"]
    metric_dir = directories["metrics_dir"]
    figure_dir = directories["figures_dir"]
    model_dir = directories["models_dir"]
    print(f"Run: {run_id}", flush=True)
    rows, audit = audit_training_data()
    write_json(experiment / "data_audit.json", audit)
    if audit["status"] != "passed":
        raise ValueError(f"Data audit failed; no data changed or model fitted. See {experiment / 'data_audit.json'}")
    sample_weights, weight_info = load_training_weights(rows, audit, root=ROOT)
    write_json(experiment / "training_weighting.json", weight_info)
    frames = {name: pd.DataFrame(data) for name, data in rows.items()}
    x = {name: frame.loc[:, list(FEATURE_COLUMNS)].astype(np.float64) for name, frame in frames.items()}
    y = {name: frame["status"].map(LABEL_MAP).to_numpy(dtype=np.int64) for name, frame in frames.items()}
    results, fitted, probabilities = [], {}, {}
    with threadpool_limits(limits=settings["native_threads"]):
        native_pools = threadpool_info()
        for name, pipeline in build_candidates(settings):
            print(f"Fitting {name} ...", flush=True)
            with warnings.catch_warnings(record=True) as captured:
                warnings.simplefilter("always")
                started = perf_counter()
                fit_with_sample_weights(pipeline, x["train"], y["train"], sample_weights)
                fit_seconds = perf_counter() - started
                positive_index = list(pipeline.classes_).index(1)
                started = perf_counter()
                probability = pipeline.predict_proba(x["validation"])[:, positive_index]
                prediction_seconds = perf_counter() - started
                metrics, _ = validation_metrics(y["validation"], probability, settings["threshold"])
            model = pipeline.named_steps["model"]
            warning_details = [{"category": w.category.__name__, "message": str(w.message)} for w in captured]
            iterations = np.asarray(getattr(model, "n_iter_", [])).reshape(-1).tolist()
            converged = None
            if isinstance(model, LogisticRegression):
                converged = not any(issubclass(w.category, ConvergenceWarning) for w in captured) and max(iterations) < model.max_iter
            result = {
                "candidate": name, **metrics, "fit_seconds": fit_seconds,
                "validation_predict_seconds": prediction_seconds,
                "threshold": settings["threshold"], "warning_count": len(captured),
                "training_weighted": True, "validation_weighted": False,
                "warnings": warning_details, "logistic_converged": converged, "n_iter": iterations,
                "model_class": type(model).__name__, "model_parameters": model.get_params(deep=False),
                "preprocessing": "feature selection then StandardScaler" if isinstance(model, LogisticRegression) else "feature selection; numeric values passed through",
            }
            results.append(result)
            fitted[name], probabilities[name] = pipeline, probability
            write_json(experiment / "candidates.json", results)
            print(f"  F1={metrics['f1']:.6f}, recall={metrics['recall']:.6f}, fit={fit_seconds:.3f}s, warnings={len(captured)}", flush=True)
    csv_rows = [{k: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v
                 for k, v in row.items()} for row in results]
    pd.DataFrame(csv_rows).to_csv(metric_dir / "candidates.csv", index=False, encoding="utf-8-sig")
    if any(r["logistic_converged"] is False for r in results):
        raise RuntimeError("LogisticRegression did not converge; inspect candidates.json before selecting a model")
    # Python max preserves candidate order only if all three ranking metrics tie exactly.
    best = max(results, key=selection_key)
    name = best["candidate"]
    pipeline, probability = fitted[name], probabilities[name]
    _, prediction = validation_metrics(y["validation"], probability)
    model_path = model_dir / "pipeline.joblib"
    joblib.dump(pipeline, model_path, compress=3)
    with threadpool_limits(limits=settings["native_threads"]):
        restored = joblib.load(model_path)
        restored_probability = restored.predict_proba(x["validation"])[:, list(restored.classes_).index(1)]
    restored_prediction = (restored_probability >= settings["threshold"]).astype(int)
    reload_check = {
        "labels_identical": bool(np.array_equal(prediction, restored_prediction)),
        "probabilities_exactly_identical": bool(np.array_equal(probability, restored_probability)),
        "probabilities_allclose_rtol_1e_12_atol_1e_15": bool(np.allclose(probability, restored_probability, rtol=1e-12, atol=1e-15)),
        "max_absolute_probability_difference": float(np.max(np.abs(probability - restored_probability))),
        "rows": len(prediction),
    }
    write_json(experiment / "reload_check.json", reload_check)
    if not reload_check["labels_identical"] or not reload_check["probabilities_allclose_rtol_1e_12_atol_1e_15"]:
        raise AssertionError("Saved pipeline predictions differ from the fitted pipeline")
    pd.DataFrame({
        "csv_line": np.arange(2, len(prediction) + 2), "url": frames["validation"]["url"],
        "true_status": frames["validation"]["status"], "y_true": y["validation"],
        "y_pred": prediction, "phishing_probability": probability,
    }).to_csv(metric_dir / "validation_predictions.csv", index=False, encoding="utf-8-sig")
    details = {
        **best, "positive_class": 1, "confusion_matrix_label_order": [0, 1],
        "confusion_matrix": [[best["tn"], best["fp"]], [best["fn"], best["tp"]]],
        "classification_report": classification_report(y["validation"], prediction, labels=[0, 1],
            target_names=["legitimate", "phishing"], output_dict=True, zero_division=0),
        "reload_check": reload_check, "evaluation_role": "validation used for model selection; not final test performance",
        "validation_weighted": False,
    }
    write_json(metric_dir / "best_validation_metrics.json", details)
    os.environ.setdefault("MPLCONFIGDIR", str(experiment / "matplotlib_cache"))
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from sklearn.metrics import ConfusionMatrixDisplay
    fig, ax = plt.subplots(figsize=(6.5, 5.5))
    ConfusionMatrixDisplay(np.array(details["confusion_matrix"]), display_labels=["Legitimate (0)", "Phishing (1)"]).plot(
        ax=ax, cmap="Blues", colorbar=False, values_format="d")
    ax.set_title(f"Validation confusion matrix (threshold = 0.5)\n{name}", fontsize=11)
    fig.tight_layout()
    fig.savefig(figure_dir / "confusion_matrix.png", dpi=180)
    plt.close(fig)
    versions = {d.metadata["Name"]: d.version for d in importlib.metadata.distributions()}
    (experiment / "requirements.lock.txt").write_text("\n".join(f"{k}=={v}" for k, v in sorted(versions.items(), key=lambda i: i[0].lower())) + "\n", encoding="utf-8")
    hashes_after = {split: digest(info["path"]) for split, info in audit["splits"].items()}
    if any(hashes_after[split] != info["sha256"] for split, info in audit["splits"].items()):
        raise AssertionError("A development CSV changed during this run")
    verify_weighting_files_unchanged(weight_info)
    command = '.\\.venv\\Scripts\\python.exe -m src.models.train'
    if rf_n_jobs is not None:
        command += f" --rf-n-jobs {rf_n_jobs}"
    source_files = ["configs/paths.json", "configs/training.json", "src/data/training_data.py",
                    "src/data/split_combined_datasets.py", "src/data/registered_domain.py", "src/features/url_features.py",
                    "src/models/estimators.py", "src/models/train.py"]
    metadata = {
        "run_id": run_id, "completed_at_utc": datetime.now(timezone.utc).isoformat(),
        "project_root": str(ROOT), "command": command, "selected_candidate": name,
        "feature_names_in_order": list(FEATURE_COLUMNS), "feature_count": 71,
        "input_contract": "pandas DataFrame of numeric lex_ columns; pipeline selects names in saved order; URL is not a feature",
        "label_mapping": LABEL_MAP, "positive_class": 1, "threshold": 0.5,
        "threshold_rule": "phishing_probability >= 0.5", "random_state": 42,
        "selection_rule": ["max validation phishing F1", "max phishing recall", "max AP", "fixed candidate order if all tie"],
        "settings": settings, "model_parameters": best["model_parameters"],
        "pipeline_parameters": {k: v.get_params(deep=False) if hasattr(v, "get_params") else v
                                for k, v in pipeline.steps if k == "scale"},
        "preprocessing": best["preprocessing"], "fit_splits": ["train"],
        "selection_split": "validation", "refit_on_train_plus_validation": False,
        "threshold_search": False, "cross_validation": False, "oversampling": False,
        "training_weighting": weight_info, "validation_weighted": False,
        "threshold_selection_weighted": False,
        "test_csv_loaded": False, "external_test_csv_loaded": False,
        "data_sha256": hashes_after, "data_audit": str(experiment / "data_audit.json"),
        "psl": audit["psl"], "python": sys.version, "python_executable": sys.executable,
        "platform": platform.platform(), "library_versions": versions, "native_threadpools": native_pools,
        "source_sha256": {p: digest(ROOT / p) for p in source_files},
        "model_sha256": digest(model_path), "reload_check": reload_check,
        "outputs": {k: str(v) for k, v in directories.items()},
        "warnings": {r["candidate"]: r["warnings"] for r in results},
    }
    write_json(model_dir / "metadata.json", metadata)
    write_json(experiment / "metadata.json", metadata)
    lines = ["URL 문자열 특징 기반 피싱 모델: 학습·검증 실행 보고서", "",
             f"프로젝트: {ROOT}", f"실행 ID (UTC): {run_id}", f"재실행: {command}",
             "프로젝트 루트에서 실행. 매번 새 실행 폴더를 생성하며 기존 결과는 덮어쓰지 않습니다.",
             "RF 병렬 수: configs/training.json의 rf_n_jobs 또는 --rf-n-jobs 옵션(기본 8).",
             "환경 재구성: python -m venv .venv 후 .venv\\Scripts\\python.exe -m pip install -r 이_실행_폴더/requirements.lock.txt", "",
             "데이터: " + "; ".join(f"{split} {info['rows']} (정상 {info['labels']['legitimate']} / 피싱 {info['labels']['phishing']})" for split, info in audit["splits"].items()),
             "url + lex_ 71열 + status 스키마, 라벨 수, 숫자 변환, 결측/NaN/무한대, URL 중복 검사 통과.",
             "학습·검증 사이 URL 및 등록 도메인 교집합 0. 기존 로컬 PSL의 ICANN 규칙 사용, PRIVATE 규칙은 기존 정책대로 제외.",
             "CSV는 수정/재분할하지 않았으며 실행 전후 SHA-256이 같습니다. 상세 내용: data_audit.json.", "",
             "lex_ 71개만 입력. 정상=0, 피싱=1. 모든 후보는 확률 >= 0.5일 때 피싱으로 분류.",
             "LR: StandardScaler + lbfgs, max_iter=5000, tol=0.0001. RF: 200 trees. HGB: 200 iterations, early_stopping=False.",
             "모든 전처리/fit은 train에만 수행. 저장된 balanced 학습 가중치는 최종 분류기의 model__sample_weight로 한 번만 전달합니다.",
             f"학습 클래스 가중치: {json.dumps(weight_info['weights_by_status'], ensure_ascii=False)}. 정책·파일 해시: training_weighting.json.",
             "전처리와 검증 지표에는 가중치를 적용하지 않습니다. 오버샘플링/교차검증/임계값 탐색 없음. 전체 파라미터: candidates.json.",
             "학습 시간은 Pipeline.fit, 예측 시간은 검증 전체 predict_proba(전처리 포함) 구간이며 입출력/지표 계산은 제외.", "",
             "후보 | Accuracy | Precision | Recall | F1 | ROC-AUC | AP | 학습 초 | 예측 초 | TN FP FN TP | 경고"]
    for r in results:
        lines.append(f"{r['candidate']} | " + " | ".join(f"{r[k]:.6f}" for k in ("accuracy", "precision", "recall", "f1", "roc_auc", "average_precision", "fit_seconds", "validation_predict_seconds")) + f" | {r['tn']} {r['fp']} {r['fn']} {r['tp']} | {r['warning_count']}")
    lines += ["", f"선택: {name}. 검증 피싱 F1 최대, 동률 시 Recall, AP 순(반올림 전 값 사용).",
              "선택 모델은 train에서 학습한 객체 그대로 저장했으며 train+validation 재학습은 하지 않았습니다.",
              f"LR 수렴 확인: {[(r['candidate'], r['logistic_converged'], r['n_iter']) for r in results if r['logistic_converged'] is not None]}",
              f"재로드 검증: {json.dumps(reload_check, ensure_ascii=False)}", "",
              "내부 test.csv 및 외부 external_test.csv는 이번 실행에서 로드·분석·평가하지 않았습니다.",
              "이 성능은 모델 선택에 사용한 validation 성능으로 최종 테스트 성능이 아닙니다.",
              "검증 데이터에 대한 후보 선택으로 낙관적 편향이 있을 수 있으므로 최종 일반화 성능은 추후 독립 테스트로 확인해야 합니다.",
              "Android 연동은 수행하지 않았습니다.", "", "결과 폴더:"]
    lines += [f"{key}: {value}" for key, value in directories.items()]
    (experiment / "report.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({"run_id": run_id, "selected_candidate": name, "f1": best["f1"],
                      "reload_check": reload_check, "report": str(experiment / "report.txt")}, indent=2), flush=True)
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rf-n-jobs", type=int, help="Override RandomForest worker count (config default: 8)")
    args = parser.parse_args()
    run(args.rf_n_jobs)
