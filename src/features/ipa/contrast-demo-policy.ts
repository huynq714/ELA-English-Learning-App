export function contrastDemoEnabled(development: boolean, flag: string | undefined) {
  return development && flag === '1';
}
export function supportsContrast(word: string, sound: string) {
  return ({ ship: 'kit', sheep: 'fleece', day: 'd', they: 'dh', rice: 'r', lice: 'l' } as Record<string, string>)[word] === sound;
}

type WordObservation = {
  mode?: string; status?: string; analysisKind?: string; targetWord?: string;
  heardWord?: string; heardPhoneme?: string; heardIPA?: string; uncertain?: boolean; margin?: number | null;
};
export function validWordObservation(result: WordObservation | null, word: string): boolean {
  if (!result || !['ship', 'sheep'].includes(word) || result.mode !== 'DEMO_EXPERIMENTAL'
    || result.status !== 'OBSERVATION' || result.analysisKind !== 'WORD_OBSERVATION'
    || result.targetWord !== word || result.uncertain !== true || result.margin != null) return false;
  return (result.heardWord === 'ship' && result.heardPhoneme === 'ɪ' && result.heardIPA === 'ʃɪp')
    || (result.heardWord === 'sheep' && result.heardPhoneme === 'iː' && result.heardIPA === 'ʃiːp');
}
export function wordObservationTip(heard: string, target: string): string {
  if (heard === target) return 'Nghe lại bản ghi và audio mẫu để tự đối chiếu; nhận ra từ chưa chứng minh phát âm đúng.';
  return target === 'ship'
    ? 'Nếu máy nghe đúng: thả lỏng, hạ lưỡi một chút và đọc /ɪ/ ngắn hơn, tránh kéo thành /iː/.'
    : 'Nếu máy nghe đúng: nâng lưỡi gần vòm miệng hơn, môi hơi dẹt và giữ /iː/ dài hơn.';
}

// Raw regression values are experimental evidence, never calibrated grades.
export function validRawComparison(result: {
  mode?: string; status?: string; uncertain?: boolean; rawScale?: string;
  targetWord?: string; targetRawScore?: number; competingRawScore?: number; margin?: number | null;
} | null, word: string): boolean {
  if (!result || result.mode !== 'DEMO_EXPERIMENTAL' || result.status !== 'REFERENCE'
    || result.uncertain !== true || result.rawScale !== 'MODEL_0_2' || result.targetWord !== word) return false;
  const { targetRawScore: first, competingRawScore: second, margin } = result;
  return typeof first === 'number' && Number.isFinite(first) && first >= 0 && first <= 2
    && typeof second === 'number' && Number.isFinite(second) && second >= 0 && second <= 2
    && typeof margin === 'number' && Number.isFinite(margin)
    && Math.abs(first - second - margin) < 1e-6;
}
