import { Image, type ImageProps } from 'expo-image';

import { colors } from '@/theme/tokens';

const assets = {
  home: require('../../assets/icons/v2-home.svg'), book: require('../../assets/icons/v2-book.svg'),
  mic: require('../../assets/icons/v2-mic.svg'), chat: require('../../assets/icons/v2-chat.svg'),
  user: require('../../assets/icons/v2-user.svg'), search: require('../../assets/icons/v2-search.svg'),
  mail: require('../../assets/icons/v2-mail.svg'), lock: require('../../assets/icons/v2-lock.svg'),
  volume: require('../../assets/icons/v2-volume.svg'), clock: require('../../assets/icons/v2-clock.svg'),
  calendar: require('../../assets/icons/v2-calendar.svg'), layers: require('../../assets/icons/v2-layers.svg'),
  flame: require('../../assets/icons/v2-flame.svg'), folder: require('../../assets/icons/v2-book.svg'),
  repeat: require('../../assets/icons/v2-repeat.svg'), check: require('../../assets/icons/v2-check.svg'),
  chevronRight: require('../../assets/icons/v2-chevron.svg'),
  users: require('../../assets/icons/v2-users.svg'), compass: require('../../assets/icons/v2-compass.svg'),
  move: require('../../assets/icons/v2-move.svg'),
  chevronLeft: require('../../assets/icons/chevron-left.svg'),
  arrowRight: require('../../assets/icons/arrow-right.svg'),
  arrowUpRight: require('../../assets/icons/arrow-up-right.svg'),
  close: require('../../assets/icons/close.svg'),
  info: require('../../assets/icons/info.svg'),
  alert: require('../../assets/icons/alert.svg'),
  send: require('../../assets/icons/send.svg'),
  bookmark: require('../../assets/icons/bookmark.svg'),
  eye: require('../../assets/icons/eye.svg'),
  eyeOff: require('../../assets/icons/eye-off.svg'),
  stop: require('../../assets/icons/stop.svg'),
  refresh: require('../../assets/icons/refresh.svg'),
  logout: require('../../assets/icons/logout.svg'),
} as const;

export type IconName = keyof typeof assets;

export function Icon({ name, size = 24, color = colors.textSupporting, filled = false, style }:
  { name: IconName; size?: number; color?: string; filled?: boolean; style?: ImageProps['style'] }) {
  // Bundled SVGs work with native image decoders without a data-URI encoding shim.
  const source = name === 'bookmark' && filled ? require('../../assets/icons/bookmark-filled.svg') : assets[name];
  return <Image source={source} tintColor={color} contentFit="contain" transition={0}
    accessible={false} style={[{ width: size, height: size, flexShrink: 0 }, style]} />;
}
