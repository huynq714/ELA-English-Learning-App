import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { motion } from '@/theme/tokens';

/** One short entrance, never a repeating decorative animation. */
export function Entrance({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [progress] = useState(() => new Animated.Value(1));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { progress.stopAnimation(); progress.setValue(1); return; }
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: motion.component, useNativeDriver: Platform.OS !== 'web' }).start();
    return () => progress.stopAnimation();
  }, [progress, reduced]);
  return <Animated.View style={[style, { opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [0,1], outputRange: [8,0] }) }] }]}>{children}</Animated.View>;
}
