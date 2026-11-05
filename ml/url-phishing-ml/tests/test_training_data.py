"""Synthetic-only training input checks; no model fitting or held-out data reads."""

import copy
import csv
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from src.data.training_data import (
    LABEL_MAP, WEIGHT_FORMULA, audit_training_data, digest, load_training_weights,
)
from src.features.url_features import FEATURE_COLUMNS


HEADER = ["url", *FEATURE_COLUMNS, "status"]
WEIGHT_HEADER = ["training_row", "url", "status", "domain_group", "sample_weight"]
PSL = "// ===BEGIN ICANN DOMAINS===\ncom\n// ===END ICANN DOMAINS===\n"


def write_json(path, value):
    path.write_text(json.dumps(value), encoding="utf-8")


def write_rows(path, rows, fields=HEADER):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def make_row(host, label):
    return {"url": f"https://{host}/page", **{name: "1.2500" for name in FEATURE_COLUMNS}, "status": label}


class TrainingDataTests(unittest.TestCase):
    def setUp(self):
        workspace = Path(__file__).resolve().parent
        temporary = tempfile.TemporaryDirectory(prefix="training-data-test-", dir=workspace)
        self.root = Path(temporary.name).resolve()
        self.assertTrue(self.root.is_relative_to(workspace))
        self.addCleanup(temporary.cleanup)
        (self.root / "configs").mkdir()
        (self.root / "data").mkdir()
        self.train = self.root / "data/train.csv"
        self.validation = self.root / "data/validation.csv"
        self.weight_file = self.root / "data/train_sample_weights.csv"
        self.metadata_file = self.root / "data/class_weights.json"
        self.manifest_file = self.root / "data/split_manifest.json"
        self.psl = self.root / "data/psl.dat"
        self.psl.write_text(PSL, encoding="utf-8")
        self.config = {"data": {
            "train": "data/train.csv", "validation": "data/validation.csv",
            "test": "data/test.csv", "external_test": "data/external_test.csv",
            "split_manifest": "data/split_manifest.json", "public_suffix_list": "data/psl.dat",
            "train_sample_weights": "data/train_sample_weights.csv", "class_weights": "data/class_weights.json",
        }}
        write_json(self.root / "configs/paths.json", self.config)
        self.train_rows = [make_row(f"train-{number}.com", label) for number, label in enumerate(
            ("legitimate", "phishing", "phishing", "phishing"))]
        self.validation_rows = [make_row("validation-normal.com", "legitimate"),
                                make_row("validation-phish.com", "phishing")]
        write_rows(self.train, self.train_rows)
        write_rows(self.validation, self.validation_rows)
        self.manifest = {
            "grouping": {"psl_sha256": digest(self.psl)},
            "outputs": {
                "train.csv": {"rows": 4, "label_counts": {"legitimate": 1, "phishing": 3}, "sha256": digest(self.train)},
                "validation.csv": {"rows": 2, "label_counts": {"legitimate": 1, "phishing": 1}, "sha256": digest(self.validation)},
                # An intentionally nonexistent holdout: metadata can be read, CSV cannot.
                "test.csv": {"rows": 999, "label_counts": {}, "sha256": "unread"},
            },
        }
        write_json(self.manifest_file, self.manifest)
        self.weight_rows = [{"training_row": str(number), "url": row["url"], "status": row["status"],
                             "domain_group": f"train-{number - 1}.com",
                             "sample_weight": str(2 if row["status"] == "legitimate" else 2 / 3)}
                            for number, row in enumerate(self.train_rows, 1)]
        write_rows(self.weight_file, self.weight_rows, WEIGHT_HEADER)
        self.metadata = {
            "strategy": "balanced", "formula": WEIGHT_FORMULA, "fit_split": "train",
            "label_mapping": LABEL_MAP, "train_rows": 4, "train_class_counts": {"legitimate": 1, "phishing": 3},
            "weights_by_status": {"legitimate": 2.0, "phishing": 2 / 3},
            "weights_by_encoded_label": {"0": 2.0, "1": 2 / 3},
            "weighted_class_mass": {"legitimate": 2.0, "phishing": 2.0},
            "apply_only_to_train": True, "combine_with_class_weight": False,
            "train_csv_sha256": digest(self.train), "sample_weights_csv_sha256": digest(self.weight_file),
            "pipeline_fit_parameter": "model__sample_weight",
        }
        write_json(self.metadata_file, self.metadata)

    def audited(self):
        rows, audit = audit_training_data(self.root)
        self.assertEqual(audit["status"], "passed", audit["errors"])
        return rows, audit

    def test_combined_audit_and_weights_never_read_holdout(self):
        opened = set()
        original = Path.open

        def guard(path, *args, **kwargs):
            if path.suffix == ".csv":
                self.assertIn(path.name, {"train.csv", "validation.csv", "train_sample_weights.csv"})
                opened.add(path.name)
            return original(path, *args, **kwargs)

        with patch.object(Path, "open", guard):
            rows, audit = self.audited()
            weights, info = load_training_weights(rows, audit, self.root)
            self.assertEqual(load_training_weights(rows, audit, self.root), (weights, info))
        self.assertEqual(opened, {"train.csv", "validation.csv", "train_sample_weights.csv"})
        self.assertEqual(audit["manifest"]["format"], "combined_outputs")
        self.assertEqual(weights, [2.0, 2 / 3, 2 / 3, 2 / 3])
        self.assertEqual(info["weighted_class_mass"], {"legitimate": 2.0, "phishing": 2.0})
        self.assertAlmostEqual(info["weighted_mass_total"], 4.0)
        self.assertAlmostEqual(info["mean_sample_weight"], 1.0)
        self.assertFalse(info["combine_with_class_weight"])
        self.assertFalse(info["validation_and_test_weighted"])
        self.assertTrue(info["apply_only_to_train"])
        self.assertEqual(info["files"]["train"]["sha256"], audit["splits"]["train"]["sha256"])
        self.assertEqual(json.loads(json.dumps(info, allow_nan=False)), info)
        self.assertNotIn("weights", info)

    def test_legacy_manifest_remains_supported_without_holdout_reads(self):
        legacy = {"grouping": self.manifest["grouping"], "splits": [], "dataset_hashes": {}}
        for name in ("train.csv", "validation.csv"):
            entry = self.manifest["outputs"][name]
            legacy["splits"].append({"file": name, "rows": entry["rows"], **entry["label_counts"]})
            legacy["dataset_hashes"][name] = entry["sha256"]
        write_json(self.manifest_file, legacy)
        _, audit = self.audited()
        self.assertEqual(audit["manifest"]["format"], "legacy_splits")

    def test_combined_manifest_rows_labels_and_hash_are_enforced(self):
        for field, value in (("rows", 999), ("label_counts", {"legitimate": 2, "phishing": 2}), ("sha256", "bad")):
            with self.subTest(field=field):
                manifest = copy.deepcopy(self.manifest)
                manifest["outputs"]["train.csv"][field] = value
                write_json(self.manifest_file, manifest)
                rows, audit = audit_training_data(self.root)
                self.assertEqual(audit["status"], "failed")
                with self.assertRaisesRegex(ValueError, "passed data audit"):
                    load_training_weights(rows, audit, self.root)

    def test_weights_require_both_config_entries_and_existing_files(self):
        rows, audit = self.audited()
        for key in ("train_sample_weights", "class_weights"):
            with self.subTest(key=key):
                config = copy.deepcopy(self.config)
                del config["data"][key]
                write_json(self.root / "configs/paths.json", config)
                with self.assertRaisesRegex(ValueError, "Configure"):
                    load_training_weights(rows, audit, self.root)
        config = copy.deepcopy(self.config)
        config["data"]["class_weights"] = "missing/class_weights.json"
        write_json(self.root / "configs/paths.json", config)
        with self.assertRaises(FileNotFoundError):
            load_training_weights(rows, audit, self.root)

    def test_live_training_rows_must_match_all_fields_and_order(self):
        rows, audit = self.audited()
        reordered = copy.deepcopy(rows)
        reordered["train"][1], reordered["train"][2] = reordered["train"][2], reordered["train"][1]
        mutated = copy.deepcopy(rows)
        mutated["train"][0][FEATURE_COLUMNS[0]] = "9"
        for altered in (reordered, mutated):
            with self.subTest(rows=altered["train"][0]["url"]):
                with self.assertRaisesRegex(ValueError, "rows or ordering"):
                    load_training_weights(altered, audit, self.root)

    def test_training_file_cannot_change_after_audit(self):
        rows, audit = self.audited()
        changed = copy.deepcopy(self.train_rows)
        changed[0][FEATURE_COLUMNS[0]] = "2"
        write_rows(self.train, changed)
        with self.assertRaisesRegex(ValueError, "differs from the passed audit"):
            load_training_weights(rows, audit, self.root)

    def test_weight_policy_and_label_mapping_are_enforced(self):
        rows, audit = self.audited()
        cases = [("strategy", "none"), ("formula", "whole_dataset / class_count"),
                 ("fit_split", "validation"), ("apply_only_to_train", False),
                 ("combine_with_class_weight", True), ("combine_with_class_weight", None),
                 ("label_mapping", {"legitimate": 1, "phishing": 0}),
                 ("pipeline_fit_parameter", "sample_weight")]
        for key, value in cases:
            with self.subTest(key=key, value=value):
                metadata = copy.deepcopy(self.metadata)
                metadata[key] = value
                write_json(self.metadata_file, metadata)
                with self.assertRaisesRegex(ValueError, "policy or label mapping"):
                    load_training_weights(rows, audit, self.root)

    def test_metadata_counts_values_and_hashes_are_enforced(self):
        rows, audit = self.audited()
        cases = [("train_rows", 5), ("train_class_counts", {"legitimate": 2, "phishing": 2}),
                 ("weights_by_status", {"legitimate": 1.0, "phishing": 1.0}),
                 ("weights_by_encoded_label", {"0": 2.0, "1": float("nan")}),
                 ("weighted_class_mass", {"legitimate": 2.0, "phishing": 3.0}),
                 ("train_csv_sha256", "bad"), ("sample_weights_csv_sha256", "bad")]
        for key, value in cases:
            with self.subTest(key=key):
                metadata = copy.deepcopy(self.metadata)
                metadata[key] = value
                write_json(self.metadata_file, metadata)
                with self.assertRaises(ValueError):
                    load_training_weights(rows, audit, self.root)

    def test_weight_row_order_values_and_domain_provenance_are_enforced(self):
        rows, audit = self.audited()
        cases = [("training_row", "2"), ("url", "https://wrong.com/page"), ("status", "phishing"),
                 ("domain_group", "wrong.com"), ("sample_weight", "1"), ("sample_weight", "nan")]
        for key, value in cases:
            with self.subTest(key=key, value=value):
                changed = copy.deepcopy(self.weight_rows)
                changed[0][key] = value
                write_rows(self.weight_file, changed, WEIGHT_HEADER)
                metadata = copy.deepcopy(self.metadata)
                metadata["sample_weights_csv_sha256"] = digest(self.weight_file)
                write_json(self.metadata_file, metadata)
                with self.assertRaises(ValueError):
                    load_training_weights(rows, audit, self.root)

    def test_weight_hash_detects_changes_without_metadata_updates(self):
        rows, audit = self.audited()
        write_rows(self.weight_file, list(reversed(self.weight_rows)), WEIGHT_HEADER)
        with self.assertRaisesRegex(ValueError, "hash differs"):
            load_training_weights(rows, audit, self.root)

    def test_weight_schema_is_exact(self):
        rows, audit = self.audited()
        write_rows(self.weight_file, self.weight_rows, list(reversed(WEIGHT_HEADER)))
        metadata = copy.deepcopy(self.metadata)
        metadata["sample_weights_csv_sha256"] = digest(self.weight_file)
        write_json(self.metadata_file, metadata)
        with self.assertRaisesRegex(ValueError, "weight CSV schema"):
            load_training_weights(rows, audit, self.root)

    def test_psl_change_after_audit_is_rejected(self):
        rows, audit = self.audited()
        self.psl.write_text(PSL + "// changed\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "PSL changed"):
            load_training_weights(rows, audit, self.root)


if __name__ == "__main__":
    unittest.main()
