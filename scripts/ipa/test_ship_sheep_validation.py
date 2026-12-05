"""Synthetic protocol/metric tests only, not acoustic validation evidence."""
import unittest
from validate_ship_sheep import selection, metrics


def case(canonical='IH', perceived='IH', speaker='A', index=1, other_error=False, start=0):
    return dict(speaker=speaker, utterance='a0001', start=start, target_index=index,
                events=[dict(canonical='SH', perceived='S' if other_error else 'SH', error=other_error),
                        dict(canonical=canonical, perceived=perceived, error=canonical != perceived),
                        dict(canonical='P', perceived='P', error=False)])


class ShipSheepValidationTest(unittest.TestCase):
    def test_selection_keeps_real_swaps_and_bounds_correct_controls_per_speaker(self):
        rows = [case(start=i) for i in range(4)] + [case(perceived='IY', start=9)]
        rows += [case(speaker='B'), case(canonical='IY', perceived='IY')]
        result = selection(rows)
        self.assertEqual(len(result), 5)
        self.assertEqual(sum(r['events'][1]['error'] for r in result), 1)

    def test_other_phone_errors_and_unrelated_vowel_errors_are_excluded(self):
        self.assertEqual(selection([case(other_error=True), case(perceived='EH')]), [])

    def test_metrics_use_label_at_target_and_do_not_treat_ties_as_correct_acceptance(self):
        rows = [dict(split='development', speaker='A', label_error=False, margin=0, seconds=1),
                dict(split='development', speaker='A', label_error=True, margin=.01, seconds=1),
                dict(split='speaker_disjoint_screen', speaker='B', label_error=True, margin=-.1, seconds=1)]
        result = metrics(rows)
        self.assertEqual(result['development']['false_accept'], 1)
        self.assertEqual(result['development']['false_reject'], 1)
        self.assertEqual(result['development']['ties'], 1)
        self.assertEqual(result['speaker_disjoint_screen']['false_accept'], 0)
        self.assertIsNone(result['speaker_disjoint_screen']['false_reject_rate'])


if __name__ == '__main__':
    unittest.main()
