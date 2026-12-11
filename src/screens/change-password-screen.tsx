import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AppText, PrimaryButton, Screen } from '@/components/ui';
import { ChangePasswordForm } from '@/features/profile/components/change-password-form';
import { SuccessDialog } from '@/features/profile/components/success-dialog';
import { useChangePassword } from '@/features/profile/view-model/use-change-password';
import { colors, spacing } from '@/theme/tokens';
import { Icon } from '@/components/icon';

export default function ChangePasswordScreen() {
  const form = useChangePassword();
  const [saved, setSaved] = useState(false);
  const saveDisabled = form.pending || !form.currentPassword || !form.newPassword || !form.confirmPassword;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  const save = async () => {
    Keyboard.dismiss();
    if (await form.submit()) setSaved(true);
  };

  return <Screen testID="screen-change-password" keyboard
    contentStyle={styles.content}
    header={<View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại hồ sơ" disabled={form.pending}
        accessibilityState={{ disabled: form.pending }} onPress={close} style={styles.close}>
        <Icon name="chevronLeft" color={colors.textPrimary} size={24} />
      </Pressable>
      <AppText accessibilityRole="header" variant="title" style={styles.title}>Đổi mật khẩu</AppText>
    </View>}
    footer={<View style={styles.footer}>
      <PrimaryButton title={form.pending ? 'Đang lưu…' : 'Lưu lại'} testID="change-password-submit"
        disabled={saveDisabled} loading={form.pending} onPress={() => void save()} />
    </View>}>
    <View style={styles.intro}><AppText variant="sectionLabel" color={colors.primary}>Bảo mật tài khoản</AppText>
      <AppText color={colors.muted}>Sử dụng mật khẩu riêng cho tài khoản ELA.</AppText></View>
    <ChangePasswordForm form={form} />
    <SuccessDialog visible={saved} title="Đổi mật khẩu thành công" message="Mật khẩu mới đã được lưu."
      testID="change-password-success" onClose={() => { setSaved(false); close(); }} />
  </Screen>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing['2xl'] },
  intro: { gap: spacing.md },
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, gap: spacing.sm },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg },
});
