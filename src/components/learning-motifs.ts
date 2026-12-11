export type LearningMotif = 'words' | 'sound' | 'chat' | 'compass' | 'clock' | 'education' | 'city' | 'work' | 'review';

const topicMotifs: Readonly<Record<string, Exclude<LearningMotif, 'sound'>>> = {
  'a1-time-frequency': 'clock',
  'a1-location-movement': 'compass',
  'a1-communication-feelings': 'chat',
  'a2-education': 'education',
  'a2-work-jobs': 'work',
  'a2-town-shopping': 'city',
};

/** Catalogue IDs are stable; saved folders can also supply the display topic. */
export function collectionMotif(topic: string): Exclude<LearningMotif, 'sound'> {
  const value = topic.trim().toLocaleLowerCase('vi-VN');
  if (topicMotifs[value]) return topicMotifs[value];
  if (/time|frequency|thời gian|tần suất/.test(value)) return 'clock';
  if (/location|place|movement|position|vị trí|di chuyển/.test(value)) return 'compass';
  if (/communication|emotion|feelings|social|giao tiếp|cảm xúc/.test(value)) return 'chat';
  if (/education|study|học tập/.test(value)) return 'education';
  if (/work|jobs|công việc|nghề nghiệp/.test(value)) return 'work';
  if (/town|city|shopping|thành phố|mua sắm/.test(value)) return 'city';
  return 'words';
}
