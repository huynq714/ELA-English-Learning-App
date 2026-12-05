// Traditional English phonemic transcriptions, not a general narrow-IPA parser.
// A component of /əʊ/ or /tʃ/ is not a separate /ʊ/, /ə/, /t/ or /ʃ/ target.
export function targetPhonemeOffsets(ipa: string, target: string): number[] {
  const units = [...new Set([target, 'iː', 'uː', 'ɑː', 'ɔː', 'ɜː',
    'eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə', 'tʃ', 'dʒ'])]
    .sort((a, b) => b.length - a.length);
  if (!target) return [];
  const offsets: number[] = [];
  for (let i = 0; i < ipa.length;) {
    const unit = units.find(item => ipa.startsWith(item, i)) ?? ipa[i];
    if (unit === target) offsets.push(i);
    i += unit.length;
  }
  return offsets;
}
