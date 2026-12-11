import { StyleSheet, View } from 'react-native';

import { AppText, Asset } from './ui';
import type { LearningMotif } from './learning-motifs';
import { colors, radii } from '@/theme/tokens';

export { collectionMotif } from './learning-motifs';

const artwork: Record<Exclude<LearningMotif, 'sound'>, number> = {
  words: require('../../assets/graphics/study.svg'),
  education: require('../../assets/graphics/study.svg'),
  city: require('../../assets/graphics/city.svg'),
  work: require('../../assets/graphics/work.svg'),
  chat: require('../../assets/graphics/chat.svg'),
  compass: require('../../assets/graphics/location.svg'),
  clock: require('../../assets/graphics/time.svg'),
  review: require('../../assets/graphics/review.svg'),
};

/** Decorative ELA vectors; phonetic glyphs are reserved for the IPA module. */
export function LearningGraphic({ motif = 'words', size = 80, mint = false }: { motif?: LearningMotif; size?: number; mint?: boolean }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, flexShrink: 0 }}>
    {motif === 'sound' ? <View style={[styles.phonetic, { backgroundColor: mint ? colors.accentSurface : colors.primarySurface }]}>
      <AppText allowFontScaling={false} size={size * 0.4} weight="bold" color={colors.primaryStrong}
        style={styles.glyph}>/æ/</AppText>
    </View> : <Asset source={artwork[motif]} width={size} />}
  </View>;
}

const styles = StyleSheet.create({
  phonetic: { flex: 1, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontFamily: undefined },
});
