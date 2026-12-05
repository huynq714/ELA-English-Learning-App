import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecordingStore } from '../../src/features/ipa/recording-store.ts';

test('iOS Expo Go encoded project folders survive navigation without URI decoding', () => {
  const store = createRecordingStore();
  const uri = 'file:///var/mobile/Caches/ExponentExperienceData/%2540anonymous%252Fela/Audio/a%20b.m4a';
  const id = store.remember(uri);
  assert.match(id, /^take-[a-z0-9]+-\d+$/);
  assert.equal(store.get(decodeURIComponent(id)), uri);
  assert.notEqual(decodeURIComponent(uri), uri);
  assert.equal(store.get('unknown'), undefined);
});

test('old or expired takes are bounded and require recording again', () => {
  let now = 0;
  const store = createRecordingStore(() => now);
  const first = store.remember('file:///one.m4a');
  for (let i = 0; i < 4; i++) store.remember(`file:///${i}.m4a`);
  assert.equal(store.get(first), undefined);
  const last = store.remember('file:///last.m4a');
  assert.equal(store.get(last), 'file:///last.m4a');
  now = 15 * 60_000;
  assert.equal(store.get(last), undefined);
  assert.equal(store.get(undefined), undefined);
});
