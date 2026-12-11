import { Image, type ImageProps } from 'expo-image';
import { useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
  type ModalProps, type StyleProp, type TextProps, type TextInputProps, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, layout, radii, spacing, typography } from '@/theme/tokens';
import { Icon, type IconName } from './icon';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { PressSurface } from './press-surface';

type FontWeight = keyof typeof fonts;

export function AppText({ variant = 'body', size, weight, color = colors.ink, style, ...props }:
  TextProps & { variant?: keyof typeof typography; size?: number; weight?: FontWeight; color?: string }) {
  const fontSize = size === undefined ? typography[variant].fontSize : Math.max(12, size);
  return <Text allowFontScaling {...props} style={[
    typography[variant],
    { fontSize, color, includeFontPadding: false },
    size !== undefined && { lineHeight: Math.ceil(fontSize * (fontSize >= 24 ? 1.25 : 1.45)) },
    weight && { fontFamily: fonts[weight] },
    style,
  ]} />;
}

// Local vector artwork shares one palette; functional icons remain separate.
export function Asset({ source, width, height = width, style, label }:
  { source: number; width: number; height?: number; style?: ImageProps['style']; label?: string }) {
  return <Image source={source} contentFit="contain" transition={0}
    accessible={!!label} accessibilityLabel={label}
    style={[{ width, height, flexShrink: 0 }, style]} />;
}

export function Screen({ children, header, footer, contentStyle, keyboard = false, testID }:
  PropsWithChildren<{
    header?: ReactNode; footer?: ReactNode; contentStyle?: StyleProp<ViewStyle>;
    keyboard?: boolean | 'scroll-insets'; testID: string;
  }>) {
  const scrollInsets = keyboard === 'scroll-insets';
  const content = <View style={styles.screen} testID={testID}>
    {header}
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, contentStyle]}
      automaticallyAdjustKeyboardInsets={scrollInsets && Platform.OS === 'ios' ? true : undefined}
      removeClippedSubviews={scrollInsets ? false : undefined}
      keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
    {footer}
  </View>;

  return <SafeAreaView style={styles.safe} edges={['top', 'right', 'bottom', 'left']}>
    {scrollInsets ? content : <KeyboardAvoidingView style={styles.safe}
      behavior={keyboard === true && Platform.OS === 'ios' ? 'padding' : undefined}>
      {content}
    </KeyboardAvoidingView>}
  </SafeAreaView>;
}

export function AppHeader({ title, trailing, onBack, backLabel = 'Quay lại', backDisabled, backTestID }:
  { title: string; trailing?: ReactNode; onBack?: () => void; backLabel?: string; backDisabled?: boolean; backTestID?: string }) {
  return <View style={styles.header}>
    {onBack && <IconButton name="chevronLeft" label={backLabel} onPress={onBack} disabled={backDisabled} testID={backTestID} />}
    <AppText accessibilityRole="header" variant={onBack ? 'title' : 'heading1'} style={styles.grow}>{title}</AppText>
    {trailing}
  </View>;
}

type ButtonProps = {
  title: string; onPress: () => void; style?: StyleProp<ViewStyle>; testID?: string;
  disabled?: boolean; loading?: boolean; icon?: IconName;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
};

export function PrimaryButton(props: ButtonProps) {
  return <Button {...props} />;
}

export function Button({ title, onPress, style, testID, disabled = false, loading = false, icon, variant = 'primary' }: ButtonProps) {
  const [focused, setFocused] = useState(false);
  const solid = variant === 'primary' || variant === 'destructive';
  const foreground = disabled && !loading ? colors.textSupporting : solid ? colors.surface
    : variant === 'ghost' ? colors.textSupporting : colors.primary;
  return <PressSurface accessibilityRole="button" onPress={onPress} testID={testID} disabled={disabled || loading}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    accessibilityState={{ disabled: disabled || loading, busy: loading }}
    style={styles.buttonContainer} contentStyle={[styles.primary,
      variant === 'secondary' && styles.secondaryButton, variant === 'outline' && styles.outlineButton,
      variant === 'ghost' && styles.ghostButton, variant === 'destructive' && styles.destructiveButton,
      style, disabled && !loading && styles.buttonDisabled, focused && styles.focused]}
    pressedStyle={variant === 'destructive' ? styles.destructivePressed : solid ? styles.buttonPressed : styles.softPressed}>
    {loading ? <ActivityIndicator color={foreground} accessibilityElementsHidden />
      : icon && <Icon name={icon} size={20} color={foreground} />}
    <AppText variant="bodyLarge" weight="semibold" color={foreground} style={styles.centerText}>{title}</AppText>
  </PressSurface>;
}

