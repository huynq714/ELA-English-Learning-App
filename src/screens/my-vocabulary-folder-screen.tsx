import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomNavigation } from '@/components/bottom-navigation';
import { AppHeader, AppText, AppTextInput, PrimaryButton } from '@/components/ui';
import { Icon } from '@/components/icon';
import { LearningScene } from '@/components/learning-scene';
import { EmptyState } from '@/components/empty-state';
import { useSavedFolderDetail } from '@/features/vocabulary/hooks/use-saved-folder-detail';
import { verifiedVietnamese, type Word } from '@/features/vocabulary/models/word';
import { colors, layout, spacing } from '@/theme/tokens';

export default function MyVocabularyFolderScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = Array.isArray(params.groupId) ? params.groupId[0] : params.groupId;
  const model = useSavedFolderDetail(groupId ?? '');
  const hasWords = (model.group?.wordCount ?? 0) > 0;
  const busy = model.isLoading || model.isRefreshing || model.isSearching || !!model.pendingId;
  const folderDescription = model.group?.description?.trim()
    || (model.group?.topic ? `Chủ đề: ${model.group.topic}` : '');

  const back = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/my-vocabulary');
  }, []);

  const openWord = (word: Word) => {
    if (!groupId) return;
    router.push({ pathname: '/saved-flashcards', params: { groupId, wordId: word.id } });
  };

  const listHeader = <View style={styles.listHeader}>
    <View style={styles.folderInfo}>
      <LearningScene scene="library" width={88} height={72} />
      <View style={styles.folderText}>
        <AppText variant="heading2">
          {model.group?.title ?? (model.groupError ? 'Không tìm thấy thư mục' : 'Đang tải thư mục…')}
        </AppText>
        <AppText size={12} color={colors.muted}>{model.group ? `${model.group.wordCount} từ đã lưu` : ' '}</AppText>
      </View>
    </View>
    {!!folderDescription && <AppText size={12} color={colors.muted} style={styles.description}>
      {folderDescription}
    </AppText>}
    <AppTextInput value={model.search} onChangeText={model.setSearch} maxLength={200} autoCapitalize="none"
      accessibilityLabel="Tìm từ trong thư mục" placeholder="Tìm từ trong thư mục"
      icon={<Icon name="search" size={24} />} />
    <AppText variant="sectionLabel" color={colors.muted} style={styles.sectionTitle}>Từ vựng đã lưu</AppText>
  </View>;

  const empty = model.error
    ? <View style={styles.listState}>
      <AppText accessibilityRole="alert" color={colors.error}>
        {model.groupError ? 'Không tải được thông tin thư mục.' : 'Không tải được từ đã lưu trong thư mục.'}
      </AppText>
      <PrimaryButton title="Thử lại" onPress={model.refresh} />
    </View>
    : busy
      ? <View style={styles.loading}><ActivityIndicator color={colors.primary} /><AppText color={colors.muted}>Đang tải từ đã lưu…</AppText></View>
      : <EmptyState scene="library" title={model.search.trim() ? 'Không tìm thấy từ phù hợp' : 'Thư mục chưa có từ đã lưu'}
        description={model.search.trim() ? 'Thử một từ khóa khác trong bộ sưu tập này.' : 'Đánh dấu từ trong Flashcards để thêm vào bộ sưu tập.'}
        action={model.search.trim() ? { title: 'Xóa từ khóa', onPress: () => model.setSearch('') } : undefined} />;

  return <SafeAreaView testID="screen-my-vocabulary-folder" style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AppHeader title="Chi tiết bộ từ" backLabel="Quay lại Bộ từ vựng của tôi" onBack={back} />
      <FlatList
        data={model.words}
        keyExtractor={word => word.id}
        renderItem={({ item }) => <Pressable accessibilityRole="button"
          accessibilityLabel={`${item.headword}, ${verifiedVietnamese(item) ?? item.meaningVi}`}
          onPress={() => openWord(item)} style={({ pressed }) => [styles.wordCard, pressed && styles.pressed]}>
          <View style={styles.wordText}>
            <AppText variant="collectionTitle">{item.headword}</AppText>
            <AppText variant="bodySmall" color={colors.muted}>
              {verifiedVietnamese(item) ?? item.meaningVi}
            </AppText>
          </View>
          <Icon name="chevronRight" size={20} />
        </Pressable>}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={model.isRefreshing && !model.isLoading}
          onRefresh={model.refresh} tintColor={colors.primary} />}
      />
      <View style={styles.action}>
        <PrimaryButton title="Ôn tập bộ từ" disabled={!groupId || !hasWords || busy}
          onPress={() => groupId && router.push({ pathname: '/saved-flashcards', params: { groupId } })} />
        {model.actionError && <AppText accessibilityRole="alert" size={12} color={colors.error}>
          {model.actionError}
        </AppText>}
        {model.group && !hasWords && <AppText size={12} color={colors.muted} style={styles.emptyReview}>
          Thư mục chưa có từ để ôn tập.
        </AppText>}
      </View>
      <BottomNavigation active="vocabulary" />
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.screen },
  screen: { flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  listContent: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: spacing.sm, flexGrow: 1 },
  listHeader: { gap: spacing.lg, paddingBottom: spacing.md },
  folderInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  folderText: { flex: 1, minWidth: 0, gap: spacing.xs },
  description: { lineHeight: 18 },
  sectionTitle: { marginTop: spacing.xs },
  wordCard: { minHeight: 80, paddingHorizontal: spacing.xs, paddingVertical: spacing.lg,
    borderBottomWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wordText: { flex: 1, minWidth: 0, gap: spacing.xs },
  pressed: { opacity: 0.72 },
  listState: { paddingVertical: spacing.xl },
  loading: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.md },
  action: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm, backgroundColor: colors.screen },
  emptyReview: { textAlign: 'center' },
});
