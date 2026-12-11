import { StyleSheet, View } from 'react-native';

import { AppText, PrimaryButton, AppModal } from '@/components/ui';
import { colors, spacing, radii } from '@/theme/tokens';
import { Icon } from '@/components/icon';

export function SuccessDialog({ visible, title, message, onClose, testID }: {
  visible: boolean; title: string; message: string; onClose: () => void; testID: string;
}) {
  return <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View accessibilityViewIsModal style={styles.dialog} testID={testID}>
        <View style={styles.check}><Icon name="check" color={colors.success} size={28} /></View>
        <AppText size={20} weight="bold" accessibilityRole="alert">{title}</AppText>
        <AppText color={colors.textSupporting}>{message}</AppText>
        <PrimaryButton title="Đã hiểu" onPress={onClose} />
      </View>
    </View>
  </AppModal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'], backgroundColor: colors.overlay },
  dialog: { width: '100%', maxWidth: 400, padding: spacing['2xl'], borderRadius: radii['2xl'], gap: spacing.lg, backgroundColor: colors.surface },
  check: { width: 52, height: 52, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.successSurface },
});
