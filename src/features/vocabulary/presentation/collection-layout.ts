type CollectionIdentity = { id: string; topicKey: string };
const featuredTopics = ['a1-communication-feelings', 'a2-education'];

/** Stable identity, independent of response order or collection count parity. */
export function featuredCollectionId(decks: readonly CollectionIdentity[]): string | null {
  let selected: CollectionIdentity | undefined;
  for (const deck of decks) {
    const rank = featuredTopics.indexOf(deck.topicKey);
    if (rank < 0) continue;
    if (!selected || rank < featuredTopics.indexOf(selected.topicKey)
      || (rank === featuredTopics.indexOf(selected.topicKey) && deck.id.localeCompare(selected.id) < 0)) selected = deck;
  }
  return selected?.id ?? null;
}
