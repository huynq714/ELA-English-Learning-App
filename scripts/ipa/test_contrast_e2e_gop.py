import unittest
import numpy as np
from contrast_e2e_gop import contrast_index,alignment

class ContrastTest(unittest.TestCase):
    def test_index_tracks_changed_phone_not_lesson_default(self):
        self.assertEqual(contrast_index(['SH','IH','P'],['SH','IY','P']),1)
        self.assertEqual(contrast_index(['D','EY'],['DH','EY']),0)
        self.assertEqual(contrast_index(['R','AY','S'],['L','AY','S']),0)
        with self.assertRaises(ValueError):contrast_index(['D','EY'],['SH','IH','P'])
        with self.assertRaises(ValueError):contrast_index(['D','EY'],['DH','IH'])

    def test_ctc_alignment_repeated_phones_need_separate_spans(self):
        # Synthetic posterior-array unit test, not speech/model quality evidence.
        probs=np.array([[.01,.99],[.99,.01],[.01,.99],[.99,.01]])
        result=alignment(np.log(probs),[1,1],0)
        self.assertTrue(result['valid'])
        a,b=result['phoneFrameSpans']
        self.assertLess(a[1],b[0]+1)
        self.assertGreaterEqual(b[0]-a[1],1)

    def test_impossible_alignment_is_not_reported_valid(self):
        result=alignment(np.log(np.array([[.1,.9]])),[1,1],0)
        self.assertFalse(result['valid'])

if __name__=='__main__':unittest.main()
