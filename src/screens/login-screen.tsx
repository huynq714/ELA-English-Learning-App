import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { useDemoNotice } from '@/components/demo-notice';
import { AppText, AppTextInput, Asset, FeedbackMessage, PrimaryButton, Screen } from '@/components/ui';
import { Icon } from '@/components/icon';
import { useSession } from '@/features/auth/view-model/session-context';
import { useAuthForm } from '@/features/auth/view-model/use-auth-form';
import { levelLabels, levels } from '@/features/profile/models/english-level';
import { figmaAssets } from '@/theme/figma-assets';
import { colors, radii, spacing } from '@/theme/tokens';

const assets = figmaAssets.login;

export function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const notice = useDemoNotice();
  const { state } = useSession();
  const form = useAuthForm(mode);
  const [hidePassword, setHidePassword] = useState(true);
  const [showLevels, setShowLevels] = useState(false);
  const register = mode === 'register';
  const heading = register ? 'Đăng ký' : 'Đăng nhập';
  const levelValue = form.englishLevel ? `${form.englishLevel} — ${levelLabels[form.englishLevel]}` : 'Chọn trình độ';
  return <Screen testID={`screen-${mode}`} keyboard="scroll-insets" contentStyle={styles.form}>
    <View style={styles.brand}>
      <View style={styles.logo}><Asset source={assets.bookOpen} width={28} /></View>
      <AppText variant="bodySmall" weight="semibold">English Learning App</AppText>
    </View>
    <View style={styles.intro}>
      <AppText variant="sectionLabel" color={colors.primary}>Tài khoản ELA</AppText>
      <AppText variant="display" accessibilityRole="header">{heading}</AppText>
      <AppText color={colors.textSupporting}>{register ? 'Tạo tài khoản để lưu quá trình học của bạn.' : 'Tiếp tục việc học cùng ELA.'}</AppText>
    </View>
    <View style={styles.credentials}>
      {register && <AppTextInput label="Tên hiển thị" accessibilityLabel="Tên hiển thị" placeholder="Tên của bạn"
        autoComplete="name" maxLength={100} editable={!form.pending} value={form.displayName}
        onChangeText={form.setDisplayName} inputStyle={styles.input}
        icon={<Icon name="user" size={22} />} />}
      <AppTextInput label="Email" accessibilityLabel="Email" placeholder="Email" keyboardType="email-address"
        autoCapitalize="none" autoCorrect={false} textContentType={register ? 'emailAddress' : 'username'} maxLength={255}
        editable={!form.pending} value={form.email} onChangeText={form.setEmail} inputStyle={styles.input}
        icon={<Icon name="mail" size={22} />} />
      <AppTextInput label="Mật khẩu" accessibilityLabel="Mật khẩu" placeholder="Mật khẩu" secureTextEntry={hidePassword}
        autoCapitalize="none" autoCorrect={false} textContentType={register ? 'newPassword' : 'password'}
        maxLength={72} editable={!form.pending} value={form.password} onChangeText={form.setPassword} inputStyle={styles.input}
        icon={<Icon name="lock" size={22} />}
        trailing={<Pressable accessibilityRole="button" accessibilityLabel={hidePassword ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
          onPress={() => setHidePassword(value => !value)} style={styles.visibility}>
          <Icon name={hidePassword ? 'eyeOff' : 'eye'} size={20} />
        </Pressable>} />
      {register && <AppTextInput label="Xác nhận mật khẩu" accessibilityLabel="Xác nhận mật khẩu" placeholder="Xác nhận mật khẩu"
        secureTextEntry={hidePassword} autoCapitalize="none" autoCorrect={false} textContentType="newPassword"
        maxLength={72} editable={!form.pending} value={form.confirmPassword} onChangeText={form.setConfirmPassword}
        inputStyle={styles.input}
        icon={<Icon name="lock" size={22} />} />}
      {register && <AppText size={14} color={colors.muted}>Ít nhất 8 ký tự, có chữ và số.</AppText>}
      {register && <View style={styles.levelGroup}>
        <AppText size={14} weight="medium">Trình độ tiếng Anh</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel={`Trình độ tiếng Anh, ${levelValue}`}
          accessibilityState={{ expanded: showLevels, disabled: form.pending }} disabled={form.pending}
          onPress={() => { Keyboard.dismiss(); setShowLevels(open => !open); }}
          style={styles.levelField}>
          <AppText style={styles.levelText} color={form.englishLevel ? colors.textPrimary : colors.muted}>{levelValue}</AppText>
          <Asset source={figmaAssets.home.chevronRight} width={15}
            style={showLevels ? { transform: [{ rotate: '90deg' }] } : undefined} />
        </Pressable>
        {showLevels && <View style={styles.levelOptions}>
          {levels.map(level => {
            const selected = form.englishLevel === level;
            return <Pressable key={level} accessibilityRole="button" accessibilityState={{ selected, disabled: form.pending }}
              disabled={form.pending} style={[styles.levelOption, selected && styles.selectedLevel]}
              onPress={() => { form.selectEnglishLevel(level); setShowLevels(false); }}>
              <AppText size={14} color={selected ? colors.primary : colors.textPrimary}>
                {level} — {levelLabels[level]}
              </AppText>
            </Pressable>;
          })}
        </View>}
      </View>}
      {!register && <Pressable accessibilityRole="link" onPress={() => router.push('/forgot-password')} style={styles.recovery}>
        <AppText size={14} weight="semibold" color={colors.primary}>Quên mật khẩu?</AppText>
      </Pressable>}
      {state.status === 'signed-out' && state.message && !register && !form.error &&
        <AppText color={colors.muted}>{state.message}</AppText>}
      {!!form.error && <FeedbackMessage>{form.error}</FeedbackMessage>}
    </View>
    <PrimaryButton title={form.pending ? 'Đang xử lý…' : heading} disabled={form.pending} loading={form.pending}
      testID={`${mode}-submit`} onPress={() => void form.submit()} />
    {!register && <><View style={styles.dividerRow}>
      <View style={styles.divider} /><AppText size={14} color={colors.muted}>hoặc</AppText><View style={styles.divider} />
    </View>
    <View style={styles.socialGroup}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tiếp tục với Google" onPress={() => notice('Đăng nhập Google')} style={styles.social}>
        <Asset source={require('../../assets/brands/google-g.png')} width={22} />
        <AppText size={14} weight="semibold">Google</AppText>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Tiếp tục với Apple" onPress={() => notice('Đăng nhập Apple')} style={styles.social}>
        <Asset source={require('../../assets/brands/apple-signin.png')} width={44} />
        <AppText size={14} weight="semibold">Apple</AppText>
      </Pressable>
    </View></>}
    <View style={styles.signUp}>
      <AppText variant="bodySmall" color={colors.muted}>{register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}</AppText>
      <Pressable accessibilityRole="link" disabled={form.pending}
        style={styles.signupLink}
        onPress={() => { if (register) router.replace('/login'); else router.push('/register'); }}>
        <AppText variant="bodySmall" weight="semibold" color={colors.primary}>{register ? 'Đăng nhập' : 'Đăng ký'}</AppText>
      </Pressable>
    </View>
  </Screen>;
}

