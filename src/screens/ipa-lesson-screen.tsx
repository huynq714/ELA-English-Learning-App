import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useEffect, useState } from 'react';

import { AppCard, AppHeader, AppText, PrimaryButton, Screen, AppModal } from '@/components/ui';
import { findIpaSound, ipaSounds, type IpaExample, type IpaSound } from '@/features/ipa/catalogue';
import { demoAudio, demoExamples } from '@/features/ipa/demo-audio';
import { referenceWordMatches } from '@/features/ipa/reference-display';
import { shipSheepLesson } from '@/features/ipa/learning-content';
import { contrastDemoEnabled, supportsContrast, validRawComparison, validWordObservation, wordObservationTip } from '@/features/ipa/contrast-demo-policy';
import { contrastDemoRepository, type ContrastResult } from '@/features/ipa/contrast-demo-repository';
import { chivoxRepository } from '@/features/ipa/chivox-repository';
import { CHIVOX_DEMO_PASS_THRESHOLD, chivoxEnabled, supportsChivox, validChivoxResult, type ChivoxResult } from '@/features/ipa/chivox-policy';
import { ipaErrorDiagnostic, ipaErrorMessage } from '@/features/ipa/request-policy';
import { recordingStore } from '@/features/ipa/recording-store';
import { useIpaPlayback } from '@/features/ipa/use-ipa-playback';
import { useIpaRecording } from '@/features/ipa/use-ipa-recording';
import { ipaReferenceRepository, type IpaReferenceResult } from '@/features/ipa/ipa-reference-repository';
import { useSession } from '@/features/auth/view-model/session-context';
import { colors, elevation, spacing, radii } from '@/theme/tokens';
import { Icon } from '@/components/icon';
import { PressSurface } from '@/components/press-surface';
import { PhoneticFolio } from '@/components/phonetic-folio';

function Back({ title, onInfo, backTo }: { title: string; onInfo?: () => void; backTo?: Href }) {
  return <AppHeader title={title} onBack={() => {
      if (backTo) router.dismissTo(backTo);
      else if (router.canGoBack()) router.back();
      else router.replace('/ipa');
    }} trailing={onInfo && <Pressable accessibilityRole="button" accessibilityLabel="Thông tin nguồn IPA"
      accessibilityHint="Mở nguồn học liệu, engine chấm điểm và mã lỗi nếu có"
      testID="ipa-info-button" style={styles.info} onPress={onInfo}>
      <Icon name="info" color={colors.primary} />
    </Pressable>} />;
}

function useLesson() {
  const params = useLocalSearchParams<{ sound?: string; word?: string }>();
  const original = findIpaSound(params.sound);
  const sound = original ? { ...original, examples: demoExamples[original.id] ?? original.examples } : undefined;
  const example = params.word === undefined ? sound?.examples[0] : sound?.examples.find(item => item.word === params.word);
  return { sound, example };
}

type AudioController = ReturnType<typeof useIpaPlayback>;

function SampleAudio({ word, audio, label }: { word: string; audio: AudioController; label?: string }) {
  const recording = demoAudio[word];
  const loading = audio.playback?.key === word && audio.playback.phase === 'loading';
  const playing = audio.playback?.key === word && audio.playback.phase === 'playing';
  return <View style={styles.audioGroup}>
    <PressSurface accessibilityRole="button" accessibilityLabel={playing || loading ? `Dừng phát âm ${word}` : label ?? `Nghe phát âm ${word}`}
      disabled={!recording} accessibilityState={{ disabled: !recording, busy: loading, selected: playing }}
      contentStyle={[styles.audioButton, (playing || loading) && styles.audioActive, !recording && styles.disabled]}
      onPress={() => {
        if (playing || loading) audio.stop();
        else if (recording) void audio.play(word, recording.source);
      }}>
      {loading ? <ActivityIndicator color={colors.primary} />
        : <Icon name={playing ? 'stop' : 'volume'} color={colors.primary} />}
    </PressSurface>
    {audio.playback?.key === word && audio.playback.phase === 'error'
      && <AppText accessibilityRole="alert" size={12} color={colors.error}>
        Không phát được audio. Hãy thử lại.
      </AppText>}
  </View>;
}

