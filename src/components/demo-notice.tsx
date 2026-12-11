import { createContext, useContext, useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing, radii } from '@/theme/tokens';
import { AppText, PrimaryButton, AppModal } from './ui';

const NoticeContext = createContext<(feature: string) => void>(() => {});

export function DemoNoticeProvider({ children }: PropsWithChildren) {
  const [feature, setFeature] = useState<string | null>(null);
  const close = () => setFeature(null);
  return <NoticeContext.Provider value={setFeature}>
    {children}
    <AppModal visible={feature !== null} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.overlay} onPress={close} accessibilityLabel="Đóng thông báo">
        <Pressable style={styles.dialog} onPress={() => {}} accessibilityViewIsModal>
          <AppText variant="heading3" accessibilityRole="header">Tính năng chưa khả dụng</AppText>
          <AppText color={colors.muted} style={{ lineHeight: 23 }}>
            {feature} chưa được hỗ trợ trong phiên bản hiện tại.
          </AppText>
          <View><PrimaryButton title="Đã hiểu" onPress={close} /></View>
        </Pressable>
      </Pressable>
    </AppModal>
  </NoticeContext.Provider>;
}

export const useDemoNotice = () => useContext(NoticeContext);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: spacing['2xl'] },
  dialog: { width: '100%', maxWidth: 400, padding: spacing['2xl'], borderRadius: radii['2xl'], backgroundColor: colors.surface, gap: spacing.lg },
});
