import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, PrimaryButton, Screen } from '@/components/ui';
import { Entrance } from '@/components/entrance';
import { WelcomeComposition } from '@/components/welcome-composition';
import { colors, layout, spacing, typography } from '@/theme/tokens';

export default function WelcomeScreen() {
  const { width, height, fontScale } = useWindowDimensions();
  const illustrationWidth = Math.min(264, width - spacing.screen * 2, height * 0.31);
  const balancedTitle = (Math.min(width, layout.maxWidth) - spacing.screen * 2) / fontScale < typography.display.fontSize * 9.4;
  return <Screen testID="screen-welcome" contentStyle={styles.content} footer={<View style={styles.footer}>
    <PrimaryButton title="Bắt đầu" icon="arrowRight" testID="welcome-start" onPress={() => router.push('/login')} />
  </View>}>
    <Entrance style={styles.illustration}><WelcomeComposition size={illustrationWidth} /></Entrance>
    <View style={styles.introduction}>
      <AppText variant="sectionLabel" color={colors.primary}>Từ vựng · Phát âm · Giao tiếp</AppText>
      <AppText accessibilityRole="header" variant="display" style={styles.center}>English{balancedTitle ? '\n' : ' '}Learning App</AppText>
      <AppText variant="bodyLarge" color={colors.textSupporting} style={styles.center}>
        Học từ vựng, luyện phát âm và giao tiếp với AI mỗi ngày.
      </AppText>
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.xl, paddingHorizontal: spacing.screen,
    alignItems: 'stretch', justifyContent: 'center', gap: spacing.xl },
  footer: { paddingHorizontal: spacing.screen, paddingVertical: spacing.lg },
  illustration: { alignSelf: 'center' },
  introduction: { width: '100%', alignItems: 'flex-start', gap: spacing.lg },
  center: { textAlign: 'left' },
});
