import { openURL } from 'expo-linking';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, AppModal } from '@/components/ui';
import { Icon } from '@/components/icon';
import { colors, spacing, radii } from '@/theme/tokens';
import type { Attribution } from '../models/word-provenance';

export function VocabularySources({ entries, playbackNote }: { entries: Attribution[]; playbackNote?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);

  function open(url: string) {
    setLinkFailed(false);
    void openURL(url).catch(() => setLinkFailed(true));
  }

  const close = () => {
    setExpanded(false);
    setLinkFailed(false);
  };

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Nguồn học liệu" accessibilityState={{ expanded }}
      style={styles.toggle} onPress={() => setExpanded(true)}>
      <Icon name="info" size={23} color={colors.primary} />
    </Pressable>
    <AppModal visible={expanded} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={close} />
        <View accessibilityViewIsModal testID="vocabulary-sources-dialog" style={styles.dialog}>
          <View style={styles.header}>
            <AppText accessibilityRole="header" size={20} weight="bold">Nguồn học liệu</AppText>
            <Pressable accessibilityRole="button" style={styles.close} onPress={close}>
              <AppText color={colors.primary} weight="semibold">Đóng</AppText>
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.details}>
            {entries.length === 0 && <AppText size={14} color={colors.muted}>Thẻ này chưa có nguồn được xác minh.</AppText>}
            {entries.map(({ role, name, description, url, license, licenseUrl }) => <View key={role} style={styles.entry}>
              <AppText size={14} weight="semibold">{role}</AppText>
              {url ? <Pressable accessibilityRole="link" style={styles.sourceLink} onPress={() => open(url)}>
                <AppText size={14} color={colors.primary}>{name}</AppText>
              </Pressable> : <AppText size={14} color={colors.muted}>{name}</AppText>}
              {description && <AppText size={14} color={colors.muted}>{description}</AppText>}
              {license && (licenseUrl ? <Pressable accessibilityRole="link" style={styles.sourceLink} onPress={() => open(licenseUrl)}>
                <AppText size={14} color={colors.primary}>{license}</AppText>
              </Pressable> : <AppText size={14} color={colors.muted}>{license}</AppText>)}
            </View>)}
            {playbackNote && <AppText size={14} color={colors.textSupporting}>{playbackNote}</AppText>}
            {linkFailed && <AppText accessibilityRole="alert" size={14} color={colors.error}>Chưa mở được liên kết nguồn.</AppText>}
          </ScrollView>
        </View>
      </View>
    </AppModal>
  </>;
}

const styles = StyleSheet.create({
  toggle: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'], backgroundColor: colors.overlay },
  dialog: { width: '100%', maxWidth: 460, maxHeight: '86%', borderRadius: radii.xl, paddingHorizontal: spacing.xl,
    paddingTop: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  close: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center' },
  sourceLink: { minHeight: 48, justifyContent: 'center' },
  scroll: { flexGrow: 0 },
  details: { gap: spacing.lg, paddingVertical: spacing.md },
  entry: { gap: spacing.xs },
});
