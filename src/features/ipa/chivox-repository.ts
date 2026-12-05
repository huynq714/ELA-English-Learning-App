import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import { ApiError } from '@/services/api-client';
import { createSingleFlight, uploadIpa } from './request-policy';
import { validChivoxResult, supportsChivox, chivoxResponseError, type ChivoxResult } from './chivox-policy';

const singleFlight = createSingleFlight<ChivoxResult>();
export const chivoxRepository = {
  assess: (token: string, uri: string, word: string, sound: string) => singleFlight(
    JSON.stringify([token, uri, word, sound]), async () => {
      if (!supportsChivox(word, sound)) throw new ApiError('CHIVOX_UNSUPPORTED_TARGET', 422);
      const file = new File(uri);
      if (!file.exists || file.size <= 0) throw new ApiError('IPA_RECORDING_MISSING', undefined, 'IPA_RECORDING_MISSING');
      if (file.size > 8 * 1024 * 1024) throw new ApiError('IPA_RECORDING_TOO_LARGE', 413);
      const form = new FormData();
      form.append('audio', file); form.append('targetText', word); form.append('soundId', sound);
      const result = await uploadIpa<ChivoxResult>(process.env.EXPO_PUBLIC_API_BASE_URL, form, token,
        (message, status, code) => new ApiError(message, status, code), expoFetch, 'chivox');
      if (!validChivoxResult(result, word, sound)) {
        const code = chivoxResponseError(result);
        throw new ApiError(code, undefined, code);
      }
      return result;
    }),
};
