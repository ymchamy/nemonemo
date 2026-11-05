"""Read-only audit restricted to the two fixed development splits."""
import csv
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

from src.data.registered_domain import RegisteredDomainResolver
from src.data.split_combined_datasets import load_train_sample_weights
from src.features.url_features import FEATURE_COLUMNS

ROOT = Path(__file__).resolve().parents[2]
SPLITS = ("train", "validation")
LABEL_MAP = {"legitimate": 0, "phishing": 1}
WEIGHT_FORMULA = "n_train / (n_classes * class_count)"


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def audit_training_data(root=ROOT):
    """Return rows and diagnostics; never read raw or held-out CSV files."""
    root = Path(root)
    paths = json.loads((root / "configs/paths.json").read_text(encoding="utf-8"))
    manifest_path = root / paths["data"]["split_manifest"]
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if "outputs" in manifest:
        expected = {split + ".csv": manifest["outputs"][split + ".csv"] for split in SPLITS}
        manifest_format = "combined_outputs"
    else:
        expected = {
            item["file"]: {"rows": item["rows"],
                           "label_counts": {label: item[label] for label in LABEL_MAP},
                           "sha256": manifest["dataset_hashes"][item["file"]]}
            for item in manifest["splits"] if item["file"] in {split + ".csv" for split in SPLITS}
        }
        manifest_format = "legacy_splits"
    resolver = RegisteredDomainResolver(root / paths["data"]["public_suffix_list"])
    errors = []
    if resolver.source_sha256 != manifest["grouping"]["psl_sha256"]:
        errors.append("Local PSL hash differs from the original split manifest")
    if len(FEATURE_COLUMNS) != 71 or not all(c.startswith("lex_") for c in FEATURE_COLUMNS):
        errors.append("Expected exactly 71 lex_ features")
    datasets, url_sets, domain_sets, summaries = {}, {}, {}, {}
    for split in SPLITS:
        path = (root / paths["data"][split]).resolve()
        if path.name != split + ".csv":
            raise ValueError("Only train.csv and validation.csv are permitted")
        checksum = digest(path)
        with path.open(encoding="utf-8-sig", newline="") as stream:
            reader = csv.DictReader(stream)
            schema = reader.fieldnames
            rows = list(reader)
        schema_ok = schema == ["url", *FEATURE_COLUMNS, "status"]
        labels = Counter(row.get("status") for row in rows)
        split_info = expected[path.name]
        counts_ok = (len(rows) == split_info["rows"] and
                     dict(labels) == split_info["label_counts"])
        numeric_errors = missing_features = infinite = nan = malformed_rows = 0
        domains, domain_errors = set(), []
        for number, row in enumerate(rows, 2):
            malformed_rows += int(None in row or any(v is None for v in row.values()))
            for feature in FEATURE_COLUMNS:
                value = row.get(feature)
                if value is None or not value.strip():
                    missing_features += 1
                    continue
                try:
                    number_value = float(value)
                except (ValueError, TypeError):
                    numeric_errors += 1
                    continue
                nan += int(math.isnan(number_value))
                infinite += int(math.isinf(number_value))
            try:
                domains.add(resolver.group_key(row.get("url")))
            except (ValueError, TypeError) as exc:
                domain_errors.append({"csv_line": number, "error": str(exc)})
        urls = [row.get("url") for row in rows]
        url_sets[split], domain_sets[split] = set(urls), domains
        duplicate_urls = {u: n for u, n in Counter(urls).items() if n > 1}
        summary = {
            "path": str(path), "sha256": checksum,
            "manifest_hash_matches": checksum == split_info["sha256"],
            "rows": len(rows), "labels": dict(labels), "counts_match_expected": counts_ok,
            "columns": schema, "schema_matches": schema_ok,
            "numeric_conversion_errors": numeric_errors, "missing_feature_cells": missing_features,
            "nan_feature_cells": nan, "infinite_feature_cells": infinite,
            "malformed_rows": malformed_rows,
            "missing_urls": sum(not u or not u.strip() for u in urls),
            "duplicate_url_count": len(duplicate_urls),
            "duplicate_extra_rows": sum(n - 1 for n in duplicate_urls.values()),
            "duplicate_url_examples": list(duplicate_urls)[:10],
            "domain_group_count": len(domains), "domain_parse_errors": domain_errors,
        }
        if (not schema_ok or not counts_ok or not summary["manifest_hash_matches"]
                or numeric_errors or missing_features or nan or infinite or malformed_rows
                or summary["missing_urls"] or duplicate_urls or domain_errors):
            errors.append(f"{split}: data integrity check failed; inspect split diagnostics")
        datasets[split], summaries[split] = rows, summary
    url_overlap = sorted(url_sets["train"] & url_sets["validation"], key=str)
    domain_overlap = sorted(domain_sets["train"] & domain_sets["validation"])
    if url_overlap or domain_overlap:
        errors.append("Train/validation URL or registered-domain leakage; review the existing split")
    report = {
        "status": "failed" if errors else "passed", "splits_read": list(SPLITS),
        "feature_count": len(FEATURE_COLUMNS), "label_mapping": LABEL_MAP,
        "manifest": {"path": str(manifest_path.resolve()), "sha256": digest(manifest_path),
                     "format": manifest_format},
        "splits": summaries, "psl": resolver.metadata,
        "url_overlap_count": len(url_overlap), "domain_overlap_count": len(domain_overlap),
        "url_overlap_examples": url_overlap[:10], "domain_overlap_examples": domain_overlap[:10],
        "errors": errors, "data_modified": False,
        "required_action": "Review diagnostics and repair upstream provenance/splits explicitly; no automatic changes." if errors else None,
    }
    return datasets, report


