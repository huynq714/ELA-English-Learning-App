import copy
import unittest
from repair_v2_examples import repair


class RepairExamplesTest(unittest.TestCase):
    def test_correction_preserves_old_audio_history_and_unrelated_changes(self):
        wrong=dict(id='foot:example:1',kind='word',text='coat',ipa='kəʊt',symbol='ʊ',candidate={'sha256':'old'},privateReview='keep')
        other=dict(id='custom:1',kind='word',text='custom',candidate={'note':'uncommitted'})
        manifest=dict(slots=[wrong,other],custom='keep')
        untouched=copy.deepcopy(manifest)
        fixed=repair(manifest)
        self.assertEqual(manifest,untouched)
        self.assertEqual(fixed['slots'][0]['text'],'good')
        self.assertEqual(fixed['slots'][0]['targetOffsets'],[1])
        self.assertEqual(fixed['slots'][0]['rejectedReplacement']['candidate'],{'sha256':'old'})
        self.assertEqual(fixed['slots'][0]['privateReview'],'keep')
        self.assertEqual(fixed['slots'][1],other)
        self.assertEqual(repair(fixed),fixed)

    def test_manual_replacement_is_not_overwritten(self):
        with self.assertRaises(ValueError):
            repair(dict(slots=[dict(id='foot:example:1',kind='word',text='different',ipa='x',symbol='ʊ',candidate=None)]))


if __name__=='__main__':
    unittest.main()
