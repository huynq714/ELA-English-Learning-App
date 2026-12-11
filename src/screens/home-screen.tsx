import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BottomNavigation } from '@/components/bottom-navigation';
import { AppText, Asset, FeedbackMessage, Screen } from '@/components/ui';
import { Icon } from '@/components/icon';
import { LearningScene } from '@/components/learning-scene';
import { PressSurface } from '@/components/press-surface';
import { useSession } from '@/features/auth/view-model/session-context';
import { homeGreeting } from '@/features/home/greeting';
import { useReviewSummary } from '@/features/review/use-review-summary';
import { figmaAssets } from '@/theme/figma-assets';
import { colors, layout, motion, radii, spacing } from '@/theme/tokens';

function Metric({ id, value, label, last, horizontal, secondary, onPress }: {
  id: string; value: number | string; label: string; last?: boolean; horizontal: boolean; secondary?: boolean; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label + ': ' + value} onPress={onPress}
    style={({ pressed }) => [styles.metric, horizontal && styles.metricHorizontal,
      last && styles.lastMetric, pressed && styles.pressed]}>
    <AppText testID={'home-metric-' + id + '-value'} variant={value === 0 || secondary ? 'title' : 'metricValue'}
      color={value === 0 || secondary ? colors.textSupporting : colors.ink}>{value}</AppText>
    <AppText testID={'home-metric-' + id + '-label'} variant="caption" color={colors.muted}>{label}</AppText>
  </Pressable>;
}

