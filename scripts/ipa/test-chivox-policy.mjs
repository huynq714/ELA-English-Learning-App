// Synthetic response-contract tests, not provider accuracy evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chivoxEnabled, supportsChivox, validChivoxResult, chivoxResponseError } from '../../src/features/ipa/chivox-policy.ts';
import targets from '../../src/features/ipa/chivox-targets.json' with { type: 'json' };

function result(score) {
  return {provider:'CHIVOX',status:'REFERENCE',targetWord:'ship',score,
    demoPassThreshold:85,demoVerdict:score>=85?'PASS':'FAIL',gradingPolicy:'CHIVOX_DEMO_85_V1',officialPassEnabled:false,
    phones:[{expected:'ʃ',observed:'ʃ',issue:'NONE'},{expected:'ɪ',observed:'ɪ',issue:'NONE'},{expected:'p',observed:'p',issue:'NONE'}]};
}
test('85 is inclusive; no rounded boundary or invalid grade can pass',()=>{
  for(const score of [0,80,84,84.999,85,85.001,100]) assert.equal(validChivoxResult(result(score),'ship'),true);
  for(const score of [NaN,Infinity,-1,101,null,undefined,'85']) assert.equal(validChivoxResult(result(score),'ship'),false);
  assert.equal(validChivoxResult({...result(84.999),demoVerdict:'PASS'},'ship'),false);
  assert.equal(validChivoxResult({...result(85),demoVerdict:'FAIL'},'ship'),false);
});
test('stale contracts are distinct from malformed assessment data',()=>{
  assert.equal(chivoxResponseError({...result(98),demoPassThreshold:90}),'IPA_SCORING_VERSION_MISMATCH');
  assert.equal(chivoxResponseError({...result(98),gradingPolicy:'CHIVOX_DEMO_90_V1'}),'IPA_SCORING_VERSION_MISMATCH');
  assert.equal(chivoxResponseError({...result(98),phones:[]}),'IPA_SCORING_RESPONSE_INVALID');
  assert.equal(chivoxResponseError(null),'IPA_SCORING_RESPONSE_INVALID');
});
test('all 88 lesson examples support assessment without assuming three phonemes',()=>{
  assert.equal(targets.length,88);
  assert.equal(new Set(targets.map(t=>t.soundId)).size,44);
  for (const target of targets) {
    assert.equal(supportsChivox(target.word,target.soundId),true);
    assert.equal(validChivoxResult({...result(92),targetWord:target.word,
      phones:[{expected:target.targetPhoneme,observed:null,issue:'PROVIDER_FLAGGED'}]},target.word),true);
    const bound={...result(92),targetWord:target.word,soundId:target.soundId,
      targetPhoneme:target.targetPhoneme,targetIpa:target.ipa};
    assert.equal(validChivoxResult(bound,target.word,target.soundId),true);
    assert.equal(validChivoxResult({...bound,soundId:'mismatch'},target.word,target.soundId),false);
  }
  assert.equal(supportsChivox('unlisted','kit'),false);
});
test('word binding, policy version, provider and phoneme data are checked',()=>{
  for(const change of [{targetWord:'sheep'},{provider:'OTHER'},{demoPassThreshold:80},
    {gradingPolicy:'OLD'},{officialPassEnabled:true},{phones:null},{phones:[{}]}])
    assert.equal(validChivoxResult({...result(98),...change},'ship'),false);
});
test('unassessable has no score or pass/fail verdict',()=>{
  const unknown={...result(98),status:'UNASSESSABLE',demoVerdict:'UNASSESSABLE',score:undefined};
  assert.equal(validChivoxResult(unknown,'ship'),true);
  assert.equal(validChivoxResult({...unknown,score:0},'ship'),false);
  assert.equal(validChivoxResult({...unknown,demoVerdict:'FAIL'},'ship'),false);
});
test('provider selection is development-only and binds words to their lessons',()=>{
  assert.equal(chivoxEnabled(true,'chivox'),true);
  assert.equal(chivoxEnabled(false,'chivox'),false);
  assert.equal(chivoxEnabled(true,undefined),false);
  assert.equal(supportsChivox('ship','kit'),true);
  assert.equal(supportsChivox('sheep','fleece'),true);
  assert.equal(supportsChivox('ship','sh'),false);
  assert.equal(supportsChivox('day','d'),false);
});
