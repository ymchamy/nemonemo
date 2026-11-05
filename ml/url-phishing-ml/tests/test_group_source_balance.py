import copy
import json
import unittest
from collections import Counter

from src.data.group_source_balance import MAX_PASSES, rebalance_sources
from src.data.split_datasets import LABELS, SPLITS


def make_record(group, label, source, ordinal=0):
    return {"group": group, "source_file": source, "source_row": ordinal + 1,
            "row": {"url": f"https://{group}/{label}/{ordinal}", "status": label,
                    "lex_preserved": "0.0000123456789012345"}}


def source_imbalanced_fixture(mixed_domains=False, mixed_sources=False):
    datasets = {name: [] for name in SPLITS}
    labels = ("both",) if mixed_domains else LABELS
    for label in labels:
        for source in ("a.csv", "b.csv"):
            for i in range(20):
                split = "train" if source == "a.csv" or i < 8 else "validation" if i < 14 else "test"
                group = f"{label}-{source[0]}-{i}.example"
                for actual_label in LABELS if mixed_domains else (label,):
                    actual_source = ("b.csv" if source == "a.csv" else "a.csv") if mixed_sources and actual_label == "phishing" else source
                    datasets[split].append(make_record(group, actual_label, actual_source, i))
    return datasets


class SourceBalanceTests(unittest.TestCase):
    def assert_preserved(self, original, result):
        self.assertEqual(Counter(id(r) for rs in original.values() for r in rs),
                         Counter(id(r) for rs in result.values() for r in rs))
        seen = set()
        for split in SPLITS:
            self.assertEqual(len(original[split]), len(result[split]))
            self.assertEqual(Counter(r["row"]["status"] for r in original[split]),
                             Counter(r["row"]["status"] for r in result[split]))
            groups = {r["group"] for r in result[split]}
            self.assertFalse(groups & seen)
            seen.update(groups)

    def test_pure_domains_reach_attainable_source_targets(self):
        original = source_imbalanced_fixture()
        snapshot = copy.deepcopy(original)
        result, report = rebalance_sources(original, seed=42)
        self.assert_preserved(original, result)
        self.assertEqual(original, snapshot)
        self.assertGreater(report["objective_before"], 0)
        self.assertEqual(report["objective_after"], 0)
        self.assertEqual(report["source_counts_after"], report["source_label_targets"])
        self.assertGreater(report["num_swaps"], 0)
        self.assertLessEqual(report["passes_completed"], MAX_PASSES)
        json.dumps(report)

    def test_mixed_label_and_source_domains_move_together(self):
        original = source_imbalanced_fixture(mixed_domains=True, mixed_sources=True)
        result, report = rebalance_sources(original)
        self.assert_preserved(original, result)
        self.assertEqual(report["objective_after"], 0)
        self.assertEqual(report["num_group_moves"], 2 * report["num_swaps"])
        for split in SPLITS:
            members = Counter(r["group"] for r in result[split])
            self.assertTrue(all(count == 2 for count in members.values()))

    def test_seed_is_reproducible(self):
        original = source_imbalanced_fixture()
        one, first = rebalance_sources(original, seed=148)
        two, second = rebalance_sources(original, seed=148)
        self.assertEqual(one, two)
        self.assertEqual(first, second)

    def test_unequal_class_vectors_cannot_be_exchanged(self):
        original = {"train": [make_record("one.example", "phishing", "a.csv")],
                    "validation": [make_record("two.example", "phishing", "b.csv", i) for i in range(2)],
                    "test": [make_record("three.example", "legitimate", "c.csv")]}
        result, report = rebalance_sources(original)
        self.assertEqual(result, original)
        self.assertEqual(report["num_swaps"], 0)
        self.assertEqual(report["objective_before"], report["objective_after"])
        self.assert_preserved(original, result)

    def test_optimum_is_noop_and_preserves_input_order(self):
        balanced, _ = rebalance_sources(source_imbalanced_fixture())
        result, report = rebalance_sources(balanced)
        self.assertEqual(result, balanced)
        self.assertEqual(report["num_swaps"], 0)
        self.assertEqual(report["objective_after"], 0)

    def test_rejects_domain_already_shared_across_splits(self):
        data = {"train": [make_record("same.example", "phishing", "a.csv")],
                "validation": [make_record("same.example", "legitimate", "b.csv")], "test": []}
        with self.assertRaisesRegex(ValueError, "multiple splits"):
            rebalance_sources(data)

    def test_rejects_unknown_labels(self):
        data = {"train": [make_record("one.example", "unknown", "a.csv")], "validation": [], "test": []}
        with self.assertRaisesRegex(ValueError, "known label"):
            rebalance_sources(data)

    def test_missing_split_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "exactly train"):
            rebalance_sources({"train": [], "test": []})


if __name__ == "__main__":
    unittest.main()
