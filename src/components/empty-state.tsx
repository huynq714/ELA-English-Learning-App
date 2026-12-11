import { type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, PrimaryButton } from './ui';
import { LearningScene } from './learning-scene';
import { colors, spacing } from '@/theme/tokens';

export function EmptyState({ title, description, scene, action }: {
  title: string; description: string; scene?: ComponentProps<typeof LearningScene>['scene'];
  action?: { title: string; onPress: () => void };
}) {
  return <View style={styles.container}>
    {scene ? <LearningScene scene={scene} width={112} height={84} /> : null}
    <View style={styles.copy}><AppText accessibilityRole="header" variant="heading3">{title}</AppText>
      <AppText variant="bodySmall" color={colors.textSupporting}>{description}</AppText></View>
    {action ? <PrimaryButton variant="outline" title={action.title} onPress={action.onPress} /> : null}
  </View>;
}
const styles=StyleSheet.create({
  container: { width: '100%', paddingVertical: spacing.xl, gap: spacing.lg },
  copy: { gap: spacing.sm },
});
