import unittest
import math
from contrast_demo_service import feedback,PAIRS,word_observation

class DemoFeedbackTest(unittest.TestCase):
    def test_small_margin_remains_uncertain_without_percentage(self):
        result=feedback('sheep',[1.988336,1.956677])
        self.assertTrue(result['uncertain'])
        self.assertEqual(result['preferredPhoneme'],'iː')
        self.assertNotIn('score',result)
        self.assertNotIn('pass',result)
        self.assertEqual(result['targetRawScore'],1.988336)
        self.assertEqual(result['competingRawScore'],1.956677)
        self.assertEqual(result['rawScale'],'MODEL_0_2')
        self.assertAlmostEqual(result['margin'],result['targetRawScore']-result['competingRawScore'])
    def test_reverse_and_tie_are_not_correctness_claims(self):
        self.assertEqual(feedback('ship',[1.8,1.9])['preferredPhoneme'],'iː')
        self.assertIsNone(feedback('ship',[1.9,1.9])['preferredPhoneme'])
    def test_invalid_score_rejected(self):
        with self.assertRaises(ValueError):feedback('ship',[math.nan,1])
        with self.assertRaises(ValueError):feedback('ship',[1,3])
    def test_allowlist_is_not_44_phone_support(self):
        self.assertEqual(set(PAIRS),{'ship','sheep','day','they','rice','lice'})
    def test_word_observation_is_not_a_pronunciation_grade(self):
        # Synthetic protocol test, not acoustic accuracy evidence.
        for word in ('ship','sheep'):
            result=word_observation(word,['SH','IY','P'])
            self.assertEqual(result['status'],'OBSERVATION')
            self.assertEqual(result['heardWord'],'sheep')
            self.assertTrue(result['uncertain'])
            self.assertIsNone(result['margin'])
            self.assertNotIn('score',result)
            self.assertNotIn('targetRawScore',result)
    def test_unrelated_or_extra_phones_do_not_become_minimal_pair(self):
        for phones in [['D','EY'],['SH','IH','P','S'],['SH','AH','P'],[]]:
            self.assertEqual(word_observation('ship',phones)['status'],'UNASSESSABLE')

if __name__=='__main__':unittest.main()
