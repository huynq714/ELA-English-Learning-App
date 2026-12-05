import unittest
from scoring_provider_v2 import observation, validate_target

class ProviderContractTest(unittest.TestCase):
    def test_phone_matching_does_not_confuse_minimal_pair_tokens(self):
        result=observation('ship','SHIP','ʃɪp','ɪ',['ʃ','iː','p'])
        self.assertEqual(result['status'],'UNASSESSABLE')
        self.assertIsNone(result['score'])
        self.assertFalse(result['officialPassEnabled'])
        self.assertFalse(observation('ship','SHEEP','ʃɪp','ɪ',['ʃ','ɪ','p'])['word_match'])

    def test_recognized_phone_is_only_reference_not_grade(self):
        result=observation('day','DAY','deɪ','eɪ',['d','eɪ'])
        self.assertEqual(result['status'],'REFERENCE')
        self.assertIsNone(result['score'])
        self.assertFalse(result['calibrated'])

    def test_inconsistent_or_invalid_targets_rejected(self):
        for word,ipa,phone in [('day','deɪ','ð'),('','deɪ','eɪ'),('../day','deɪ','eɪ')]:
            with self.assertRaises(ValueError):validate_target(word,ipa,phone)

if __name__=='__main__':unittest.main()
