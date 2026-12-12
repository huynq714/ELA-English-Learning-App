import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareConversationRecording } from '../../src/features/conversation/recording-file.ts';

// Deferred filesystem fixtures exercise the upload race, not microphone quality or Gemini accuracy.
test('a delayed native copy is not exposed to upload before the destination is ready', async () => {
  let complete;
  const file = { exists: false, size: 0, delete() { this.exists = false; } };
  const copying = new Promise(resolve => { complete = resolve; });
  let uploaded = false;
  const ready = prepareConversationRecording(file, () => copying, () => true).then(value => { uploaded = value !== null; return value; });
  await Promise.resolve();
  assert.equal(uploaded, false);
  file.exists = true; file.size = 1200; complete();
  assert.equal(await ready, file);
  assert.equal(uploaded, true);
});

test('cancelling during a copy discards the completed take and never returns it for upload', async () => {
  let complete, current = true, deleted = false;
  const file = { exists: false, size: 1000, delete() { deleted = true; this.exists = false; } };
  const copying = new Promise(resolve => { complete = resolve; });
  const ready = prepareConversationRecording(file, () => copying, () => current);
  current = false; file.exists = true; complete();
  assert.equal(await ready, null);
  assert.equal(deleted, true);
});

test('a failed copy and an empty file cannot become uploadable takes', async () => {
  const partial = { exists: true, size: 1, delete() { this.exists = false; } };
  await assert.rejects(prepareConversationRecording(partial, async () => { throw new Error('copy failed'); }, () => true), /copy failed/);
  assert.equal(partial.exists, false);
  const empty = { exists: true, size: 0, delete() { this.exists = false; } };
  await assert.rejects(prepareConversationRecording(empty, async () => {}, () => true), /Bản ghi/);
  assert.equal(empty.exists, false);
});
