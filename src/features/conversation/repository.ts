import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { ApiError } from '@/services/api-client';
import { sessionIsValid, summaryIsValid, feedbackIsValid, type Mode, type PendingTurn, type Scenario, type TurnResult } from './contracts';

async function request<T>(path: string, token: string, method = 'GET', body?: unknown, form?: FormData): Promise<T> {
  const base = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');
  if (!base) throw new ApiError('Chưa có địa chỉ Backend.');
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await expoFetch(`${base}/api/v1/conversation${path}`, { method, signal: controller.signal,
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, ...(form ? {} : { 'Content-Type': 'application/json' }) },
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)) });
    let value: unknown;
    try { value = await response.json(); }
    catch { throw new ApiError('Backend trả dữ liệu không đọc được. Hãy thử lại.', response.status, 'AI_RESPONSE_UNREADABLE'); }
    if (!response.ok) {
      const error = value && typeof value === 'object' ? value as { message?: string; code?: string } : {};
      throw new ApiError(error.message ?? `Hệ thống trả lỗi HTTP ${response.status}.`, response.status, error.code);
    }
    return value as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(controller.signal.aborted ? 'AI xử lý quá lâu. Thử lại không làm tăng trùng lượt.' : 'Chưa kết nối được Backend. Kiểm tra Wi-Fi rồi thử lại.');
  } finally { clearTimeout(timer); }
}
function session(value: unknown) {
  if (!sessionIsValid(value)) throw new ApiError('Lịch sử hội thoại trả về chưa hợp lệ.');
  return value;
}
export const conversationRepository = {
  health: (token: string) => request<{ configured: boolean; provider: string }>('/health', token),
  scenarios: (token: string) => request<Scenario[]>('/scenarios', token),
  list: async (token: string) => {
    const rows = await request<unknown[]>('/sessions', token);
    if (!Array.isArray(rows) || !rows.every(summaryIsValid)) throw new ApiError('Không đọc được lịch sử.');
    return rows;
  },
  get: async (token: string, id: string) => session(await request(`/sessions/${encodeURIComponent(id)}`, token)),
  create: async (token: string, requestId: string, mode: Mode, scenario: string | undefined, level: string) =>
    session(await request('/sessions', token, 'POST', { requestId, mode, scenario, level })),
  finish: async (token: string, id: string) => session(await request(`/sessions/${encodeURIComponent(id)}/finish`, token, 'POST', {})),
  turn: async (token: string, pending: PendingTurn): Promise<TurnResult> => {
    let form: FormData | undefined;
    if (pending.uri) {
      const file = new File(pending.uri);
      if (!file.exists || file.size === 0) throw new ApiError('Bản ghi không còn sẵn. Hãy thu lại.');
      if (file.size > 8 * 1024 * 1024) throw new ApiError('Bản ghi lớn hơn 8 MiB. Hãy thu ngắn hơn.');
      form = new FormData(); form.append('audio', file); form.append('requestId', pending.requestId);
    }
    const result = await request<TurnResult>(`/sessions/${encodeURIComponent(pending.sessionId)}/${form ? 'audio' : 'turns'}`, token, 'POST',
      form ? undefined : { requestId: pending.requestId, text: pending.text }, form);
    if (!result || !feedbackIsValid(result.feedback)) throw new ApiError('Nhận xét AI trả về chưa hợp lệ.');
    return { session: session(result.session), feedback: result.feedback };
  },
};
