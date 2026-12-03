import type { ImageSourcePropType } from 'react-native';

// Sticker artwork by id (see STICKERS in rewards.ts). Kept apart from rewards.ts so that
// file stays free of asset requires and can run in unit tests.
export const STICKER_IMAGES: Record<string, ImageSourcePropType> = {
  star: require('../../assets/images/stickers/sticker-star.png'),
  bubble: require('../../assets/images/stickers/sticker-bubble.png'),
  pencil: require('../../assets/images/stickers/sticker-pencil.png'),
  apple: require('../../assets/images/stickers/sticker-apple.png'),
  door: require('../../assets/images/stickers/sticker-door.png'),
  rainbow: require('../../assets/images/stickers/sticker-rainbow.png'),
  tshirt: require('../../assets/images/stickers/sticker-tshirt.png'),
  bingo: require('../../assets/images/stickers/sticker-bingo.png'),
  music: require('../../assets/images/stickers/sticker-music.png'),
  crown: require('../../assets/images/stickers/sticker-crown.png'),
  rocket: require('../../assets/images/stickers/sticker-rocket.png'),
  heart: require('../../assets/images/stickers/sticker-heart.png'),
  cookie: require('../../assets/images/stickers/sticker-cookie.png'),
  cards: require('../../assets/images/stickers/sticker-cards.png'),
  train: require('../../assets/images/stickers/sticker-train.png'),
  'shooting-star': require('../../assets/images/stickers/sticker-shooting-star.png'),
  drum: require('../../assets/images/stickers/sticker-drum.png'),
  flower: require('../../assets/images/stickers/sticker-flower.png'),
};

export const STICKER_SLOT_IMAGE: ImageSourcePropType = require('../../assets/images/stickers/sticker-slot.png');
export const STICKER_BOOK_BACKGROUND: ImageSourcePropType = require('../../assets/images/stickers/sticker-book-bg.png');
export const LOCK_BADGE_IMAGE: ImageSourcePropType = require('../../assets/images/ui/lock-badge.png');
