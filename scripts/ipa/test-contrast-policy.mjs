import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastDemoEnabled, supportsContrast, validRawComparison, validWordObservation, wordObservationTip } from '../../src/features/ipa/contrast-demo-policy.ts';
test('experimental flag requires development and explicit 1',()=>{
  assert.equal(contrastDemoEnabled(false,'1'),false);
  assert.equal(contrastDemoEnabled(true,undefined),false);
  assert.equal(contrastDemoEnabled(true,'true'),false);
  assert.equal(contrastDemoEnabled(true,'1'),true);
});
test('raw comparisons require target binding, scale, valid numbers and actual difference',()=>{
  const result={mode:'DEMO_EXPERIMENTAL',status:'REFERENCE',uncertain:true,rawScale:'MODEL_0_2',
    targetWord:'ship',targetRawScore:1.99,competingRawScore:1.98,margin:0.01};
  assert.equal(validRawComparison(result,'ship'),true);
  assert.equal(validRawComparison(result,'sheep'),false);
  for (const changes of [{status:'UNASSESSABLE'},{rawScale:undefined},{uncertain:false},
    {targetRawScore:NaN},{targetRawScore:99},{competingRawScore:-1},{margin:0.5},{margin:Infinity}]) {
    assert.equal(validRawComparison({...result,...changes},'ship'),false);
  }
  assert.equal(validRawComparison(null,'ship'),false);
});
test('word pair cannot be applied to an unrelated selected phoneme',()=>{
  assert.equal(supportsContrast('ship','kit'),true);
  assert.equal(supportsContrast('ship','sh'),false);
  assert.equal(supportsContrast('fish','kit'),false);
});
test('word observation binds the target and heard IPA, never certifies correctness',()=>{
  const result={mode:'DEMO_EXPERIMENTAL',status:'OBSERVATION',analysisKind:'WORD_OBSERVATION',
    targetWord:'ship',heardWord:'sheep',heardPhoneme:'iː',heardIPA:'ʃiːp',uncertain:true,margin:null};
  assert.equal(validWordObservation(result,'ship'),true);
  for (const changes of [{targetWord:'sheep'},{heardIPA:'ʃɪp'},{heardWord:'day'},
    {heardPhoneme:'ɪ'},{uncertain:false},{margin:.9},{analysisKind:'TARGET_PHONEME'}])
    assert.equal(validWordObservation({...result,...changes},'ship'),false);
  assert.equal(validWordObservation({...result,targetWord:'day'},'day'),false);
  assert.match(wordObservationTip('sheep','ship'),/Nếu máy nghe đúng/);
  assert.match(wordObservationTip('ship','sheep'),/Nếu máy nghe đúng/);
  assert.match(wordObservationTip('ship','ship'),/chưa chứng minh phát âm đúng/);
});
