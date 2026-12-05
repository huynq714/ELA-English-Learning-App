"""Synthetic parser/metric unit tests, not evidence of model quality."""
import unittest
from evaluate_expert_labels import auc, words_from_grid, summarize, threshold_from_development, screening_verdict, SPLITS


def grid(phone_labels):
    text = 'item []:\n item [1]:\n name = "words"\n intervals [1]:\n xmin = 0\n xmax = 1\n text = "they"\n item [2]:\n name = "phones"\n'
    for i, label in enumerate(phone_labels):
        text += f' intervals [{i+1}]:\n xmin = {i/len(phone_labels)}\n xmax = {(i+1)/len(phone_labels)}\n text = "{label}"\n'
    return text


class ExpertLabelsTest(unittest.TestCase):
    def test_preserves_canonical_perceived_substitution_and_stress(self):
        word = words_from_grid(grid(['DH,D,s', 'EY1']))[0]
        self.assertEqual([p['canonical'] for p in word['events']], ['DH', 'EY'])
        self.assertEqual(word['events'][0]['perceived'], 'D')
        self.assertTrue(word['has_error'])

    def test_deletion_is_error_not_silence_correct(self):
        word = words_from_grid(grid(['DH,sil,d', 'EY']))[0]
        self.assertTrue(word['events'][0]['error'])
        self.assertEqual(word['events'][0]['kind'], 'deletion')

    def test_ambiguous_addition_and_unknown_phones_are_excluded(self):
        for label in ('err', 'sil', 'AX', 'sil,D,a', 'DH,D,err'):
            self.assertEqual(words_from_grid(grid([label, 'EY'])), [])

    def test_auc_direction_and_ties(self):
        self.assertEqual(auc([2], [0]), 1)
        self.assertEqual(auc([0], [2]), 0)
        self.assertEqual(auc([1], [1]), .5)
        self.assertIsNone(auc([], [1]))

    def test_holdout_never_changes_development_threshold(self):
        dev = dict(split='development', speaker='A', events=[{'canonical': 'IH', 'error': False}, {'canonical': 'IY', 'error': True}],
                   raw_scores=[1.9, 1.8], seconds=1)
        hold = dict(split='holdout', speaker='B', events=[{'canonical': 'IH', 'error': False}, {'canonical': 'IY', 'error': True}],
                    raw_scores=[1.0, 1.99], seconds=2)
        threshold = threshold_from_development([dev])
        self.assertEqual(threshold_from_development([dev, hold]), threshold)
        summary = summarize([dev, hold])['holdout']
        self.assertEqual(summary['false_accept_rate'], 1)
        self.assertEqual(summary['false_reject_rate'], 1)

    def test_unseparated_scores_require_reject_all(self):
        row = dict(split='development', events=[{'error': False}, {'error': True}], raw_scores=[2., 2.])
        self.assertGreater(threshold_from_development([row]), 2)

    def test_speaker_partition_is_disjoint(self):
        self.assertFalse(set(SPLITS['development']) & set(SPLITS['holdout']))

    def test_screen_pass_does_not_enable_numeric_scores(self):
        holdout = dict(speakers=6, correct_phones=300, error_phones=60,
                       auc_correct_over_error=.9, false_accept_rate=.03,
                       false_reject_rate=.1, invalid_forced_alignments=0)
        verdict = screening_verdict(dict(holdout=holdout))
        self.assertEqual(verdict['discrimination_screen'], 'PASS')
        self.assertEqual(verdict['numeric_integration'], 'BLOCKED')
        holdout['false_reject_rate'] = .8
        self.assertEqual(screening_verdict(dict(holdout=holdout))['discrimination_screen'], 'FAIL')


if __name__ == '__main__':
    unittest.main()