function MissingLesson() {
  return <Screen testID="ipa-lesson-not-found" header={<Back title="IPA" />} contentStyle={styles.content}>
    <AppText>Không tìm thấy bài luyện.</AppText>
    <PrimaryButton title="Quay về IPA" onPress={() => router.replace('/ipa')} />
  </Screen>;
}

function Word({ example, sound, audio, showAudio = true }: { example: IpaExample; sound: IpaSound; audio: AudioController; showAudio?: boolean }) {
  return <View style={styles.wordHero}>
    <View style={styles.wordMeta}>
      <AppText variant="sectionLabel" color={colors.primary}>Từ đang luyện</AppText>
      <AppText variant="bodySmall" style={styles.ipa} color={colors.primaryStrong}>Âm /{sound.symbol}/</AppText>
    </View>
    <View style={styles.wordHeadline}><View style={styles.exampleText}>
      <AppText size={example.word.length > 12 ? 36 : 48} weight="bold">{example.word}</AppText>
      <AppText size={24} style={styles.ipa} color={colors.muted}>/{example.ipa}/</AppText>
    </View>{showAudio && <SampleAudio word={example.word} audio={audio} />}</View>
  </View>;
}

function ShipSheepPractice({ sound, audio }: { sound: IpaSound; audio: AudioController }) {
  if (sound.id !== 'kit' && sound.id !== 'fleece') return null;
  return <AppCard style={styles.panel}>
    <AppText weight="bold">Nghe và thử lại</AppText>
    {shipSheepLesson.words.map(word => <View key={word} style={styles.example}>
      <View style={styles.exampleText}><AppText>{word} /{word === 'ship' ? 'ʃɪp' : 'ʃiːp'}/</AppText></View>
      <SampleAudio word={word} audio={audio} />
    </View>)}
    <AppText>{sound.id === 'kit'
      ? '/ɪ/: thả lỏng môi, hạ lưỡi nhẹ so với /iː/ và đọc gọn.'
      : '/iː/: nâng phần trước lưỡi, môi hơi bè và giữ âm dài hơn /ɪ/.'}</AppText>
  </AppCard>;
}

