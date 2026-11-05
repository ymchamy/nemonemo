"""Offline data-preparation tests; no model fitting or production data access."""

import contextlib
import csv
import io
import itertools
import json
import math
import tempfile
import unittest
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

from src.data.split_combined_datasets import (
    EXPECTED_HEADER, audit_canonical, build_combined_splits,
    canonical_key, load_train_sample_weights,
)
from src.data.split_datasets import sha256
from src.features.url_features import FEATURE_COLUMNS


WEIGHT_HEADER = ["training_row", "url", "status", "domain_group", "sample_weight"]
PSL = "// ===BEGIN ICANN DOMAINS===\ncom\nuk\nco.uk\nio\n// ===END ICANN DOMAINS===\n// ===BEGIN PRIVATE DOMAINS===\ngithub.io\n// ===END PRIVATE DOMAINS===\n"


def make_row(url, status):
    # Deliberately preserve numeric text formatting rather than recalculating it.
    values = {name: f"{index + 0.25:.5f}" for index, name in enumerate(FEATURE_COLUMNS)}
    values[FEATURE_COLUMNS[0]] = "1.2500e+02"
    return {"url": url, **values, "status": status}


def write_rows(path, rows, header=EXPECTED_HEADER):
    with path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=header)
        writer.writeheader()
        writer.writerows(rows)


def read_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        return reader.fieldnames, list(reader)


class IsolatedFixture(unittest.TestCase):
    def setUp(self):
        workspace = Path(__file__).resolve().parent
        self.temporary = tempfile.TemporaryDirectory(prefix="combined-data-test-", dir=workspace)
        self.base = Path(self.temporary.name).resolve()
        self.assertTrue(self.base.is_relative_to(workspace))
        self.addCleanup(self.temporary.cleanup)


class TrainWeightLoaderTests(IsolatedFixture):
    def setUp(self):
        super().setUp()
        self.train = self.base / "train.csv"
        self.weights = self.base / "train_sample_weights.csv"
        self.metadata = self.base / "class_weights.json"
        self.train_rows = [make_row(f"https://sample-{index}.com/page", label)
                           for index, label in enumerate(["legitimate", "phishing", "phishing", "phishing"])]
        counts = Counter(row["status"] for row in self.train_rows)
        self.weight_rows = [
            {"training_row": str(index), "url": row["url"], "status": row["status"],
             "domain_group": urlsplit(row["url"]).hostname,
             "sample_weight": format(len(self.train_rows) / (2 * counts[row["status"]]), ".17g")}
            for index, row in enumerate(self.train_rows, 1)
        ]
        write_rows(self.train, self.train_rows)
        write_rows(self.weights, self.weight_rows, WEIGHT_HEADER)
        self.metadata.write_text(json.dumps({"train_csv_sha256": sha256(self.train),
                                             "sample_weights_csv_sha256": sha256(self.weights)}), encoding="utf-8")

    def test_correct_order_balances_training_class_mass(self):
        weights = load_train_sample_weights(self.train, self.weights, self.metadata)
        self.assertEqual(weights[0], 2.0)
        self.assertTrue(all(math.isclose(value, 2 / 3) for value in weights[1:]))
        self.assertAlmostEqual(math.fsum(weights), len(self.train_rows))
        for label in ("legitimate", "phishing"):
            self.assertAlmostEqual(math.fsum(weight for row, weight in zip(self.train_rows, weights)
                                            if row["status"] == label), len(self.train_rows) / 2)

    def test_order_url_label_and_duplicate_weight_rows_rejected(self):
        mutations = []
        mutations.append(list(reversed(self.weight_rows)))
        swapped = [dict(row) for row in self.weight_rows]
        swapped[1]["url"], swapped[2]["url"] = swapped[2]["url"], swapped[1]["url"]
        mutations.append(swapped)
        wrong_label = [dict(row) for row in self.weight_rows]
        wrong_label[0]["status"] = "phishing"
        mutations.append(wrong_label)
        duplicate = [dict(row) for row in self.weight_rows]
        duplicate[2] = {**duplicate[1], "training_row": "3"}
        mutations.append(duplicate)
        for index, rows in enumerate(mutations):
            with self.subTest(case=index):
                write_rows(self.weights, rows, WEIGHT_HEADER)
                with self.assertRaisesRegex(ValueError, "ordering/label mismatch"):
                    load_train_sample_weights(self.train, self.weights)

    def test_wrong_nonfinite_and_nonpositive_weights_rejected(self):
        for value in ("nan", "inf", "-inf", "0", "-2", "1", "not-numeric"):
            with self.subTest(value=value):
                changed = [dict(row) for row in self.weight_rows]
                changed[0]["sample_weight"] = value
                write_rows(self.weights, changed, WEIGHT_HEADER)
                with self.assertRaises(ValueError):
                    load_train_sample_weights(self.train, self.weights)

    def test_missing_or_empty_weight_rows_rejected(self):
        for rows in (self.weight_rows[:-1], []):
            with self.subTest(length=len(rows)):
                write_rows(self.weights, rows, WEIGHT_HEADER)
                with self.assertRaisesRegex(ValueError, "row counts"):
                    load_train_sample_weights(self.train, self.weights)

    def test_one_class_training_rejected(self):
        changed = [{**row, "status": "phishing"} for row in self.train_rows]
        write_rows(self.train, changed)
        with self.assertRaisesRegex(ValueError, "Both classes"):
            load_train_sample_weights(self.train, self.weights)

    def test_metadata_hash_rejects_train_or_weight_file_contamination(self):
        for path in (self.train, self.weights):
            original = path.read_bytes()
            with self.subTest(path=path.name):
                # Even an otherwise harmless blank line invalidates the pinned bytes.
                path.write_bytes(original + b"\n")
                with self.assertRaisesRegex(ValueError, "hash differs"):
                    load_train_sample_weights(self.train, self.weights, self.metadata)
                path.write_bytes(original)


