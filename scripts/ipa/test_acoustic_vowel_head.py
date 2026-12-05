"""Synthetic code-contract tests only; not model-accuracy evidence."""
import unittest
from acoustic_vowel_head import fit,prediction,feedback,word_context,identification_gate
from phoneme_head_data import eligible,select


def word(raw='IH1',perceived='IH'):
    canonical=raw.split(',')[0].rstrip('012')
    return dict(word='ship',start=0,end=1,events=[
        dict(canonical='SH',perceived='SH',raw='SH',error=False),
        dict(canonical=canonical,perceived=perceived,raw=raw,error=canonical!=perceived),
        dict(canonical='P',perceived='P',raw='P',error=False)])


class AcousticHeadTest(unittest.TestCase):
    def test_labels_are_perceived_phones_not_expected_target(self):
        row=eligible(word('IH1,IY1,s','IY'))
        self.assertEqual(row['label'],'IY');self.assertTrue(row['natural_error'])
        self.assertIsNone(eligible(dict(word(),word='the')))

    def test_only_phonetic_context_ship_sheep_is_supported(self):
        self.assertTrue(word_context(['SH','IH','P']))
        self.assertTrue(word_context(['SH','IY','P']))
        self.assertFalse(word_context(['S','IH','P']))
        self.assertFalse(word_context(['D','EY']))

    def test_same_acoustic_input_is_not_forced_to_expected_word_and_never_percent(self):
        rows=[]
        for label,x in [('IH',[2.,0.,0.]),('IY',[0.,2.,0.]),('OTHER',[0.,0.,2.])]:
            rows.extend(dict(label=label,features=dict(x=x)) for _ in range(10))
        head=fit(rows);head.update(accepted=True,threshold=0)
        feature=dict(x=[0.,2.,0.],greedy_phones=['SH','IY','P'])
        self.assertEqual(feedback(head,feature,'ship')['decision'],'MISMATCH')
        self.assertEqual(feedback(head,feature,'sheep')['decision'],'MATCH')
        self.assertNotIn('score',feedback(head,feature,'ship'))
        head['accepted']=False
        self.assertEqual(feedback(head,feature,'sheep')['status'],'UNASSESSABLE')

    def test_low_coverage_or_other_false_accept_cannot_pass(self):
        result=dict(by_class={p:dict(count=50,precision=.99,coverage=.79,wrong_accepted_rate=.01) for p in ['IH','IY']},
                    other_count=50,other_false_accept_rate=0)
        self.assertFalse(identification_gate(result,40))
        for m in result['by_class'].values():m['coverage']=.9
        self.assertTrue(identification_gate(result,40))
        result['other_false_accept_rate']=.06
        self.assertFalse(identification_gate(result,40))


if __name__=='__main__':unittest.main()