export function IpaDetailScreen() {
  const { sound } = useLesson();
  const { width, fontScale } = useWindowDimensions();
  const audio = useIpaPlayback();
  const [showSources, setShowSources] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  if (!sound) return <MissingLesson />;
  const soundType = sound.kind === 'consonant' ? 'Phụ âm' : sound.kind === 'diphthong' ? 'Nguyên âm đôi' : 'Nguyên âm đơn';
  return <Screen testID="screen-ipa-detail" header={<Back title="Chi tiết âm" backTo="/ipa" onInfo={() => setShowSources(true)} />}
    contentStyle={styles.content}>
    <PhoneticFolio symbol={sound.symbol} kind={soundType} stacked={width / fontScale < 300} />
    <View style={styles.guidance}>
      <AppText variant="heading3">Cách phát âm</AppText>
      <AppText variant="bodyLarge">{sound.guidance}</AppText>
    </View>
    <AppText variant="heading3">Ví dụ</AppText>
    {sound.examples.map(example => <View key={example.word} style={styles.example}>
      <View style={styles.exampleText}>
        <AppText variant="collectionTitle">{example.word}</AppText>
        <AppText size={18} color={colors.muted} style={styles.ipa}>/{example.ipa}/</AppText>
      </View>
      <SampleAudio word={example.word} audio={audio} />
      <Pressable accessibilityRole="button" accessibilityLabel={'Luyện ' + example.word} style={styles.link} onPress={() =>
        router.push({ pathname: '/ipa-practice', params: { sound: sound.id, word: example.word } })}>
        <AppText color={colors.primary}>Luyện</AppText>
      </Pressable>
    </View>)}
    <AppModal visible={showSources} transparent animationType="fade" onRequestClose={() => setShowSources(false)}>
      <View style={styles.modalBackdrop}>
        <AppCard style={styles.modalCard}>
          <ScrollView contentContainerStyle={styles.credits}>
            <AppText size={18} weight="bold">Nguồn học liệu</AppText>
            {chivoxEnabled(__DEV__, process.env.EXPO_PUBLIC_IPA_SCORING_PROVIDER) &&
              <AppText size={12}>Chấm phát âm: Chivox · Tiếng Anh Anh.</AppText>}
            <AppText size={12}>Bảng âm: British Council Sounds Right. Hướng dẫn tiếng Việt do ứng dụng biên soạn.</AppText>
            <AppText size={12} color={colors.muted}>Audio minh họa qua từ, chờ nghe duyệt.</AppText>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showCredits }}
              style={styles.link} onPress={() => setShowCredits(value => !value)}>
              <AppText size={14} color={colors.primary}>{showCredits ? 'Ẩn nguồn audio' : 'Nguồn audio và giấy phép'}</AppText>
            </Pressable>
            {showCredits && <View style={styles.credits}>
            {sound.examples.filter(item => demoAudio[item.word]).map(item => {
              const source = demoAudio[item.word];
              return <View key={item.word} style={styles.credits}>
                <AppText weight="semibold">Audio: {item.word}</AppText>
                <AppText size={12}>{source.author} · {source.license} · {source.accent} · {source.type}</AppText>
                <AppText size={12}>{source.modifications}</AppText>
                <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(source.credit).catch(() => {})}>
                  <AppText size={12} color={colors.primary}>{source.credit} ↗</AppText>
                </Pressable>
                <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(source.licenseUrl).catch(() => {})}>
                  <AppText size={12} color={colors.primary}>{source.licenseUrl} ↗</AppText>
                </Pressable>
              </View>;
            })}
            </View>}
          </ScrollView>
          <Pressable accessibilityRole="button" style={styles.link} onPress={() => setShowSources(false)}>
            <AppText weight="semibold" color={colors.primary}>Đóng</AppText>
          </Pressable>
        </AppCard>
      </View>
    </AppModal>
    <PrimaryButton title="Luyện phát âm" onPress={() =>
      router.push({ pathname: '/ipa-practice', params: { sound: sound.id, word: sound.examples[0].word } })} />
  </Screen>;
}

