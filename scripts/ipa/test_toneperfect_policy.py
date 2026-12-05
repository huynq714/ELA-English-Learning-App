"""Synthetic response-contract tests, never pronunciation accuracy evidence."""
import unittest
from poc_toneperfect import observation,summary


class TonePerfectPolicyTest(unittest.TestCase):
    def row(self):return dict(id='sheep-to-ship',spoken='sheep',target='ship',human=True,sha256='fixture')
    def response(self):
        return dict(http=200,seconds=1,headers={},body=dict(assessable=True,engine_route=dict(engine='primary',fallback=False),
            scores=dict(overall=90),words=[dict(word='ship',score=90,decision='no_correction',
                phones=[dict(expected='ɪ',heard='ɪ',score=91,decision='no_correction')])]))
    def test_test_and_fallback_results_never_become_real_scores(self):
        response=self.response();response['body']['test']=True
        self.assertNotIn('score',observation(self.row(),response))
        response=self.response();response['headers']['x-toneperfect-test']='true'
        self.assertEqual(observation(self.row(),response)['status'],'REJECTED_TEST_RESULT')
        response=self.response();response['body']['engine_route']['engine']='fallback'
        self.assertNotIn('score',observation(self.row(),response))
    def test_unassessable_does_not_show_computed_grade(self):
        response=self.response();response['body']['assessable']=False
        result=observation(self.row(),response)
        self.assertEqual(result['status'],'UNASSESSABLE');self.assertNotIn('score',result)
    def test_target_phone_is_an_exact_symbol_and_score_must_be_numeric(self):
        response=self.response();response['body']['words'][0]['phones'][0]['expected']='eɪ'
        self.assertEqual(observation(self.row(),response)['status'],'TARGET_PHONE_UNSCORED')
        for invalid in [True,float('nan'),101,'90']:
            response=self.response();response['body']['scores']['overall']=invalid
            self.assertNotIn('score',observation(self.row(),response))
    def test_false_passes_are_reported_instead_of_adjusting_threshold(self):
        result=observation(self.row(),self.response())
        self.assertEqual(result['score'],90);self.assertFalse(result['officialPassEnabled'])
        report=summary([result])
        self.assertEqual(report['false_pass_overall_at80'],1)
        self.assertEqual(report['quality_smoke'],'BLOCKED')
        self.assertIsNone(summary([])['false_pass_overall_at80'])
    def test_raw_ipa_conflict_is_preserved_without_fabricating_a_lower_grade(self):
        response=self.response();response['body']['heard']={'phonetic_transcription':'ʃiːp'}
        result=observation(self.row(),response)
        self.assertEqual(result['raw_minimal_pair_observation'],'sheep')
        self.assertTrue(result['score_phone_conflict'])
        self.assertEqual(result['score'],90)
        self.assertEqual(result['target_phone']['heard'],'ɪ')


if __name__=='__main__':unittest.main()
