import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

import { AppText } from '@/components/ui';
import { Icon } from '@/components/icon';
import { colors, elevation, motion, spacing, radii } from '@/theme/tokens';
import type { useFlashcardAudio } from '../hooks/use-flashcard-audio';
import { verifiedVietnamese, type Word } from '../models/word';
import { dictionaryRecording } from '../models/word-provenance';

export function StudyFlashcard({ word, audio, bookmark, onReveal, appearance = 'bento' }: {
  word: Word; audio: ReturnType<typeof useFlashcardAudio>; bookmark?: ReactNode; onReveal?: (revealed: boolean) => void;
  appearance?: 'standard' | 'bento';
}) {
  const [revealed, setRevealed] = useState(false);
  const [turning, setTurning] = useState(false);
  const turnInProgress = useRef(false);
  const [angle] = useState(() => new Animated.Value(0));
  const reduceMotion = useReducedMotion();
  const { height, fontScale } = useWindowDimensions();
  const meaningVi = verifiedVietnamese(word);
  const meaning = meaningVi ?? word.definitionEn ?? 'Thẻ này chưa có định nghĩa.';
  const example = word.exampleEn;
  const recording = dictionaryRecording(word);
  const wordPlaying = audio.playback?.phase === 'playing' && audio.playback.target === 'word';
  const examplePlaying = audio.playback?.phase === 'playing' && audio.playback.target === 'example';

  useEffect(() => () => angle.stopAnimation(), [angle]);

  const flip = () => {
    if (turnInProgress.current) return;
    if (reduceMotion) {
      setRevealed(!revealed);
      onReveal?.(!revealed);
      return;
    }

    const animateTo = (toValue: number) => Animated.timing(angle, {
      toValue, duration: motion.feedback / 2, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web',
    });
    turnInProgress.current = true;
    setTurning(true);
    animateTo(90).start(({ finished }) => {
      if (!finished) return;
      setRevealed(!revealed);
      angle.setValue(-90);
      animateTo(0).start(({ finished: arrived }) => {
        if (!arrived) return;
        turnInProgress.current = false;
        setTurning(false);
        onReveal?.(!revealed);
      });
    });
  };

  return <View style={[styles.layout, appearance === 'bento' && styles.bentoLayout, !example && styles.withoutExample]} testID="flashcard-content">
    <CardStack enabled={appearance === 'bento'}>
    <Animated.View style={[
      styles.surface,
      revealed && styles.backSurface,
      appearance === 'bento' && styles.bentoSurface,
      { transform: [{ perspective: 1000 }, { rotateY: angle.interpolate({
        inputRange: [-90, 90], outputRange: ['-90deg', '90deg'],
      }) }] },
    ]} testID="flashcard-surface">
      <View style={styles.cardToolbar}>
        <AppText variant="sectionLabel" color={colors.primary}>{revealed ? 'Hiểu nghĩa' : 'Flashcard'}</AppText>
        <View style={styles.toolbarActions}>{bookmark}
          <AudioButton label={wordPlaying ? 'Dừng phát âm từ' : 'Nghe phát âm từ'} detail={recording ? recording.accent ?? 'Từ điển' : 'Giọng máy'}
            playing={wordPlaying}
            loading={audio.playback?.phase === 'loading' && audio.playback.target === 'word'}
            onPress={() => wordPlaying ? audio.stopPlayback() : void audio.play('word', recording ?? { text: word.headword })} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: revealed, disabled: turning }}
        accessibilityLabel={revealed ? `${word.headword}. ${meaning}` : word.headword}
        accessibilityHint={revealed ? 'Chạm để xem mặt trước' : 'Chạm để xem nghĩa'}
        disabled={turning} onPress={flip} style={[styles.face, appearance === 'bento' && styles.bentoFace,
          appearance === 'bento' && { minHeight: height / fontScale < 700 ? 208 : 232 }]} testID="flashcard-flip">
        {revealed ? <>
          <AppText variant="caption" color={colors.muted}>
            {meaningVi ? 'Nghĩa tiếng Việt' : 'Định nghĩa'}
          </AppText>
          <AppText size={meaning.length > 45 ? 24 : 30} weight="semibold" color={colors.ink} style={styles.center} testID="flashcard-meaning">
            {meaning}
          </AppText>
        </> : <>
          <AppText variant={word.headword.length > 16 ? 'flashcardWordLong' : 'flashcardWord'} color={colors.ink} style={styles.center} testID="flashcard-headword">{word.headword}</AppText>
          {word.ipa && <AppText size={28} color={colors.primaryStrong} style={[styles.center, { fontFamily: undefined }]}>{word.ipa}</AppText>}
        </>}
        <View style={styles.hint}><Icon name="repeat" size={16} color={colors.muted} /><AppText variant="caption" color={colors.muted}>
          {revealed ? 'Chạm để xem mặt trước' : 'Chạm để lật thẻ'}
        </AppText></View>
      </Pressable>
    </Animated.View>
    </CardStack>
    {example && <View style={[styles.example, appearance === 'bento' && styles.bentoExample]}>
      <AppText variant="sectionLabel" color={colors.muted}>Trong ngữ cảnh</AppText>
      <View style={styles.exampleRow}>
        <AppText variant="studyExample" style={styles.exampleText}>{example}</AppText>
        <AudioButton label={examplePlaying ? 'Dừng câu ví dụ' : 'Nghe câu ví dụ'} detail="Giọng máy" playing={examplePlaying}
          loading={audio.playback?.phase === 'loading' && audio.playback.target === 'example'}
          onPress={() => examplePlaying ? audio.stopPlayback() : void audio.play('example', { text: example })} />
      </View>
      {revealed && word.exampleVi && <AppText color={colors.textSupporting}>{word.exampleVi}</AppText>}
    </View>}
    {audio.playback?.phase === 'error' && <AppText accessibilityRole="alert" color={colors.textSupporting}>
      {audio.playback.target === 'word' && recording
        ? 'Chưa phát được bản ghi từ điển. Kiểm tra mạng rồi thử lại.'
        : 'Chưa phát được âm thanh. Hãy thử lại.'}
    </AppText>}
  </View>;
}

