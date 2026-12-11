import { useCallback, useEffect, useRef, useState, type ReactNode, type ComponentRef } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { BottomNavigation } from '@/components/bottom-navigation';
import { AppCard, AppText, Asset, PrimaryButton, AppModal } from '@/components/ui';
import { Icon } from '@/components/icon';
import { PressSurface } from '@/components/press-surface';
import { LearningScene } from '@/components/learning-scene';
import { EmptyState } from '@/components/empty-state';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useConversation } from '@/features/conversation/use-conversation';
import { useConversationRecorder } from '@/features/conversation/use-recorder';
import { useConversationSpeech } from '@/features/conversation/use-speech';
import { keyboardOverlap } from '@/features/conversation/keyboard-inset';
import type { Feedback, ConversationSession } from '@/features/conversation/contracts';
import { figmaAssets } from '@/theme/figma-assets';
import { colors, fonts, layout, spacing, radii } from '@/theme/tokens';

const assets = figmaAssets.ai;
const scenarioScenes = {
  'ordering-food': 'food', 'job-interview': 'work', travel: 'compass', shopping: 'city',
} as const;
function scenarioScene(id: string) {
  return scenarioScenes[id as keyof typeof scenarioScenes] ?? 'chat';
};
function ConversationPage({ view, header, footer, children, outgoing }: { view: string; header: ReactNode; footer?: ReactNode; children: ReactNode; outgoing?: string | null }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null), container = useRef<ComponentRef<typeof View>>(null);
  const following = useRef(true);
  const keyboardTop = useRef<number | null>(null);
  const [inset, setInset] = useState(0);
  useEffect(() => {
    if (view === 'chat' && outgoing) { following.current = true; scroll.current?.scrollToEnd({ animated: false }); }
  }, [view, outgoing]);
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
  return <SafeAreaView style={styles.shell} edges={['top','right','bottom','left']}>
    <View ref={container} collapsable={false} onLayout={adjust} style={[styles.page,{ paddingBottom: view === 'chat' ? inset : 0 }]} testID={`screen-ai-${view}`}>
      {header}
      <ScrollView ref={scroll} style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={false} contentInsetAdjustmentBehavior="never"
        scrollEventThrottle={32}
        onScroll={view === 'chat' ? event => {
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          following.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 64;
        } : undefined}
        onLayout={view === 'chat' ? () => { if (following.current) scroll.current?.scrollToEnd({ animated: false }); } : undefined}
        onContentSizeChange={view === 'chat' ? () => { if (following.current) scroll.current?.scrollToEnd({ animated: false }); } : undefined}>
        {children}
      </ScrollView>
      {footer}
    </View>
  </SafeAreaView>;
}
function TypingIndicator() {
  const [dots, setDots] = useState(1);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => setDots(value => value % 3 + 1), 450);
    return () => clearInterval(timer);
  }, [reducedMotion]);
  return <View accessibilityRole="progressbar" accessibilityLabel="Hệ thống đang trả lời" style={styles.typing} testID="ai-typing-indicator">
    <AppText variant="caption" color={colors.muted}>Hệ thống</AppText>
    <AppText variant="bodySmall" color={colors.primary}>{reducedMotion ? 'Đang trả lời…' : '.'.repeat(dots)}</AppText>
  </View>;
}
function OutlineButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <PrimaryButton title={title} variant="outline" disabled={disabled} onPress={onPress} />;
}
function Bubble({ role, text }: { role: 'ai' | 'user'; text: string }) {
  return <View style={[styles.bubble, role === 'user' && styles.userBubble]}>
    <AppText variant="caption" color={colors.primary}>{role === 'user' ? 'Bạn' : 'AI'}</AppText>
    <AppText variant="bodyLarge">{text}</AppText>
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
    {vm.error ? <View style={styles.chatError} accessibilityRole="alert" testID="ai-chat-error">
      <Icon name="alert" size={18} color={colors.errorText} />
      <AppText variant="bodySmall" color={colors.errorText} style={styles.grow}>{vm.error}</AppText>
      <PressSurface accessibilityRole="button" accessibilityLabel="Thử gửi lại" disabled={blocked} onPress={vm.retry}
        contentStyle={styles.retryAction}><Icon name="refresh" size={20} color={colors.errorText} /></PressSurface>
    </View> : null}
    <View style={styles.inputRow}>
      <TextInput accessibilityLabel="Câu tiếng Anh của bạn" placeholder="Nhập câu tiếng Anh…" placeholderTextColor={colors.muted}
        value={vm.text} onChangeText={vm.setText} maxLength={4000} multiline editable={!recorder.recording && !recorder.preparing}
        selectionColor={colors.primary} onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
        style={[styles.input, Platform.OS === 'web' && styles.webInput, inputFocused && styles.inputFocused]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Gửi câu trả lời" disabled={blocked || !vm.text.trim()}
        style={[styles.send, (blocked || !vm.text.trim()) && styles.disabled]} onPress={() => { speech.stop(); void vm.send({ text: vm.text }); }}>
        <Icon name="send" size={24} color={colors.surface} />
      </Pressable>
    </View>
    <View style={styles.toolbar}>
      <AppText size={12} color={colors.muted}>{session?.validLearnerTurnCount ?? 0} lượt · {session?.level}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Hội thoại giọng nói" disabled={blocked || !vm.configured}
        style={[styles.smallMic, (blocked || !vm.configured) && styles.disabled]} onPress={() => { Keyboard.dismiss(); speech.stop(); vm.setView('voice'); }}>
        <Asset source={assets.mic} width={26} style={{ tintColor: colors.surface }} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={speech.speaking ? 'Dừng nghe AI' : 'Nghe AI'} disabled={blocked || !lastAI}
        style={styles.icon} onPress={() => void speech.speak(lastAI)}><Asset source={figmaAssets.flashcard.volume2} width={25} /></Pressable>
    </View>
  </View> : undefined;
  const title = vm.view === 'modes' ? 'AI Conversation' : vm.view === 'scenarios' ? 'Chọn tình huống' : vm.view === 'summary' ? 'Kết quả' : session?.title ?? 'AI Conversation';
  return <ConversationPage key={vm.view} view={vm.view} outgoing={vm.outgoing}
    header={<View style={styles.header}>
      {vm.view !== 'modes' && <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" style={styles.icon} onPress={back} disabled={vm.busy && vm.view !== 'chat'}><Icon name="chevronLeft" color={colors.ink} /></Pressable>}
      <AppText accessibilityRole="header" variant={vm.view === 'modes' || vm.view === 'summary' ? 'heading1' : 'title'} style={styles.grow}>{title}</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Thông tin hội thoại AI" style={styles.icon} onPress={() => { Keyboard.dismiss(); setShowInfo(true); }}><Icon name="info" color={colors.primary} /></Pressable>
    </View>} footer={footer}>
    {vm.error && vm.view !== 'chat' ? <AppCard style={styles.error}><AppText accessibilityRole="alert" color={colors.errorText}>{vm.error}</AppText><PrimaryButton title="Thử lại" onPress={vm.retry} disabled={blocked} /></AppCard> : null}
    {speech.error ? <AppText accessibilityRole="alert" color={colors.error}>{speech.error}</AppText> : null}
    {vm.busy && !vm.sending && <AppText accessibilityRole="alert" color={colors.muted}>Đang xử lý…</AppText>}
    {vm.view === 'modes' && <>
      <AppText variant="sectionLabel" color={colors.primary}>Không gian giao tiếp</AppText>
      <PressSurface accessibilityRole="button" accessibilityLabel="Free Talk, Trò chuyện tự do với AI"
        disabled={vm.busy || !vm.configured} accessibilityState={{ disabled: vm.busy || !vm.configured }}
        onPress={() => void vm.create('FREE_TALK')} contentStyle={styles.freeTalk}>
        <View style={styles.modeTop}><View style={styles.grow}>
          <AppText variant="heading1">Free Talk</AppText>
          <AppText color={colors.primaryStrong}>Trò chuyện tự do với AI</AppText>
        </View><View style={styles.robotFrame}><Asset source={assets.aiAssistantIllustration} width={100} height={88} label="Robot trợ lý hội thoại AI" /></View></View>
        <AppText variant="bodySmall" color={colors.muted}>Luyện giao tiếp và xem góp ý sau mỗi câu trả lời.</AppText>
        {vm.configured && <View style={styles.modeAction}><AppText weight="semibold" color={colors.primaryStrong}>Mở hội thoại</AppText><Icon name="arrowRight" size={20} color={colors.primaryStrong} /></View>}
      </PressSurface>
      <PressSurface accessibilityRole="button" accessibilityLabel="Roleplay, Luyện giao tiếp qua các tình huống" disabled={vm.busy}
        onPress={() => { if (!vm.busy) vm.setView('scenarios'); }} contentStyle={styles.roleplay}>
        <LearningScene scene="chat" width={88} height={80} /><View style={styles.grow}>
          <AppText variant="heading2">Roleplay</AppText><AppText variant="bodySmall" color={colors.muted}>Xem tình huống giao tiếp</AppText>
        </View><Icon name="arrowUpRight" size={24} color={colors.primary} />
      </PressSurface>
      {!vm.configured && !vm.busy && <View style={styles.unavailable}><Icon name="info" size={20} color={colors.muted} />
        <View style={styles.grow}><AppText variant="label">Hội thoại AI hiện chưa khả dụng</AppText>
          <AppText variant="bodySmall" color={colors.muted}>Bạn vẫn có thể xem tình huống và lịch sử đã lưu.</AppText></View></View>}
      {vm.history.length > 0 && <><AppText weight="bold">Lịch sử hội thoại</AppText>{vm.history.map(s => <Pressable accessibilityRole="button" accessibilityLabel={`Mở hội thoại đã lưu: ${s.title}`} key={s.id} style={styles.history} onPress={() => void vm.resume(s.id)} disabled={vm.busy}>
        <AppText weight="semibold">{s.title}</AppText><AppText size={12} color={colors.muted}>{s.validLearnerTurnCount} lượt · {s.status === 'ACTIVE' ? 'Tiếp tục' : s.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Chưa đủ 5 lượt'} · {new Date(s.createdAt).toLocaleDateString('vi-VN')}</AppText>
      </Pressable>)}</>}
      {!vm.busy && !vm.error && vm.history.length === 0 ? <EmptyState scene="chat" title="Chưa có hội thoại đã lưu"
        description="Các phiên hội thoại của bạn sẽ xuất hiện tại đây." /> : null}
    </>}
    {vm.view === 'scenarios' && <>
      <AppText color={colors.muted}>{vm.configured ? 'Chọn một tình huống để luyện giao tiếp tiếng Anh cùng AI.' : 'Khám phá tình huống giao tiếp. AI hiện chưa thể trả lời.'}</AppText>
      {vm.scenarios.map(s => <PressSurface key={s.id} accessibilityRole="button" accessibilityLabel={`${s.name}. ${s.description}`}
        onPress={() => void vm.create('ROLE_PLAY', s.id)} contentStyle={styles.scenario}>
        <LearningScene scene={scenarioScene(s.id)} width={88} height={88} />
        <View style={styles.scenarioCopy}><AppText variant="collectionTitle">{s.name}</AppText><AppText variant="bodySmall" color={colors.muted}>{s.description}</AppText></View>
        <Icon name="chevronRight" size={18} color={colors.primary} />
      </PressSurface>)}
    </>}
    {vm.view === 'chat' && session && <>
      {!vm.configured && !vm.error && !vm.busy && <AppText variant="bodySmall" color={colors.muted}>Dịch vụ AI chưa khả dụng. Nội dung đã lưu vẫn được giữ nguyên.</AppText>}
      <Messages session={session} onFeedback={vm.openFeedback} />
      {vm.outgoing ? <View style={styles.messageRow}><Bubble role="user" text={vm.outgoing} />{vm.error ? <AppText variant="caption" color={colors.errorText} style={styles.unsent}>Chưa gửi được</AppText> : null}</View> : null}
      {vm.sending && <TypingIndicator />}
      <Pressable accessibilityRole="button" style={styles.end} disabled={blocked} onPress={() => { Keyboard.dismiss(); speech.stop(); setExitMode('finish'); }}><AppText color={colors.primary}>Kết thúc và xem báo cáo</AppText></Pressable>
    </>}
    {vm.view === 'voice' && session && <>
      <Bubble role="ai" text={lastAI} />
      <AppText weight="semibold" color={colors.muted}>Nội dung đã nhận diện</AppText>
      <AppCard style={styles.transcript}><AppText>{lastUser ?? 'Câu của bạn sẽ hiện sau khi dừng và phân tích bản ghi.'}</AppText></AppCard>
      <View style={styles.voiceControls}>
        <AppText color={colors.muted}>{recorder.recording ? 'Đang ghi âm' : recorder.preparing ? 'Đang xử lý micro…' : 'Nhấn micro để bắt đầu'} · {String(Math.floor(recorder.seconds / 60)).padStart(2,'0')}:{String(recorder.seconds % 60).padStart(2,'0')}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={recorder.recording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
          style={[styles.mic, recorder.recording && styles.recordingMic, (vm.busy || recorder.preparing || !vm.configured) && styles.disabled]} disabled={vm.busy || recorder.preparing || !vm.configured}
          onPress={() => { if (recorder.recording) void recorder.stop(); else void recorder.start(); }}>
          <Icon name={recorder.recording ? 'stop' : 'mic'} size={32} color={colors.surface} />
        </Pressable>
        {recorder.recording && <OutlineButton title="Dừng ghi âm" onPress={() => void recorder.stop()} />}
        {recorder.error ? <AppText accessibilityRole="alert" color={colors.error}>{recorder.error}</AppText> : null}
        <AppText size={12} color={colors.muted}>Tối đa 60 giây. Nội dung được gửi đến Gemini để phân tích.</AppText>
        <OutlineButton title="Nhập bằng bàn phím" disabled={vm.busy} onPress={() => { recorder.cancel(); vm.setView('chat'); }} />
      </View>
    </>}
    {vm.view === 'feedback' && session && feedback && <>
      <Messages session={session} last />
      <AppCard style={styles.panel}>
        <AppText size={18} weight="bold">Góp ý cho câu của bạn</AppText>
        <AppText size={12} color={colors.muted}>Bạn vừa nói</AppText><AppText>{feedback.originalSentence}</AppText>
        <AppText size={12} color={colors.primary}>Gợi ý tự nhiên hơn</AppText><AppText weight="semibold">{feedback.suggestedSentence}</AppText>
        <AppText color={colors.muted}>{feedback.explanationVi}</AppText>
        {feedback.grammarIssues.map((g,i) => <View key={i} style={styles.grammar}><AppText>{g.original} → {g.corrected}</AppText><AppText size={14} color={colors.muted}>{g.explanationVi}</AppText></View>)}
      </AppCard>
      <Pressable accessibilityRole="button" style={styles.end} onPress={() => void speech.speak(feedback.aiReply)}><AppText color={colors.primary}>{speech.speaking ? 'Dừng nghe AI' : 'Nghe câu trả lời của AI'}</AppText></Pressable>
      <OutlineButton title="Quay lại chat" onPress={() => { speech.stop(); vm.setView('chat'); }} />
    </>}
    {vm.view === 'summary' && session && report && <>
      <View style={styles.stats}>{[[report.turnCount,'Lượt nói'],[report.vocabularyCount,'Từ vựng mới'],[report.issueCount,'Lỗi cần sửa']].map(([value,label]) => <View key={label} style={styles.stat}><AppText variant="heading2" color={colors.primary}>{value}</AppText><AppText variant="caption" color={colors.muted}>{label}</AppText></View>)}</View>
      {session.status === 'INCOMPLETE' && <AppText size={14} color={colors.muted}>Phiên chưa đủ 5 lượt hợp lệ.</AppText>}
      <AppText variant="heading3">Điểm mạnh</AppText>{report.strengths.map((s,i) => <AppText key={i}>{s}</AppText>)}
      <AppText size={20} weight="bold">Cần cải thiện</AppText>{report.improvements.map((s,i) => <AppText key={i}>{s}</AppText>)}
      <AppText size={20} weight="bold">Từ vựng gợi ý</AppText><View style={styles.chips}>{report.vocabulary.map(v => <View style={styles.chip} key={v.word}><AppText size={14} color={colors.primary}>{v.word}</AppText><AppText size={12} color={colors.muted}>{v.meaningVi}</AppText></View>)}</View>
      <View style={styles.summaryActions}><PrimaryButton title="Luyện tập tiếp" disabled={vm.busy} onPress={() => void vm.create(session.mode,session.scenario ?? undefined)} /><OutlineButton title="Về Trang chủ AI Chat" onPress={back} /></View>
    </>}
    <AppModal visible={exitMode !== null} transparent animationType="fade" onRequestClose={() => setExitMode(null)}>
      <View style={styles.backdrop}><AppCard style={styles.panel}>
        <AppText size={18} weight="bold">{exitMode === 'finish' ? 'Kết thúc hội thoại?' : 'Thoát cuộc hội thoại?'}</AppText>
        <AppText>{exitMode === 'finish' ? 'Hệ thống sẽ tổng kết phiên luyện tập này.' : 'Lịch sử được giữ lại. Bạn có thể quay lại tiếp tục.'}</AppText>
        <PrimaryButton title={exitMode === 'finish' ? 'Kết thúc' : 'Thoát'} onPress={() => {
          const action = exitMode; setExitMode(null); recorder.cancel(); speech.stop();
          if (action === 'finish') void vm.finish(); else vm.home();
        }} />
        <OutlineButton title="Ở lại" onPress={() => setExitMode(null)} />
      </AppCard></View>
    </AppModal>
    <AppModal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}><View style={styles.backdrop}><AppCard style={styles.panel}>
      <AppText weight="bold">Nguồn: Gemini</AppText><AppText size={14}>Nhận xét AI là gợi ý, có thể nhầm. Không chấm phát âm hoặc tạo điểm số.</AppText>
      <AppText size={14}>Bản ghi được gửi đến Gemini. ELA chỉ lưu hội thoại và nhận xét. Giọng đọc dùng thiết bị; iPhone cần bật chuông để nghe.</AppText>
      <PrimaryButton title="Đóng" onPress={() => setShowInfo(false)} />
    </AppCard></View></AppModal>
  </ConversationPage>;
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.screen },
  page: { flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', backgroundColor: colors.screen },
  content: { flexGrow: 1, padding: spacing.screen, gap: spacing.xl }, header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 72, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  grow: { flex: 1, minWidth: 0 }, icon: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  freeTalk: { backgroundColor: colors.primarySurface, borderRadius: radii['2xl'], padding: spacing.xl, gap: spacing.xl },
  modeTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  robotFrame: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.xs, transform: [{ rotate: '3deg' }] },
  scenario: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: 1, borderColor: colors.border },
  scenarioCopy: { flex: 1, minWidth: 0, gap: spacing.sm },
  modeAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, borderTopWidth: 1, borderColor: colors.primaryLight, paddingTop: spacing.lg, minHeight: 48 },
  roleplay: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.accentSurface },
  unavailable: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.lg, backgroundColor: colors.surfaceSecondary, borderRadius: radii.md },
  panel: { padding: spacing.xl, gap: spacing.lg },
  bubble: { padding: spacing.lg, borderRadius: radii.lg, borderTopLeftRadius: radii.xs, backgroundColor: colors.surface, alignSelf: 'flex-start', maxWidth: '94%', gap: spacing.sm },
  userBubble: { backgroundColor: colors.primarySurface, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.xs, alignSelf: 'flex-end' }, messages: { gap: spacing.lg },
  messageRow: { gap: spacing.xs }, feedbackLink: { alignSelf: 'flex-end', minHeight: 48, justifyContent: 'center' },
  typing: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderRadius: radii.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, minWidth: 76, minHeight: 64 },
  unsent: { alignSelf: 'flex-end' },
  composer: { flexShrink: 0, paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm, backgroundColor: colors.screen, borderTopWidth: 1, borderColor: colors.border }, inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: { flex: 1, minWidth: 0, minHeight: 52, maxHeight: 160, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md,
    backgroundColor: colors.surface, color: colors.ink, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  inputFocused: { borderColor: colors.primary },
  webInput: { outlineWidth: 0 },
  chatError: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.md, backgroundColor: colors.errorSurface, borderRadius: radii.md },
  retryAction: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  send: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, smallMic: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  end: { minHeight: 48, justifyContent: 'center', alignItems: 'center' }, error: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.errorSurface }, disabled: { opacity: .45 },
  transcript: { padding: spacing.xl, minHeight: 65 }, voiceControls: { flex: 1, minHeight: 330, justifyContent: 'flex-end', alignItems: 'center', gap: spacing.xl, paddingBottom: spacing.md },
  mic: { width: 104, height: 104, borderRadius: 52, borderWidth: 3, borderColor: colors.primaryLight, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  recordingMic: { backgroundColor: colors.error, borderColor: colors.errorSurface },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, borderRadius: radii.button, minHeight: 54, width: '100%', padding: spacing.md, justifyContent: 'center' }, grammar: { gap: spacing.xs, borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm, borderBottomWidth: 1, borderColor: colors.border }, stat: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, chip: { backgroundColor: colors.lavender, padding: spacing.md, borderRadius: radii.md, gap: spacing.xs, maxWidth: '100%' },
  summaryActions: { flex: 1, justifyContent: 'flex-end', gap: spacing.md, paddingTop: spacing['2xl'] }, history: { paddingVertical: spacing.lg, borderBottomWidth: 1, borderColor: colors.border, gap: spacing.sm },
  backdrop: { flex: 1, padding: spacing.xl, backgroundColor: colors.overlay, justifyContent: 'center' },
});
