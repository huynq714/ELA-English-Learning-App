type RecordingFile = {
  readonly exists: boolean;
  readonly size: number;
  delete(): void | Promise<void>;
};

/** A take can be uploaded only after its asynchronous cache copy has finished. */
export async function prepareConversationRecording<T extends RecordingFile>(
  file: T,
  copy: () => void | Promise<void>,
  isCurrent: () => boolean,
): Promise<T | null> {
  try {
    await copy();
    if (!isCurrent()) {
      if (file.exists) await file.delete();
      return null;
    }
    if (!file.exists || !Number.isFinite(file.size) || file.size <= 0) {
      throw new Error('Bản ghi chưa có dữ liệu. Hãy thu lại.');
    }
    return file;
  } catch (error) {
    try { if (file.exists) await file.delete(); } catch {}
    throw error;
  }
}
