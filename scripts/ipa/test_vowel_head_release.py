import unittest
import json
import tempfile
from pathlib import Path
from unittest.mock import patch
from vowel_head_release import correction_gate,verify


class ReleaseGateTest(unittest.TestCase):
    def good(self):
        return dict(by_class={p:dict(count=50,precision=.98,coverage=.9,wrong_accepted_rate=.02) for p in ['IH','IY']},
            other_count=50,other_false_accept_rate=.02,natural_errors=25,natural_error_speakers=4,
            natural_errors_missed=2,natural_errors_withheld=4)

    def test_identification_alone_cannot_authorize_correction(self):
        result=self.good();self.assertTrue(correction_gate(result,40))
        result['natural_errors']=1;self.assertFalse(correction_gate(result,40))

    def test_correct_category_precision_does_not_hide_missed_or_withheld_errors(self):
        result=self.good();result['natural_errors_missed']=3
        self.assertFalse(correction_gate(result,40))
        result=self.good();result['natural_errors_withheld']=6
        self.assertFalse(correction_gate(result,40))

    def test_incomplete_metrics_cannot_enable_release(self):
        self.assertFalse(correction_gate({},40))
        result=self.good();result['by_class']={}
        self.assertFalse(correction_gate(result,40))

    def test_incomplete_evidence_revokes_stale_release(self):
        with tempfile.TemporaryDirectory() as folder,patch('vowel_head_release.OUT',Path(folder)):
            destination=Path(folder)/'release.json'
            destination.write_text(json.dumps(dict(accepted=True)))
            self.assertFalse(verify()['accepted'])
            self.assertFalse(json.loads(destination.read_text())['accepted'])


if __name__=='__main__':unittest.main()
