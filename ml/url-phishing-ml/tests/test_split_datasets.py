import csv
import hashlib
import json
import tempfile
import unittest
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

from src.data.split_datasets import (SOURCE_NAMES, SPLITS, allocate_groups, assert_disjoint,
                            build_splits, deduplicate, integer_targets, load_csv)
from src.features.url_features import FEATURE_COLUMNS


HEADER = ["url", *FEATURE_COLUMNS, "status"]
PSL = "// ===BEGIN ICANN DOMAINS===\ncom\nuk\nco.uk\nio\n// ===END ICANN DOMAINS===\n// ===BEGIN PRIVATE DOMAINS===\ngithub.io\n// ===END PRIVATE DOMAINS===\n"


def make_row(url, status):
    # Formatting is intentional: preserving source feature text is part of the contract.
    return {"url": url, **{name: f"{len(url) + index / 100:.3f}" for index, name in enumerate(FEATURE_COLUMNS)}, "status": status}


def write_input(path, rows, header=HEADER):
    with path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=header)
        writer.writeheader()
        writer.writerows(rows)


def read_output(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        return reader.fieldnames, list(reader)


class SplitDatasetTests(unittest.TestCase):
    def setUp(self):
        workspace = Path(__file__).resolve().parent
        self.tmp = tempfile.TemporaryDirectory(prefix="split-test-", dir=workspace)
        self.base = Path(self.tmp.name)
        self.assertTrue(self.base.resolve().is_relative_to(workspace))
        self.addCleanup(self.tmp.cleanup)
        self.inputs = self.base / "inputs"
        self.inputs.mkdir()
        self.psl = self.base / "test_psl.dat"
        self.psl.write_text(PSL, encoding="utf-8")
        self.old = [make_row(f"https://sub.legacy-{label}-{domain}.com/path/{page}", label)
                    for label in ("legitimate", "phishing") for domain in range(100) for page in range(5)]
        self.new_phishing = [make_row(f"https://external-phishing-{index}.com/new", "phishing") for index in range(300)]
        self.new_legitimate = [make_row(f"https://www.external-legitimate-{index}.com/new", "legitimate") for index in range(300)]
        self.excluded = [make_row("https://old.external-phishing-0.com/prior", "phishing"),
                         make_row("https://external-legitimate-0.com/prior", "legitimate")]
        self.old_with_removals = self.old + self.excluded + [dict(self.old[0])]
        write_input(self.inputs / SOURCE_NAMES[0], self.old_with_removals)
        write_input(self.inputs / SOURCE_NAMES[1], self.new_phishing)
        write_input(self.inputs / SOURCE_NAMES[2], self.new_legitimate)

    def test_end_to_end_counts_disjointness_preservation_and_accounting(self):
        before = {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in self.inputs.iterdir()}
        out = self.base / "out"
        manifest = build_splits(self.inputs, out, self.psl)
        self.assertEqual(manifest["old_input_rows"], 1003)
        self.assertEqual(manifest["exact_duplicate_rows_removed"], 1)
        self.assertEqual(manifest["old_unique_rows"], 1002)
        self.assertEqual(manifest["external_domain_rows_removed"], 2)
        self.assertEqual(manifest["external_domain_rows_removed_by_label"], {"legitimate": 1, "phishing": 1})
        self.assertEqual(manifest["internal_pool_rows"], 1000)
        self.assertEqual(manifest["external_rows"], 600)
        self.assertEqual(manifest["overlapping_domain_groups_removed"], 2)
        expected = {"train": (700, 350), "validation": (150, 75), "test": (150, 75), "external_test": (600, 300)}
        original_rows = {row["url"]: row for row in self.old + self.new_phishing + self.new_legitimate}
        output_url_sets, output_domains = [], []
        for split, (total, per_class) in expected.items():
            header, records = read_output(out / (split + ".csv"))
            self.assertEqual(header, HEADER)
            self.assertEqual(len(records), total)
            self.assertEqual(Counter(row["status"] for row in records), {"legitimate": per_class, "phishing": per_class})
            self.assertTrue(all(row == original_rows[row["url"]] for row in records))
            urls = {row["url"] for row in records}
            self.assertEqual(len(urls), len(records))
            # All synthetic domains use a one-label public suffix; independently derive groups.
            domains = {".".join(urlsplit(url).hostname.split(".")[-2:]) for url in urls}
            self.assertTrue(all(not urls & previous for previous in output_url_sets))
            self.assertTrue(all(not domains & previous for previous in output_domains))
            output_url_sets.append(urls)
            output_domains.append(domains)
        self.assertEqual(set.union(*output_url_sets), set(original_rows))
        audit = [json.loads(line) for line in (out / "excluded_rows.jsonl").read_text(encoding="utf-8").splitlines()]
        self.assertEqual(Counter(record["reason"] for record in audit), {"exact_duplicate_url": 1, "domain_in_external_test": 2})
        assignments = [json.loads(line) for line in (out / "row_assignments.jsonl").read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len(assignments), 1600)
        source_rows = {SOURCE_NAMES[0]: self.old_with_removals, SOURCE_NAMES[1]: self.new_phishing, SOURCE_NAMES[2]: self.new_legitimate}
        self.assertTrue(all(record["url"] == source_rows[record["source_file"]][record["source_row"] - 1]["url"] for record in assignments))
        after = {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in self.inputs.iterdir()}
        self.assertEqual(before, after)
        self.assertEqual(manifest["source_hashes_unchanged"], before)

    def test_fixed_seed_reproduces_csv_bytes_and_assignments(self):
        first, second = self.base / "first", self.base / "second"
        build_splits(self.inputs, first, self.psl, seed=42)
        build_splits(self.inputs, second, self.psl, seed=42)
        for name in ("train.csv", "validation.csv", "test.csv", "external_test.csv", "split_summary.csv", "row_assignments.jsonl", "excluded_rows.jsonl"):
            self.assertEqual((first / name).read_bytes(), (second / name).read_bytes(), name)

    def test_exact_duplicate_retains_first_and_rejects_conflicting_rows(self):
        first = {"row": self.old[0], "source_file": "sample.csv", "source_row": 1}
        second = {**first, "source_row": 2}
        records, removed = deduplicate([first, second])
        self.assertEqual(records, [first])
        self.assertEqual(removed[0]["source_row"], 2)
        self.assertEqual(removed[0]["kept_source_row"], 1)
        for column, value in (("status", "phishing"), (FEATURE_COLUMNS[0], "9999")):
            changed = {**second, "row": {**first["row"], column: value}}
            with self.assertRaises(ValueError):
                deduplicate([first, changed])

    def test_external_duplicates_or_wrong_label_rejected_without_outputs(self):
        duplicate = self.new_phishing[:-1] + [self.new_phishing[0]]
        write_input(self.inputs / SOURCE_NAMES[1], duplicate)
        out = self.base / "out"
        with self.assertRaises(ValueError):
            build_splits(self.inputs, out, self.psl)
        self.assertFalse(out.exists())
        wrong = [dict(row) for row in self.new_phishing]
        wrong[0]["status"] = "legitimate"
        write_input(self.inputs / SOURCE_NAMES[1], wrong)
        with self.assertRaises(ValueError):
            build_splits(self.inputs, out, self.psl)
        self.assertFalse(out.exists())

    def test_cross_source_label_conflict_is_not_hidden_by_exclusion(self):
        conflicting = {**self.new_phishing[0], "status": "legitimate"}
        write_input(self.inputs / SOURCE_NAMES[0], self.old + [conflicting])
        out = self.base / "out"
        with self.assertRaisesRegex(ValueError, "Cross-source URL"):
            build_splits(self.inputs, out, self.psl)
        self.assertFalse(out.exists())

    def test_header_order_nonfinite_and_unknown_labels_fail(self):
        p = self.base / "bad.csv"
        swapped = HEADER[:]
        swapped[1], swapped[2] = swapped[2], swapped[1]
        write_input(p, self.old[:2], swapped)
        with self.assertRaises(ValueError):
            load_csv(p, HEADER)
        for key, value in ((FEATURE_COLUMNS[0], "nan"), ("status", "unknown")):
            row = {**self.old[0], key: value}
            write_input(p, [row])
            with self.assertRaises(ValueError):
                load_csv(p, HEADER)

    def test_existing_output_directory_not_overwritten(self):
        output = self.base / "existing"
        output.mkdir()
        marker = output / "keep.txt"
        marker.write_text("do not overwrite")
        with self.assertRaises(FileExistsError):
            build_splits(self.inputs, output, self.psl)
        self.assertEqual(marker.read_text(), "do not overwrite")
        self.assertEqual(list(output.iterdir()), [marker])

    def test_mixed_label_groups_remain_together_and_balance(self):
        records = [{"group": f"group-{group}", "row": {"url": f"https://group-{group}.com/{label}", "status": label}}
                   for group in range(100) for label in ("legitimate", "phishing")]
        result, targets = allocate_groups(records, seed=19)
        assert_disjoint(result)
        for index, split in enumerate(SPLITS):
            labels = Counter(record["row"]["status"] for record in result[split])
            self.assertEqual(labels, {label: targets[label][index] for label in ("legitimate", "phishing")})
        membership = {record["group"]: split for split, members in result.items() for record in members}
        self.assertEqual(len(membership), 100)
        self.assertEqual(sum(len(members) for members in result.values()), len(records))

    def test_pairwise_duplicate_domain_or_url_rejected(self):
        row = {"row": {"url": "https://a.example.com/one"}, "group": "example.com"}
        same_group = {"row": {"url": "https://b.example.com/two"}, "group": "example.com"}
        with self.assertRaises(ValueError):
            assert_disjoint({"train": [row], "test": [same_group]})
        with self.assertRaises(ValueError):
            assert_disjoint({"train": [row, row]})

    def test_integer_targets_preserve_counts_and_rounding(self):
        for total in range(1000):
            targets = integer_targets(total)
            self.assertEqual(sum(targets), total)
            self.assertTrue(all(abs(target - total * weight / 100) < 1 for target, weight in zip(targets, (70, 15, 15))))
        self.assertEqual(integer_targets(1000), [700, 150, 150])


if __name__ == "__main__":
    unittest.main()
