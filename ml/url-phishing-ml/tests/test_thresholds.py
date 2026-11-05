"""Test empirical constraints, tied scores, and exact decision boundaries."""
import unittest
import numpy as np

from src.models.thresholds import threshold_curve, select_threshold


class ThresholdTests(unittest.TestCase):
    def test_tied_scores_cannot_be_split_to_meet_budget(self):
        y = np.array([0, 0, 1, 1])
        p = np.array([0.8, 0.8, 0.8, 0.9])
        best = select_threshold(threshold_curve(y, p), 0.5)
        self.assertEqual(best["allowed_fp"], 1)
        self.assertEqual(best["fp"], 0)
        self.assertEqual(best["tp"], 1)
        self.assertEqual(best["threshold"], 0.9)

    def test_fractional_fp_budget_rounds_down(self):
        y = np.r_[np.zeros(766, dtype=int), np.ones(807, dtype=int)]
        p = np.linspace(0, 1, len(y))
        self.assertEqual(select_threshold(threshold_curve(y, p), 0.05)["allowed_fp"], 38)
        self.assertEqual(select_threshold(threshold_curve(y, p), 0.01)["allowed_fp"], 7)

    def test_zero_fpr_and_all_identical_scores(self):
        best = select_threshold(threshold_curve([0, 1], [1.0, 1.0]), 0)
        self.assertGreater(best["threshold"], 1.0)
        self.assertEqual((best["fp"], best["tp"]), (0, 0))

    def test_matches_exhaustive_search_with_ties_and_boundaries(self):
        rng = np.random.default_rng(17)
        for _ in range(15):
            y = np.r_[np.zeros(20, dtype=int), np.ones(25, dtype=int)]
            p = rng.integers(0, 11, size=len(y)) / 10
            for cap in (0, 0.05, 0.1, 0.3, 1):
                selected = select_threshold(threshold_curve(y, p), cap)
                possibilities = []
                for t in np.r_[np.nextafter(max(p), np.inf), np.unique(p)]:
                    pred = p >= t
                    fp, tp = int(sum(pred & (y == 0))), int(sum(pred & (y == 1)))
                    if fp <= int(cap * 20):
                        possibilities.append((tp, -fp, t))
                optimum = max(possibilities)
                self.assertEqual((selected["tp"], -selected["fp"], selected["threshold"]), optimum)

    def test_reject_invalid_inputs(self):
        for labels, scores in [([0, 1], [0.1, float("nan")]), ([0, 1], [-0.1, 0.8]),
                               ([0, 1], [0.1]), ([1, 1], [0.2, 0.9])]:
            with self.assertRaises(ValueError):
                threshold_curve(labels, scores)
        for cap in (-0.1, 1.1, float("nan")):
            with self.assertRaises(ValueError):
                select_threshold(threshold_curve([0, 1], [0.2, 0.8]), cap)


if __name__ == "__main__":
    unittest.main()
