export type Mode = 'FREE_TALK' | 'ROLE_PLAY';
export type Scenario = { id: string; name: string; title: string; description: string; role: string; opening: string };
export type Vocabulary = { word: string; meaningVi: string; example: string };
export type Feedback = { aiReply: string; originalSentence: string; suggestedSentence: string; explanationVi: string;
  grammarIssues: { original: string; corrected: string; explanationVi: string }[]; vocabularySuggestions: Vocabulary[]; validTurn: boolean };
export type Report = { strengths: string[]; improvements: string[]; turnCount: number; vocabularyCount: number; issueCount: number; vocabulary: Vocabulary[] };
export type ConversationSession = { id: string; mode: Mode; scenario: string | null; level: string; title: string;
  history: { role: 'user' | 'ai'; text: string }[]; feedback: Feedback[]; validLearnerTurnCount: number;
  status: 'ACTIVE' | 'COMPLETED' | 'INCOMPLETE'; finalReport: Report | null; createdAt: string };
export type TurnResult = { session: ConversationSession; feedback: Feedback };
export type SessionSummary = Pick<ConversationSession, 'id' | 'title' | 'status' | 'level' | 'validLearnerTurnCount' | 'createdAt'>;
export function summaryIsValid(value: unknown): value is SessionSummary {
  if (!value || typeof value !== 'object') return false;
  const s = value as SessionSummary;
  return typeof s.id === 'string' && typeof s.title === 'string' && typeof s.level === 'string'
    && ['ACTIVE','COMPLETED','INCOMPLETE'].includes(s.status) && Number.isInteger(s.validLearnerTurnCount)
    && s.validLearnerTurnCount >= 0 && typeof s.createdAt === 'string' && Number.isFinite(Date.parse(s.createdAt));
}
export type ViewName = 'modes' | 'scenarios' | 'chat' | 'voice' | 'feedback' | 'summary';
export type PendingTurn = { sessionId: string; requestId: string; text?: string; uri?: string };
export function sessionIsValid(value: unknown): value is ConversationSession {
  if (!value || typeof value !== 'object') return false;
  const s = value as ConversationSession;
  return typeof s.id === 'string' && typeof s.title === 'string' && typeof s.createdAt === 'string' && Number.isFinite(Date.parse(s.createdAt)) && ['FREE_TALK','ROLE_PLAY'].includes(s.mode)
    && ['ACTIVE','COMPLETED','INCOMPLETE'].includes(s.status) && Number.isInteger(s.validLearnerTurnCount)
    && Array.isArray(s.history) && s.history.every(m => ['user','ai'].includes(m.role) && typeof m.text === 'string')
    && s.validLearnerTurnCount >= 0 && s.validLearnerTurnCount <= 100
    && Array.isArray(s.feedback) && s.feedback.length === s.validLearnerTurnCount && s.feedback.every(feedbackIsValid)
    && (s.finalReport === null || (Array.isArray(s.finalReport.strengths) && Array.isArray(s.finalReport.improvements)
      && Array.isArray(s.finalReport.vocabulary) && s.finalReport.turnCount === s.validLearnerTurnCount));
}
export function feedbackIsValid(value: unknown): value is Feedback {
  if (!value || typeof value !== 'object') return false;
  const f = value as Feedback;
  return f.validTurn === true && ['aiReply','originalSentence','suggestedSentence','explanationVi']
    .every(key => typeof f[key as keyof Feedback] === 'string' && (f[key as keyof Feedback] as string).trim().length > 0)
    && Array.isArray(f.grammarIssues) && f.grammarIssues.every(g => g && typeof g.original === 'string' && typeof g.corrected === 'string' && typeof g.explanationVi === 'string')
    && Array.isArray(f.vocabularySuggestions) && f.vocabularySuggestions.every(v => v && typeof v.word === 'string' && typeof v.meaningVi === 'string' && typeof v.example === 'string');
}
export function sameTurn(a: PendingTurn | null, sessionId: string, text?: string, uri?: string) {
  return a?.sessionId === sessionId && a.text === text && a.uri === uri;
}
