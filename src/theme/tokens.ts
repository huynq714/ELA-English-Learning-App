// V4: one Indigo & Mint brand system. Legacy aliases resolve to this palette.
export const colors = {
  primary: '#4F46E5',
  primaryLight: '#818CF8',
  primaryDark: '#4338CA',
  primaryPressed: '#4338CA',
  primaryStrong: '#3730A3',
  primarySurface: '#E8E7FF',
  accent: '#2DD4BF',
  accentSurface: '#CCFBF1',
  accentStrong: '#0F766E',
  deepIndigo: '#3730A3',
  onPrimary: '#FFFFFF',
  onPrimarySecondary: '#E8E7FF',
  onDeep: '#FFFFFF',
  onDeepSecondary: '#E8E7FF',
  deepBorder: '#818CF8',
  accentLavender: '#E8E7FF',
  accentMint: '#2DD4BF',
  accentAmber: '#FEF3C7',
  lavender: '#E8E7FF',
  tabs: '#F1F5F9',
  background: '#F7F8FC',
  screen: '#F7F8FC',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F5F9',
  textPrimary: '#1E293B',
  ink: '#1E293B',
  textSecondary: '#64748B',
  // Supporting text needs a darker shade on background and tinted surfaces.
  textSupporting: '#526278',
  muted: '#526278',
  border: '#E2E8F0',
  controlBorder: '#7C8CA3',
  screenBorder: '#E2E8F0',
  mint: '#2DD4BF',
  mintSurface: '#CCFBF1',
  mintInk: '#0F766E',
  peachSurface: '#FEF3C7',
  peachInk: '#B45309',
  blueSurface: '#DBEAFE',
  blueInk: '#1E40AF',
  roseSurface: '#FEE2E2',
  roseInk: '#B91C1C',
  successSurface: '#DCFCE7',
  success: '#15803D',
  warningSurface: '#FEF3C7',
  warning: '#B45309',
  errorSurface: '#FEE2E2',
  error: '#DC2626',
  errorText: '#B91C1C',
  errorPressed: '#991B1B',
  info: '#2563EB',
  infoSurface: '#DBEAFE',
  infoStrong: '#1E40AF',
  disabledSurface: '#E2E8F0',
  overlay: 'rgba(30,41,59,0.42)',
  transparent: 'transparent',
} as const;

export const fonts = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  extrabold: 'Inter-ExtraBold',
} as const;

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 32,
  '4xl': 40, '5xl': 48, '6xl': 64,
  screen: 20, form: 24, card: 16, row: 12,
} as const;

export const radii = {
  xs: 6, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, full: 999,
  card: 16, input: 12, social: 12, button: 14, metric: 16,
} as const;

export const typography = {
  display: { fontSize: 36, lineHeight: 44, letterSpacing: -1.2, fontFamily: fonts.bold },
  heading1: { fontSize: 30, lineHeight: 38, letterSpacing: -0.9, fontFamily: fonts.bold },
  heading2: { fontSize: 24, lineHeight: 32, letterSpacing: -0.6, fontFamily: fonts.semibold },
  heading3: { fontSize: 22, lineHeight: 30, letterSpacing: -0.5, fontFamily: fonts.semibold },
  title: { fontSize: 18, lineHeight: 26, fontFamily: fonts.semibold },
  bodyLarge: { fontSize: 16, lineHeight: 24, fontFamily: fonts.regular },
  body: { fontSize: 15, lineHeight: 22, fontFamily: fonts.regular },
  bodySmall: { fontSize: 14, lineHeight: 20, fontFamily: fonts.regular },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold },
  caption: { fontSize: 12, lineHeight: 18, fontFamily: fonts.regular },
  eyebrow: { fontSize: 12, lineHeight: 18, letterSpacing: 1.5, fontFamily: fonts.semibold },
  sectionLabel: { fontSize: 13, lineHeight: 20, letterSpacing: 0.2, fontFamily: fonts.semibold },
  flashcardWord: { fontSize: 44, lineHeight: 54, letterSpacing: -1.2, fontFamily: fonts.bold },
  flashcardWordLong: { fontSize: 38, lineHeight: 48, letterSpacing: -1, fontFamily: fonts.bold },
  studyExample: { fontSize: 17, lineHeight: 26, fontFamily: fonts.regular },
  collectionTitle: { fontSize: 20, lineHeight: 28, letterSpacing: -0.4, fontFamily: fonts.semibold },
  featureValue: { fontSize: 44, lineHeight: 48, letterSpacing: -1.5, fontFamily: fonts.bold },
  metricValue: { fontSize: 28, lineHeight: 36, letterSpacing: -0.8, fontFamily: fonts.semibold },
  supporting: { fontSize: 13, lineHeight: 18, fontFamily: fonts.regular },
  // System fallback includes IPA glyphs beyond Inter's Latin coverage.
  ipaLarge: { fontSize: 56, lineHeight: 72, fontFamily: undefined },
  ipaMedium: { fontSize: 32, lineHeight: 44, fontFamily: undefined },
} as const;

export const motion = { press: 140, referencePress: 140, selection: 180, component: 200, screen: 300, feedback: 280 } as const;
export const elevation = {
  flat: {},
  raised: { boxShadow: '0 2px 8px rgba(25,28,43,0.05)' },
  study: { boxShadow: '0 6px 20px rgba(30,41,59,0.06)' },
  overlay: { boxShadow: '0 12px 32px rgba(25,28,43,0.12)' },
} as const;

export const layout = { maxWidth: 560, touchTarget: 48 } as const;
