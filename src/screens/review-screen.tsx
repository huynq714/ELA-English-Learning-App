import { router, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppHeader, AppText, PrimaryButton, Screen } from '@/components/ui';
import { useSession } from '@/features/auth/view-model/session-context';
import type { SessionType } from '@/features/review/models';
import { reviewError, reviewRepository } from '@/features/review/repository';
import { useReviewSummary } from '@/features/review/use-review-summary';
import { colors, spacing, radii } from '@/theme/tokens';
import { Icon } from '@/components/icon';
import { LearningScene } from '@/components/learning-scene';
import { EmptyState } from '@/components/empty-state';


function ReviewProgress({ due }: { due: number }) {
  return <View style={styles.ring} accessible accessibilityLabel={`${due} từ cần ôn`}>
    <View style={styles.total}>
      <AppText variant="sectionLabel" color={colors.accentStrong}>Từ đến hạn</AppText>
      <AppText size={40} weight="bold" color={colors.primaryStrong}>{due}</AppText>
      <AppText variant="bodySmall" color={colors.muted}>{due > 0 ? 'Sẵn sàng cho một lượt ghi nhớ.' : 'Bạn chưa có từ đến hạn ôn.'}</AppText>
    </View>
    <LearningScene scene="review" width={112} height={104} />
  </View>;
}

export default function ReviewScreen() {
  const { authenticated } = useSession();
  const { summary, pendingSessionId, error, reload } = useReviewSummary();
  const starting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const resumeId = pendingSessionId ?? summary?.activeSessionId;
  const open = (id: string) => router.push(`/review-session?id=${encodeURIComponent(id)}` as Href);
  const start = async (type: SessionType) => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setStartError(null);
    try {
      const { session } = await authenticated(token => reviewRepository.start(type, token));
      if (session.sessionId) open(session.sessionId);
      else { setStartError('Hiện chưa có từ đủ điều kiện cho phiên này.'); reload(); }
    } catch (failure) {
      setStartError(reviewError(failure));
    } finally {
      starting.current = false;
      setBusy(false);
    }
  };
  const categories = summary ? [
    { label: 'Từ mới', count: summary.newCount, icon: 'layers' as const },
    { label: 'Đang học', count: summary.learningCount + summary.relearningCount, icon: 'book' as const },
    { label: 'Đã thuộc', count: summary.reviewCount, icon: 'check' as const },
  ] : [];
  return <Screen testID="screen-review" header={<AppHeader title="Ôn tập hôm nay"
    onBack={() => router.canGoBack() ? router.back() : router.replace('/home')} />} contentStyle={styles.content}>
    {!summary && !error && <ActivityIndicator accessibilityLabel="Đang tải dữ liệu ôn tập" color={colors.primary} />}
    {error && <View style={styles.notice}>
      <AppText accessibilityRole="alert" color={colors.error}>{error}</AppText>
      <PrimaryButton title="Thử lại" onPress={reload} />
    </View>}
    {summary && <>
      {summary.totalCards === 0 ? <EmptyState scene="review" title="Chưa có từ để ôn"
        description="Học từ bằng Flashcards để bắt đầu xây dựng bộ từ ôn tập."
        action={{ title: 'Khám phá từ vựng', onPress: () => router.navigate('/vocabulary') }} /> : <ReviewProgress due={summary.dueCount} />}
      <View style={styles.notice}>
        <AppText size={15} weight="semibold">{summary.currentStreak} ngày ôn liên tiếp</AppText>
        {resumeId ? <PrimaryButton title="Tiếp tục ôn tập" onPress={() => open(resumeId)} />
          : summary.dueCount > 0 ? <PrimaryButton title="Bắt đầu ôn tập" disabled={busy} onPress={() => void start('DUE')} />
          : summary.totalCards > 0 ? <PrimaryButton title="Ôn tập tự nguyện" disabled={busy} onPress={() => void start('CRAM')} />
          : null}
        {startError && <AppText accessibilityRole="alert" color={colors.error}>{startError}</AppText>}
      </View>
    </>}
    <View style={styles.categories}>
      {categories.map(category => <View key={category.label} style={styles.category}>
        <Icon name={category.icon} size={24} color={colors.primary} />
        <AppText size={18} weight="semibold" style={{ flex: 1 }}>{category.label}</AppText>
        <AppText size={18} color={colors.primary}>{category.count}</AppText>
      </View>)}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  notice: { width: '100%', gap: spacing.md },
  content: { paddingTop: spacing.lg, paddingHorizontal: spacing.screen, paddingBottom: spacing['2xl'], alignItems: 'center', gap: spacing.xl },
  ring: { width: '100%', padding: spacing.lg, borderRadius: radii['2xl'], backgroundColor: colors.primarySurface,
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  total: { flex: 1, minWidth: 0, gap: spacing.xs },
  categories: { width: '100%', paddingTop: spacing.md, gap: spacing.xs },
  category: { minHeight: 56, paddingHorizontal: spacing.md, paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.lg,
    borderBottomWidth: 1, borderBottomColor: colors.screenBorder },
});
