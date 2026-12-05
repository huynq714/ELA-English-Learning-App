"""Synthetic calibration safety tests; not acoustic-quality evidence."""
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

import calibrate_expert_feedback as calibration
from evaluate_expert_labels import SPLITS


class ExpertCalibrationTest(unittest.TestCase):
    def rows(self):
        return [dict(score=s, correct=y, phone=p, speaker='A') for s, y, p in
                [(1.0, 0, 'DH'), (1.2, 0, 'DH'), (1.8, 1, 'IH'), (1.9, 1, 'IH')]]

    def test_fresh_speakers_have_not_been_used(self):
        old = set(SPLITS['development'] + SPLITS['holdout'])
        self.assertFalse(old & set(calibration.NEW_SPEAKERS))
        self.assertEqual(len(set(calibration.NEW_SPEAKERS)), 6)

    def test_global_monotone_calibration_preserves_order(self):
        rows = self.rows()
        model = calibration.train(rows, False)
        predictions = calibration.predict(model, rows)
        self.assertEqual(predictions, sorted(predictions))
        self.assertTrue(all(0 <= p <= 1 for p in predictions))
        self.assertGreaterEqual(model['coefficients'][1], 0)

    def test_predictions_never_read_expert_label(self):
        rows = self.rows()
        model = calibration.train(rows, True)
        altered = [dict(r, correct=1-r['correct']) for r in rows]
        self.assertEqual(calibration.predict(model, rows), calibration.predict(model, altered))

    def test_research_probability_is_not_raw_score(self):
        with self.assertRaises(ValueError):
            calibration.metrics(self.rows(), [1.1, 1.2, 1.8, 1.9], 1.6)

    def test_threshold_enforces_development_error_budget(self):
        rows = self.rows()
        probabilities = [.2, .8, .7, .9]
        threshold = calibration.choose_threshold(rows, probabilities)
        result = calibration.metrics(rows, probabilities, threshold)
        self.assertEqual(result['false_accept'], 0)
        self.assertEqual(result['false_reject'], 1)

    def test_refitting_after_holdout_is_prohibited(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            (path / 'holdout-results.json').write_text('{}')
            with patch.object(calibration, 'OUT', path), self.assertRaises(RuntimeError):
                calibration.fit()

    def test_frozen_coefficients_cannot_be_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            (path / 'frozen-calibration.json').write_text('{}')
            with patch.object(calibration, 'OUT', path), self.assertRaises(RuntimeError):
                calibration.fit()


if __name__ == '__main__':
    unittest.main()
