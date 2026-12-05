import targets from './chivox-targets.json' with { type: 'json' };
export const CHIVOX_DEMO_PASS_THRESHOLD = 85;
export type ChivoxResult = {
  provider: 'CHIVOX'; status: 'REFERENCE' | 'UNASSESSABLE'; targetWord?: string;
  soundId?: string; targetPhoneme?: string; targetIpa?: string;
  score?: number; demoPassThreshold: 85; demoVerdict: 'PASS' | 'FAIL' | 'UNASSESSABLE';
  gradingPolicy: 'CHIVOX_DEMO_85_V1'; officialPassEnabled: false; reason?: string;
  phones?: { expected: string; observed: string | null; issue: string; notation?: string; suggestion?: string }[];
};
export function chivoxEnabled(development: boolean, provider: string | undefined) {
  return development && provider === 'chivox';
}
export function supportsChivox(word: string, sound: string) {
  return targets.some(target => target.word === word && target.soundId === sound);
}
// Keep stale app/server contracts distinct from an invalid provider response.
export function chivoxResponseError(value: ChivoxResult | null): string {
  return value?.provider === 'CHIVOX' && (value.demoPassThreshold !== CHIVOX_DEMO_PASS_THRESHOLD
    || value.gradingPolicy !== 'CHIVOX_DEMO_85_V1')
    ? 'IPA_SCORING_VERSION_MISMATCH' : 'IPA_SCORING_RESPONSE_INVALID';
}
export function validChivoxResult(value: ChivoxResult | null, word: string, soundId?: string): boolean {
  if (!value || value.provider !== 'CHIVOX' || value.demoPassThreshold !== 85
    || value.gradingPolicy !== 'CHIVOX_DEMO_85_V1' || value.officialPassEnabled !== false) return false;
  if (value.status === 'UNASSESSABLE') return value.demoVerdict === 'UNASSESSABLE' && value.score == null;
  const target = soundId === undefined ? undefined : targets.find(t => t.word === word && t.soundId === soundId);
  if (soundId !== undefined && (!target || value.soundId !== soundId
    || value.targetPhoneme !== target.targetPhoneme || value.targetIpa !== target.ipa)) return false;
  return value.status === 'REFERENCE' && value.targetWord === word && targets.some(target => target.word === word)
    && Array.isArray(value.phones) && value.phones.length > 0 && value.phones.length <= 32
    && value.phones.every(phone => phone && typeof phone.expected === 'string' && phone.expected.length > 0
      && (phone.observed === null || typeof phone.observed === 'string')
      && (phone.notation === undefined || ['IPA', 'PROVIDER'].includes(phone.notation))
      && ['NONE', 'PROVIDER_FLAGGED'].includes(phone.issue)
      && (phone.suggestion === undefined || typeof phone.suggestion === 'string'))
    && typeof value.score === 'number' && Number.isFinite(value.score) && value.score >= 0 && value.score <= 100
    && value.demoVerdict === (value.score >= CHIVOX_DEMO_PASS_THRESHOLD ? 'PASS' : 'FAIL');
}
