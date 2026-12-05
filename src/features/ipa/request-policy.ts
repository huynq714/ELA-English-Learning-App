// Deduplicate lifecycle replays without caching audio/results or bypassing JWT.
type ErrorFactory = (message: string, status?: number, code?: string) => Error;
type IpaFetch = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

// IPA-only transport: distinguish a failed fetch from a malformed HTTP response.
export async function uploadIpa<T>(baseUrl: string | undefined, form: FormData, token: string,
  makeError: ErrorFactory, fetcher: IpaFetch = fetch, mode: 'contrast' | 'chivox' = 'contrast'): Promise<T> {
  const base = baseUrl?.trim().replace(/\/+$/, '');
  if (!base) throw makeError('IPA_API_NOT_CONFIGURED', undefined, 'IPA_API_NOT_CONFIGURED');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    let response: Pick<Response, 'ok' | 'status' | 'json'>;
    try {
      response = await fetcher(`${base}/api/v1/ipa/reference?mode=${mode}`, {
        method: 'POST', body: form, headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
    } catch {
      throw makeError('IPA_UPLOAD_FAILED', undefined, controller.signal.aborted ? 'TIMEOUT' : 'NETWORK_ERROR');
    }
    let body: unknown;
    try { body = await response.json(); }
    catch {
      if (controller.signal.aborted) throw makeError('IPA_ENGINE_TIMEOUT', undefined, 'TIMEOUT');
      if (!response.ok) throw makeError('IPA_REQUEST_FAILED', response.status);
      throw makeError('IPA_ENGINE_INVALID_RESPONSE', response.status, 'IPA_ENGINE_INVALID_RESPONSE');
    }
    if (!response.ok) {
      const record = body && typeof body === 'object' ? body as Record<string, unknown> : {};
      const code = typeof record.code === 'string' ? record.code : undefined;
      throw makeError(typeof record.message === 'string' ? record.message : 'IPA_REQUEST_FAILED', response.status, code);
    }
    return body as T;
  } finally { clearTimeout(timer); }
}

export function createSingleFlight<T>() {
  const pending = new Map<string, Promise<T>>();
  return (key: string, operation: () => Promise<T>): Promise<T> => {
    const existing = pending.get(key);
    if (existing) return existing;
    const promise = Promise.resolve().then(operation);
    pending.set(key, promise);
    const clear = () => { if (pending.get(key) === promise) pending.delete(key); };
    void promise.then(clear, clear);
    return promise;
  };
}

export function ipaErrorDiagnostic(error: unknown): string {
  const value = error && typeof error === 'object' ? error as { code?: unknown; status?: unknown } : {};
  const code = typeof value.code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(value.code) ? value.code : 'UNKNOWN';
  const status = typeof value.status === 'number' && Number.isInteger(value.status) && value.status >= 100 && value.status <= 599
    ? ` · HTTP ${value.status}` : '';
  return `${code}${status}`;
}

export function ipaErrorMessage(error: unknown): string {
  const value = error && typeof error === 'object' ? error as { status?: number; code?: string; message?: string } : {};
  const messages: Record<string, string> = {
    CHIVOX_NOT_CONFIGURED: 'Backend chưa có API key Chivox. Hãy khởi động lại bằng chế độ Chivox.',
    CHIVOX_AUTH_REJECTED: 'Chivox từ chối API key. Kiểm tra key trên Backend.',
    CHIVOX_QUOTA_EXHAUSTED: 'Đã hết lượt Chivox miễn phí.',
    CHIVOX_RATE_LIMITED: 'Chivox đang giới hạn lượt gọi. Đợi một chút rồi thử lại.',
    CHIVOX_BUSY: 'Đang xử lý bản ghi khác. Đợi một chút rồi thử lại.',
    CHIVOX_TIMEOUT: 'Chivox xử lý quá lâu. Hãy thử lại sau.',
    CHIVOX_INVALID_RESPONSE: 'Dịch vụ chấm trả dữ liệu chưa hợp lệ. Hãy thử lại và kiểm tra mã lỗi trong ⓘ.',
    IPA_SCORING_VERSION_MISMATCH: 'App và Backend đang dùng khác phiên bản chấm điểm. Hãy khởi động lại Backend và Reload Expo.',
    IPA_SCORING_RESPONSE_INVALID: 'App chưa đọc được kết quả phân tích. Kiểm tra mã lỗi trong ⓘ để xác định nguyên nhân.',
    CHIVOX_UNAVAILABLE: 'Chivox chưa kết nối được. Hãy thử lại sau.',
    CHIVOX_ENGINE_FAILED: 'Chivox chưa phân tích được bản ghi. Hãy thử lại.',
    CHIVOX_AUDIO_TOOL_UNAVAILABLE: 'Backend chưa xử lý được audio. Cần kiểm tra FFmpeg.',
    IPA_ENGINE_BUSY: 'Đang xử lý bản ghi khác. Đợi một chút rồi thử lại.',
    IPA_ENGINE_OFFLINE: 'Dịch vụ phân tích chưa chạy. Hãy bật engine rồi thử lại.',
    IPA_ENGINE_TIMEOUT: 'Phân tích quá lâu. Hãy thử lại với bản ghi ngắn hơn.',
    IPA_ENGINE_INVALID_RESPONSE: 'Dữ liệu phân tích chưa hợp lệ. Hãy khởi động lại engine.',
    IPA_DECODER_UNAVAILABLE: 'Engine chưa đọc được audio. Cần kiểm tra FFmpeg trên máy tính.',
    IPA_ENGINE_UNAVAILABLE: 'Dịch vụ phân tích chưa sẵn sàng. Hãy thử lại.',
    IPA_API_NOT_CONFIGURED: 'Chưa có địa chỉ Backend. Hãy mở lại Expo bằng lệnh demo.',
    IPA_RECORDING_MISSING: 'Không tìm thấy bản ghi. Hãy thu âm lại.',
  };
  const code = value.code ?? value.message;
  if (code && Object.hasOwn(messages, code)) return messages[code];
  if (value.status === 401 || value.status === 403) return 'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.';
  if (value.status === 404) return 'Backend chưa bật phân tích IPA. Hãy chạy lại Backend bằng chế độ demo.';
  if (value.status === 400 || value.status === 415) return 'Bản ghi gửi chưa hợp lệ. Hãy thu âm lại.';
  if (value.status === 413) return 'Bản ghi quá lớn. Hãy thu ngắn hơn.';
  if (value.status === 422) return 'Từ này chưa hỗ trợ phân tích.';
  if (value.status === 429) return 'Đang xử lý yêu cầu. Đợi một chút rồi thử lại.';
  if (value.status === 503) return messages.IPA_ENGINE_UNAVAILABLE;
  if (value.status === 504 || value.code === 'TIMEOUT') return messages.IPA_ENGINE_TIMEOUT;
  if (value.code === 'NETWORK_ERROR') return 'Không kết nối được máy tính. Kiểm tra Wi-Fi và địa chỉ Backend.';
  return 'Không gửi được bản ghi. Hãy thử lại.';
}
