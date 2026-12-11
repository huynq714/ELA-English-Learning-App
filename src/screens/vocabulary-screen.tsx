import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BottomNavigation } from '@/components/bottom-navigation';
import { AppHeader, AppText, AppTextInput, Screen, SectionHeading, SegmentedControl } from '@/components/ui';
import { Icon } from '@/components/icon';
import { collectionMotif } from '@/components/learning-motifs';
import { LearningScene } from '@/components/learning-scene';
import { PressSurface } from '@/components/press-surface';
import { EmptyState } from '@/components/empty-state';
import { VocabularySources } from '@/features/vocabulary/components/vocabulary-sources';
import type { Deck } from '@/features/vocabulary/models/deck';
import { catalogueAttributions } from '@/features/vocabulary/models/word-provenance';
import { useDecksViewModel } from '@/features/vocabulary/hooks/use-decks-view-model';
import { featuredCollectionId } from '@/features/vocabulary/presentation/collection-layout';
import { colors, layout, motion, spacing, radii } from '@/theme/tokens';

function DeckCard({ deck, width, featured }: { deck: Deck; width: number; featured: boolean }) {
  const detail = [deck.level ? `Trình độ ${deck.level}` : null, deck.description]
    .filter(Boolean).join(' · ') || 'Bộ từ vựng';
  const motif = collectionMotif(deck.topicKey);
  const scene = motif;
  const mint = scene === 'education' || scene === 'city' || scene === 'work';
  return <PressSurface accessibilityRole="button" accessibilityLabel={`${deck.title}, ${detail}`}
    duration={motion.referencePress} style={{ width }}
    onPress={() => router.push(`/flashcard?deckId=${encodeURIComponent(deck.id)}&deckTitle=${encodeURIComponent(deck.title)}`)}
    contentStyle={[styles.deck, featured && styles.featuredDeck]}>
    {!featured && <View style={[styles.cover, { backgroundColor: mint ? colors.accentSurface : colors.primarySurface }]}>
      <LearningScene scene={scene} width={Math.max(0, width - spacing.lg)} height={112} />
    </View>}
    <View style={[styles.deckText, featured && styles.featuredText]}>
      <AppText variant="sectionLabel" color={colors.primary}>{deck.level ? `Trình độ ${deck.level}` : 'Bộ từ vựng'}</AppText>
      <AppText variant={featured ? 'collectionTitle' : 'title'}>{deck.title}</AppText>
      {(deck.description || deck.topic !== deck.title) && <AppText variant="caption" color={colors.muted}>{deck.description || deck.topic}</AppText>}
      <Icon name="arrowUpRight" size={20} color={colors.primary} />
    </View>
    {featured && <View style={[styles.featuredCover, { backgroundColor: mint ? colors.accentSurface : colors.primarySurface }]}>
      <LearningScene scene={scene} width={Math.min(128, width * 0.36)} height={124} />
    </View>}
  </PressSurface>;
}

