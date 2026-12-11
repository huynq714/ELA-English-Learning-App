import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type PropsWithChildren, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, AppTextInput, PrimaryButton, Screen, SectionHeading } from '@/components/ui';
import { useSession } from '@/features/auth/view-model/session-context';
import { ProfileHeader } from '@/features/profile/components/profile-header';
import { SuccessDialog } from '@/features/profile/components/success-dialog';
import { levelLabels, levels } from '@/features/profile/models/english-level';
import { useProfileViewModel } from '@/features/profile/view-model/use-profile-view-model';
import { colors, fonts, spacing, radii } from '@/theme/tokens';
import { Icon } from '@/components/icon';
import { BottomNavigation } from '@/components/bottom-navigation';
import { PressSurface } from '@/components/press-surface';

export default function ProfileScreen() {
  const { state } = useSession();
  const profile = useProfileViewModel();
  const [editingLevel, setEditingLevel] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  if (state.status !== 'signed-in') return null;
  const disabled = !!profile.busy;

  const saveProfile = async () => {
    Keyboard.dismiss();
    setEditingLevel(false);
    if (await profile.save()) setShowSaved(true);
  };

  return <Screen testID="screen-profile" keyboard header={<ProfileHeader title="Hồ sơ của bạn" disabled={disabled} />}
    footer={<BottomNavigation active="profile" />}
    contentStyle={styles.content}>
    {profile.loading && <AppText color={colors.muted}>Đang tải hồ sơ…</AppText>}
    {profile.loadError && <>
      <AppText accessibilityRole="alert" color={colors.error}>{profile.loadError}</AppText>
      <PrimaryButton title="Thử lại" onPress={profile.retry} />
    </>}
    {!profile.loading && !profile.loadError && <>
      <View style={[styles.identity, width / fontScale < 280 && styles.identityStacked]}><Pressable accessibilityRole="button" accessibilityLabel="Thay đổi ảnh đại diện" disabled={disabled}
        onPress={() => void profile.selectAvatar()} style={styles.avatarAction} testID="profile-avatar">
        <View style={styles.avatar}>
          <Icon name="user" size={32} color={colors.primary} />
          {profile.avatar && <Image source={profile.avatar} contentFit="cover" cachePolicy="none" style={styles.photo} />}
        </View>
        <AppText variant="caption" color={colors.primary}>{profile.busy === 'avatar' ? 'Đang mở ảnh…' : 'Thay đổi ảnh'}</AppText>
      </Pressable>
      <View style={styles.identityCopy}><AppText variant="sectionLabel" color={colors.primary}>Tài khoản ELA</AppText>
        <AppText variant="heading2">{state.user.displayName}</AppText><AppText variant="bodySmall" color={colors.muted}>Hồ sơ học tập của bạn</AppText></View></View>

      <SectionHeading title="Thông tin cá nhân" />
      <Field label="Tên hiển thị">
        <AppTextInput accessibilityLabel="Tên hiển thị" maxLength={100} editable={!disabled}
          value={profile.displayName} onChangeText={profile.setDisplayName} inputStyle={styles.input} />
      </Field>
      <Field label="Email tài khoản">
        <View style={styles.readOnly}>
          <Icon name="lock" size={18} color={colors.muted} />
          <AppText color={colors.textSupporting} style={styles.fieldText}>{state.user.email}</AppText>
        </View>
      </Field>
      <Field label="Trình độ tiếng Anh">
        <SelectRow label="Trình độ tiếng Anh" value={`${profile.level} — ${levelLabels[profile.level]}`}
          expanded={editingLevel} disabled={disabled} onPress={() => setEditingLevel(!editingLevel)} />
        {editingLevel && <View style={styles.options}>
          {levels.map(level => <Pressable accessibilityRole="button" key={level} disabled={disabled}
            accessibilityState={{ selected: level === profile.level }}
            style={[styles.option, level === profile.level && styles.selected]}
            onPress={() => { profile.setLevel(level); setEditingLevel(false); }}>
            <AppText color={level === profile.level ? colors.primary : colors.textPrimary}>{level} — {levelLabels[level]}</AppText>
          </Pressable>)}
        </View>}
      </Field>
      <AppText size={14} color={colors.textSupporting}>Cập nhật thông tin để việc học phù hợp hơn với bạn.</AppText>
      <PrimaryButton title={profile.busy === 'save' ? 'Đang lưu…' : 'Lưu thay đổi'} testID="profile-save"
        disabled={disabled} loading={profile.busy === 'save'} onPress={() => void saveProfile()} />
      <View style={styles.accountSection}><SectionHeading title="Tài khoản" /></View>
      <SelectRow label="Đổi mật khẩu" value="Đổi mật khẩu" disabled={disabled} onPress={() => {
        Keyboard.dismiss();
        setEditingLevel(false);
        router.push('/change-password');
      }} />
    </>}
    {profile.actionError && <AppText accessibilityRole="alert" color={colors.error}>{profile.actionError}</AppText>}
    <PrimaryButton title={profile.busy === 'logout' ? 'Đang đăng xuất…' : 'Đăng xuất'} testID="profile-logout"
      variant="ghost" icon="logout" disabled={disabled} loading={profile.busy === 'logout'} onPress={() => void profile.signOut()} />
    <SuccessDialog visible={showSaved} title="Thay đổi thành công" message="Hồ sơ của bạn đã được cập nhật."
      testID="profile-save-success" onClose={() => setShowSaved(false)} />
  </Screen>;
}

function Field({ label, children }: PropsWithChildren<{ label: string }>) {
  return <View style={styles.group}>
    <AppText size={14} weight="medium" color={colors.textPrimary}>{label}</AppText>
    {children}
  </View>;
}

function SelectRow({ label, value, expanded, disabled, onPress }: {
  label: string; value: string; expanded?: boolean; disabled: boolean; onPress: () => void;
}) {
  const [focused, setFocused] = useState(false);
  return <PressSurface accessibilityRole="button" accessibilityLabel={label === value ? label : `${label}, ${value}`}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    accessibilityState={{ expanded, disabled }} disabled={disabled} onPress={onPress}
    contentStyle={[styles.field, focused && styles.fieldFocused]} pressedStyle={styles.selected}>
    <AppText color={colors.textPrimary} style={styles.fieldText}>{value}</AppText>
    <Icon name="chevronRight" size={20}
      style={expanded ? { transform: [{ rotate: '90deg' }] } : undefined} />
  </PressSurface>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing['2xl'], gap: spacing.xl },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingTop: spacing.xs, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: spacing.xl },
  identityCopy: { flex: 1, minWidth: 0, gap: spacing.sm },
  identityStacked: { flexDirection: 'column', alignItems: 'stretch' },
  accountSection: { borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing['2xl'] },
  avatarAction: { alignItems: 'center', gap: spacing.sm },
  avatar: { backgroundColor: colors.primarySurface, width: 80, height: 80, borderRadius: 40,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photo: { position: 'absolute', width: 80, height: 80 },
  group: { gap: spacing.sm },
  field: { minHeight: 56, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fieldFocused: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
  readOnly: { minHeight: 56, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surfaceSecondary, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  input: { fontSize: 15, fontFamily: fonts.regular, color: colors.textPrimary },
  fieldText: { flex: 1, minWidth: 0, flexShrink: 1 },
  options: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.xs, backgroundColor: colors.surface },
  option: { minHeight: 48, padding: spacing.md, borderRadius: radii.sm, justifyContent: 'center' },
  selected: { backgroundColor: colors.primarySurface },
});