class CombinedDatasetTests(IsolatedFixture):
    def setUp(self):
        super().setUp()
        self.psl = self.base / "psl.dat"
        self.psl.write_text(PSL, encoding="utf-8")
        self.source_rows = [[] for _ in range(5)]
        # Forty mixed-label domains: one legitimate and two phishing URLs each.
        for domain in range(40):
            for page, status in enumerate(("legitimate", "phishing", "phishing")):
                self.source_rows[domain % 5].append(make_row(
                    f"https://sub.domain-{domain}.com/path/{page}?q=%7Evalue", status))
        self.original_rows = {row["url"]: row for rows in self.source_rows for row in rows}
        self.source_rows[4].append(dict(self.source_rows[0][0]))
        self.inputs = [self.base / f"source_{index}.csv" for index in range(5)]
        for path, rows in zip(self.inputs, self.source_rows):
            write_rows(path, rows)

    def build(self, name="output", seed=42):
        output = self.base / name
        with contextlib.redirect_stdout(io.StringIO()):
            manifest = build_combined_splits(self.inputs, output, self.psl, seed=seed)
        return output, manifest

    def test_five_source_end_to_end_preserves_values_and_domain_groups(self):
        before = {path.name: sha256(path) for path in self.inputs}
        output, manifest = self.build()
        self.assertEqual(manifest["rows_before"], 121)
        self.assertEqual(manifest["rows_after"], 120)
        self.assertEqual(manifest["excluded_exact_duplicates"], 1)
        self.assertEqual(manifest["label_counts"], {"legitimate": 40, "phishing": 80})
        self.assertEqual(manifest["mixed_label_domain_groups"], 40)
        self.assertFalse(manifest["training_performed"])
        self.assertFalse(manifest["resampling_performed"])
        self.assertTrue(manifest["per_label_integer_targets_met"])
        collected, domains, urls = [], {}, {}
        for split, total in (("train", 84), ("validation", 18), ("test", 18)):
            header, rows = read_rows(output / (split + ".csv"))
            self.assertEqual(header, EXPECTED_HEADER)
            self.assertEqual(len(header), 73)
            self.assertEqual(len(rows), total)
            self.assertTrue(all(row == self.original_rows[row["url"]] for row in rows))
            self.assertEqual(Counter(row["status"] for row in rows),
                             {"legitimate": total // 3, "phishing": total * 2 // 3})
            urls[split] = {row["url"] for row in rows}
            # Independent grouping for fixture's simple .com registrable domains.
            domains[split] = {".".join(urlsplit(row["url"]).hostname.split(".")[-2:]) for row in rows}
            self.assertEqual(len(urls[split]), len(rows))
            collected.extend(rows)
        self.assertEqual({row["url"]: row for row in collected}, self.original_rows)
        for left, right in itertools.combinations(urls, 2):
            self.assertFalse(urls[left] & urls[right])
            self.assertFalse(domains[left] & domains[right])
        self.assertEqual(before, {path.name: sha256(path) for path in self.inputs})
        assignments = [json.loads(line) for line in (output / "row_assignments.jsonl").read_text(encoding="utf-8").splitlines()]
        originals = {path.name: rows for path, rows in zip(self.inputs, self.source_rows)}
        self.assertEqual(len(assignments), 120)
        for item in assignments:
            self.assertEqual(item["url"], originals[item["source_file"]][item["source_row"] - 1]["url"])
        excluded = [json.loads(line) for line in (output / "excluded_rows.jsonl").read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len(excluded), 1)
        self.assertEqual(excluded[0]["reason"], "exact_duplicate_url")
        report = manifest["source_balance_report"]
        self.assertLessEqual(report["objective_after"], report["objective_before"] + 1e-12)
        self.assertEqual(report["class_counts_before"], report["class_counts_after"])

    def test_training_weights_and_metadata_do_not_request_double_weighting(self):
        output, manifest = self.build()
        _, train = read_rows(output / "train.csv")
        metadata = json.loads((output / "class_weights.json").read_text(encoding="utf-8"))
        weights = load_train_sample_weights(output / "train.csv", output / "train_sample_weights.csv", output / "class_weights.json")
        self.assertEqual(metadata["fit_split"], "train")
        self.assertTrue(metadata["apply_only_to_train"])
        self.assertFalse(metadata["combine_with_class_weight"])
        self.assertEqual(metadata["pipeline_fit_parameter"], "model__sample_weight")
        self.assertEqual(metadata["train_rows"], len(train))
        self.assertEqual(metadata["train_class_counts"], dict(Counter(row["status"] for row in train)))
        self.assertEqual(metadata["weights_by_encoded_label"], {"0": 1.5, "1": 0.75})
        self.assertAlmostEqual(math.fsum(weights), len(train))
        for label in ("legitimate", "phishing"):
            mass = math.fsum(weight for row, weight in zip(train, weights) if row["status"] == label)
            self.assertAlmostEqual(mass, len(train) / 2)
            self.assertAlmostEqual(metadata["weighted_class_mass"][label], mass)
        self.assertFalse((output / "validation_sample_weights.csv").exists())
        self.assertFalse((output / "test_sample_weights.csv").exists())
        self.assertEqual(manifest["feature_count"], 71)

    def test_seed_reproduces_data_weights_and_assignments(self):
        first, _ = self.build("first", seed=19)
        second, _ = self.build("second", seed=19)
        for name in ("train.csv", "validation.csv", "test.csv", "train_sample_weights.csv",
                     "class_weights.json", "row_assignments.jsonl", "excluded_rows.jsonl",
                     "split_summary.csv", "source_summary.csv", "source_balance_report.json"):
            self.assertEqual((first / name).read_bytes(), (second / name).read_bytes(), name)

    def test_conflicting_duplicate_label_or_feature_fails_before_outputs(self):
        for key, value in (("status", "phishing"), (FEATURE_COLUMNS[1], "999.999")):
            with self.subTest(key=key):
                changed = [dict(row) for row in self.source_rows[4]]
                changed[-1][key] = value
                write_rows(self.inputs[4], changed)
                with self.assertRaisesRegex(ValueError, "conflicting"):
                    self.build("rejected")
                self.assertFalse((self.base / "rejected").exists())

    def test_requires_five_distinct_filenames_and_preserves_existing_output(self):
        with self.assertRaisesRegex(ValueError, "five distinctly named"):
            build_combined_splits(self.inputs[:4], self.base / "wrong_count", self.psl)
        with self.assertRaisesRegex(ValueError, "five distinctly named"):
            build_combined_splits(self.inputs[:4] + [self.inputs[0]], self.base / "same_name", self.psl)
        output = self.base / "existing"
        output.mkdir()
        marker = output / "keep.txt"
        marker.write_text("preserve", encoding="utf-8")
        with self.assertRaises(FileExistsError):
            build_combined_splits(self.inputs, output, self.psl)
        self.assertEqual(marker.read_text(encoding="utf-8"), "preserve")
        self.assertEqual(list(output.iterdir()), [marker])

    def test_canonical_variants_are_audited_without_rewriting(self):
        first = "http://www.example.com:80/%7Ename?b=2&a=1#section"
        second = "https://example.com/~name?a=1&b=2"
        self.assertEqual(canonical_key(first), canonical_key(second))
        def record(url, index):
            return {"row": make_row(url, "phishing"), "source_file": "fixture.csv", "source_row": index}
        records = [record(first, 1), record(second, 2)]
        report = audit_canonical({"train": records})
        self.assertEqual(report["within_split_variant_rows"], {"train": 1})
        self.assertEqual(records[0]["row"]["url"], first)
        with self.assertRaisesRegex(ValueError, "Canonical URL leaked"):
            audit_canonical({"train": records[:1], "test": records[1:]})


if __name__ == "__main__":
    unittest.main()
