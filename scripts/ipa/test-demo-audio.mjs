import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { ipaSounds } from '../../src/features/ipa/catalogue.ts';
import { referenceWordMatches } from '../../src/features/ipa/reference-display.ts';
import { targetPhonemeOffsets } from '../../src/features/ipa/phoneme-tokens.ts';

test('display gate rejects real observed wrong-word transcripts and missing recognition without grading', () => {
  assert.equal(referenceWordMatches('THEY', 'day'), false);
  assert.equal(referenceWordMatches('SHEEP', 'ship'), false);
  assert.equal(referenceWordMatches('DAY', 'day'), true);
  assert.equal(referenceWordMatches(null, 'day'), false);
  assert.equal(referenceWordMatches({ text: 'day' }, 'day'), false);
  assert.equal(referenceWordMatches('', ''), false);
});

const evidence = new URL('../../.artifacts/ipa-v2-audio/live-demo-checks.json', import.meta.url);
test('actual adapter HTTP evidence rejects controls and wrong-word feedback through display gate',
  { skip: !existsSync(evidence) && 'Live engine evidence absent; no mock substitute' }, () => {
    const results = JSON.parse(readFileSync(evidence, 'utf8'));
    assert.equal(results.length, 11);
    for (const row of results) {
      if (['silence','noise','corrupt'].includes(row.case)) assert.equal(row.response.status, 'UNASSESSABLE');
      const [spoken, target] = row.case.split('->');
      if (target && spoken !== target) assert.equal(referenceWordMatches(row.response.heardText, target), false);
    }
  });

test('all 44 demo lessons have two target-containing examples and verified packaged WAVs', () => {
  const generated = readFileSync(new URL('../../src/features/ipa/demo-audio.ts', import.meta.url), 'utf8');
  const examples = JSON.parse(generated.match(/demoExamples[^=]+ = (.+);/)[1]);
  const sources = [...generated.matchAll(/^"([^"]+)": \{ \.\.\.(.+), source: require\("(.+)"\) \},$/gm)];
  const words = new Map(sources.map(([, word, json, path]) => [word, { ...JSON.parse(json), path }]));
  const attribution = JSON.parse(readFileSync(new URL('../../assets/ipa-v2/ATTRIBUTION.json', import.meta.url), 'utf8'));
  let count = 0;
  for (const sound of ipaSounds) {
    assert.equal(examples[sound.id].length, 2);
    for (const e of examples[sound.id]) {
      assert.ok(targetPhonemeOffsets(e.ipa, sound.symbol).length, `${sound.id}: ${e.word} must contain the phoneme, not a diphthong/affricate component`);
      const metadata = words.get(e.word);
      assert.ok(metadata);
      const path = new URL('../../src/features/ipa/' + metadata.path, import.meta.url);
      const file = readFileSync(path);
      assert.equal(file.toString('ascii', 0, 4), 'RIFF');
      assert.equal(createHash('sha256').update(file).digest('hex'), metadata.sha256);
      assert.equal(metadata.status, 'NEEDS_LISTENING');
      const credit = attribution.find(item => item.word === e.word);
      assert.ok(credit?.file && metadata.path.endsWith('/' + credit.file));
      assert.equal(credit.sha256, metadata.sha256);
      assert.equal(credit.licenseUrl, metadata.licenseUrl);
      count++;
    }
  }
  assert.equal(count, 88);
});
