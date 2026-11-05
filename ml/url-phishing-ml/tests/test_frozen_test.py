"""Synthetic checks of the freeze/evaluation boundary; never open real datasets."""
import os
import unittest

import numpy as np

from scripts.frozen_test import DataAccessGuard, ROOT, prohibit_fit, run_path, score


class FrozenTestSafetyTests(unittest.TestCase):
    def test_freeze_blocks_heldout_access(self):
        guard = DataAccessGuard('freeze')
        for name in ('test.csv', 'external_test.csv'):
            with self.assertRaises(RuntimeError):
                guard('open', (str(ROOT / 'data/processed' / name), 'r', os.O_RDONLY))
        guard('open', (str(ROOT / 'data/processed/train.csv'), 'r', os.O_RDONLY))
        self.assertEqual(len(guard.csv_reads), 1)

    def test_evaluation_cannot_read_training_data_or_weights(self):
        guard = DataAccessGuard('evaluate')
        for name in ('train.csv', 'validation.csv', 'train_sample_weights.csv'):
            with self.assertRaises(RuntimeError):
                guard('open', (str(ROOT / 'data/processed' / name), 'r', os.O_RDONLY))

    def test_dataset_and_frozen_artifact_writes_blocked(self):
        model_dir = ROOT / 'models/synthetic_frozen'
        guard = DataAccessGuard('evaluate', model_dir)
        for path in (ROOT / 'data/processed/test.csv', model_dir / 'pipeline.joblib', model_dir / 'freeze_manifest.json'):
            with self.assertRaises(RuntimeError):
                guard('open', (str(path), 'w', os.O_WRONLY | os.O_TRUNC))

    def test_inference_metric_threshold_and_positive_class(self):
        actual, labels = score(np.array([0, 0, 1, 1]), np.array([0.1, 0.8, 0.7, 0.9]), .8)
        np.testing.assert_array_equal(labels, [0, 1, 0, 1])
        self.assertEqual([actual[k] for k in ('tn', 'fp', 'fn', 'tp')], [1, 1, 1, 1])
        self.assertEqual((actual['normal_fpr'], actual['recall'], actual['f1']), (.5, .5, .5))

    def test_fit_rejected_and_paths_cannot_escape(self):
        with self.assertRaises(RuntimeError):
            prohibit_fit(np.array([[0], [1]]), [0, 1])
        for name in ('..', '../outside', 'a/b', 'a\\b', 'C:outside'):
            with self.assertRaises(ValueError):
                run_path('models', name)


if __name__ == '__main__':
    unittest.main()