export function IpaPracticeScreen() {
  const { sound, example } = useLesson();
  const audio = useIpaPlayback();
  const recording = useIpaRecording(audio.stop);
  const { take, phase, error } = recording;
  const busy = phase === 'starting' || phase === 'stopping';
  if (!sound || !example) return <MissingLesson />;
  const chivox = chivoxEnabled(__DEV__, process.env.EXPO_PUBLIC_IPA_SCORING_PROVIDER);
  const experimental = chivox || contrastDemoEnabled(__DEV__, process.env.EXPO_PUBLIC_IPA_CONTRAST_DEMO);
  const supported = chivox ? supportsChivox(example.word, sound.id) : supportsContrast(example.word, sound.id);
  const openResult = () => {
    if (!take?.uri || take.issue) return;
    const recordingId = recordingStore.remember(take.uri);
    // A result replaces its recording screen; retries must not accumulate history.
    router.replace({ pathname: '/ipa-result', params: { sound: sound.id, word: example.word, recordingId } });
  };
  return <Screen testID="screen-ipa-practice" header={<Back title="Luyện phát âm" backTo={{ pathname: '/ipa-detail', params: { sound: sound.id } }} />}
    contentStyle={[styles.content, styles.practice]}>
    <Word example={example} sound={sound} audio={audio} showAudio={phase === 'idle'} />
    {experimental && !supported && <AppText size={14} color={colors.muted}>Từ này hỗ trợ nghe và ghi âm; chưa có phân tích.</AppText>}
    <View style={styles.recordingWell}>
      <AppText variant="heading3">Thu giọng của bạn</AppText>
      <PressSurface accessibilityRole="button" accessibilityLabel={phase === 'recording' ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
        disabled={busy} accessibilityState={{ disabled: busy, busy }}
        style={styles.micHalo} contentStyle={[styles.mic, phase === 'recording' && styles.recordingMic, busy && styles.disabled]} onPress={() =>
          void (phase === 'recording' ? recording.stop() : recording.record())}>
        {busy ? <ActivityIndicator color={colors.surface} />
          : <Icon name={phase === 'recording' ? 'stop' : 'mic'} size={32} color={colors.surface} />}
      </PressSurface>
      <AppText color={colors.muted}>{phase === 'recording' ? 'Đang ghi âm · nhấn để dừng'
        : busy ? 'Đang xử lý…' : take ? 'Nhấn để ghi lại' : 'Nhấn để ghi âm'}</AppText>
      {(error || take?.issue) && <AppText accessibilityRole="alert" color={colors.error}>{error || take?.issue}</AppText>}
      {audio.playback?.key === 'take' && audio.playback.phase === 'error'
        && <AppText accessibilityRole="alert" color={colors.error}>Không phát được bản ghi.</AppText>}
      {take?.uri && phase === 'idle' && <Pressable accessibilityRole="button" style={styles.link} onPress={() => {
        if (!take.uri) return;
        if (audio.playback?.key === 'take' && (audio.playback.phase === 'playing' || audio.playback.phase === 'loading')) audio.stop();
        else void audio.play('take', take.uri);
      }}>
        <AppText color={colors.primary}>{audio.playback?.key === 'take' && (audio.playback.phase === 'playing' || audio.playback.phase === 'loading')
          ? 'Dừng phát' : 'Nghe lại bản ghi'}</AppText>
      </Pressable>}
    </View>
    <View style={styles.guidance}><AppText variant="sectionLabel" color={colors.primary}>Cách phát âm</AppText>
      <AppText variant="bodySmall" color={colors.textSupporting}>{sound.guidance}</AppText></View>
    {take?.uri && !take.issue && phase === 'idle' && (!experimental || supported)
      && <PrimaryButton title="Gửi phân tích" onPress={() => { audio.stop(); openResult(); }} />}
  </Screen>;
}

export function IpaResultScreen() {
  if (chivoxEnabled(__DEV__, process.env.EXPO_PUBLIC_IPA_SCORING_PROVIDER)) return <IpaChivoxResultScreen />;
  return contrastDemoEnabled(__DEV__, process.env.EXPO_PUBLIC_IPA_CONTRAST_DEMO)
    ? <IpaContrastResultScreen /> : <IpaLegacyResultScreen />;
}

function IpaChivoxResultScreen() {
  const { sound, example } = useLesson();
  const { invalid, recordingId } = useLocalSearchParams<{ invalid?: string; recordingId?: string }>();
  const uri = recordingStore.get(recordingId);
  const audio = useIpaPlayback();
  const session = useSession();
  const [result, setResult] = useState<ChivoxResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const word = example?.word, soundId = sound?.id, authenticate = session.authenticated;
  const supported = Boolean(word && soundId && supportsChivox(word, soundId));
  useEffect(() => {
    if (!supported || !word || !soundId || !uri || invalid === '1') return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setResult(null); setError(null); setDiagnostic(null);
      return authenticate(token => chivoxRepository.assess(token, uri, word, soundId));
    }).then(value => { if (active && value) setResult(value); })
      .catch(error => { if (active) { setError(ipaErrorMessage(error)); setDiagnostic(ipaErrorDiagnostic(error)); } });
    return () => { active = false; };
  }, [supported, word, soundId, uri, invalid, authenticate, attempt]);
  if (!sound || !example) return <MissingLesson />;
  const loading = supported && Boolean(uri) && invalid !== '1' && !result && !error;
  const graded = Boolean(uri) && invalid !== '1' && result?.status === 'REFERENCE' && validChivoxResult(result, example.word);
  const pass = result?.demoVerdict === 'PASS';
  const flagged = result?.phones?.filter(phone => phone.issue === 'PROVIDER_FLAGGED') ?? [];
  return <Screen testID="screen-ipa-chivox-result" header={<Back title="Kết quả phát âm" backTo={{ pathname: '/ipa-detail', params: { sound: sound.id } }} onInfo={() => setShowInfo(true)} />}
    contentStyle={[styles.content, styles.practice]}>
    <Word example={example} sound={sound} audio={audio} />
    <AppCard style={styles.panel}>
      {graded && result ? <>
        <AppText size={32} weight="bold" color={colors.primary}>{String(result.score)}<AppText size={20} color={colors.muted}>/100</AppText></AppText>
        <AppText weight="bold" color={pass ? colors.success : colors.error}>{pass ? 'PASS · Đạt' : 'FAIL · Chưa đạt'}</AppText>
        {!pass && <AppText>Nghe mẫu và luyện lại theo gợi ý.</AppText>}
        {flagged.map((phone, index) => <AppText key={`${phone.expected}-${index}`}>
          {phone.suggestion || `Hệ thống gợi ý luyện thêm ${phone.notation === 'PROVIDER' ? `âm ${phone.expected} (ký hiệu nhà cung cấp)` : `âm /${phone.expected}/`} theo mẫu.`}
          {phone.notation !== 'PROVIDER' && !phone.suggestion
            ? ` ${ipaSounds.find(item => item.symbol === phone.expected)?.guidance ?? ''}` : ''}
        </AppText>)}
      </> : <>
        <AppText weight="bold">{loading ? 'Đang chấm điểm…' : 'Chưa chấm được'}</AppText>
        <AppText>{!supported ? 'Không tìm thấy từ luyện trong bài IPA này.' : !uri ? 'Bản ghi không còn sẵn. Hãy thu lại.'
          : error || result?.reason || (loading ? 'Vui lòng chờ trong giây lát.' : 'Hãy thu lại bản ghi rõ tiếng.')}</AppText>
      </>}
    </AppCard>
    {!loading && uri && <PrimaryButton
      title={audio.playback?.key === 'take' && ['playing', 'loading'].includes(audio.playback.phase)
        ? 'Dừng phát bản ghi' : 'Nghe bản ghi của tôi'}
      onPress={() => {
        if (audio.playback?.key === 'take' && ['playing', 'loading'].includes(audio.playback.phase)) audio.stop();
        else void audio.play('take', uri);
      }} />}
    {audio.playback?.key === 'take' && audio.playback.phase === 'error' && <AppText color={colors.error}>Không phát được bản ghi. Hãy thu lại.</AppText>}
    {!loading && <AppCard style={styles.panel}><AppText weight="bold">Cách phát âm /{sound.symbol}/</AppText>
      <AppText>{sound.guidance}</AppText>
      <AppText size={12} color={colors.muted}>Hướng dẫn luyện âm mục tiêu, không phải lỗi đã được xác nhận.</AppText>
    </AppCard>}
    {!loading && <ShipSheepPractice sound={sound} audio={audio} />}
    <AppModal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
      <View style={styles.modalBackdrop}><AppCard style={styles.modalCard}>
        <AppText weight="bold">Thông tin chấm điểm</AppText>
        {diagnostic && <AppText size={12}>Mã lỗi: {diagnostic}</AppText>}
        <AppText>Nguồn: Chivox · Tiếng Anh Anh.</AppText>
        <AppText size={14}>Điểm toàn từ: 0–100. Đạt từ {CHIVOX_DEMO_PASS_THRESHOLD} điểm.</AppText>
        <AppText size={12} color={colors.muted}>Bản thử nghiệm, chưa tính tiến độ học.</AppText>
        <PrimaryButton title="Đóng" onPress={() => setShowInfo(false)} />
      </AppCard></View>
    </AppModal>
    {error && <PrimaryButton title="Thử gửi lại" onPress={() => setAttempt(value => value + 1)} />}
    <PrimaryButton title="Thu âm lại" onPress={() => { audio.stop(); router.replace({ pathname: '/ipa-practice', params: { sound: sound.id, word: example.word } }); }} />
    <PrimaryButton title="Quay về IPA" onPress={() => { audio.stop(); router.dismissTo('/ipa'); }} />
  </Screen>;
}

