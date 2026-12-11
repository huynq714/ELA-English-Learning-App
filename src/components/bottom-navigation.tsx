import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { colors, layout, motion, radii, spacing } from '@/theme/tokens';
import { Icon, type IconName } from './icon';
import { AppText } from './ui';
import { PressSurface } from './press-surface';

type Tab = 'home' | 'vocabulary' | 'ipa' | 'ai' | 'profile';
const tabs = [
  { key: 'home', label: 'Trang chủ', route: '/home', icon: 'home' },
  { key: 'vocabulary', label: 'Từ vựng', route: '/vocabulary', icon: 'book' },
  { key: 'ipa', label: 'IPA', route: '/ipa', icon: 'mic' },
  { key: 'ai', label: 'AI chat', route: '/ai', icon: 'chat' },
  { key: 'profile', label: 'Cá nhân', route: '/profile', icon: 'user' },
] as const;

export function BottomNavigation({ active }: { active: Tab }) {
  return <View style={styles.bar} accessibilityRole="tablist">
    {tabs.map(tab => <PressSurface key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
      accessibilityState={{ selected: active === tab.key }} testID={`tab-${tab.key}`}
      aria-selected={Platform.OS === 'web' ? active === tab.key : undefined}
      onPress={() => { if (tab.key !== active) router.navigate(tab.route); }}
      duration={motion.referencePress} style={styles.slot} contentStyle={styles.item} pressedStyle={styles.pressed}>
      <View style={[styles.icon, active === tab.key && styles.activeIcon]}>
        <Icon name={tab.icon as IconName} size={24} color={active === tab.key ? colors.primary : colors.textSupporting} />
      </View>
      <AppText variant="caption" weight={active === tab.key ? 'semibold' : 'regular'}
        color={active === tab.key ? colors.primary : colors.textSupporting} style={styles.label}>{tab.label}</AppText>
    </PressSurface>)}
  </View>;
}

const styles = StyleSheet.create({
  bar: { minHeight: 76, flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  slot: { flex: 1, minWidth: 0 },
  item: { minWidth: 0, minHeight: Math.max(60, layout.touchTarget), alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    borderRadius: radii.sm, paddingHorizontal: spacing.xs },
  icon: { width: 44, height: 30, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  activeIcon: { backgroundColor: colors.primarySurface },
  pressed: { backgroundColor: colors.surfaceSecondary },
  label: { textAlign: 'center' },
});
