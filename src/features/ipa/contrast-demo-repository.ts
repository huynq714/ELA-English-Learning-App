import { ApiError } from '@/services/api-client';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import { createSingleFlight, uploadIpa } from './request-policy';
import { validWordObservation } from './contrast-demo-policy';
export type ContrastResult = {
  mode: 'DEMO_EXPERIMENTAL'; status: 'REFERENCE' | 'UNASSESSABLE' | 'OBSERVATION';
  margin: number | null; preferredPhoneme?: string | null; otherPhoneme?: string | null;
  targetWord?: string; competingWord?: string; targetPhoneme?: string; competingPhoneme?: string;
  targetRawScore?: number; competingRawScore?: number; rawScale?: string;
  reason?: string; warning: string; uncertain?: boolean;
  analysisKind?: string; heardWord?: string; heardPhoneme?: string; heardIPA?: string;
};
const singleFlight = createSingleFlight<ContrastResult>();
export const contrastDemoRepository = {
  assess: (token: string, uri: string, targetText: string, soundId: string) => singleFlight(
    JSON.stringify([token, uri, targetText, soundId]), () => {
    const file = new File(uri);
    if (!file.exists || file.size <= 0) throw new ApiError('IPA_RECORDING_MISSING', undefined, 'IPA_RECORDING_MISSING');
    if (file.size > 8 * 1024 * 1024) throw new ApiError('IPA_RECORDING_TOO_LARGE', 413);
    const form = new FormData();
    form.append('targetText', targetText); form.append('soundId', soundId);
    form.append('audio', file);
    return uploadIpa<ContrastResult>(process.env.EXPO_PUBLIC_API_BASE_URL, form, token,
      (message, status, code) => new ApiError(message, status, code), expoFetch).then(result => {
        if (!result || result.mode !== 'DEMO_EXPERIMENTAL' || !['REFERENCE', 'UNASSESSABLE', 'OBSERVATION'].includes(result.status)
          || (result.status === 'OBSERVATION' && !validWordObservation(result, targetText)))
          throw new ApiError('IPA_ENGINE_INVALID_RESPONSE', undefined, 'IPA_ENGINE_INVALID_RESPONSE');
        return result;
      });
  }),
};