export function IconButton({ name, label, hint, onPress, disabled = false, selected = false, testID }:
  { name: IconName; label: string; hint?: string; onPress: () => void; disabled?: boolean; selected?: boolean; testID?: string }) {
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} testID={testID}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, selected && styles.softPressed, pressed && styles.softPressed, focused && styles.focused]}>
    <Icon name={name} color={disabled ? colors.muted : selected ? colors.primary : colors.ink} />
  </Pressable>;
}

export function AppTextInput({ icon, trailing, style, inputStyle, label, error, onFocus, onBlur, ...props }:
  TextInputProps & { icon?: ReactNode; trailing?: ReactNode; style?: StyleProp<ViewStyle>;
    inputStyle?: TextInputProps['style']; label?: string; error?: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={styles.fieldGroup}>
    {label ? <AppText variant="label">{label}</AppText> : null}
    <View style={[styles.inputField, style, !!trailing && styles.trailingField, props.editable === false && styles.inputDisabled,
      focused && styles.inputFocused, !!error && styles.inputError]}>
      {icon}
      <TextInput {...props} onFocus={event => { setFocused(true); onFocus?.(event); }}
        onBlur={event => { setFocused(false); onBlur?.(event); }}
        placeholderTextColor={colors.muted} selectionColor={colors.primary} underlineColorAndroid={colors.transparent}
        style={[styles.input, Platform.OS === 'web' && styles.webInput, inputStyle]} />
      {trailing}
    </View>
    {error ? <AppText accessibilityRole="alert" variant="bodySmall" color={colors.error}>{error}</AppText> : null}
  </View>;
}

export function AppCard({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function AppModal({ animationType = 'fade', ...props }: ModalProps) {
  const reducedMotion = useReducedMotion();
  return <Modal {...props} animationType={reducedMotion ? 'none' : animationType} />;
}

export function ActivityCard({ title, subtitle, icon, chevron, onPress }:
  { title: string; subtitle: string; icon: number; chevron: number; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`} onPress={onPress}
    style={({ pressed }) => [styles.activity, pressed && styles.pressed]}>
    <View style={styles.activityIcon}><Asset source={icon} width={28} /></View>
    <View style={[styles.grow, { gap: spacing.xs }]}>
      <AppText variant="title">{title}</AppText>
      <AppText variant="bodySmall" color={colors.muted}>{subtitle}</AppText>
    </View>
    <Asset source={chevron} width={18} />
  </Pressable>;
}

export function SegmentedControl({ labels, selected, onPress }:
  { labels: readonly string[]; selected: number; onPress: (index: number) => void }) {
  return <View style={styles.segments} accessibilityRole="tablist">
    {labels.map((label, i) => <PressSurface key={label} accessibilityRole="tab"
      aria-selected={Platform.OS === 'web' ? i === selected : undefined}
      accessibilityState={{ selected: i === selected }} onPress={() => onPress(i)}
      style={styles.segmentSlot} contentStyle={[styles.segment, i === selected && styles.segmentSelected]}
      pressedStyle={styles.softPressed}>
      <AppText variant="label" color={i === selected ? colors.primary : colors.textSupporting}
        style={styles.centerText}>{label}</AppText>
    </PressSurface>)}
  </View>;
}

export function ProgressBar({ value }: { value: number }) {
  const safeValue = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(safeValue * 100) }}
    style={styles.progressTrack}>
    <View style={[styles.progressValue, { width: `${safeValue * 100}%` }]} />
  </View>;
}

export function Badge({ children, tone = 'primary' }: PropsWithChildren<{ tone?: 'primary' | 'success' | 'warning' | 'neutral' }>) {
  const palette = tone === 'success' ? [colors.successSurface, colors.success] : tone === 'warning'
    ? [colors.warningSurface, colors.warning] : tone === 'neutral'
      ? [colors.surfaceSecondary, colors.textSupporting] : [colors.primarySurface, colors.primary];
  return <View style={[styles.badge, { backgroundColor: palette[0] }]}>
    <AppText variant="caption" weight="semibold" color={palette[1]}>{children}</AppText>
  </View>;
}

export function FeedbackMessage({ children, tone = 'error' }: PropsWithChildren<{ tone?: 'error' | 'success' | 'info' }>) {
  const foreground = tone === 'error' ? colors.errorText : tone === 'success' ? colors.success : colors.infoStrong;
  const background = tone === 'error' ? colors.errorSurface : tone === 'success' ? colors.successSurface : colors.blueSurface;
  return <View accessibilityRole={tone === 'error' ? 'alert' : undefined} style={[styles.feedback, { backgroundColor: background }]}>
    <Icon name={tone === 'error' ? 'alert' : tone === 'success' ? 'check' : 'info'} size={20} color={foreground} />
    <AppText variant="bodySmall" color={foreground} style={styles.grow}>{children}</AppText>
  </View>;
}

export function SectionHeading({ title, description }: { title: string; description?: string }) {
  return <View style={styles.sectionHeading}>
    <AppText variant="heading3" accessibilityRole="header">{title}</AppText>
    {description && <AppText variant="bodySmall" color={colors.muted}>{description}</AppText>}
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.screen },
  screen: { flex: 1, width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  header: { minHeight: 72, paddingHorizontal: spacing.screen, paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  buttonContainer: { width: '100%' },
  primary: { minHeight: 52, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, width: '100%', backgroundColor: colors.primary,
    borderRadius: radii.button, borderWidth: 1, borderColor: colors.transparent,
    flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  secondaryButton: { backgroundColor: colors.primarySurface },
  outlineButton: { backgroundColor: colors.surface, borderColor: colors.controlBorder },
  ghostButton: { backgroundColor: colors.transparent },
  destructiveButton: { backgroundColor: colors.error },
  destructivePressed: { backgroundColor: colors.errorPressed },
  buttonPressed: { backgroundColor: colors.primaryPressed },
  softPressed: { backgroundColor: colors.surfaceSecondary },
  buttonDisabled: { backgroundColor: colors.disabledSurface, borderColor: colors.transparent },
  focused: { borderColor: colors.primaryDark },
  iconButton: { minHeight: layout.touchTarget, minWidth: layout.touchTarget,
    alignItems: 'center', justifyContent: 'center', borderRadius: radii.md, borderWidth: 1, borderColor: colors.transparent },
  centerText: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.8 },
  fieldGroup: { width: '100%', gap: spacing.sm },
  inputField: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radii.input },
  inputFocused: { borderColor: colors.primary, backgroundColor: colors.surface },
  trailingField: { paddingVertical: spacing.xs, paddingRight: spacing.xs },
  inputError: { borderColor: colors.error },
  inputDisabled: { backgroundColor: colors.surfaceSecondary },
  input: { flex: 1, minWidth: 0, padding: 0, fontSize: 16, lineHeight: 24,
    fontFamily: fonts.regular, color: colors.ink, includeFontPadding: false },
  webInput: { outlineWidth: 0 },
  card: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.screenBorder },
  activity: { minHeight: 100, paddingVertical: spacing.xl,
    borderBottomWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  activityIcon: { width: 36, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  segments: { minHeight: 48, gap: spacing.lg, flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  segmentSlot: { flex: 1, minWidth: 0 },
  segment: { minHeight: layout.touchTarget, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm,
    alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: colors.transparent },
  segmentSelected: { borderBottomColor: colors.primary },
  progressTrack: { height: 4, borderRadius: radii.xs, backgroundColor: colors.border, overflow: 'hidden' },
  progressValue: { height: 4, borderRadius: radii.xs, backgroundColor: colors.primary },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.xs, alignSelf: 'flex-start' },
  feedback: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md },
  sectionHeading: { gap: spacing.xs },
});