export default function HomeScreen() {
  const [greeting, setGreeting] = useState(() => homeGreeting());
  useEffect(() => {
    const timer = setInterval(() => setGreeting(homeGreeting()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const { width, fontScale } = useWindowDimensions();
  const available = Math.min(width, layout.maxWidth) - spacing.screen * 2;
  const compact = available / fontScale < 300;
  const horizontalMetrics = compact && available / fontScale >= 240;
  const featureWidth = compact ? available : (available - spacing.md) * 1.65 / 2.65;
  const libraryWidth = compact ? available : (available - spacing.md) * 1.65 / 2.65;
  const { state } = useSession();
  const { summary, pendingSessionId, error } = useReviewSummary();
  if (state.status !== 'signed-in') return null;
  const continuing = !!(pendingSessionId || summary?.activeSessionId);
  const hasReview = continuing || (summary?.dueCount ?? 0) > 0;
  const vocabularyFeatured = !!summary && !hasReview;
  const openLearning = () => router.push(hasReview || !summary ? '/review' : '/vocabulary');
  const action = hasReview ? continuing ? 'Tiếp tục ôn tập' : 'Ôn tập SRS' : summary ? 'Khám phá từ vựng' : 'Mở ôn tập';
  const featureTitle = continuing ? 'Phiên ôn\nđang chờ.' : summary
    ? hasReview ? `${summary.dueCount} từ` : 'Khám phá\ntừ vựng.'
    : error ? 'Chưa tải\ntiến độ.' : 'Đang tải\ntiến độ…';

  return <Screen testID="screen-home" footer={<BottomNavigation active="home" />} contentStyle={styles.content}>
    <View style={styles.header}>
      <View style={styles.grow}>
        <AppText variant="supporting" color={colors.muted}>{greeting.text},</AppText>
        <AppText variant="heading3" accessibilityRole="header">{state.user.displayName}</AppText>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Mở hồ sơ" onPress={() => router.navigate('/profile')}
        style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}>
        <Icon name="user" color={colors.primary} />
      </Pressable>
    </View>

    <View style={styles.dailyHeading}>
      <AppText variant="heading2">Hôm nay</AppText>
      <View style={styles.streak}><Icon name="flame" size={16} color={colors.muted} />
        <AppText variant="caption" color={colors.muted}>{summary?.currentStreak ?? '–'} ngày liên tiếp</AppText>
      </View>
    </View>
    <View style={[styles.topBento, compact && styles.stacked]}>
      <View style={[styles.feature, { width: featureWidth }, compact && styles.compactSlot]} testID="home-feature">
        <AppText variant="sectionLabel" color={colors.primaryStrong}>{hasReview || !summary ? 'Ôn tập SRS' : 'Học từ vựng'}</AppText>
        <AppText accessibilityRole="header" variant={hasReview && !continuing ? 'featureValue' : 'heading1'} style={styles.featureTitle}>{featureTitle}</AppText>
        <AppText variant="supporting" color={colors.muted}>
          {continuing ? 'Phiên ôn SRS chưa hoàn tất.' : summary
            ? hasReview ? 'Đến hạn ôn hôm nay' : 'Chưa có từ đến hạn ôn.'
            : error ? 'Kiểm tra kết nối rồi thử lại.' : 'Chưa có dữ liệu tiến độ.'}
        </AppText>
        <View style={styles.featureArt}>
          <LearningScene scene={hasReview || !summary ? 'review' : 'words'} width={Math.max(0, featureWidth - spacing.lg * 2)} height={104} />
        </View>
        <PressSurface accessibilityRole="button" accessibilityLabel={action} onPress={openLearning}
          duration={motion.referencePress} contentStyle={styles.featureAction} pressedStyle={styles.softPressed}>
          <AppText variant="body" weight="semibold" style={styles.actionText} color={colors.primaryStrong}>{action}</AppText>
          <Icon name="arrowRight" size={20} color={colors.primaryStrong} />
        </PressSurface>
      </View>
      <View style={[styles.metrics, compact && styles.compactSlot, horizontalMetrics && styles.metricsRow]}>
        <Metric id="learned" value={summary?.learnedCount ?? '–'} label="Đã học qua" horizontal={horizontalMetrics}
          onPress={() => router.navigate('/vocabulary')} />
        <Metric id="due" value={summary?.dueCount ?? '–'} label="Đến hạn ôn" horizontal={horizontalMetrics} secondary={hasReview && !continuing}
          onPress={() => router.push('/review')} />
        <Metric id="cram" value={summary?.cramCount ?? '–'} label="Ôn thêm" horizontal={horizontalMetrics} last
          onPress={() => router.push('/review')} />
      </View>
    </View>
    {error && <View style={styles.error}><FeedbackMessage>{error}</FeedbackMessage></View>}

    <View style={[styles.modules, compact && styles.stacked]}>
      <PressSurface accessibilityRole="button" accessibilityLabel="IPA" onPress={() => router.navigate('/ipa')}
        duration={motion.referencePress} style={[styles.ipaSlot, compact && styles.compactSlot]}
        contentStyle={[styles.ipaModule, vocabularyFeatured && styles.ipaWide]}>
        <AppText variant="ipaLarge" color={colors.primaryStrong} style={styles.ipaSymbol}>/æ/</AppText>
        <View style={styles.moduleCopy}><AppText variant="title">IPA</AppText>
          <AppText variant="supporting" color={colors.muted}>Nghe &amp; phát âm</AppText></View>
        <Icon name="arrowUpRight" size={20} color={colors.primaryStrong} />
      </PressSurface>
      {!vocabularyFeatured && <PressSurface accessibilityRole="button" accessibilityLabel="Từ vựng" onPress={() => router.navigate('/vocabulary')}
        duration={motion.referencePress} style={[styles.librarySlot, compact && styles.compactSlot]} contentStyle={styles.vocabulary}>
        <View style={styles.moduleCopy}><AppText variant="title">Từ vựng</AppText>
          <AppText variant="supporting" color={colors.accentStrong}>Khám phá theo chủ đề</AppText></View>
        <View style={styles.libraryArt}><Icon name="arrowUpRight" size={20} color={colors.primaryStrong} />
          <LearningScene scene="library" width={Math.max(0, Math.min(148, libraryWidth - spacing.lg * 2 - 24))} height={90} />
        </View>
      </PressSurface>}
    </View>
    <PressSurface accessibilityRole="button" accessibilityLabel="Hội thoại cùng AI" onPress={() => router.navigate('/ai')}
      duration={motion.referencePress} contentStyle={styles.conversation}>
      <View style={styles.conversationArt}><Asset source={figmaAssets.ai.aiAssistantIllustration} width={56} height={48} /></View>
      <View style={styles.grow}><AppText variant="bodyLarge" weight="semibold">Hội thoại cùng AI</AppText>
        <AppText variant="supporting" color={colors.muted}>Xem tình huống &amp; lịch sử</AppText></View>
      <Icon name="arrowRight" size={20} color={colors.ink} />
    </PressSurface>
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, paddingTop: spacing.xl, paddingBottom: spacing.lg },
  grow: { flex: 1, minWidth: 0, gap: spacing.xs },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  avatar: { width: 48, height: 48, marginTop: spacing.xs, borderRadius: radii.full, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dailyHeading: { marginTop: spacing.xl, marginBottom: spacing.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  topBento: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.md },
  stacked: { flexDirection: 'column' },
  compactSlot: { flex: 0, width: '100%' },
  feature: { flexShrink: 0, minWidth: 0, borderRadius: radii['2xl'], backgroundColor: colors.primarySurface, padding: spacing.lg },
  featureTitle: { marginVertical: spacing.xs },
  featureArt: { alignItems: 'center', justifyContent: 'center', marginVertical: spacing.xs },
  featureAction: { backgroundColor: colors.surface, minHeight: 48, borderRadius: radii.button, paddingVertical: spacing.md, paddingHorizontal: spacing.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  actionText: { flex: 1, minWidth: 0 },
  metrics: { flex: 1, minWidth: 0, justifyContent: 'space-between', paddingLeft: spacing.xs },
  metricsRow: { flexDirection: 'row', paddingLeft: 0 },
  metric: { flex: 1, minWidth: 0, minHeight: 72, paddingVertical: spacing.md, justifyContent: 'center', gap: spacing.xs, borderBottomWidth: 1, borderColor: colors.border },
  metricHorizontal: { borderBottomWidth: 0, borderRightWidth: 1, paddingHorizontal: spacing.sm },
  lastMetric: { borderBottomWidth: 0, borderRightWidth: 0 },
  modules: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  ipaSlot: { flex: 1, minWidth: 0 },
  librarySlot: { flex: 1.65, minWidth: 0 },
  ipaModule: { flex: 1, minHeight: 180, padding: spacing.md, borderRadius: radii.xl, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, justifyContent: 'space-between', gap: spacing.sm },
  ipaSymbol: { fontSize: 44, lineHeight: 56 },
  ipaWide: { minHeight: 112, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg },
  moduleCopy: { gap: spacing.xs, minWidth: 0 },
  vocabulary: { flex: 1, minHeight: 180, padding: spacing.lg, borderRadius: radii.xl, backgroundColor: colors.accentSurface, justifyContent: 'space-between', gap: spacing.sm },
  libraryArt: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: spacing.xs },
  conversation: { minHeight: 84, marginTop: spacing.sm, paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    borderBottomWidth: 1, borderColor: colors.border },
  conversationArt: { width: 56, height: 56, borderRadius: radii.lg, backgroundColor: colors.primarySurface, alignItems: 'center', justifyContent: 'center' },
  error: { marginTop: spacing.md },
  pressed: { opacity: 0.78 },
  softPressed: { backgroundColor: colors.surfaceSecondary },
});