function IpaContrastResultScreen() {
  const { sound, example } = useLesson();
  const { invalid, recordingId } = useLocalSearchParams<{ invalid?: string; recordingId?: string }>();
  const audioUri = recordingStore.get(recordingId);
  const audio = useIpaPlayback();
  const session = useSession();
  const [result, setResult] = useState<ContrastResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showSources, setShowSources] = useState(false);
  const word = example?.word, soundId = sound?.id, authenticate = session.authenticated;
  const supported = Boolean(word && soundId && supportsContrast(word, soundId));
  useEffect(() => {
    if (!supported || !word || !soundId || !audioUri || invalid === '1') return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setResult(null); setError(null);
      return authenticate(token => contrastDemoRepository.assess(token, audioUri, word, soundId));
    }).then(value => { if (active && value) setResult(value); })
      .catch(error => { if (active) setError(ipaErrorMessage(error)); });
    return () => { active = false; };
  }, [supported, word, soundId, audioUri, invalid, authenticate, attempt]);
  if (!sound || !example) return <MissingLesson />;
  const loading = supported && Boolean(audioUri) && invalid !== '1' && !result && !error;
  const reference = Boolean(audioUri) && invalid !== '1' && validRawComparison(result, example.word);
  const observation = Boolean(audioUri) && invalid !== '1' && validWordObservation(result, example.word);
  const shipSheep = (sound.id === 'kit' && example.word === 'ship') || (sound.id === 'fleece' && example.word === 'sheep');
  return <Screen testID="screen-ipa-contrast-result" header={<Back title="Phản hồi thử nghiệm" onInfo={() => setShowSources(true)} />} contentStyle={[styles.content, styles.practice]}>
    <Word example={example} sound={sound} audio={audio} />
    <AppCard style={styles.panel}>
      <AppText weight="bold">Nhận xét</AppText>
      <AppText>{!supported ? 'Từ này chưa hỗ trợ phân tích.' : !audioUri ? 'Bản ghi không còn sẵn. Hãy thu lại.' : loading ? 'Đang phân tích…'
        : observation && result ? `Máy nghe thành “${result.heardWord}” /${result.heardIPA}/.`
        : reference && result ? shipSheep
          ? 'Bộ nhận diện /ɪ–iː/ chưa đủ tin cậy. Đây không phải kết luận bạn đọc sai.'
          : result.preferredPhoneme && result.otherPhoneme
          ? `Mô hình nghiêng về âm /${result.preferredPhoneme}/ hơn âm /${result.otherPhoneme}/.`
          : 'Hai giả thuyết có điểm bằng nhau.'
          : error || result?.reason || 'Chưa đánh giá được bản ghi. Hãy thu lại.'}</AppText>
      {reference && <AppText size={12} color={colors.muted}>Phản hồi tham khảo, chưa dùng để xét đạt.</AppText>}
      {observation && result && <>
        <AppText>{wordObservationTip(result.heardWord!, example.word)}</AppText>
        <AppText size={12} color={colors.muted}>Dự đoán có thể nhầm; chưa đánh giá phát âm đúng/sai.</AppText>
      </>}
    </AppCard>
    {!loading && audioUri && invalid !== '1' && <Pressable accessibilityRole="button" style={styles.link}
      onPress={() => {
        if (audio.playback?.key === 'take' && (audio.playback.phase === 'playing' || audio.playback.phase === 'loading')) audio.stop();
        else void audio.play('take', audioUri);
      }}>
      <AppText color={colors.primary}>{audio.playback?.key === 'take' && (audio.playback.phase === 'playing' || audio.playback.phase === 'loading')
        ? 'Dừng phát bản ghi' : 'Nghe bản ghi của tôi'}</AppText>
    </Pressable>}
    {audio.playback?.key === 'take' && audio.playback.phase === 'error'
      && <AppText accessibilityRole="alert" color={colors.error}>Không phát được bản ghi. Hãy thu lại.</AppText>}
    {!loading && <ShipSheepPractice sound={sound} audio={audio} />}
    <AppModal visible={showSources} transparent animationType="fade" onRequestClose={() => setShowSources(false)}>
      <View style={styles.modalBackdrop}><AppCard style={styles.modalCard}>
        <ScrollView contentContainerStyle={styles.credits}>
          <AppText weight="bold">Nguồn phân tích thử nghiệm</AppText>
          {__DEV__ && <AppText size={12}>Backend: {process.env.EXPO_PUBLIC_API_BASE_URL || 'Chưa cấu hình'}</AppText>}
          <AppText size={14}>E2E-GOP · MIT · chạy CPU local, không phí dịch vụ. Model học điểm âm vị 0–2 từ SpeechOcean762. Chấm cùng bản ghi theo hai giả thuyết; không so giọng người học với audio mẫu.</AppText>
          <AppText size={14}>Riêng ship/sheep dùng nhánh nhận diện CTC từ audio, không đưa từ mong đợi vào mô hình. “Máy nghe thành” là dự đoán từ, không phải điểm hay kết luận lỗi âm vị. Gợi ý chỉ áp dụng nếu dự đoán đúng.</AppText>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762').catch(() => {})}>
            <AppText color={colors.primary}>Model, tác giả và giấy phép ↗</AppText>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://www.openslr.org/101/').catch(() => {})}>
            <AppText color={colors.primary}>SpeechOcean762 · CC BY 4.0 ↗</AppText>
          </Pressable>
          <AppText size={14}>Kiểm thử hiện có chưa chứng minh được điểm phát âm 0–100 cho từ đơn hoặc đủ 44 âm. Demo không xác minh độc lập từ được nói, không xét đạt/trượt, không lưu điểm hay tăng streak.</AppText>
        </ScrollView>
        <PrimaryButton title="Đóng" onPress={() => setShowSources(false)} />
      </AppCard></View>
    </AppModal>
    {error && <PrimaryButton title="Thử gửi lại" onPress={() => setAttempt(value => value + 1)} />}
    <PrimaryButton title="Thu âm lại" onPress={() => router.replace({ pathname: '/ipa-practice', params: { sound: sound.id, word: example.word } })} />
    <PrimaryButton title="Quay về IPA" onPress={() => router.dismissTo('/ipa')} />
  </Screen>;
}