export default function VocabularyScreen() {
  const { width, fontScale } = useWindowDimensions();
  const available = Math.min(width, layout.maxWidth) - spacing.screen * 2;
  const singleColumn = available / fontScale < 300;
  const {
    decks, topics, isLoading, isRefreshing, error, refresh, hasCatalogue, needsProfileLevel,
    search, setSearch, tab, setTab, selectedTopic, setTopicKey,
  } = useDecksViewModel();
  const featuredId = featuredCollectionId(decks);
  return <Screen testID="screen-vocabulary" header={<AppHeader title="Từ vựng" trailing={<View style={styles.headerActions}>
    <Pressable accessibilityRole="button" accessibilityLabel="Làm mới danh sách bộ từ"
      accessibilityState={{ disabled: isLoading || isRefreshing }} disabled={isLoading || isRefreshing}
      onPress={() => void refresh()} style={styles.refresh}>
      <Icon name="refresh" size={20} color={colors.primary} />
    </Pressable>
    <VocabularySources entries={catalogueAttributions} />
  </View>} />}
    footer={<BottomNavigation active="vocabulary" />} contentStyle={styles.content}>
    <AppText variant="bodySmall" color={colors.muted}>Khám phá tiếng Anh theo chủ đề.</AppText>
    <AppTextInput accessibilityLabel="Tìm theo tên bộ từ hoặc chủ đề" placeholder="Tìm bộ từ hoặc chủ đề…"
      value={search} onChangeText={setSearch} autoCapitalize="none"
      icon={<Icon name="search" size={24} color={search ? colors.primary : colors.textSupporting} />} style={styles.search}
      trailing={search ? <Pressable accessibilityRole="button" accessibilityLabel="Xóa từ khóa tìm kiếm"
        onPress={() => setSearch('')} style={styles.clearSearch}><Icon name="close" size={20} color={colors.primary} /></Pressable> : undefined} />
    <Pressable accessibilityRole="button" accessibilityLabel="Bộ từ vựng của tôi"
      onPress={() => router.push('/my-vocabulary')} style={styles.saved}>
      <View style={styles.savedIcon}><Icon name="bookmark" size={24} color={colors.primary} /></View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <AppText size={16} weight="semibold">Bộ từ vựng của tôi</AppText>
      </View>
      <Icon name="arrowUpRight" size={20} color={colors.primaryStrong} />
    </Pressable>
    <SegmentedControl labels={['Tất cả', 'Chủ đề']} selected={tab} onPress={setTab} />
    {tab === 1 && topics.length > 0 && <View style={styles.topics}>
      {[{ key: null, label: 'Tất cả chủ đề' }, ...topics].map(topic => {
        const selected = selectedTopic === topic.key;
        return <Pressable key={topic.key ?? 'all'} accessibilityRole="button"
          accessibilityState={{ selected }} accessibilityLabel={`Chủ đề ${topic.label}`}
          onPress={() => setTopicKey(topic.key)} style={[styles.topic, selected && styles.topicSelected]}>
          <AppText size={14} weight={selected ? 'semibold' : 'regular'}
            color={selected ? colors.primary : colors.muted}>{topic.label}</AppText>
        </Pressable>;
      })}
    </View>}
    {isLoading && decks.length === 0 && <AppText color={colors.muted}>Đang tải bộ từ…</AppText>}
    {needsProfileLevel && <View style={styles.state}>
      <AppText weight="semibold">Chọn trình độ tiếng Anh</AppText>
      <AppText color={colors.muted}>Hoàn thiện hồ sơ để xem các bộ từ phù hợp.</AppText>
      <Pressable accessibilityRole="button" style={styles.textAction} onPress={() => router.push('/profile')}>
        <AppText weight="semibold" color={colors.primary}>Mở hồ sơ</AppText>
      </Pressable>
    </View>}
    {error && !needsProfileLevel && <View style={styles.state} accessibilityRole="alert">
      <AppText weight="semibold">Không tải được danh sách bộ từ</AppText>
      <AppText color={colors.muted}>{error}</AppText>
      <Pressable accessibilityRole="button" style={styles.textAction} onPress={() => void refresh()}>
        <AppText weight="semibold" color={colors.primary}>Thử lại</AppText>
      </Pressable>
    </View>}
    {!isLoading && !isRefreshing && !error && decks.length === 0 && <EmptyState scene="library"
      title={hasCatalogue ? 'Không tìm thấy bộ từ' : 'Chưa có bộ từ cho trình độ này'}
      description={hasCatalogue ? 'Thử đổi từ khóa hoặc chủ đề.' : 'Bạn có thể xem trình độ trong hồ sơ.'}
      action={hasCatalogue && (search || selectedTopic) ? { title: 'Xóa bộ lọc', onPress: () => { setSearch(''); setTopicKey(null); } } : undefined} />}
    {decks.length > 0 && <View style={styles.list}>
      <View style={styles.collectionHeading}><SectionHeading title="Khám phá bộ từ" /><AppText variant="caption" color={colors.muted}>{decks.length} bộ từ</AppText></View>
      <View style={styles.collections}>
        {decks.map(deck => {
          const featured = !singleColumn && (deck.id === featuredId || decks.length === 1);
          return <DeckCard key={deck.id} deck={deck} featured={featured}
            width={singleColumn || featured ? available : (available - spacing.md) / 2} />;
        })}
      </View>
    </View>}
  </Screen>;
}

const styles = StyleSheet.create({
  collectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap', paddingTop: spacing.sm },
  textAction: { minHeight: 48, justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  refresh: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  saved: { minHeight: 64, paddingVertical: spacing.sm, flexDirection: 'row', gap: spacing.md,
    alignItems: 'center', borderBottomWidth: 1, borderColor: colors.border },
  savedIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySurface, borderRadius: radii.md },
  content: { paddingTop: spacing.sm, paddingHorizontal: spacing.screen, paddingBottom: spacing['2xl'], gap: spacing.lg },
  search: { minHeight: 52, gap: spacing.md, borderRadius: radii.input, backgroundColor: colors.surface, borderColor: colors.border },
  clearSearch: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  topic: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderWidth: 1,
    borderColor: colors.controlBorder, borderRadius: radii.sm, backgroundColor: colors.surface },
  topicSelected: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
  list: { gap: spacing.md },
  collections: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, alignItems: 'flex-start' },
  state: { gap: spacing.md, paddingVertical: spacing.lg },
  deck: { borderRadius: radii.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  featuredDeck: { flexDirection: 'row', alignItems: 'stretch', padding: spacing.lg, gap: spacing.md },
  cover: { paddingTop: spacing.sm, alignItems: 'center' },
  featuredCover: { borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  deckText: { flex: 1, minWidth: 0, padding: spacing.md, gap: spacing.sm },
  featuredText: { padding: 0 },
});
