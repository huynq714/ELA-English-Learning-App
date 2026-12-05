// Keep native file URIs verbatim. Router search params decode percent escapes,
// which can change Expo Go's encoded project-directory names on iOS.
export function createRecordingStore(clock = () => Date.now()) {
  const recordings = new Map<string, { uri: string; expires: number }>();
  let sequence = 0;
  const prune = () => {
    for (const [id, take] of recordings) if (take.expires <= clock()) recordings.delete(id);
  };
  return {
    remember(uri: string): string {
      prune();
      const id = `take-${clock().toString(36)}-${++sequence}`;
      recordings.set(id, { uri, expires: clock() + 15 * 60_000 });
      while (recordings.size > 4) recordings.delete(recordings.keys().next().value!);
      return id;
    },
    get(id: string | undefined): string | undefined {
      prune();
      return id ? recordings.get(id)?.uri : undefined;
    },
  };
}

export const recordingStore = createRecordingStore();
