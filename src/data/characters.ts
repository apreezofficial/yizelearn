import type {ImageSourcePropType} from 'react-native';

/** The illustrated characters. Portraits stand in for people without a photo; scenes decorate screens. */
const AVATARS: ImageSourcePropType[] = [
  require('../assets/characters/avatar-1.png'),
  require('../assets/characters/avatar-2.png'),
  require('../assets/characters/avatar-3.png'),
  require('../assets/characters/avatar-4.png'),
  require('../assets/characters/avatar-5.png'),
  require('../assets/characters/avatar-6.png'),
  require('../assets/characters/avatar-7.png'),
  require('../assets/characters/avatar-8.png'),
];

/** The same name always gives the same face, on every screen and every visit. Matches the website. */
export function avatarFor(seed: string): ImageSourcePropType {
  /* eslint-disable no-bitwise -- 32-bit hashing, exactly as the website does it */
  // FNV-1a, then a final mix, so similar names still get different faces.
  let h = 2166136261;
  for (const ch of seed.trim().toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return AVATARS[(h >>> 0) % AVATARS.length];
  /* eslint-enable no-bitwise */
}

export const scenes = {
  teacherBoard: require('../assets/characters/teacher-board.png') as ImageSourcePropType,
  teacherPython: require('../assets/characters/teacher-python.png') as ImageSourcePropType,
  learnerLiveClass: require('../assets/characters/learner-live-class.png') as ImageSourcePropType,
  learnerPythonClass: require('../assets/characters/learner-python-class.png') as ImageSourcePropType,
};
