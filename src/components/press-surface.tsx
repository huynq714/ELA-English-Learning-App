import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { motion } from '@/theme/tokens';

/** Small, interruptible press feedback; content and navigation stay native. */
export function PressSurface({ children, style, contentStyle, pressedStyle, duration = motion.press, onPressIn, onPressOut, ...props }:
  Omit<PressableProps, 'style' | 'children'> & {
    children: ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; pressedStyle?: StyleProp<ViewStyle>; duration?: number;
  }) {
  const [scale] = useState(() => new Animated.Value(1));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) { scale.stopAnimation(); scale.setValue(1); }
    return () => scale.stopAnimation();
  }, [reduced, scale]);
  const animate = (toValue: number) => {
    if (reduced) return;
    Animated.timing(scale, { toValue, duration, useNativeDriver: Platform.OS !== 'web' }).start();
  };
  return <Animated.View style={[style, { transform: [{ scale }] }]}>
    <Pressable {...props} onPressIn={event => { animate(0.985); onPressIn?.(event); }}
      onPressOut={event => { animate(1); onPressOut?.(event); }}
      style={({ pressed }) => [contentStyle, pressed && (pressedStyle ?? { opacity: 0.88 })]}>{children}</Pressable>
  </Animated.View>;
}
