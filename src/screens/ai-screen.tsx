import { useCallback, useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react';
import { BackHandler, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { BottomNavigation } from '@/components/bottom-navigation';
import { ActivityCard, AppCard, AppText, Asset, PrimaryButton } from '@/components/ui';
import { useConversation } from '@/features/conversation/use-conversation';
import { useConversationRecorder } from '@/features/conversation/use-recorder';
import { useConversationSpeech } from '@/features/conversation/use-speech';
import { keyboardOverlap } from '@/features/conversation/keyboard-inset';
import type { Feedback, ConversationSession } from '@/features/conversation/contracts';
import { figmaAssets } from '@/theme/figma-assets';
import { colors } from '@/theme/tokens';

const assets = figmaAssets.ai;
const scenarioIcons = [require('../../assets/conversation/food.svg'), require('../../assets/conversation/work.svg'),
  require('../../assets/conversation/travel.svg'), require('../../assets/conversation/shopping.svg')];
function ConversationPage({ view, header, footer, children }: { view: string; header: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null), container = useRef<ComponentRef<typeof View>>(null);
  const keyboardTop = useRef<number | null>(null);
  const [inset, setInset] = useState(0);
  const adjust = useCallback(() => {
    container.current?.measureInWindow((_x, top, _width, height) => setInset(keyboardOverlap(top,height,keyboardTop.current)));
  }, []);
  useEffect(() => {
    if (view !== 'chat' || Platform.OS === 'web') return;
    keyboardTop.current = Keyboard.metrics?.()?.screenY ?? null; adjust();
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow', event => {
      Keyboard.scheduleLayoutAnimation(event); keyboardTop.current = event.endCoordinates.screenY; adjust();
    });
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', event => {
      Keyboard.scheduleLayoutAnimation(event); keyboardTop.current = null; setInset(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, [view, adjust]);
  return <SafeAreaView style={styles.page} edges={['top','right','bottom','left']}>
    <View ref={container} collapsable={false} onLayout={adjust} style={[styles.page,{ paddingBottom: view === 'chat' ? inset : 0 }]} testID={`screen-ai-${view}`}>
      {header}
      <ScrollView ref={scroll} style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={false} contentInsetAdjustmentBehavior="never"
        onLayout={view === 'chat' ? () => scroll.current?.scrollToEnd({ animated: false }) : undefined}
        onContentSizeChange={view === 'chat' ? () => scroll.current?.scrollToEnd({ animated: false }) : undefined}>
        {children}
      </ScrollView>
      {footer}
    </View>
  </SafeAreaView>;
}
function TypingIndicator() {
  const [dots, setDots] = useState(1);
  useEffect(() => { const timer = setInterval(() => setDots(value => value % 3 + 1), 450); return () => clearInterval(timer); }, []);
  return <View accessibilityRole="progressbar" accessibilityLabel="Hệ thống đang trả lời" style={styles.typing} testID="ai-typing-indicator">
    <AppText size={11} color={colors.muted}>Hệ thống</AppText><AppText size={26} color={colors.primary}>{'.'.repeat(dots)}</AppText>
  </View>;
}
function OutlineButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[styles.secondary, disabled && styles.disabled]}><AppText color={colors.primary} weight="semibold" style={{ textAlign: 'center' }}>{title}</AppText></Pressable>;
}
function Bubble({ role, text }: { role: 'ai' | 'user'; text: string }) {
  return <View style={[styles.bubble, role === 'user' && styles.userBubble]}>
    <AppText size={11} color={role === 'user' ? colors.surface : colors.primary}>{role === 'user' ? 'Bạn' : 'AI'}</AppText>
    <AppText size={15} color={role === 'user' ? colors.surface : colors.ink}>{text}</AppText>
  </View>;
}
function Messages({ session, last = false, onFeedback }: { session: ConversationSession; last?: boolean; onFeedback?: (value: Feedback) => void }) {
  const offset = last ? Math.max(0,session.history.length-3) : 0;
  return <View style={styles.messages}>{session.history.slice(offset).map((m, i) => {
    const feedback = m.role === 'user' ? session.feedback[Math.floor((i+offset-1)/2)] : undefined;
    return <View key={`${i+offset}-${m.role}`} style={styles.messageRow}>
      <Bubble role={m.role} text={m.text} />
      {feedback && onFeedback && <Pressable accessibilityRole="button" style={styles.feedbackLink} onPress={() => { Keyboard.dismiss(); onFeedback(feedback); }}>
        <AppText size={12} color={colors.primary}>Xem góp ý</AppText>
      </Pressable>}
    </View>;
  })}</View>;
}

