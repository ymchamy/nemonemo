"""Independent audit of the five-source, domain-separated 70:15:15 split.

No splitter implementation or model code is imported. All original feature
strings are compared with source rows, and weights are independently derived
from the actual training labels. No model is trained, loaded, or evaluated.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import importlib.util
import json
import math
import re
import sys
import unittest
from collections import Counter
from datetime import datetime, timezone
from itertools import combinations
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit

sys.dont_write_bytecode = True
PROJECT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT = PROJECT / "data/processed"
INPUT_HASHES = {
    "data/source_datasets/url_lexical_training.csv": "b820cf35c0278f7803e4f218f0e3644663b51e81b80a8986e4fbcd9771981fe3",
    "data/source_datasets/openphish_lexical_20261029.csv": "d7409207ecd05fed6047319916a319d9e7bfb4d052947940b71f346fee8cd400",
    "data/source_datasets/legitimate_lexical_20261029.csv": "60102da9e040c30ab5ee5bc337e05e0b6df3129b3c2139d33e42bef5b6bf9022",
    "data/source_datasets/phishing_additional_20261031.csv": "98af7922a1d996a2c0b3d40f5e99697f5e22a8ad8fb9396c12f78f540d3c0ebc",
    "data/source_datasets/legitimate_additional_20261031.csv": "689c68f67ac8a93ed438d4a7daeaa41afec7d6e3faa86382ee8545aadf78470b",
}
ADDITIONAL_SOURCE_NAMES = frozenset({
    "phishing_additional_20261031.csv",
    "legitimate_additional_20261031.csv",
})
COLLECTION_MANIFEST = PROJECT / "data/metadata/source/20261031/dataset_manifest.json"
PROTECTED_HASHES = {
    # Approved configuration and weighted-training integration baseline (2026-11-01).
    "configs/paths.json": "877a6bbdfa91d096a0f0831737b999f592747540e8dea8f87fb813985ff435e8",
    "data/metadata/split/excluded_rows.jsonl": "f9a3e80ff3263057bab760d91b51fd30840aad11d0aea34aa5fb9e7a2e1b5789",
    "data/metadata/split/row_assignments.jsonl": "fd2a52b67a44795d38f1d911af34a4ef2199861d6987fcdc86c884adc11ad97e",
    "data/metadata/split/split_manifest.json": "83f957308b523b212b98f40fa9b6b718a5cd069a00da35efa074028321db2a24",
    "data/metadata/split/split_summary.csv": "650b8b29392db6d0be1a7a185b9bd599a626200b199a891a375bfef0f41cfc4a",
    "data/processed/source_summary.csv": "229f9a11a00455aa911fc82e6e1319fb460b26c30dff75b451a61ec000fae8db",
    "data/processed/split_summary.csv": "4a7445c4fdf5b333b05dbaed0859bcfeae9f96b78dcf52ffea15a2b98520c27d",
    "data/processed/test.csv": "43e876192e1b9c18e4c551f10c3baa8a2bcf59cdbb7182bd9e533bfb86a4b493",
    "data/processed/train_sample_weights.csv": "d56e87ca0c67e2fdb3bf9a066a12248b6f0e440ebc2cd017a17eb00cb5a263be",
    "data/processed/train.csv": "321f0e6cce690bfbb7e6c5b2638ec3de78b535cdf50cac4769cdd9cbb54e6fb0",
    "data/processed/validation.csv": "1d65aee93414b6d5dcff4047cf127bf096761cc7fae88636c003ad0a4da0776c",
    "models/.gitkeep": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "src/models/__init__.py": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "src/models/estimators.py": "d0c52600ea7a8994bdf7cbfd0fd4e9fadb5da2f65726a5e26284245cab85c7d9",
    "src/models/hgb_tuning.py": "d1b581adb94957231f023e32f4f899547063554cd90241a082f3d1664ed35cb4",
    "src/models/README.txt": "121cd5b1ecfcc74b00b6c788786f60e9e3cef1163351d282ca2bf78f24db3c8e",
    "src/models/thresholds.py": "254a4916f0e0fb7e723bcc5ed306a6758499379dbd2da71ec97d73d776f1503f",
    "src/models/train.py": "dff6a9eedfbd984df966b619b3fc7e8d72ef6cf8ff94589dd8d46161a37c75ea",
    "src/models/tune.py": "3b496d702c6b96a1ff8579655e1cefad2f7966eaecc2b84f060d6bd48a571996",
}
EXPECTED_LABELS = {"legitimate": 8575, "phishing": 39846}
EXTRACTOR_HASH = "600bcace2df8fcb7621fafd140d21067961a53fae1256d6c1be073824d41bd06"
PSL_HASH = "0232f4df0831911356e8ee1f4d5c3b6b12c0ed3f6bd66b0f81c8ab5d3d49e9ca"
UNRESERVED = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def canonical(url):
    parsed = urlsplit(url)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Expected absolute HTTP(S) URL")
    if any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in url):
        raise ValueError("Legacy whitespace/control URL")
    host = parsed.hostname.rstrip(".").encode("idna").decode("ascii").lower()
    host = host[4:] if host.startswith("www.") else host
    port = parsed.port
    if port == {"http": 80, "https": 443}[parsed.scheme.lower()]:
        port = None
    def replace(match):
        value = chr(int(match[0][1:], 16))
        return value if value in UNRESERVED else match[0].upper()
    path = re.sub(r"%[0-9A-Fa-f]{2}", replace, parsed.path or "/")
    return host, port, parsed.username or "", parsed.password or "", path, tuple(sorted(parse_qsl(parsed.query, keep_blank_values=True)))


def balanced_weights(counts):
    if set(counts) != {"legitimate", "phishing"} or min(counts.values()) <= 0:
        raise ValueError("Both nonempty classes are required")
    total = sum(counts.values())
    return {label: total / (2 * count) for label, count in counts.items()}


def csv_rows(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream)
        header = next(reader)
        return header, [tuple(row) for row in reader]


def label_counts(rows):
    return Counter(row[-1] for row in rows)


def audit(directory):
    directory = Path(directory).resolve()
    if directory != DEFAULT_OUTPUT.resolve():
        raise ValueError("Audit report output is restricted to the new combined-split directory")
    manifest_path = directory / "split_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    errors, checks = [], Counter()
    def check(condition, name, detail=None):
        checks[name] += 1
        if not condition:
            errors.append({"check": name, "detail": detail})
    feature_path = PROJECT / "src/features/url_features.py"
    feature = load_module("combined_audit_features", feature_path)
    parser = load_module("combined_audit_domains", PROJECT / "src/data/registered_domain.py")
    psl_path = PROJECT / "data/reference/public_suffix_list_20261029.dat"
    resolver = parser.RegisteredDomainResolver(psl_path)
    header = ["url", *feature.FEATURE_COLUMNS, "status"]
    check(len(header) == 73 and len(feature.FEATURE_COLUMNS) == 71, "feature_schema_73_columns")
    check(sha(feature_path) == EXTRACTOR_HASH, "unchanged_feature_extractor")
    check(sha(psl_path) == PSL_HASH, "unchanged_ICANN_PSL")
    for relative, expected in {**INPUT_HASHES, **PROTECTED_HASHES}.items():
        path = PROJECT / relative
        check(path.is_file() and sha(path) == expected, "original_or_protected_hash_before", relative)
    addition_manifest = json.loads(COLLECTION_MANIFEST.read_text(encoding="utf-8"))
    source_rows, unique, duplicates, source_file_rows = [], {}, [], {}
    source_counts = {}
    for relative, expected in INPUT_HASHES.items():
        path = PROJECT / relative
        fields, rows = csv_rows(path)
        check(fields == header, "input_column_order", relative)
        source_rows.extend(rows)
        source_file_rows[path.name] = rows
        source_counts[relative] = {"rows": len(rows), "label_counts": dict(label_counts(rows)), "sha256": expected}
        if path.name in ADDITIONAL_SOURCE_NAMES:
            check(addition_manifest["files"][path.name]["sha256"] == expected, "additional_source_manifest_hash", path.name)
        for number, row in enumerate(rows, 2):
            check(len(row) == 73 and row[-1] in EXPECTED_LABELS, "source_row_shape_label", {"source": relative, "line": number})
            if row[0] in unique:
                check(unique[row[0]] == row, "exact_duplicate_has_same_features_and_label", {"source": relative, "line": number})
                duplicates.append((relative, number, row[0]))
            else:
                unique[row[0]] = row
    check(len(source_rows) == 48422 and len(unique) == 48421 and len(duplicates) == 1, "five_source_dedup_counts")
    check(dict(label_counts(unique.values())) == EXPECTED_LABELS, "deduplicated_label_counts")
    canonical_failures = set()
    all_groups = set()
    for url in unique:
        all_groups.add(resolver.group_key(url))
        try:
            canonical(url)
        except (ValueError, UnicodeError):
            canonical_failures.add(url)
    check(len(canonical_failures) == 3, "known_legacy_canonical_failures_retained")
    split_rows, split_sets, summaries = {}, {}, {}
    ratios = {"train": 0.70, "validation": 0.15, "test": 0.15}
    for split in ratios:
        path = directory / (split + ".csv")
        fields, rows = csv_rows(path)
        check(fields == header, "split_has_no_added_weight_or_metadata_columns", split)
        urls, keys, groups = set(), set(), set()
        for number, row in enumerate(rows, 2):
            context = {"split": split, "line": number}
            check(len(row) == 73 and row[-1] in EXPECTED_LABELS, "split_row_shape_label", context)
            url = row[0]
            check(url in unique and unique[url] == row, "all_73_original_field_strings_preserved", context)
            check(url not in urls, "no_duplicate_url_within_split", context)
            check(all(math.isfinite(float(value)) for value in row[1:-1]), "finite_numeric_features", context)
            urls.add(url)
            groups.add(resolver.group_key(url))
            try:
                keys.add(canonical(url))
            except (ValueError, UnicodeError):
                check(url in canonical_failures, "only_known_legacy_canonical_failures", context)
        counts = label_counts(rows)
        ratio = len(rows) / len(unique)
        summaries[split] = {"rows": len(rows), "label_counts": dict(counts), "registered_domain_groups_including_IP": len(groups),
                            "IP_host_groups": sum(group.startswith("ip:") for group in groups), "actual_ratio": ratio,
                            "target_ratio": ratios[split], "ratio_deviation_percentage_points": (ratio - ratios[split]) * 100,
                            "sha256": sha(path)}
        split_rows[split] = rows
        split_sets[split] = {"urls": urls, "canonical": keys, "groups": groups}
    overlaps = {}
    for left, right in combinations(ratios, 2):
        overlaps[left + "_vs_" + right] = {}
        for kind in ("urls", "canonical", "groups"):
            count = len(split_sets[left][kind] & split_sets[right][kind])
            overlaps[left + "_vs_" + right][kind] = count
            check(count == 0, "pairwise_split_disjoint", {"pair": left + "_vs_" + right, "kind": kind})
    all_output_rows = [row for rows in split_rows.values() for row in rows]
    check(Counter(all_output_rows) == Counter(unique.values()), "deduplicated_input_output_full_row_multiset_equal")
    check(set.union(*(sets["groups"] for sets in split_sets.values())) == all_groups, "all_registered_domain_groups_preserved")
    expected_split_counts = {
        "train": {"legitimate": 6003, "phishing": 27892},
        "validation": {"legitimate": 1286, "phishing": 5977},
        "test": {"legitimate": 1286, "phishing": 5977},
    }
    for split, counts in expected_split_counts.items():
        check(dict(label_counts(split_rows[split])) == counts, "exact_classwise_70_15_15_integer_targets", split)
    weights = balanced_weights(label_counts(split_rows["train"]))
    weight_checks = validate_weight_files(directory, split_rows, weights, resolver, check)
    validate_manifest(manifest, summaries, source_counts, check)
    assignments = []
    with (directory / "row_assignments.jsonl").open(encoding="utf-8-sig") as stream:
        assignments = [json.loads(line) for line in stream if line.strip()]
    check(len(assignments) == len(unique), "assignment_count")
    seen_assignments, source_balance = set(), {split: Counter() for split in split_rows}
    for item in assignments:
        split, index = item["split"], item["output_row"]
        row = split_rows[split][index - 1]
        source_name = Path(item["source_file"]).name
        source_index = item["source_row"]
        source_row = source_file_rows[source_name][source_index - 1]
        check((split, index) not in seen_assignments, "assignment_unique_position")
        seen_assignments.add((split, index))
        check(index >= 1 and source_index >= 1 and row == source_row and item["url"] == row[0]
              and item["status"] == row[-1] and item["domain_group"] == resolver.group_key(row[0]), "assignment_source_full_row_and_position")
        source_balance[split][source_name + "|" + row[-1]] += 1
    with (directory / "excluded_rows.jsonl").open(encoding="utf-8-sig") as stream:
        exclusions = [json.loads(line) for line in stream if line.strip()]
    check(len(exclusions) == 1, "only_one_excluded_exact_duplicate")
    if len(exclusions) == 1:
        item = exclusions[0]
        row = source_file_rows[Path(item["source_file"]).name][item["source_row"] - 1]
        check(row[0] == item["url"] and row[-1] == item["status"] and source_rows.count(row) == 2, "excluded_row_is_actual_identical_duplicate")
    for relative, expected in {**INPUT_HASHES, **PROTECTED_HASHES}.items():
        path = PROJECT / relative
        check(path.is_file() and sha(path) == expected, "original_or_protected_hash_after", relative)
    protected_existing = set(PROTECTED_HASHES)
    for folder in ("data/metadata/split", "models", "src/models"):
        current = {p.relative_to(PROJECT).as_posix() for p in (PROJECT / folder).rglob("*") if p.is_file() and "__pycache__" not in p.parts}
        check(current == {name for name in protected_existing if name.startswith(folder + "/")}, "protected_file_inventory_unchanged", folder)
    report = {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(), "passed": not errors,
        "source_files": source_counts, "total_source_rows": len(source_rows), "exact_duplicate_rows_removed": len(duplicates),
        "unique_rows": len(unique), "unique_label_counts": dict(label_counts(unique.values())),
        "registered_domain_groups_including_IP": len(all_groups), "legacy_canonical_failure_rows_retained": len(canonical_failures),
        "splits": summaries, "pairwise_overlap_counts": overlaps, "training_class_weights_independently_calculated": weights,
        "weight_checks": weight_checks, "checks_performed": dict(checks), "errors": errors,
        "source_file_and_label_counts_by_split": {split: dict(counts) for split, counts in source_balance.items()},
        "scope": [
            "All five source datasets participate in this new version, including the former external holdout.",
            "Source data and combined split CSV content hashes are unchanged. Superseded legacy split CSVs were deleted as requested.",
            "The active combined split is data/processed. Expected configuration/model-code hashes reflect the authorized weighted-training integration on 2026-11-01.",
            "The 2026-10-31 collection manifest is read from data/metadata/source/20261031; all five source CSV files are read from data/source_datasets.",
            "Every one of the 73 field strings is preserved from its source row; exact duplicate removal is the only row removal.",
            "Validation and test are unweighted, unsampled rows. Training weight values are derived only from training labels.",
            "No model training, model deserialization, prediction or performance evaluation was performed.",
        ],
    }
    (directory / "independent_validation.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"passed": report["passed"], "errors": len(errors), "unique_rows": len(unique), "splits": summaries}, ensure_ascii=True))
    return not errors


def validate_weight_files(directory, split_rows, weights, resolver, check):
    counts = label_counts(split_rows["train"])
    total = len(split_rows["train"])
    metadata = json.loads((directory / "class_weights.json").read_text(encoding="utf-8"))
    check(metadata["strategy"] == "balanced" and metadata["formula"] == "n_train / (n_classes * class_count)", "weight_formula_metadata")
    check(metadata["fit_split"] == "train" and metadata["apply_only_to_train"] is True and metadata["combine_with_class_weight"] is False, "weight_application_train_only_once")
    check(metadata["label_mapping"] == {"legitimate": 0, "phishing": 1}, "weight_label_mapping")
    check(metadata["train_rows"] == total and metadata["train_class_counts"] == dict(counts), "weight_training_counts")
    for label, encoded in (("legitimate", "0"), ("phishing", "1")):
        check(math.isclose(float(metadata["weights_by_status"][label]), weights[label], rel_tol=1e-12, abs_tol=1e-12)
              and math.isclose(float(metadata["weights_by_encoded_label"][encoded]), weights[label], rel_tol=1e-12, abs_tol=1e-12), "class_weight_formula_from_train", label)
    fields, rows = csv_rows(directory / "train_sample_weights.csv")
    check(fields == ["training_row", "url", "status", "domain_group", "sample_weight"], "sample_weight_schema")
    check(len(rows) == total, "sample_weight_row_count")
    weighted = {label: [] for label in counts}
    for number, (weight_row, training_row) in enumerate(zip(rows, split_rows["train"]), 1):
        value = float(weight_row[4])
        check(int(weight_row[0]) == number and weight_row[1] == training_row[0] and weight_row[2] == training_row[-1]
              and weight_row[3] == resolver.group_key(training_row[0]), "sample_weight_exact_train_order", number)
        check(math.isfinite(value) and value > 0 and math.isclose(value, weights[training_row[-1]], rel_tol=1e-12, abs_tol=1e-12), "sample_weight_value", number)
        weighted[training_row[-1]].append(value)
    totals = {label: math.fsum(values) for label, values in weighted.items()}
    for label, value in totals.items():
        check(math.isclose(value, total / 2, rel_tol=1e-12, abs_tol=1e-9), "weighted_class_mass_is_half_training_rows", label)
    check(math.isclose(math.fsum(totals.values()), total, rel_tol=1e-12, abs_tol=1e-9), "mean_training_sample_weight_one")
    check({path.name for path in directory.glob("*weight*")} == {"class_weights.json", "train_sample_weights.csv"}, "no_validation_or_test_weight_files")
    return {"training_rows": total, "training_class_counts": dict(counts), "class_weights": weights,
            "weighted_mass_by_class": totals, "weighted_mass_total": math.fsum(totals.values()), "validation_and_test_weights_created": False}


def validate_manifest(manifest, summaries, source_counts, check):
    check(manifest["rows_before"] == 48422 and manifest["rows_after"] == 48421 and manifest["excluded_exact_duplicates"] == 1, "manifest_pool_counts")
    check(manifest["seed"] == 42, "manifest_seed")
    check(manifest["target_ratios"] in ({"train": 0.7, "validation": 0.15, "test": 0.15}, {"train": 70, "validation": 15, "test": 15}), "manifest_target_ratios")
    targets = manifest["per_label_integer_targets"]
    expected = {"legitimate": [6003, 1286, 1286], "phishing": [27892, 5977, 5977]}
    for label, numbers in expected.items():
        observed = targets[label]
        if isinstance(observed, dict):
            observed = [observed[split] for split in ("train", "validation", "test")]
        check(observed == numbers, "manifest_classwise_integer_targets", label)
    recorded_inputs = {Path(item["path"]).name: item for item in manifest["inputs"]}
    check(set(recorded_inputs) == {Path(path).name for path in INPUT_HASHES}, "manifest_exact_five_sources")
    for relative, counts in source_counts.items():
        entry = recorded_inputs[Path(relative).name]
        check(entry["rows"] == counts["rows"] and entry["label_counts"] == counts["label_counts"] and entry["sha256"] == counts["sha256"], "manifest_input_counts_hash", relative)
    for split, summary in summaries.items():
        entry = manifest["outputs"][split + ".csv"]
        check(entry["rows"] == summary["rows"] and entry["label_counts"] == summary["label_counts"]
              and entry["domain_groups"] == summary["registered_domain_groups_including_IP"] and entry["sha256"] == summary["sha256"], "manifest_output_counts_hash", split)


class IndependentAuditUnitChecks(unittest.TestCase):
    def test_canonical_equivalent_variants(self):
        self.assertEqual(canonical("https://www.example.org:443/%7Euser?b=2&a=1#x"), canonical("http://example.org/~user?a=1&b=2"))
        self.assertNotEqual(canonical("https://example.org/A"), canonical("https://example.org/a"))
        self.assertNotEqual(canonical("https://example.org/a%2fb"), canonical("https://example.org/a/b"))

    def test_legacy_whitespace_is_explicitly_rejected(self):
        with self.assertRaises(ValueError):
            canonical("https://example.org/a b")

    def test_weights_balance_training_mass(self):
        counts = {"legitimate": 6003, "phishing": 27892}
        weights = balanced_weights(counts)
        for label, count in counts.items():
            self.assertAlmostEqual(count * weights[label], sum(counts.values()) / 2)
        self.assertAlmostEqual(sum(counts[label] * weights[label] for label in counts), sum(counts.values()))

    def test_missing_class_cannot_generate_weights(self):
        with self.assertRaises(ValueError):
            balanced_weights({"phishing": 100})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(IndependentAuditUnitChecks)
        return unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful()
    return audit(args.output_dir)


if __name__ == "__main__":
    raise SystemExit(0 if main() else 1)
