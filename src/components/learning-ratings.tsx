import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { PressSurface } from './press-surface';

import { Icon, type IconName } from './icon';
import { AppText } from './ui';
import { colors, layout, motion, radii, spacing } from '@/theme/tokens';

export type LearningRating = 'Again' | 'Hard' | 'Good' | 'Easy';
const options: { label: LearningRating; icon: IconName; color: string; background: string }[] = [
  { label: 'Again', icon: 'repeat', color: colors.errorText, background: colors.errorSurface },
  { label: 'Hard', icon: 'clock', color: colors.warning, background: colors.warningSurface },
  { label: 'Good', icon: 'check', color: colors.success, background: colors.successSurface },
  { label: 'Easy', icon: 'calendar', color: colors.primary, background: colors.primarySurface },
];

export function LearningRatings({ disabled, onRate, testIDPrefix, appearance = 'bento' }: {
  disabled: boolean; onRate: (rating: LearningRating) => void; testIDPrefix?: string; appearance?: 'standard' | 'bento';
}) {
  const { width, fontScale } = useWindowDimensions();
  const twoColumns = (Math.min(width, layout.maxWidth) - spacing.screen * 2) / fontScale < 270;
  return <View style={styles.rail}>
    {options.map(({ label, icon, color, background }) => <PressSurface key={label} accessibilityRole="button"
      accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={() => onRate(label)}
      testID={testIDPrefix ? `${testIDPrefix}-${label.toUpperCase()}` : undefined}
      duration={appearance === 'bento' ? motion.referencePress : motion.press}
      style={[styles.slot, twoColumns && styles.twoColumns]}
      contentStyle={[styles.rating, appearance === 'bento' && styles.bentoRating,
        { borderTopColor: disabled ? colors.border : color }, disabled && styles.disabled]}
      pressedStyle={{ backgroundColor: background }}>
      <Icon name={icon} size={22} color={disabled ? colors.muted : color} />
      <AppText variant="label" style={styles.label} color={disabled ? colors.muted : color}>{label}</AppText>
    </PressSurface>)}
  </View>;
}

const styles = StyleSheet.create({
  rail: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, width: '100%' },
  slot: { flex: 1, minWidth: 0 },
  rating: { minHeight: 80, paddingVertical: spacing.md, gap: spacing.sm,
    alignItems: 'center', justifyContent: 'center', borderTopWidth: 3, borderRadius: radii.sm, backgroundColor: colors.surface },
  twoColumns: { flexBasis: '46%' },
  label: { textAlign: 'center', flexShrink: 1 },
  disabled: { backgroundColor: colors.surfaceSecondary },
  bentoRating: { minHeight: 72, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, borderTopWidth: 3 },
});
