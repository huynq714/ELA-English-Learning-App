import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BottomNavigation } from '@/components/bottom-navigation';
import { AppHeader, AppText, Screen, SegmentedControl } from '@/components/ui';
import { ipaSounds } from '@/features/ipa/catalogue';
import { colors, layout, spacing, radii } from '@/theme/tokens';

export default function IpaScreen() {
  const { width, fontScale } = useWindowDimensions();
  const availableWidth = Math.min(width, layout.maxWidth) - spacing.screen * 2;
  const columns = Math.max(2, Math.min(4, Math.floor(availableWidth / (76 * fontScale))));
  const [tab, setTab] = useState(0);
  const [selected, setSelected] = useState<string>();
  const groups = tab === 0
    ? [{ kind: 'monophthong', title: 'Nguyên âm đơn' }, { kind: 'diphthong', title: 'Nguyên âm đôi' }]
    : [{ kind: 'consonant', title: 'Phụ âm' }];

  return <Screen testID="screen-ipa" header={<AppHeader title="Bảng phiên âm IPA" />}
    footer={<BottomNavigation active="ipa" />} contentStyle={styles.content}>
    <View style={styles.intro}>
      <AppText variant="ipaLarge" color={colors.primary} style={styles.heroSymbol}>/ə/</AppText>
      <View style={styles.introCopy}><AppText variant="sectionLabel" color={colors.primary}>British English</AppText>
        <AppText color={colors.muted}>Chọn một âm. Nghe ví dụ, rồi luyện cách phát âm.</AppText></View>
    </View>
    <SegmentedControl labels={['Nguyên âm', 'Phụ âm']} selected={tab} onPress={setTab} />
    {groups.map(group => {
      const sounds = ipaSounds.filter(sound => sound.kind === group.kind);
      const rows = Array.from({ length: Math.ceil(sounds.length / columns) }, (_, index) => sounds.slice(index * columns, index * columns + columns));
      return <View key={group.kind} style={styles.group}>
        <View style={styles.groupHeading}><AppText variant="heading3" style={styles.groupTitle}>{group.title}</AppText><AppText variant="caption" color={colors.muted}>{sounds.length} âm</AppText></View>
        <View style={styles.chart}>
          {rows.map((row, index) => <View key={index} style={styles.row}>
            {row.map(sound => <Pressable key={sound.id} accessibilityRole="button" accessibilityLabel={'Âm ' + sound.symbol}
              accessibilityState={{ selected: selected === sound.id }} onPress={() => {
                setSelected(sound.id);
                router.push({ pathname: '/ipa-detail', params: { sound: sound.id } });
              }} style={({ pressed }) => [styles.phoneme, selected === sound.id && styles.selected,
                pressed && (selected === sound.id ? styles.selectedPressed : styles.pressed)]}>
              <AppText variant="ipaMedium" color={selected === sound.id ? colors.onDeep : colors.ink}>{sound.symbol}</AppText>
              <AppText variant="caption" color={selected === sound.id ? colors.onDeepSecondary : colors.muted}>{sound.examples[0].word}</AppText>
            </Pressable>)}
            {Array.from({ length: columns - row.length }, (_, space) => <View key={`space-${space}`} style={styles.chartSpace} />)}
          </View>)}
        </View>
      </View>;
    })}
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing['2xl'], gap: spacing.xl },
  intro: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg, borderRadius: radii.xl, backgroundColor: colors.accentSurface },
  heroSymbol: { fontSize: 48, lineHeight: 64 },
  introCopy: { flex: 1, minWidth: 0, gap: spacing.sm },
  group: { gap: spacing.md },
  groupHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm },
  groupTitle: { flex: 1, minWidth: 0 },
  chart: { backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden' },
  row: { flexDirection: 'row' },
  chartSpace: { flex: 1 },
  phoneme: { flex: 1, minWidth: 0, minHeight: 88, paddingHorizontal: spacing.xs, paddingVertical: spacing.md, gap: spacing.xs,
    alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.primary },
  pressed: { backgroundColor: colors.primarySurface },
  selectedPressed: { backgroundColor: colors.primaryPressed },
});
