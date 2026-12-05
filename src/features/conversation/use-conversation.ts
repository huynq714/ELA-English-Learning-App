import { useCallback, useEffect, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useSession } from '@/features/auth/view-model/session-context';
import { profileRepository } from '@/features/profile/repositories/profile-repository';
import { conversationRepository as api } from './repository';
import { sameTurn, type ConversationSession, type Feedback, type Mode, type PendingTurn, type Scenario, type SessionSummary, type ViewName } from './contracts';

export function useConversation() {
  const auth = useSession(), authenticate = auth.authenticated;
  const [level, setLevel] = useState('A2');
  const [view, setView] = useState<ViewName>('modes'), [session, setSession] = useState<ConversationSession | null>(null);
  const [history, setHistory] = useState<SessionSummary[]>([]), [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null), [configured, setConfigured] = useState(false);
  const [sending, setSending] = useState(false), [outgoing, setOutgoing] = useState<string | null>(null);
  const inConversation = useRef(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [text, setText] = useState('');
  const gate = useRef(false), mounted = useRef(true), pending = useRef<PendingTurn | null>(null);
  const createPending = useRef<{ requestId: string; mode: Mode; scenario?: string; level: string } | null>(null);
  const retryAction = useRef<(() => Promise<void>) | null>(null);
  const run = useCallback(async (operation: () => Promise<void>, retry?: () => Promise<void>) => {
    if (gate.current) return;
    gate.current = true; setBusy(true); setError(''); retryAction.current = retry ?? null;
    try { await operation(); retryAction.current = null; }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Chưa xử lý được. Hãy thử lại.'); }
    finally { gate.current = false; if (mounted.current) setBusy(false); }
  }, []);
  const refresh = useCallback(async () => {
    const [health, scenarios, history, profile] = await authenticate(token => Promise.all([api.health(token), api.scenarios(token), api.list(token), profileRepository.load(token)]));
    if (mounted.current) { setConfigured(health.configured); setScenarios(scenarios); setHistory(history); setLevel(profile.englishLevel); }
  }, [authenticate]);
  useEffect(() => {
    mounted.current = true;
    const timer = setTimeout(() => { void run(refresh, refresh); }, 0);
    return () => { mounted.current = false; clearTimeout(timer); };
  }, [refresh, run]);
  async function create(mode: Mode, scenario?: string) {
    if (!createPending.current || createPending.current.mode !== mode || createPending.current.scenario !== scenario)
      createPending.current = { requestId: randomUUID(), mode, scenario, level };
    const input = createPending.current;
    const operation = async () => {
      const next = await authenticate(token => api.create(token, input.requestId, input.mode, input.scenario, input.level));
      if (mounted.current) { inConversation.current = true; setSession(next); setOutgoing(null); setView('chat'); setFeedback(null); setText(''); pending.current = null; createPending.current = null; }
    };
    await run(operation, operation);
  }
  async function resume(id: string) {
    const operation = async () => {
      const next = await authenticate(token => api.get(token, id));
      if (mounted.current) { inConversation.current = true; setSession(next); setOutgoing(null); setView(next.finalReport ? 'summary' : 'chat'); pending.current = null; setText(''); }
    };
    await run(operation, operation);
  }
  async function send(input: { text?: string; uri?: string }) {
    if (!session || gate.current) return;
    const message = input.text?.trim();
    if (!message && !input.uri) { setError('Nhập câu tiếng Anh trước khi gửi.'); return; }
    if (!sameTurn(pending.current, session.id, message, input.uri)) pending.current = { sessionId: session.id, requestId: randomUUID(), text: message, uri: input.uri };
    const request = pending.current!;
    inConversation.current = true; setView('chat');
    setOutgoing(request.text ?? 'Bản ghi âm');
    if (request.text) setText('');
    const operation = async () => {
      if (mounted.current) setSending(true);
      try {
        const result = await authenticate(token => api.turn(token, request));
        if (mounted.current) {
          setSession(result.session); setFeedback(result.feedback); setOutgoing(null); pending.current = null;
          if (inConversation.current) setView(result.session.finalReport ? 'summary' : 'chat');
          setHistory(old => [result.session, ...old.filter(item => item.id !== result.session.id)].slice(0,30));
        }
      } finally { if (mounted.current) setSending(false); }
    };
    await run(operation, operation);
  }
  async function finish() {
    if (!session) return;
    const id = session.id;
    const operation = async () => {
      const next = await authenticate(token => api.finish(token, id));
      if (mounted.current) { setSession(next); if (inConversation.current) setView('summary'); pending.current = null; setOutgoing(null); setHistory(old => [next, ...old.filter(item => item.id !== next.id)].slice(0,30)); }
    };
    await run(operation, operation);
  }
  function back() {
    if (busy) return;
    setError('');
    if (view === 'feedback' || view === 'voice') setView('chat');
    else { setView('modes'); void run(refresh, refresh); }
  }
  function home() { inConversation.current = false; setView('modes'); setError(''); if (!gate.current) void run(refresh, refresh); }
  function openFeedback(value: Feedback) { if (!gate.current) { setFeedback(value); setView('feedback'); } }
  const retry = () => { const operation = retryAction.current ?? refresh; void run(operation, operation); };
  return { view, setView, session, scenarios, history, feedback, configured, busy, sending, outgoing, error, text, setText, create, resume, send, finish, back, home, openFeedback, retry };
}
