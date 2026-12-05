import test from 'node:test';
import assert from 'node:assert/strict';
import { ipaSounds } from '../../src/features/ipa/catalogue.ts';
import { learningContent, learningSources, practiceSteps, shipSheepLesson } from '../../src/features/ipa/learning-content.ts';
import { targetPhonemeOffsets } from '../../src/features/ipa/phoneme-tokens.ts';

test('44 distinct lessons: 12 single vowels, 8 diphthongs, 24 consonants, with full learning support', () => {
  assert.equal(ipaSounds.length, 44);
  assert.equal(new Set(ipaSounds.map(s => s.id)).size, 44);
  assert.equal(ipaSounds.filter(s => s.kind === 'monophthong').length, 12);
  assert.equal(ipaSounds.filter(s => s.kind === 'diphthong').length, 8);
  assert.equal(ipaSounds.filter(s => s.kind === 'consonant').length, 24);
  assert.deepEqual(Object.keys(learningContent).sort(), ipaSounds.map(s => s.id).sort());
  for (const sound of ipaSounds) {
    for (const field of ['airflow', 'voicing', 'watchFor', 'adjustment', 'selfCheck']) {
      assert.ok(learningContent[sound.id][field]?.trim().length > 4, `${sound.id}: ${field}`);
    }
    assert.equal(practiceSteps(sound).length, 3);
    assert.ok(practiceSteps(sound).some(step => step.includes(sound.symbol)));
    assert.ok(sound.guidance.length > 20);
  }
  assert.deepEqual(practiceSteps(undefined), []);
  assert.deepEqual(practiceSteps({ id: 'not-a-sound', symbol: '?' }), []);
  for (const id of ['p', 't', 'k', 'ch', 'f', 'th', 's', 'sh']) assert.match(learningContent[id].voicing, /Vô thanh/);
  for (const id of ['b', 'd', 'g', 'j-affricate', 'v', 'dh', 'z', 'zh', 'm', 'n', 'ng', 'l', 'r', 'w', 'y']) {
    assert.match(learningContent[id].voicing, /Hữu thanh/);
  }
});

test('teaching notes distinguish quality from duration and avoid diagnosing recorded errors', () => {
  assert.match(shipSheepLesson.explanation, /chất âm/);
  assert.match(shipSheepLesson.disclaimer, /không phải lỗi đã được xác nhận/);
  assert.match(learningContent.cure.adjustment, /giọng UK/);
  assert.match(learningContent.r.adjustment, /ɹ/);
  assert.match(learningContent['j-affricate'].watchFor, /j/);
});

test('reference sources are HTTPS primary publishers, not copied audio assets', () => {
  assert.equal(learningSources.length, 4);
  for (const source of learningSources) {
    const url = new URL(source.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(['learnenglish.britishcouncil.org', 'downloads.bbc.co.uk', 'dictionary.cambridge.org'].includes(url.hostname));
  }
});

test('target detection rejects all five observed diphthong/affricate substitutions', () => {
  for (const [ipa, target] of [['kəʊt','ʊ'], ['tʃeə','e'], ['kəʊt','ə'], ['tʃeə','ə'], ['tʃeə','ʃ']]) {
    assert.deepEqual(targetPhonemeOffsets(ipa, target), []);
  }
  assert.deepEqual(targetPhonemeOffsets('bʊk','ʊ'), [1]);
  assert.deepEqual(targetPhonemeOffsets('tʃeə','tʃ'), [0]);
  assert.deepEqual(targetPhonemeOffsets('əˈbaʊt','ə'), [0]);
  assert.deepEqual(targetPhonemeOffsets('ʃiːp','iː'), [1]);
  assert.deepEqual(targetPhonemeOffsets('ʃɪp','ɪ'), [1]);
});
