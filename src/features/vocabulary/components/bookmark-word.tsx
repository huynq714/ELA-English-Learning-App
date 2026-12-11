import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { colors, motion, spacing, radii } from '@/theme/tokens';
import { Icon } from '@/components/icon';
import { PressSurface } from '@/components/press-surface';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useSavedWordAction } from '../hooks/use-saved-word-action';
import { useVocabularyQuery } from '../hooks/use-vocabulary-query';
import { savedWordRepository } from '../repositories/saved-word-repository';

export function BookmarkWord({ wordId, tone = 'light' }: { wordId: string; tone?: 'light' | 'dark' }) {
  const load = useCallback((token: string) => savedWordRepository.status(token, wordId), [wordId]);
  const { data, error, isLoading, isRefreshing, refresh } = useVocabularyQuery(`bookmark:${wordId}`, load);
  const mutation = useSavedWordAction();
  useFocusEffect(refresh);
  const busy = isLoading || isRefreshing || !!mutation.pendingId;
  const label = error ? 'Tải lại trạng thái từ đã lưu' : data?.saved ? 'Bỏ lưu từ' : 'Lưu từ';
  const [opacity] = useState(() => new Animated.Value(1));
  const previous = useRef<boolean | undefined>(undefined);
  const reducedMotion = useReducedMotion();
  const saved = data?.saved;
  useEffect(() => {
    opacity.stopAnimation();
    opacity.setValue(1);
    if (!reducedMotion && previous.current !== undefined && saved !== undefined && previous.current !== saved) {
      opacity.setValue(0.45);
      Animated.timing(opacity, { toValue: 1, duration: motion.component, useNativeDriver: Platform.OS !== 'web' }).start();
    }
    previous.current = saved;
    return () => opacity.stopAnimation();
  }, [saved, reducedMotion, opacity]);

  async function toggle() {
    if (error) {
      refresh();
      return;
    }
    if (!data) return;
    await mutation.change(wordId, !data.saved);
    refresh();
  }

  return <View style={styles.container}>
    <PressSurface accessibilityLabel={label} accessibilityRole="button" disabled={busy}
      accessibilityState={{ busy, selected: data?.saved ?? false }} testID="flashcard-bookmark"
      contentStyle={[styles.bookmark, tone === 'dark' && styles.dark, tone === 'light' && data?.saved && styles.selected]} onPress={() => void toggle()}>
      {busy ? <ActivityIndicator color={tone === 'dark' ? colors.onDeep : colors.primary} />
        : <Animated.View style={{ opacity }}><Icon name="bookmark" size={24} color={tone === 'dark' ? colors.onDeep : colors.primary} filled={data?.saved ?? false} /></Animated.View>}
    </PressSurface>
    {(mutation.error || error) && <AppText size={14} accessibilityRole="alert"
      style={styles.error} color={tone === 'dark' ? colors.errorSurface : colors.errorText}>
      {mutation.error ?? 'Chưa tải được trạng thái lưu từ.'}
    </AppText>}
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs, alignItems: 'flex-end' },
  error: { maxWidth: 144 },
  bookmark: { width: 48, height: 48, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  dark: { borderWidth: 1, borderColor: colors.deepBorder, borderRadius: radii.full },
  selected: { backgroundColor: colors.primarySurface },
});
