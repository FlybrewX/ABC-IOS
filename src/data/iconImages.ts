import type { ImageSourcePropType } from 'react-native';

// Drawn artwork that replaces phone emoji (see docs/chatgpt-prompts-all-icons.md).
// Kept apart from rewards.ts so that file stays free of asset requires and can run in unit tests.

/** Pet artwork by PET_STAGES level (0 egg … 5 peacock). */
export const PET_IMAGES: ImageSourcePropType[] = [
  require('../../assets/images/pet/pet-0-egg.png'),
  require('../../assets/images/pet/pet-1-hatchling.png'),
  require('../../assets/images/pet/pet-2-chick.png'),
  require('../../assets/images/pet/pet-3-little-bird.png'),
  require('../../assets/images/pet/pet-4-parrot.png'),
  require('../../assets/images/pet/pet-5-peacock.png'),
];

/** The surprise parade: every animal faces right. */
export const PARADE_IMAGES: { id: string; image: ImageSourcePropType }[] = [
  { id: 'lion', image: require('../../assets/images/parade/parade-lion.png') },
  { id: 'elephant', image: require('../../assets/images/parade/parade-elephant.png') },
  { id: 'giraffe', image: require('../../assets/images/parade/parade-giraffe.png') },
  { id: 'panda', image: require('../../assets/images/parade/parade-panda.png') },
  { id: 'frog', image: require('../../assets/images/parade/parade-frog.png') },
  { id: 'fox', image: require('../../assets/images/parade/parade-fox.png') },
  { id: 'penguin', image: require('../../assets/images/parade/parade-penguin.png') },
  { id: 'turtle', image: require('../../assets/images/parade/parade-turtle.png') },
];

export const ICONS = {
  guideHand: require('../../assets/images/icons/guide-hand.png') as ImageSourcePropType,
  goalStarOn: require('../../assets/images/icons/goal-star-on.png') as ImageSourcePropType,
  goalStarOff: require('../../assets/images/icons/goal-star-off.png') as ImageSourcePropType,
  streakFlame: require('../../assets/images/icons/streak-flame.png') as ImageSourcePropType,
  musicOn: require('../../assets/images/icons/icon-music-on.png') as ImageSourcePropType,
  musicOff: require('../../assets/images/icons/icon-music-off.png') as ImageSourcePropType,
  progress: require('../../assets/images/icons/icon-progress.png') as ImageSourcePropType,
  settings: require('../../assets/images/icons/icon-settings.png') as ImageSourcePropType,
  sound: require('../../assets/images/icons/icon-sound.png') as ImageSourcePropType,
  bubbleMissPuff: require('../../assets/images/icons/bubble-miss-puff.png') as ImageSourcePropType,
  dailyGoal: require('../../assets/images/icons/reward-daily-goal.png') as ImageSourcePropType,
  winStars: require('../../assets/images/icons/win-stars.png') as ImageSourcePropType,
  winTrophy: require('../../assets/images/icons/win-trophy.png') as ImageSourcePropType,
  unlock: require('../../assets/images/icons/icon-unlock.png') as ImageSourcePropType,
  sing: require('../../assets/images/icons/icon-sing.png') as ImageSourcePropType,
  note1: require('../../assets/images/icons/note-1.png') as ImageSourcePropType,
  note2: require('../../assets/images/icons/note-2.png') as ImageSourcePropType,
  party: require('../../assets/images/icons/icon-party.png') as ImageSourcePropType,
  sparkle: require('../../assets/images/icons/icon-sparkle.png') as ImageSourcePropType,
  balloon: require('../../assets/images/icons/icon-balloon.png') as ImageSourcePropType,
};

/** An emoji used as floating decoration, mapped to its drawn art (null when there is none). */
export const DECO_ICONS: Record<string, ImageSourcePropType | undefined> = {
  '⭐': ICONS.goalStarOn,
  '🎈': ICONS.balloon,
  '✨': ICONS.sparkle,
};
