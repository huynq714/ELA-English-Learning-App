import assert from 'node:assert/strict';
import test from 'node:test';
import { collectionMotif } from '../src/components/learning-motifs.ts';

test('all six live catalogue topic identifiers retain distinct appropriate graphics regardless of order', () => {
  const topics = [
    ['a1-time-frequency', 'clock'], ['a1-location-movement', 'compass'],
    ['a1-communication-feelings', 'chat'], ['a2-education', 'education'],
    ['a2-work-jobs', 'work'], ['a2-town-shopping', 'city'],
  ];
  for (const [id, expected] of topics.reverse()) assert.equal(collectionMotif(id), expected, id);
  assert.equal(new Set(topics.map(([id]) => collectionMotif(id))).size, 6);
});

test('saved folder display topics and unknown topics use semantic graphics without phonetic fallback', () => {
  for (const [topic, expected] of [
    ['Thời gian và tần suất', 'clock'], ['Vị trí và di chuyển', 'compass'],
    ['Giao tiếp và cảm xúc', 'chat'], ['Học tập', 'education'],
    ['Công việc và nghề nghiệp', 'work'], ['Thành phố và mua sắm', 'city'],
    ['', 'words'], ['unmapped-topic', 'words'],
  ]) assert.equal(collectionMotif(topic), expected, topic);
});
