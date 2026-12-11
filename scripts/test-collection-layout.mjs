import assert from 'node:assert/strict';
import test from 'node:test';
import { featuredCollectionId } from '../src/features/vocabulary/presentation/collection-layout.ts';

test('featured collection remains stable across ordering, parity and unrelated additions', () => {
  const a = { id: 'deck-b', topicKey: 'a1-communication-feelings' };
  const b = { id: 'deck-c', topicKey: 'a1-time-frequency' };
  const c = { id: 'deck-d', topicKey: 'a1-location-movement' };
  assert.equal(featuredCollectionId([a,b,c]), a.id);
  assert.equal(featuredCollectionId([c,b,a,{id:'new',topicKey:'unknown'}]), a.id);
  assert.equal(featuredCollectionId([b,a]), a.id);
});
test('unknown topics do not receive an arbitrary feature; equal topics use a stable identity', () => {
  assert.equal(featuredCollectionId([]), null);
  assert.equal(featuredCollectionId([{id:'x',topicKey:'new-topic'}]), null);
  const decks = [{id:'b',topicKey:'a2-education'},{id:'a',topicKey:'a2-education'}];
  assert.equal(featuredCollectionId(decks), 'a');
  assert.equal(featuredCollectionId([...decks].reverse()), 'a');
});
