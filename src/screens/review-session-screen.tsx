import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppHeader, AppText, PrimaryButton, Screen } from '@/components/ui';
import { type Rating } from '@/features/review/models';
import { LearningRatings } from '@/components/learning-ratings';
import { LearningScene } from '@/components/learning-scene';
import { useReviewSession } from '@/features/review/use-review-session';
import { StudyFlashcard } from '@/features/vocabulary/components/study-flashcard';
import { useFlashcardAudio } from '@/features/vocabulary/hooks/use-flashcard-audio';
import type { Word } from '@/features/vocabulary/models/word';
import { colors, spacing, radii } from '@/theme/tokens';


function ReviewCard({ word, disabled, onRate }: { word: Word; disabled: boolean; onRate: (rating: Rating) => void }) {
  const audio = useFlashcardAudio(word.id);
  const [revealed, setRevealed] = useState(false);
  return <>
    <StudyFlashcard word={word} audio={audio} onReveal={setRevealed} />
    <View style={styles.ratings}>
      <AppText variant="caption" color={colors.muted}>{revealed ? 'Bạn nhớ từ này ở mức nào?' : 'Lật thẻ để đánh giá mức độ ghi nhớ'}</AppText>
      <LearningRatings disabled={disabled || !revealed} testIDPrefix="review-rating"
        onRate={label => onRate(label.toUpperCase() as Rating)} />
    </View>
  </>;
}

export default function ReviewSessionScreen({ sessionId }: { sessionId: string }) {
  const { data, pending, loading, error, reload, rate, retryRating } = useReviewSession(sessionId);
  const session = data?.session;
  const word = data?.words.find(item => item.id === session?.nextWordId);
  const nextItem = session?.items.find(item => item.wordId === session.nextWordId);
  const back = () => router.canGoBack() ? router.back() : router.replace('/review');
  const waitingAt = session?.nextDueAt ? new Date(session.nextDueAt).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }) : null;
  const progress = session?.targetCount ? session.completedCount / session.targetCount : 0;

  return <Screen testID="screen-review-session" contentStyle={styles.content}
    header={<AppHeader title={session?.type === 'CRAM' ? 'Ôn tập tự nguyện' : 'Phiên ôn tập'}
      onBack={back} backLabel="Về Ôn tập hôm nay" />}>
    {loading && <ActivityIndicator color={colors.primary} accessibilityLabel="Đang đồng bộ phiên ôn" />}
    {error && <AppText accessibilityRole="alert" color={colors.error}>{error}</AppText>}
    {pending && <PrimaryButton title="Gửi lại đánh giá" testID="review-retry-rating" disabled={loading} onPress={retryRating} />}
    {!pending && error && <PrimaryButton title="Tải lại phiên ôn" disabled={loading} onPress={reload} />}
    {session && !session.empty && <>
      <View style={styles.progress}>
        <AppText weight="semibold">{session.completedCount}/{session.targetCount} từ hoàn thành</AppText>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: session.targetCount, now: session.completedCount }}
          style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
      {session.status === 'COMPLETED' && <View style={styles.summary} testID="review-complete">
        <LearningScene scene="review" width={144} height={112} />
        <AppText size={24} weight="bold" accessibilityRole="header">Đã hoàn thành phiên ôn</AppText>
        <AppText color={colors.muted}>Bạn đã ôn xong {session.completedCount} từ.</AppText>
        {!pending && <PrimaryButton title="Về Ôn tập hôm nay" onPress={back} />}
      </View>}
      {session.status === 'ABANDONED' && <PrimaryButton title="Về Ôn tập hôm nay" onPress={back} />}
      {session.status === 'IN_PROGRESS' && (session.waiting
        ? <View style={styles.summary} testID="review-waiting">
          <AppText size={20} weight="bold">Đang chờ lượt ôn tiếp theo</AppText>
          {waitingAt && <AppText color={colors.muted}>Có thể tiếp tục lúc {waitingAt}.</AppText>}
          {!error && <PrimaryButton title="Kiểm tra lại" disabled={loading} onPress={reload} />}
        </View>
        : word ? <ReviewCard key={`${word.id}:${nextItem?.dueAt}`} word={word} disabled={loading || !!pending} onRate={rate} />
        : <AppText accessibilityRole="alert" color={colors.error}>Chưa tải được nội dung thẻ.</AppText>)}
    </>}
    {session?.empty && <AppText color={colors.muted}>Phiên này không có từ để ôn.</AppText>}
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.xl },
  back: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  backIcon: { transform: [{ rotate: '180deg' }] },
  progress: { gap: spacing.sm },
  track: { height: 4, borderRadius: radii.xs, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.primary },
  summary: { gap: spacing.md, paddingVertical: spacing.lg },
  ratings: { gap: spacing.md, paddingBottom: spacing.md },
  rating: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderWidth: 1,
    borderRadius: radii.sm, backgroundColor: colors.surface },
  dimmed: { backgroundColor: colors.disabledSurface, borderColor: colors.border },
});
