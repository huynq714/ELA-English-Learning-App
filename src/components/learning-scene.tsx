import { View } from 'react-native';

import { Asset } from './ui';
import type { LearningMotif } from './learning-motifs';

type Scene = Exclude<LearningMotif, 'sound'> | 'library' | 'food';
const scenes: Record<Scene, number> = {
  words: require('../../assets/graphics/bento/study.svg'),
  education: require('../../assets/graphics/bento/study.svg'),
  review: require('../../assets/graphics/bento/review.svg'),
  library: require('../../assets/graphics/bento/library.svg'),
  clock: require('../../assets/graphics/bento/time.svg'),
  compass: require('../../assets/graphics/bento/location.svg'),
  chat: require('../../assets/graphics/bento/chat.svg'),
  work: require('../../assets/graphics/bento/work.svg'),
  city: require('../../assets/graphics/bento/city.svg'),
  food: require('../../assets/graphics/bento/food.svg'),
};

/** Decorative learning compositions, separate from functional icons. */
export function LearningScene({ scene = 'words', width, height }: { scene?: Scene; width: number; height: number }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={{ width, height, flexShrink: 0 }}>
    <Asset source={scenes[scene]} width={width} height={height} />
  </View>;
}
