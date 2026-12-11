import { StyleSheet, View } from 'react-native';
import { AppText } from './ui';
import { colors, elevation, radii, spacing } from '@/theme/tokens';

/** Letterform composition uses catalogue symbols; it makes no anatomical claims. */
export function PhoneticFolio({ symbol, kind, stacked }: { symbol: string; kind: string; stacked: boolean }) {
  return <View style={[styles.folio, stacked && styles.stacked]}>
    <View style={[styles.symbolSlot, stacked && styles.full]}>
      <View pointerEvents="none" accessible={false} style={styles.backPage} />
      <View style={styles.symbolPage}>
        <AppText size={symbol.length > 1 ? 56 : 72} color={colors.primaryStrong} style={styles.glyph}>/{symbol}/</AppText>
      </View>
    </View>
    <View style={styles.copy}><AppText variant="sectionLabel" color={colors.primary}>Âm mục tiêu</AppText>
      <AppText variant="heading3">{kind}</AppText><View style={styles.rule} /></View>
  </View>;
}
const styles = StyleSheet.create({
  folio: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, backgroundColor: colors.surface,
    borderRadius: radii['2xl'], ...elevation.study },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  symbolSlot: { width: 132, minHeight: 144, flexShrink: 0 },
  full: { width: '100%' },
  backPage: { position: 'absolute', left: 4, right: 0, top: 6, bottom: 0, borderRadius: radii.lg,
    backgroundColor: colors.accentSurface, transform: [{ rotate: '-3deg' }] },
  symbolPage: { flex: 1, minHeight: 140, borderRadius: radii.lg, backgroundColor: colors.primarySurface, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontFamily: undefined, textAlign: 'center' },
  copy: { flex: 1, minWidth: 0, gap: spacing.sm },
  rule: { width: 40, height: 3, borderRadius: radii.xs, backgroundColor: colors.accent, marginTop: spacing.xs },
});
