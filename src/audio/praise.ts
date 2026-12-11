import { createAudioPlayer, AudioPlayer } from 'expo-audio';

// Spoken cheers in the girl's voice (recorded for Color Closet), shared by every game.
// Each clip has its own player, so a cheer never cuts off a letter or word and vice versa.
const CHEERS = [
  require('../../assets/sounds/dress-up/good-job.wav'),
  require('../../assets/sounds/dress-up/well-done.wav'),
  require('../../assets/sounds/dress-up/you-did-it.wav'),
  require('../../assets/sounds/dress-up/great-listening.wav'),
  require('../../assets/sounds/dress-up/thats-right.wav'),
  require('../../assets/sounds/dress-up/nice-work.wav'),
  require('../../assets/sounds/dress-up/perfect-match.wav'),
  require('../../assets/sounds/dress-up/hooray.wav'),
  require('../../assets/sounds/dress-up/you-found-it.wav'),
];

/** Roughly how long a cheer takes, so a game can wait before its next spoken prompt. */
export const CHEER_MS = 1100;
/** A cheer on every third correct answer. */
const CHEER_EVERY = 3;

const players: Record<number, AudioPlayer> = {};
let last = -1;
let correctCount = 0;
let pending: ReturnType<typeof setTimeout> | null = null;

/** Play one cheer (never the same one twice in a row) after `delayMs`. */
export const playCheer = (enabled: boolean, delayMs = 0) => {
  if (!enabled) return;
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    let index = Math.floor(Math.random() * CHEERS.length);
    if (index === last) index = (index + 1) % CHEERS.length;
    last = index;
    try {
      let player = players[index];
      if (!player) {
        player = createAudioPlayer(CHEERS[index]);
        players[index] = player;
      } else if (player.isLoaded) {
        player.seekTo(0);
      }
      player.play();
    } catch (error) {
      console.warn('[Praise] could not play a cheer:', error);
    }
  }, delayMs);
};

/**
 * Call on every correct answer. Every third one gets a cheer after `delayMs`.
 * Returns how much extra time the game should leave before its next prompt (0 when no cheer).
 */
export const cheerOnCorrect = (enabled: boolean, delayMs: number): number => {
  correctCount += 1;
  if (!enabled || correctCount % CHEER_EVERY !== 0) return 0;
  playCheer(true, delayMs);
  return CHEER_MS;
};

/** Stop a cheer that hasn't started yet (e.g. when leaving a game). */
export const cancelCheer = () => {
  if (pending) clearTimeout(pending);
  pending = null;
};