export default function AiScreen() {
  const vm = useConversation(), speech = useConversationSpeech();
  const recorder = useConversationRecorder(uri => { void vm.send({ uri }); }, speech.stop);
  const [showInfo, setShowInfo] = useState(false);
  const [exitMode, setExitMode] = useState<'leave' | 'finish' | null>(null), [inputFocused, setInputFocused] = useState(false);
  const session = vm.session, feedback = vm.feedback, report = session?.finalReport;
  const blocked = vm.busy || recorder.recording || recorder.preparing;
  const lastAI = session?.history.filter(m => m.role === 'ai').at(-1)?.text ?? '';
  const lastUser = session?.history.filter(m => m.role === 'user').at(-1)?.text;
  const back = () => {
    if (vm.view === 'chat') { Keyboard.dismiss(); setExitMode('leave'); return; }
    if (vm.busy) return;
    recorder.cancel(); speech.stop(); vm.back();
  };
  useFocusEffect(useCallback(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (vm.view === 'modes') return false;
      if (vm.view === 'chat') { Keyboard.dismiss(); setExitMode('leave'); }
      else if (!vm.busy) { recorder.cancel(); speech.stop(); vm.back(); }
      return true;
    });
    return () => handler.remove();
  }, [vm, recorder, speech]));
  const footer = vm.view === 'modes' ? <BottomNavigation active="ai" /> : vm.view === 'chat' ? <View style={styles.composer}>
    <View style={styles.inputRow}>
      <TextInput accessibilityLabel="Câu tiếng Anh của bạn" placeholder="Nhập câu tiếng Anh…" placeholderTextColor={colors.muted}
        value={vm.text} onChangeText={vm.setText} maxLength={4000} multiline editable={!recorder.recording && !recorder.preparing} onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)} style={styles.input} />
      <Pressable accessibilityRole="button" accessibilityLabel="Gửi câu trả lời" disabled={blocked || !vm.text.trim()}
        style={[styles.send, (blocked || !vm.text.trim()) && styles.disabled]} onPress={() => { speech.stop(); void vm.send({ text: vm.text }); }}>
        <AppText size={22} color={colors.surface}>↑</AppText>
      </Pressable>
    </View>
    {!inputFocused && <View style={styles.toolbar}>
      <AppText size={12} color={colors.muted}>{session?.validLearnerTurnCount ?? 0} lượt · {session?.level}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Hội thoại giọng nói" disabled={blocked || !vm.configured}
        style={[styles.smallMic, (blocked || !vm.configured) && styles.disabled]} onPress={() => { Keyboard.dismiss(); speech.stop(); vm.setView('voice'); }}>
        <Asset source={assets.mic} width={26} style={{ tintColor: colors.surface }} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={speech.speaking ? 'Dừng nghe AI' : 'Nghe AI'} disabled={blocked || !lastAI}
        style={styles.icon} onPress={() => void speech.speak(lastAI)}><Asset source={figmaAssets.flashcard.volume2} width={25} /></Pressable>
    </View>}
  </View> : undefined;
  const title = vm.view === 'modes' ? 'AI Conversation' : vm.view === 'scenarios' ? 'Chọn tình huống' : vm.view === 'summary' ? 'Kết quả' : session?.title ?? 'AI Conversation';
  return <ConversationPage key={vm.view} view={vm.view}
    header={<View style={styles.header}>
      {vm.view !== 'modes' && <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.icon} onPress={back} disabled={vm.busy && vm.view !== 'chat'}><AppText size={27}>‹</AppText></Pressable>}
      <AppText accessibilityRole="header" size={vm.view === 'modes' || vm.view === 'summary' ? 24 : 18} weight="bold" style={styles.grow}>{title}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Thông tin hội thoại AI" style={styles.icon} onPress={() => { Keyboard.dismiss(); setShowInfo(true); }}><AppText size={24} color={colors.primary}>ⓘ</AppText></Pressable>
    </View>} footer={footer}>
    {vm.error ? <AppCard style={styles.error}><AppText accessibilityRole="alert" color={colors.error}>{vm.error}</AppText><PrimaryButton title="Thử lại" onPress={vm.retry} disabled={blocked} /></AppCard> : null}
    {speech.error ? <AppText accessibilityRole="alert" color={colors.error}>{speech.error}</AppText> : null}
    {vm.busy && !vm.sending && <AppText accessibilityRole="alert" color={colors.muted}>Đang xử lý…</AppText>}
    {vm.view === 'modes' && <>
      <ActivityCard title="Free Talk" subtitle="Trò chuyện tự do với AI" icon={assets.messageSquare} chevron={assets.chevronRight} onPress={() => void vm.create('FREE_TALK')} />
      <ActivityCard title="Roleplay" subtitle="Luyện giao tiếp qua các tình huống" icon={assets.usersRound} chevron={assets.chevronRight} onPress={() => { if (!vm.busy) vm.setView('scenarios'); }} />
      <View style={styles.robot}><Asset source={assets.aiAssistantIllustration} width={230} height={180} label="Robot trợ lý hội thoại AI" /></View>
      {!vm.configured && !vm.busy && <AppText size={13} color={colors.muted}>Chưa bật AI. Cần cấu hình Gemini trên Backend để gửi câu và ghi âm.</AppText>}
      {vm.history.length > 0 && <><AppText weight="bold">Lịch sử gần đây</AppText>{vm.history.map(s => <Pressable accessibilityRole="button" key={s.id} style={styles.history} onPress={() => void vm.resume(s.id)} disabled={vm.busy}>
        <AppText weight="semibold">{s.title}</AppText><AppText size={12} color={colors.muted}>{s.validLearnerTurnCount} lượt · {s.status === 'ACTIVE' ? 'Tiếp tục' : s.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Chưa đủ 5 lượt'} · {new Date(s.createdAt).toLocaleDateString('vi-VN')}</AppText>
      </Pressable>)}</>}
    </>}
    {vm.view === 'scenarios' && <>
      <AppText color={colors.muted}>Chọn một tình huống để luyện giao tiếp tiếng Anh cùng AI.</AppText>
      {vm.scenarios.map((s, i) => <ActivityCard key={s.id} title={s.name} subtitle={s.description} icon={scenarioIcons[i % scenarioIcons.length]} chevron={assets.chevronRight} onPress={() => void vm.create('ROLE_PLAY', s.id)} />)}
    </>}
    {vm.view === 'chat' && session && <>
      <Messages session={session} onFeedback={vm.openFeedback} />
      {vm.outgoing && <View style={styles.messageRow}><Bubble role="user" text={vm.outgoing} />{vm.error && <AppText size={12} color={colors.error} style={styles.unsent}>Chưa gửi được</AppText>}</View>}
      {vm.sending && <TypingIndicator />}
      <Pressable accessibilityRole="button" style={styles.end} disabled={blocked} onPress={() => { Keyboard.dismiss(); speech.stop(); setExitMode('finish'); }}><AppText color={colors.primary}>Kết thúc và xem báo cáo</AppText></Pressable>
    </>}
    {vm.view === 'voice' && session && <>
      <Bubble role="ai" text={lastAI} />
      <AppText weight="semibold" color={colors.muted}>Nội dung đã nhận diện</AppText>
      <AppCard style={styles.transcript}><AppText>{lastUser ?? 'Câu của bạn sẽ hiện sau khi dừng và phân tích bản ghi.'}</AppText></AppCard>
      <View style={styles.voiceControls}>
        <AppText color={colors.muted}>{recorder.recording ? '● Đang ghi âm' : recorder.preparing ? 'Đang xử lý micro…' : 'Nhấn micro để bắt đầu'} · {String(Math.floor(recorder.seconds / 60)).padStart(2,'0')}:{String(recorder.seconds % 60).padStart(2,'0')}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={recorder.recording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
          style={[styles.mic, (vm.busy || recorder.preparing || !vm.configured) && styles.disabled]} disabled={vm.busy || recorder.preparing || !vm.configured}
          onPress={() => { if (recorder.recording) void recorder.stop(); else void recorder.start(); }}><Asset source={assets.mic} width={38} style={{ tintColor: colors.surface }} /></Pressable>
        {recorder.recording && <OutlineButton title="Dừng ghi âm" onPress={() => void recorder.stop()} />}
        {recorder.error ? <AppText accessibilityRole="alert" color={colors.error}>{recorder.error}</AppText> : null}
        <AppText size={12} color={colors.muted}>Tối đa 60 giây. Nội dung được gửi đến Gemini để phân tích.</AppText>
        <OutlineButton title="Nhập bằng bàn phím" disabled={vm.busy} onPress={() => { recorder.cancel(); vm.setView('chat'); }} />
      </View>
    </>}
    {vm.view === 'feedback' && session && feedback && <>
      <Messages session={session} last />
      <AppCard style={styles.panel}>
        <AppText size={17} weight="bold">Góp ý cho câu của bạn</AppText>
        <AppText size={12} color={colors.muted}>Bạn vừa nói</AppText><AppText>{feedback.originalSentence}</AppText>
        <AppText size={12} color={colors.primary}>Gợi ý tự nhiên hơn</AppText><AppText weight="semibold">{feedback.suggestedSentence}</AppText>
        <AppText color={colors.muted}>{feedback.explanationVi}</AppText>
        {feedback.grammarIssues.map((g,i) => <View key={i} style={styles.grammar}><AppText>{g.original} → {g.corrected}</AppText><AppText size={13} color={colors.muted}>{g.explanationVi}</AppText></View>)}
      </AppCard>
      <Pressable accessibilityRole="button" style={styles.end} onPress={() => void speech.speak(feedback.aiReply)}><AppText color={colors.primary}>{speech.speaking ? 'Dừng nghe AI' : 'Nghe câu trả lời của AI'}</AppText></Pressable>
      <OutlineButton title="Quay lại chat" onPress={() => { speech.stop(); vm.setView('chat'); }} />
    </>}
    {vm.view === 'summary' && session && report && <>
      <View style={styles.stats}>{[[report.turnCount,'Lượt nói'],[report.vocabularyCount,'Từ vựng mới'],[report.issueCount,'Lỗi cần sửa']].map(([value,label]) => <AppCard key={label} style={styles.stat}><AppText size={30} color={colors.primary} weight="bold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>{value}</AppText><AppText size={11} color={colors.muted}>{label}</AppText></AppCard>)}</View>
      {session.status === 'INCOMPLETE' && <AppText size={13} color={colors.muted}>Phiên chưa đủ 5 lượt hợp lệ.</AppText>}
      <AppText size={20} weight="bold">✓ Điểm mạnh</AppText>{report.strengths.map((s,i) => <AppText key={i}>{s}</AppText>)}
      <AppText size={20} weight="bold">Cần cải thiện</AppText>{report.improvements.map((s,i) => <AppText key={i}>{s}</AppText>)}
      <AppText size={20} weight="bold">Từ vựng gợi ý</AppText><View style={styles.chips}>{report.vocabulary.map(v => <View style={styles.chip} key={v.word}><AppText size={13} color={colors.primary}>{v.word}</AppText><AppText size={11} color={colors.muted}>{v.meaningVi}</AppText></View>)}</View>
      <View style={styles.summaryActions}><PrimaryButton title="Luyện tập tiếp" disabled={vm.busy} onPress={() => void vm.create(session.mode,session.scenario ?? undefined)} /><OutlineButton title="Về Trang chủ AI Chat" onPress={back} /></View>
    </>}
    <Modal visible={exitMode !== null} transparent animationType="fade" onRequestClose={() => setExitMode(null)}>
      <View style={styles.backdrop}><AppCard style={styles.panel}>
        <AppText size={18} weight="bold">{exitMode === 'finish' ? 'Kết thúc hội thoại?' : 'Thoát cuộc hội thoại?'}</AppText>
        <AppText>{exitMode === 'finish' ? 'Hệ thống sẽ tổng kết phiên luyện tập này.' : 'Lịch sử được giữ lại. Bạn có thể quay lại tiếp tục.'}</AppText>
        <PrimaryButton title={exitMode === 'finish' ? 'Kết thúc' : 'Thoát'} onPress={() => {
          const action = exitMode; setExitMode(null); recorder.cancel(); speech.stop();
          if (action === 'finish') void vm.finish(); else vm.home();
        }} />
        <OutlineButton title="Ở lại" onPress={() => setExitMode(null)} />
      </AppCard></View>
    </Modal>
    <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}><View style={styles.backdrop}><AppCard style={styles.panel}>
      <AppText weight="bold">Nguồn: Gemini</AppText><AppText size={13}>Nhận xét AI là gợi ý, có thể nhầm. Không chấm phát âm hoặc tạo điểm số.</AppText>
      <AppText size={13}>Bản ghi được gửi đến Gemini. ELA chỉ lưu hội thoại và nhận xét. Giọng đọc dùng thiết bị; iPhone cần bật chuông để nghe.</AppText>
      <PrimaryButton title="Đóng" onPress={() => setShowInfo(false)} />
    </AppCard></View></Modal>
  </ConversationPage>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.screen },
  content: { flexGrow: 1, padding: 22, gap: 18 }, header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, paddingHorizontal: 16 },
  grow: { flex: 1, minWidth: 0 }, icon: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  robot: { alignItems: 'center', paddingVertical: 40 }, panel: { padding: 20, gap: 12 },
  bubble: { padding: 16, borderRadius: 18, borderTopLeftRadius: 4, backgroundColor: colors.lavender, alignSelf: 'flex-start', maxWidth: '86%', gap: 6 },
  userBubble: { backgroundColor: colors.primary, borderTopLeftRadius: 18, borderTopRightRadius: 4, alignSelf: 'flex-end' }, messages: { gap: 24 },
  messageRow: { gap: 3 }, feedbackLink: { alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center' },
  typing: { alignSelf: 'flex-start', backgroundColor: colors.lavender, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8, minWidth: 76, minHeight: 64 },
  unsent: { alignSelf: 'flex-end' },
  composer: { flexShrink: 0, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 8, gap: 8, backgroundColor: colors.screen }, inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 46, maxHeight: 110, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface, color: colors.ink, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, smallMic: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  end: { minHeight: 44, justifyContent: 'center', alignItems: 'center' }, error: { padding: 14, gap: 12, backgroundColor: colors.errorSurface }, disabled: { opacity: .45 },
  transcript: { padding: 18, minHeight: 65 }, voiceControls: { flex: 1, minHeight: 330, justifyContent: 'flex-end', alignItems: 'center', gap: 18, paddingBottom: 12 },
  mic: { width: 116, height: 116, borderRadius: 58, borderWidth: 9, borderColor: colors.lavender, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, borderRadius: 13, minHeight: 54, width: '100%', padding: 12, justifyContent: 'center' }, grammar: { gap: 4, borderTopWidth: 1, borderColor: colors.border, paddingTop: 8 },
  stats: { flexDirection: 'row', gap: 8 }, stat: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 18, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { backgroundColor: colors.lavender, padding: 12, borderRadius: 12, gap: 3, maxWidth: '100%' },
  summaryActions: { flex: 1, justifyContent: 'flex-end', gap: 12, paddingTop: 30 }, history: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, gap: 6 },
  backdrop: { flex: 1, padding: 22, backgroundColor: '#0008', justifyContent: 'center' },
});