export default function LoginScreen() {
  return <AuthScreen mode="login" />;
}

const styles = StyleSheet.create({
  signupLink: { minHeight: 48, minWidth: 48, paddingHorizontal: spacing.xs, justifyContent: 'center' },
  form: { alignItems: 'stretch', gap: spacing.xl, paddingTop: spacing.xl, paddingHorizontal: spacing.screen, paddingBottom: spacing['2xl'] },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  intro: { gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xs },
  logo: { width: 44, height: 44, backgroundColor: colors.primary, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  credentials: { width: '100%', gap: spacing.xl },
  visibility: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  input: { fontSize: 16 },
  levelGroup: { gap: spacing.sm },
  levelField: { minHeight: 54, padding: spacing.md, borderWidth: 1, borderColor: colors.border,
    borderRadius: radii.input, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  levelText: { flex: 1 },
  levelOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  levelOption: { flexBasis: '46%', flexGrow: 1, minHeight: 48, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderWidth: 1, borderColor: colors.border, borderRadius: radii.sm, backgroundColor: colors.surface, justifyContent: 'center' },
  selectedLevel: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
  recovery: { alignSelf: 'flex-end', minHeight: 48, justifyContent: 'center' },
  dividerRow: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  divider: { flex: 1, height: 1, backgroundColor: colors.screenBorder },
  socialGroup: { width: '100%', gap: spacing.md, flexDirection: 'row', flexWrap: 'wrap' },
  social: { flex: 1, minWidth: 116, minHeight: 54, paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.screenBorder,
    borderRadius: radii.md, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  signUp: { minHeight: 48, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: spacing.sm },
});