function CardStack({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  if (!enabled) return <>{children}</>;
  return <View style={styles.stack}>
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.backPage} />
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.middlePage} />
    {children}
  </View>;
}

function AudioButton({ label, detail, loading, playing, onPress }: {
  label: string; detail: string; loading: boolean; playing: boolean; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={detail}
    accessibilityState={{ busy: loading, selected: playing }} onPress={onPress}
    style={({ pressed }) => [styles.audio, playing && styles.audioPlaying, pressed && styles.pressed]}>
    {loading ? <ActivityIndicator color={colors.primary} /> : <Icon name={playing ? 'stop' : 'volume'} size={24}
      color={playing ? colors.onPrimary : colors.primary} />}
  </Pressable>;
}

const styles = StyleSheet.create({
  layout: { flex: 1, gap: spacing['2xl'], paddingVertical: spacing.md },
  bentoLayout: { gap: spacing.xl },
  stack: { paddingHorizontal: spacing.xs, paddingVertical: spacing.sm },
  backPage: { position: 'absolute', top: spacing.sm, bottom: spacing.xs, left: spacing.md, right: spacing.sm,
    borderRadius: radii['2xl'], borderWidth: 1, borderColor: colors.accentSurface, backgroundColor: colors.accentSurface, transform: [{ rotate: '1.25deg' }] },
  middlePage: { position: 'absolute', top: spacing.xs, bottom: spacing.sm, left: spacing.sm, right: spacing.md,
    borderRadius: radii['2xl'], borderWidth: 1, borderColor: colors.primarySurface, backgroundColor: colors.primarySurface, transform: [{ rotate: '-0.75deg' }] },
  bentoSurface: { ...elevation.study, flexGrow: 0, backgroundColor: colors.surface, borderColor: colors.border },
  bentoFace: { flexGrow: 0, minHeight: 248, paddingHorizontal: spacing.lg },
  bentoExample: { padding: spacing.md, borderLeftWidth: 2, borderColor: colors.accentStrong, gap: spacing.md },
  withoutExample: { justifyContent: 'flex-start' },
  surface: {
    ...elevation.raised,
    flexGrow: 1, borderRadius: radii['2xl'], backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primarySurface,
    backfaceVisibility: 'hidden',
  },
  backSurface: { backgroundColor: colors.primarySurface },
  cardToolbar: { paddingTop: spacing.md, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  toolbarActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  face: { flexGrow: 1, minHeight: 208, paddingTop: spacing.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing['2xl'],
    gap: spacing.md, justifyContent: 'center', alignItems: 'center' },
  center: { textAlign: 'center', maxWidth: '100%' },
  hint: { marginTop: spacing.xl, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  audio: { width: 48, height: 48, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySurface },
  audioPlaying: { backgroundColor: colors.primary },
  pressed: { opacity: 0.72 },
  example: { gap: spacing.md, paddingHorizontal: spacing.xs },
  exampleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  exampleText: { flex: 1 },
});