def load_training_weights(rows, audit, root=ROOT):
    """Return validated train-only weights and JSON-safe provenance, without fitting.

    ``rows`` and ``audit`` are the unchanged results of ``audit_training_data``.
    All 73 training fields and their order must still match the audited file.
    Validation/test data never participate in weight computation or loading.
    """
    root = Path(root)
    if audit.get("status") != "passed":
        raise ValueError("Training weights require a passed data audit")
    paths = json.loads((root / "configs/paths.json").read_text(encoding="utf-8"))["data"]
    required = ("train", "train_sample_weights", "class_weights")
    if any(not isinstance(paths.get(key), str) or not paths[key].strip() for key in required):
        raise ValueError("Configure data.train, data.train_sample_weights and data.class_weights")
    files = {key: (root / paths[key]).resolve() for key in required}
    expected_names = {"train": "train.csv", "train_sample_weights": "train_sample_weights.csv",
                      "class_weights": "class_weights.json"}
    if any(path.name != expected_names[key] for key, path in files.items()):
        raise ValueError("Expected train.csv, train_sample_weights.csv and class_weights.json")
    before = {key: digest(path) for key, path in files.items()}
    summary = audit["splits"]["train"]
    if (Path(summary["path"]).resolve() != files["train"]
            or before["train"] != summary["sha256"]
            or summary.get("manifest_hash_matches") is not True):
        raise ValueError("Training file differs from the passed audit")
    training_rows = rows["train"]
    with files["train"].open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != ["url", *FEATURE_COLUMNS, "status"] or list(reader) != training_rows:
            raise ValueError("Training rows or ordering differ from the audited CSV")
    counts = Counter(row["status"] for row in training_rows)
    total = len(training_rows)
    if (not total or set(counts) != set(LABEL_MAP) or total != summary["rows"]
            or dict(counts) != summary["labels"]):
        raise ValueError("Training labels/counts differ from the passed audit or lack a class")
    metadata = json.loads(files["class_weights"].read_text(encoding="utf-8"))
    if (metadata.get("strategy") != "balanced" or metadata.get("formula") != WEIGHT_FORMULA
            or metadata.get("fit_split") != "train" or metadata.get("apply_only_to_train") is not True
            or metadata.get("combine_with_class_weight") is not False
            or metadata.get("label_mapping") != LABEL_MAP
            or metadata.get("pipeline_fit_parameter") != "model__sample_weight"):
        raise ValueError("Invalid train-only balanced weight policy or label mapping")
    if metadata.get("train_rows") != total or metadata.get("train_class_counts") != dict(counts):
        raise ValueError("Weight metadata training counts differ from the audited rows")
    if (metadata.get("train_csv_sha256") != before["train"]
            or metadata.get("sample_weights_csv_sha256") != before["train_sample_weights"]):
        raise ValueError("Training CSV/weights hash differs from weight metadata")
    expected = {label: total / (len(LABEL_MAP) * count) for label, count in counts.items()}
    expected_encoded = {str(LABEL_MAP[label]): value for label, value in expected.items()}
    expected_mass = {label: total / len(LABEL_MAP) for label in LABEL_MAP}
    for key, values in (("weights_by_status", expected), ("weights_by_encoded_label", expected_encoded),
                        ("weighted_class_mass", expected_mass)):
        observed = metadata.get(key)
        if not isinstance(observed, dict) or set(observed) != set(values):
            raise ValueError(f"Missing or invalid weight metadata: {key}")
        for label, value in values.items():
            actual = observed[label]
            if (isinstance(actual, bool) or not isinstance(actual, (int, float))
                    or not math.isfinite(actual) or not math.isclose(actual, value, rel_tol=1e-12)):
                raise ValueError(f"Weight metadata disagrees with train-only formula: {key}")
    # The reusable loader checks URL/label order; also validate provenance columns.
    resolver = RegisteredDomainResolver(root / paths["public_suffix_list"])
    if resolver.source_sha256 != audit["psl"]["psl_sha256"]:
        raise ValueError("PSL changed after the data audit")
    with files["train_sample_weights"].open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != ["training_row", "url", "status", "domain_group", "sample_weight"]:
            raise ValueError("Invalid training weight CSV schema")
        weight_rows = list(reader)
    if (len(weight_rows) != total or any(None in row or any(v is None for v in row.values())
                                      for row in weight_rows)
            or any(weighted["domain_group"] != resolver.group_key(row["url"])
                   for weighted, row in zip(weight_rows, training_rows))):
        raise ValueError("Training weight domain provenance or row shape differs")
    weights = load_train_sample_weights(files["train"], files["train_sample_weights"], files["class_weights"])
    weighted_mass = {label: math.fsum(weight for row, weight in zip(training_rows, weights)
                                    if row["status"] == label) for label in LABEL_MAP}
    if any(not math.isclose(value, total / 2, rel_tol=1e-12) for value in weighted_mass.values()):
        raise ValueError("Training weights do not balance class contributions")
    if any(digest(path) != before[key] for key, path in files.items()):
        raise ValueError("Training data or weights changed during validation")
    info = {
        "status": "validated", "strategy": "balanced", "formula": WEIGHT_FORMULA,
        "fit_split": "train", "apply_only_to_train": True, "combine_with_class_weight": False,
        "pipeline_fit_parameter": "model__sample_weight", "label_mapping": dict(LABEL_MAP),
        "train_rows": total, "train_class_counts": dict(counts),
        "weights_by_status": expected, "weights_by_encoded_label": expected_encoded,
        "weighted_class_mass": weighted_mass, "weighted_mass_total": math.fsum(weights),
        "mean_sample_weight": math.fsum(weights) / total,
        "validation_and_test_weighted": False, "resampling_performed": False,
        "files": {key: {"path": str(path), "sha256": before[key]} for key, path in files.items()},
    }
    return weights, info
