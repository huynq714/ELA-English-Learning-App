import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppHeader, AppText, PrimaryButton, ProgressBar, Screen } from '@/components/ui';
import { StudyFlashcard } from '@/features/vocabulary/components/study-flashcard';
import { BookmarkWord } from '@/features/vocabulary/components/bookmark-word';
import { FlashcardSources } from '@/features/vocabulary/components/flashcard-sources';
import { useDeckWordsViewModel } from '@/features/vocabulary/hooks/use-deck-words-view-model';
import { useFlashcardAudio } from '@/features/vocabulary/hooks/use-flashcard-audio';
import { useStudyProgress } from '@/features/vocabulary/hooks/use-study-progress';
import { verifiedVietnamese } from '@/features/vocabulary/models/word';
import { LearningRatings, type LearningRating } from '@/components/learning-ratings';
import { colors, spacing } from '@/theme/tokens';

type Rating = LearningRating;

export default function FlashcardScreen() {
  const params = useLocalSearchParams<{ deckId?: string; deckTitle?: string }>();
  const deckId = Array.isArray(params.deckId) ? params.deckId[0] : params.deckId;
  const deckTitle = Array.isArray(params.deckTitle) ? params.deckTitle[0] : params.deckTitle;
  const { words, isLoading, isRefreshing, error, refresh } = useDeckWordsViewModel(deckId);
  const learning = useStudyProgress(deckId);
  const [ratedIds, setRatedIds] = useState<Set<string>>(() => new Set());
  const [deferredIds, setDeferredIds] = useState<string[]>([]);
  const [cardTurn, setCardTurn] = useState(0);
  const [finished, setFinished] = useState(false);

  const requiredIds = new Set([
    ...(learning.progress?.unstudiedWordIds ?? []),
    ...(learning.progress?.remainingReviewWordIds ?? []),
  ]);
  const loading = isLoading || (learning.loading && !learning.progress);
  const unavailable = !!error || !!learning.loadError;
  const done = finished && requiredIds.size === 0 && !learning.loading;
  const remaining = words.filter(item => requiredIds.size ? requiredIds.has(item.id) : !ratedIds.has(item.id));
  const next = remaining.find(item => !deferredIds.includes(item.id))
    ?? deferredIds.map(id => remaining.find(item => item.id === id)).find(item => item !== undefined);
  const card = loading || unavailable || done ? undefined : next;
  const cardKey = card ? `${card.id}:${cardTurn}` : '';
  const audio = useFlashcardAudio(cardKey);

  const saveRating = async (wordId: string) => {
    const saved = await learning.study(wordId);
    if (!saved) return;
    setRatedIds(previous => new Set(previous).add(wordId));
    setDeferredIds(previous => previous.filter(id => id !== wordId));
    if (remaining.length === 1 && !saved.unstudiedWordIds.length && !saved.remainingReviewWordIds.length) {
      setFinished(true);
    }
  };

  const rate = (rating: Rating) => {
    if (!card || learning.pending || learning.unsavedWordId) return;
    audio.stopPlayback();
    if (rating === 'Again') {
      setDeferredIds(previous => [...previous.filter(id => id !== card.id), card.id]);
      setCardTurn(previous => previous + 1);
    } else {
      void saveRating(card.id);
    }
  };

  const backToVocabulary = () => router.dismissTo('/vocabulary');

  return <Screen testID="screen-flashcard" contentStyle={styles.content}
    header={<View style={styles.header}>
      <AppHeader title={deckTitle || 'Flashcards'} onBack={backToVocabulary} />
      {(card || done) && <View style={styles.progressBlock}>
        {card && <AppText size={12} weight="semibold" color={colors.muted}>
          {words.length - remaining.length + 1}/{words.length}
        </AppText>}
        <View style={styles.progress}>
          <ProgressBar value={done ? 1 : (words.length - remaining.length + 1) / words.length} />
        </View>
        {card && <FlashcardSources key={cardKey} word={card} />}
      </View>}
    </View>}
    footer={card && <View style={styles.ratings}>
      <AppText variant="caption" color={colors.muted} style={styles.ratingHint}>Bạn nhớ từ này ở mức nào?</AppText>
      <LearningRatings appearance="bento" disabled={learning.pending || !!learning.unsavedWordId} onRate={rate} />
    </View>}>
    {loading && <AppText color={colors.muted}>Đang tải bộ thẻ…</AppText>}
    {unavailable && <View style={styles.state}>
      <AppText accessibilityRole="alert" color={colors.error}>{learning.loadError || 'Chưa tải được bộ thẻ.'}</AppText>
      <PrimaryButton title={learning.notFound ? 'Về Từ vựng' : 'Thử lại'}
        onPress={learning.notFound ? backToVocabulary : () => {
          if (error) void refresh();
          if (learning.loadError) learning.retryLoad();
        }} />
    </View>}
    {!loading && !unavailable && words.length === 0 && <View style={styles.state}>
      <AppText weight="semibold">Bộ từ này chưa có thẻ</AppText>
      <PrimaryButton title={isRefreshing ? 'Đang tải lại…' : 'Tải lại'} disabled={isRefreshing} onPress={() => void refresh()} />
    </View>}
    {card && <View key={cardKey} style={styles.study}>
      <StudyFlashcard appearance="bento" word={card} audio={audio} bookmark={<BookmarkWord wordId={card.id} tone="light" />} />
    </View>}
    {learning.unsavedWordId && <View style={styles.state}>
      <AppText accessibilityRole="alert" color={colors.error}>Chưa lưu được lượt học.</AppText>
      <PrimaryButton title="Thử lưu lại" disabled={learning.pending}
        onPress={() => void saveRating(learning.unsavedWordId!)} />
    </View>}
    {done && !loading && !unavailable && <View style={styles.completed} testID="flashcards-completed">
      <AppText size={28} weight="bold">Đã học xong</AppText>
      {deckTitle && <AppText color={colors.textSupporting} style={styles.center}>{deckTitle}</AppText>}
      {deckId && words.filter(verifiedVietnamese).length >= 5 && <PrimaryButton title="Làm Quiz"
        testID="flashcard-start-quiz"
        onPress={() => router.push({ pathname: '/quiz', params: { deckId, deckTitle: deckTitle ?? '' } })} />}
      <Pressable accessibilityRole="button" onPress={backToVocabulary} style={styles.back}>
        <AppText color={colors.primary} weight="semibold">Về Từ vựng</AppText>
      </Pressable>
    </View>}
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, paddingVertical: spacing.md, gap: spacing.md },
  header: { gap: spacing.xs },
  progressBlock: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.screen },
  progress: { flex: 1, minHeight: 16, justifyContent: 'center' },
  study: { flexGrow: 1, justifyContent: 'flex-start' },
  state: { gap: spacing.md, paddingVertical: spacing.md },
  center: { textAlign: 'center' },
  ratings: { gap: spacing.sm, paddingHorizontal: spacing.screen, paddingVertical: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  ratingHint: { textAlign: 'center' },
  completed: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing['3xl'] },
  back: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