function IpaLegacyResultScreen() {
  const { sound, example } = useLesson();
  const { invalid, recordingId } = useLocalSearchParams<{ invalid?: string; recordingId?: string }>();
  const audioUri = recordingStore.get(recordingId);
  const audio = useIpaPlayback();
  const session = useSession();
  const soundId = sound?.id;
  const targetWord = example?.word;
  const authenticate = session.authenticated;
  const [assessment, setAssessment] = useState<IpaReferenceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!soundId || !targetWord || invalid === '1' || !audioUri) return;
    let active = true;
    void authenticate(token => ipaReferenceRepository.assess(token, audioUri, targetWord))
      .then(result => { if (active) setAssessment(result); })
      .catch(error => { if (active) setError(ipaErrorMessage(error)); });
    return () => { active = false; };
  }, [soundId, targetWord, invalid, audioUri, authenticate]);
  if (!sound || !example) return <MissingLesson />;
  const unassessable = invalid === '1';
  const loading = Boolean(audioUri && !unassessable && !assessment && !error);
  // Sentence benchmark does not calibrate isolated-word scores. No numeric
  // pronunciation grade until minimal-pair validation supports that use case.
  const wordMatches = referenceWordMatches(assessment?.heardText, example.word);
  const hasReference = Boolean(audioUri) && !unassessable && assessment?.status === 'REFERENCE' && assessment.reliable === true && wordMatches;
  return <Screen testID="screen-ipa-result" header={<Back title="Kết quả phát âm" backTo={{ pathname: '/ipa-detail', params: { sound: sound.id } }} />}
    contentStyle={[styles.content, styles.practice]}>
    <Word example={example} sound={sound} audio={audio} />
    <View style={styles.center}>
      {hasReference ? <>
        <AppText size={24} weight="bold" color={colors.primary}>REFERENCE</AppText>
        <AppText color={colors.muted}>Phản hồi thử nghiệm; chưa có điểm phát âm được kiểm chứng</AppText>
      </> : <>
        <AppText size={32} weight="bold" color={colors.muted}>—</AppText>
        <AppText color={colors.muted}>{loading ? 'Đang phân tích bản ghi…' : `UNASSESSABLE · ${unassessable ? 'Bản ghi không hợp lệ' : assessment && !wordMatches ? 'Engine chưa xác nhận đúng từ mục tiêu. Hãy nghe mẫu và thu lại.' : assessment?.reasons?.join(', ') || error || 'Kết quả chưa đáng tin cậy'}`}</AppText>
      </>}
    </View>
    <AppCard style={styles.panel}>
      <AppText weight="bold">Nhận xét</AppText>
      <AppText>{hasReference
        ? `Engine nhận dạng: ${assessment.heardText || 'chưa xác định được từ'}. Phản hồi có thể sai, không ảnh hưởng tiến độ học.`
        : 'Bản ghi không được lưu hoặc tính là hoàn thành. Hãy kiểm tra âm thanh rồi thu lại.'}</AppText>
      {hasReference && assessment.differences?.errors?.flatMap(error => error.phones ?? []).length
        ? <AppText size={14} color={colors.muted}>Gợi ý đối chiếu âm vị từ engine, chưa xác nhận là lỗi phát âm: {assessment.differences.errors
          .flatMap(error => error.phones ?? []).map(phone => `${phone.expected ?? '?'} → ${phone.heard ?? '?'}`).join(' · ')}</AppText>
        : null}
    </AppCard>
    <PrimaryButton title="Luyện lại" onPress={() => {
      router.replace({ pathname: '/ipa-practice', params: { sound: sound.id, word: example.word } });
    }} />
    <Pressable accessibilityRole="button" style={[styles.link, styles.return]} onPress={() => router.dismissTo('/ipa')}>
      <AppText weight="semibold" color={colors.primary}>Quay về IPA</AppText>
    </Pressable>
  </Screen>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.xl },
  soundHero: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radii.xl, backgroundColor: colors.accentSurface },
  soundHeroStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  guidance: { gap: spacing.md },
  wordHero: { gap: spacing.lg, minHeight: 190, padding: spacing.xl, backgroundColor: colors.surface, borderRadius: radii['2xl'],
    borderBottomWidth: 3, borderColor: colors.accentSurface, ...elevation.study },
  wordMeta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  wordHeadline: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  practice: { flexGrow: 1, justifyContent: 'flex-start' },
  center: { alignItems: 'center', gap: spacing.md },
  info: { flexShrink: 0, width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  audioGroup: { alignItems: 'center' },
  credits: { gap: spacing.xs, paddingTop: spacing.sm },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl },
  modalCard: { width: '100%', maxWidth: 480, alignSelf: 'center', maxHeight: '85%', padding: spacing['2xl'], gap: spacing.lg },
  audioButton: { minWidth: 48, minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.primarySurface, backgroundColor: colors.primarySurface,
    alignItems: 'center', justifyContent: 'center' },
  audioActive: { backgroundColor: colors.primarySurface, borderColor: colors.primary },
  ipa: { fontFamily: undefined },
  panel: { padding: spacing.xl, gap: spacing.md },
  link: { minHeight: 48, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  example: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radii.lg,
    borderBottomWidth: 1, borderColor: colors.border },
  exampleText: { flex: 1, minWidth: 0, gap: spacing.xs },
  recordingWell: { backgroundColor: colors.primarySurface, borderRadius: radii['2xl'], padding: spacing.xl, alignItems: 'center', gap: spacing.md },
  micHalo: { padding: spacing.sm, borderRadius: radii.full, backgroundColor: colors.surface },
  mic: { backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.primary,
    height: 112, width: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
  recordingMic: { backgroundColor: colors.error, borderColor: colors.errorSurface },
  disabled: { opacity: 0.55 },
  return: { alignItems: 'center', backgroundColor: colors.lavender, borderRadius: radii.button },
});
