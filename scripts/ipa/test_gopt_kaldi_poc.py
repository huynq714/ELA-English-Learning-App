"""Synthetic parser/feature-contract regressions; not acoustic-quality evidence."""
import unittest
import numpy as np
from poc_gopt_kaldi import safe_member, validate_feature_contract


class GoptKaldiPocTest(unittest.TestCase):
    def feature(self):
        lpp=np.full(42,4.,dtype='float32');lpp[:3]=-10;lpp[3]=5
        return np.concatenate([lpp,lpp[3]-lpp])[None]

    def test_safe_archive_paths(self):
        self.assertTrue(safe_member('exp/chain/tree'))
        for name in ['../tree','/tmp/tree','C:/tree','exp/../tree','exp\\..\\tree']:
            self.assertFalse(safe_member(name))

    def test_published_contract_accepts_consistent_vectors(self):
        validate_feature_contract(self.feature(),[3])

    def test_missing_silence_mask_cannot_be_silently_graded(self):
        x=self.feature();x[0,1]=1
        with self.assertRaises(ValueError):validate_feature_contract(x,[3])

    def test_wrong_lpr_sign_is_rejected(self):
        x=self.feature();x[:,42:]*=-1
        with self.assertRaises(ValueError):validate_feature_contract(x,[3])

    def test_nan_and_dimension_mismatches_are_rejected(self):
        x=self.feature();x[0,4]=np.nan
        with self.assertRaises(ValueError):validate_feature_contract(x,[3])
        with self.assertRaises(ValueError):validate_feature_contract(self.feature()[:,:83],[3])

    def test_non_speech_id_cannot_be_used_as_a_canonical_phone(self):
        with self.assertRaises(ValueError):validate_feature_contract(self.feature(),[1])


if __name__=='__main__':unittest.main()
