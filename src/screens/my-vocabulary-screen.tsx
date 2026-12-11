import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BottomNavigation } from '@/components/bottom-navigation';
import { AppHeader, AppText, AppTextInput, Badge, PrimaryButton, Screen, SegmentedControl } from '@/components/ui';
import { Icon } from '@/components/icon';
import { collectionMotif } from '@/components/learning-graphic';
import { LearningScene } from '@/components/learning-scene';
import { PressSurface } from '@/components/press-surface';
import { EmptyState } from '@/components/empty-state';
import { useMyVocabulary } from '@/features/vocabulary/hooks/use-my-vocabulary';
import { colors, spacing } from '@/theme/tokens';

export default function MyVocabularyScreen() {
  const model = useMyVocabulary();
  const busy = model.isLoading || model.isRefreshing || model.isSearching;
  const visibleGroups = model.groups.filter(group => !model.level || group.level === model.level);

  return <Screen testID="screen-my-vocabulary" contentStyle={styles.content}
    header={<AppHeader title="Bộ từ vựng của tôi" backLabel="Quay lại Từ vựng" onBack={() => router.dismissTo('/vocabulary')} />}
    footer={<BottomNavigation active="vocabulary" />}>
    <View style={styles.summary}>
      <View style={styles.summaryText}>
        <AppText variant="sectionLabel" color={colors.primary}>Bộ sưu tập cá nhân</AppText>
        <AppText variant="heading2">Tất cả từ đã lưu</AppText>
        <AppText size={12} color={colors.muted}>Từ được đánh dấu trong Flashcards</AppText>
      </View>
      <AppText variant="display" color={colors.primary}>{model.totalSaved ?? '—'}</AppText>
    </View>
    <AppTextInput value={model.search} onChangeText={model.setSearch} maxLength={200} autoCapitalize="none"
      accessibilityLabel="Tìm trong bộ từ của tôi" placeholder="Tìm trong bộ từ của tôi"
      icon={<Icon name="search" size={24} />} />
    <SegmentedControl labels={['Tất cả', 'A1', 'A2']} selected={['', 'A1', 'A2'].indexOf(model.level)}
      onPress={index => model.setLevel((['', 'A1', 'A2'] as const)[index])} />
    {busy && <ActivityIndicator color={colors.primary} />}
    {model.error && <View style={styles.state}>
      <AppText accessibilityRole="alert" color={colors.error}>Chưa tải được bộ từ đã lưu.</AppText>
      <PrimaryButton title="Thử lại" onPress={model.refresh} />
    </View>}
    {!busy && !model.error && visibleGroups.length === 0 && <EmptyState scene="library" title="Chưa có từ đã lưu"
      description={model.level ? `Không có từ đã lưu ở trình độ ${model.level}.` : 'Đánh dấu từ trong Flashcards để thêm vào đây.'}
      action={model.level ? { title: 'Xem tất cả trình độ', onPress: () => model.setLevel('') } : { title: 'Khám phá từ vựng', onPress: () => router.dismissTo('/vocabulary') }} />}
    {!model.error && visibleGroups.map(group => <PressSurface key={group.groupId}
      accessibilityRole="button" accessibilityLabel={`${group.title}, ${group.wordCount} từ`}
      onPress={() => router.push({ pathname: '/my-vocabulary/[groupId]', params: { groupId: group.groupId } })}
      contentStyle={styles.group}>
      <LearningScene scene={collectionMotif(group.topic)} width={88} height={80} />
      <View style={styles.groupText}>
        <AppText variant="title">{group.title}</AppText>
        <AppText variant="bodySmall" color={colors.muted}>{group.wordCount} từ</AppText>
      </View>
      <Badge tone="neutral">{group.level}</Badge>
      <Icon name="chevronRight" size={18} />
    </PressSurface>)}
    {!model.error && (model.totalSaved ?? 0) > 0 && <PrimaryButton
      title={model.level ? `Học tất cả từ ${model.level}` : 'Học tất cả từ đã lưu'} disabled={busy}
      onPress={() => router.push({ pathname: '/saved-flashcards', params: { level: model.level || undefined } })} />}
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: spacing.lg },
  summary: { paddingVertical: spacing.lg, borderBottomWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  summaryText: { gap: spacing.sm, flex: 1, minWidth: 0 },
  group: { minHeight: 112, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  groupText: { flex: 1, minWidth: 0, gap: spacing.xs },
  empty: { paddingVertical: spacing['2xl'], gap: spacing.md },
  state: { gap: spacing.md },
});
