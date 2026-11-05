"""Verify and stage the user-selected frozen model. No training or conversion."""
import hashlib
import json
from pathlib import Path
import shutil

BACKEND = Path(__file__).resolve().parents[1]
ML = BACKEND.parent / "ml" / "url-phishing-ml"
RUN_ID = "20261101T071111_586449Z_frozen_544c4dae"
CANDIDATE = "hist_gradient_boosting_leaves31"


def main():
    source = ML / "models" / RUN_ID
    manifest = json.loads((source / "freeze_manifest.json").read_text(encoding="utf-8"))
    baseline = json.loads((ML / "models" / manifest["baseline_run"] / "metadata.json").read_text(encoding="utf-8"))
    model_info = next(item for item in manifest["models"] if item["candidate"] == CANDIDATE)
    rule = next(item for item in manifest["evaluation_rules"]
                if item["rule_id"] == manifest["pretest_recommended_rule"])
    if rule["candidate"] != CANDIDATE:
        raise ValueError("Recommended rule does not belong to the selected model")
    extractor = ML / "src" / "features" / "url_features.py"
    extractor_hash = baseline["source_sha256"]["src/features/url_features.py"]
    model_file = source / model_info["filename"]
    for path, expected in ((extractor, extractor_hash), (model_file, model_info["sha256"])):
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Checksum mismatch: {path.name}")
    config = {
        "run_id": RUN_ID,
        "candidate": CANDIDATE,
        "filename": model_info["filename"],
        "model_sha256": model_info["sha256"],
        "extractor_sha256": extractor_hash,
        "feature_names_in_order": manifest["feature_names_in_order"],
        "positive_class": manifest["positive_class"],
        "threshold": rule["threshold"],
        "threshold_rule_id": rule["rule_id"],
        "training_versions": manifest["versions"],
    }
    destination = BACKEND / "models"
    destination.mkdir(exist_ok=True)
    shutil.copyfile(model_file, destination / model_file.name)
    shutil.copyfile(extractor, BACKEND / "worker_browser" / "url_model" / "url_features.py")
    (destination / "url_model.json").write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    print(f"Staged {CANDIDATE}: {len(config['feature_names_in_order'])} features, threshold={rule['threshold']}")


if __name__ == "__main__":
    main()
