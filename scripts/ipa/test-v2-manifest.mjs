import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildManifest } from './build-v2-manifest.mjs';

test('listening review refuses automatic approval, missing rights/hash and reasonless rejection', () => {
  const html = readFileSync(new URL('./review-v2.html', import.meta.url), 'utf8');
  const definition = html.slice(html.indexOf('function reviewError('), html.indexOf('\nconst el='));
  const validate = vm.runInNewContext(`(${definition})`);
  const candidate = { localFile: 'clip.wav', sha256: 'a'.repeat(64), rightsVerified: true };
  assert.ok(validate(candidate, 'APPROVED', 'Listener', '', false, true));
  assert.ok(validate(candidate, 'APPROVED', 'Listener', '', true, false));
  assert.ok(validate({ ...candidate, rightsVerified: false }, 'APPROVED', 'Listener', '', true, true));
  assert.ok(validate({ ...candidate, sha256: '' }, 'APPROVED', 'Listener', '', true, true));
  assert.ok(validate(candidate, 'REJECTED', 'Listener', '', true, true));
  assert.ok(validate(candidate, 'APPROVED', ' ', '', true, true));
  assert.ok(validate({ ...candidate, accent: 'GENERAL_PHONETICS' }, 'APPROVED', 'Listener', '', true, true));
  assert.equal(validate({ ...candidate, accent: 'GENERAL_PHONETICS', britishSuitable: true,
    representation: 'CONTEXTUAL_DEMONSTRATION' }, 'APPROVED', 'Listener', 'Stop plus schwa verified', true, true), '');
  assert.equal(validate(candidate, 'APPROVED', 'Listener', 'Clear UK pronunciation', true, true), '');
  assert.equal(validate(candidate, 'REJECTED', 'Listener', 'Wrong word', true, false), '');
});

test('review browser script parses after adding persistent small groups', () => {
  const html = readFileSync(new URL('./review-v2.html', import.meta.url), 'utf8');
  const script = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new vm.Script(script));
});

test('V2 reuses all 44 sounds and inventories exactly 132 stable slots', () => {
  const manifest = buildManifest();
  assert.equal(manifest.slots.length, 132);
  assert.equal(new Set(manifest.slots.map(s => s.id)).size, 132);
  assert.equal(manifest.slots.filter(s => s.kind === 'isolated').length, 44);
  assert.equal(manifest.slots.filter(s => s.kind === 'word').length, 88);
  for (const slot of manifest.slots) {
    assert.ok(slot.targetOffsets.length > 0, slot.id);
    for (const offset of slot.targetOffsets) assert.equal(slot.ipa.slice(offset, offset + slot.symbol.length), slot.symbol);
  }
});

test('legacy sources are candidates, never British approval or independent sound audio', () => {
  const manifest = buildManifest();
  assert.equal(manifest.enabled, false);
  assert.equal(manifest.scoring, 'UNAVAILABLE');
  assert.equal(manifest.slots.filter(s => s.candidate).length, 37);
  assert.ok(manifest.slots.some(s => s.candidate?.accent === 'en-US'));
  for (const slot of manifest.slots) {
    if (slot.kind === 'isolated') assert.equal(slot.candidate, null);
    if (slot.candidate) {
      assert.equal(slot.candidate.contentVerified, false);
      assert.equal(slot.candidate.rightsVerified, false);
      assert.equal(slot.candidate.status, 'NEEDS_REVIEW');
    }
  }
});

test('checked-in source inventory matches the current catalogue without drift', () => {
  const saved = JSON.parse(readFileSync(new URL('../../docs/ipa/v2/audio-manifest.json', import.meta.url), 'utf8'));
  assert.deepEqual(saved, buildManifest());
});

test('prepared V2 has 88 pending word clips, distinct examples and no fabricated isolated audio', () => {
  const prepared = JSON.parse(readFileSync(new URL('../../docs/ipa/v2/prepared-audio-manifest.json', import.meta.url), 'utf8'));
  const count = { human: 0, neural: 0 };
  for (const slot of prepared.slots) {
    if (slot.kind === 'isolated') { assert.equal(slot.candidate, null); continue; }
    const c = slot.candidate;
    assert.ok(c.localFile && /^[a-f0-9]{64}$/.test(c.sha256));
    assert.ok(c.credit.startsWith('https://') && c.license && c.author);
    assert.equal(c.contentVerified, false);
    assert.equal(c.status, 'NEEDS_LISTENING');
    assert.ok(slot.ipa.includes(slot.symbol));
    count[c.type]++;
  }
  for (const id of new Set(prepared.slots.map(s => s.soundId))) {
    assert.equal(new Set(prepared.slots.filter(s => s.soundId === id && s.kind === 'word').map(s => s.text)).size, 2);
  }
  assert.deepEqual(count, { human: 25, neural: 63 });
});
