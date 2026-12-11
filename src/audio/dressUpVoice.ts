import { createAudioPlayer, type AudioPlayer, type AudioSource } from 'expo-audio';
import type { DressUpColor, DressUpItemId } from '../data/dressUpColors';
import { initAudio } from './audio';

// Static references ensure every prompt is included in native and offline builds.
const PROMPTS: Record<DressUpItemId, Record<DressUpColor['id'], AudioSource>> = {
  skirt: {
    red: require('../../assets/sounds/dress-up/skirt-red.wav'),
    blue: require('../../assets/sounds/dress-up/skirt-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/skirt-yellow.wav'),
    green: require('../../assets/sounds/dress-up/skirt-green.wav'),
    orange: require('../../assets/sounds/dress-up/skirt-orange.wav'),
    purple: require('../../assets/sounds/dress-up/skirt-purple.wav'),
    pink: require('../../assets/sounds/dress-up/skirt-pink.wav'),
    brown: require('../../assets/sounds/dress-up/skirt-brown.wav'),
    black: require('../../assets/sounds/dress-up/skirt-black.wav'),
    white: require('../../assets/sounds/dress-up/skirt-white.wav'),
  },
  hat: {
    red: require('../../assets/sounds/dress-up/hat-red.wav'),
    blue: require('../../assets/sounds/dress-up/hat-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/hat-yellow.wav'),
    green: require('../../assets/sounds/dress-up/hat-green.wav'),
    orange: require('../../assets/sounds/dress-up/hat-orange.wav'),
    purple: require('../../assets/sounds/dress-up/hat-purple.wav'),
    pink: require('../../assets/sounds/dress-up/hat-pink.wav'),
    brown: require('../../assets/sounds/dress-up/hat-brown.wav'),
    black: require('../../assets/sounds/dress-up/hat-black.wav'),
    white: require('../../assets/sounds/dress-up/hat-white.wav'),
  },
  tshirt: {
    red: require('../../assets/sounds/dress-up/tshirt-red.wav'),
    blue: require('../../assets/sounds/dress-up/tshirt-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/tshirt-yellow.wav'),
    green: require('../../assets/sounds/dress-up/tshirt-green.wav'),
    orange: require('../../assets/sounds/dress-up/tshirt-orange.wav'),
    purple: require('../../assets/sounds/dress-up/tshirt-purple.wav'),
    pink: require('../../assets/sounds/dress-up/tshirt-pink.wav'),
    brown: require('../../assets/sounds/dress-up/tshirt-brown.wav'),
    black: require('../../assets/sounds/dress-up/tshirt-black.wav'),
    white: require('../../assets/sounds/dress-up/tshirt-white.wav'),
  },
  pants: {
    red: require('../../assets/sounds/dress-up/pants-red.wav'),
    blue: require('../../assets/sounds/dress-up/pants-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/pants-yellow.wav'),
    green: require('../../assets/sounds/dress-up/pants-green.wav'),
    orange: require('../../assets/sounds/dress-up/pants-orange.wav'),
    purple: require('../../assets/sounds/dress-up/pants-purple.wav'),
    pink: require('../../assets/sounds/dress-up/pants-pink.wav'),
    brown: require('../../assets/sounds/dress-up/pants-brown.wav'),
    black: require('../../assets/sounds/dress-up/pants-black.wav'),
    white: require('../../assets/sounds/dress-up/pants-white.wav'),
  },
  shoes: {
    red: require('../../assets/sounds/dress-up/shoes-red.wav'),
    blue: require('../../assets/sounds/dress-up/shoes-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/shoes-yellow.wav'),
    green: require('../../assets/sounds/dress-up/shoes-green.wav'),
    orange: require('../../assets/sounds/dress-up/shoes-orange.wav'),
    purple: require('../../assets/sounds/dress-up/shoes-purple.wav'),
    pink: require('../../assets/sounds/dress-up/shoes-pink.wav'),
    brown: require('../../assets/sounds/dress-up/shoes-brown.wav'),
    black: require('../../assets/sounds/dress-up/shoes-black.wav'),
    white: require('../../assets/sounds/dress-up/shoes-white.wav'),
  },
  cap: {
    red: require('../../assets/sounds/dress-up/cap-red.wav'),
    blue: require('../../assets/sounds/dress-up/cap-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/cap-yellow.wav'),
    green: require('../../assets/sounds/dress-up/cap-green.wav'),
    orange: require('../../assets/sounds/dress-up/cap-orange.wav'),
    purple: require('../../assets/sounds/dress-up/cap-purple.wav'),
    pink: require('../../assets/sounds/dress-up/cap-pink.wav'),
    brown: require('../../assets/sounds/dress-up/cap-brown.wav'),
    black: require('../../assets/sounds/dress-up/cap-black.wav'),
    white: require('../../assets/sounds/dress-up/cap-white.wav'),
  },
  gloves: {
    red: require('../../assets/sounds/dress-up/gloves-red.wav'),
    blue: require('../../assets/sounds/dress-up/gloves-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/gloves-yellow.wav'),
    green: require('../../assets/sounds/dress-up/gloves-green.wav'),
    orange: require('../../assets/sounds/dress-up/gloves-orange.wav'),
    purple: require('../../assets/sounds/dress-up/gloves-purple.wav'),
    pink: require('../../assets/sounds/dress-up/gloves-pink.wav'),
    brown: require('../../assets/sounds/dress-up/gloves-brown.wav'),
    black: require('../../assets/sounds/dress-up/gloves-black.wav'),
    white: require('../../assets/sounds/dress-up/gloves-white.wav'),
  },
  socks: {
    red: require('../../assets/sounds/dress-up/socks-red.wav'),
    blue: require('../../assets/sounds/dress-up/socks-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/socks-yellow.wav'),
    green: require('../../assets/sounds/dress-up/socks-green.wav'),
    orange: require('../../assets/sounds/dress-up/socks-orange.wav'),
    purple: require('../../assets/sounds/dress-up/socks-purple.wav'),
    pink: require('../../assets/sounds/dress-up/socks-pink.wav'),
    brown: require('../../assets/sounds/dress-up/socks-brown.wav'),
    black: require('../../assets/sounds/dress-up/socks-black.wav'),
    white: require('../../assets/sounds/dress-up/socks-white.wav'),
  },
  headphones: {
    red: require('../../assets/sounds/dress-up/headphones-red.wav'),
    blue: require('../../assets/sounds/dress-up/headphones-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/headphones-yellow.wav'),
    green: require('../../assets/sounds/dress-up/headphones-green.wav'),
    orange: require('../../assets/sounds/dress-up/headphones-orange.wav'),
    purple: require('../../assets/sounds/dress-up/headphones-purple.wav'),
    pink: require('../../assets/sounds/dress-up/headphones-pink.wav'),
    brown: require('../../assets/sounds/dress-up/headphones-brown.wav'),
    black: require('../../assets/sounds/dress-up/headphones-black.wav'),
    white: require('../../assets/sounds/dress-up/headphones-white.wav'),
  },
  sunglasses: {
    red: require('../../assets/sounds/dress-up/sunglasses-red.wav'),
    blue: require('../../assets/sounds/dress-up/sunglasses-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/sunglasses-yellow.wav'),
    green: require('../../assets/sounds/dress-up/sunglasses-green.wav'),
    orange: require('../../assets/sounds/dress-up/sunglasses-orange.wav'),
    purple: require('../../assets/sounds/dress-up/sunglasses-purple.wav'),
    pink: require('../../assets/sounds/dress-up/sunglasses-pink.wav'),
    brown: require('../../assets/sounds/dress-up/sunglasses-brown.wav'),
    black: require('../../assets/sounds/dress-up/sunglasses-black.wav'),
    white: require('../../assets/sounds/dress-up/sunglasses-white.wav'),
  },
  watch: {
    red: require('../../assets/sounds/dress-up/watch-red.wav'),
    blue: require('../../assets/sounds/dress-up/watch-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/watch-yellow.wav'),
    green: require('../../assets/sounds/dress-up/watch-green.wav'),
    orange: require('../../assets/sounds/dress-up/watch-orange.wav'),
    purple: require('../../assets/sounds/dress-up/watch-purple.wav'),
    pink: require('../../assets/sounds/dress-up/watch-pink.wav'),
    brown: require('../../assets/sounds/dress-up/watch-brown.wav'),
    black: require('../../assets/sounds/dress-up/watch-black.wav'),
    white: require('../../assets/sounds/dress-up/watch-white.wav'),
  },
  bag: {
    red: require('../../assets/sounds/dress-up/bag-red.wav'),
    blue: require('../../assets/sounds/dress-up/bag-blue.wav'),
    yellow: require('../../assets/sounds/dress-up/bag-yellow.wav'),
    green: require('../../assets/sounds/dress-up/bag-green.wav'),
    orange: require('../../assets/sounds/dress-up/bag-orange.wav'),
    purple: require('../../assets/sounds/dress-up/bag-purple.wav'),
    pink: require('../../assets/sounds/dress-up/bag-pink.wav'),
    brown: require('../../assets/sounds/dress-up/bag-brown.wav'),
    black: require('../../assets/sounds/dress-up/bag-black.wav'),
    white: require('../../assets/sounds/dress-up/bag-white.wav'),
  },
};

const PRAISES = [
  { text: 'Good job!', source: require('../../assets/sounds/dress-up/good-job.wav') },
  { text: 'Well done!', source: require('../../assets/sounds/dress-up/well-done.wav') },
  { text: 'You did it!', source: require('../../assets/sounds/dress-up/you-did-it.wav') },
  { text: 'Great listening!', source: require('../../assets/sounds/dress-up/great-listening.wav') },
  { text: "That's right!", source: require('../../assets/sounds/dress-up/thats-right.wav') },
  { text: 'Nice work!', source: require('../../assets/sounds/dress-up/nice-work.wav') },
  { text: 'Perfect match!', source: require('../../assets/sounds/dress-up/perfect-match.wav') },
  { text: 'Hooray!', source: require('../../assets/sounds/dress-up/hooray.wav') },
  { text: 'You found it!', source: require('../../assets/sounds/dress-up/you-found-it.wav') },
] as const;
const COMPLETION: AudioSource = require('../../assets/sounds/dress-up/outfit-ready.wav');
const CHARACTER_CHOICE: AudioSource = require('../../assets/sounds/dress-up/choose-character.wav');

export const getDressUpPraise = (step: number): string => PRAISES[step % PRAISES.length].text;

type PromptPlayback = {
  player: AudioPlayer;
  subscription: { remove: () => void } | null;
};

let playback: PromptPlayback | null = null;
let requestId = 0;
let repeatTimer: ReturnType<typeof setTimeout> | null = null;
let playbackTimer: ReturnType<typeof setTimeout> | null = null;
const PROMPT_REPEAT_DELAY_MS = 4000;
const PRAISE_PLAYBACK_TIMEOUT_MS = 8000;

const releasePlayer = () => {
  if (playbackTimer !== null) clearTimeout(playbackTimer);
  playbackTimer = null;
  const previous = playback;
  playback = null;
  if (!previous) return;
  try { previous.subscription?.remove(); } catch {}
  try { previous.player.pause(); } catch {}
  try { previous.player.remove(); } catch {}
};

export const stopDressUpPrompt = () => {
  requestId += 1;
  if (repeatTimer !== null) clearTimeout(repeatTimer);
  repeatTimer = null;
  releasePlayer();
};

const playRecordedVoice = async (
  source: AudioSource,
  enabled = true,
  onError?: () => void,
  repeat = false,
  onFinished?: () => void,
): Promise<void> => {
  stopDressUpPrompt();
  if (!enabled) { onFinished?.(); return; }
  const request = requestId;
  let finished = false;
  let started = false;
  const finish = (failed = false) => {
    if (finished || request !== requestId) return;
    finished = true;
    if (failed) stopDressUpPrompt();
    else releasePlayer();
    if (failed) onError?.();
    onFinished?.();
  };
  // Include loading/initialization in the watchdog. A failed praise recording
  // must release the celebration instead of leaving the child stuck forever.
  if (onFinished) playbackTimer = setTimeout(() => finish(true), PRAISE_PLAYBACK_TIMEOUT_MS);
  try {
    await initAudio();
    // A drop, replay, or navigation can cancel playback while audio initializes.
    if (request !== requestId) return;
    const player = createAudioPlayer(source, { updateInterval: 100 });
    const current: PromptPlayback = { player, subscription: null };
    playback = current;
    current.subscription = player.addListener('playbackStatusUpdate', status => {
      if (request !== requestId || playback !== current) return;
      if (onFinished && !started && status.currentTime > 0) {
        started = true;
        if (playbackTimer !== null) clearTimeout(playbackTimer);
        // A slow load must not consume the time allowed for the full phrase.
        playbackTimer = setTimeout(() => finish(true), PRAISE_PLAYBACK_TIMEOUT_MS);
      }
      if (status.error) {
        finish(true);
      } else if (status.didJustFinish) {
        finish();
        if (repeat) {
          // Wait until the complete color + item prompt ends before repeating.
          repeatTimer = setTimeout(() => {
            if (request !== requestId) return;
            repeatTimer = null;
            void playRecordedVoice(source, true, onError, true);
          }, PROMPT_REPEAT_DELAY_MS);
        }
      }
    });
    if (request !== requestId) {
      current.subscription.remove();
      return;
    }
    player.play();
  } catch (error) {
    if (request !== requestId) return;
    console.warn('[DressUp] Could not play recorded voice:', error);
    finish(true);
  }
};

export const playDressUpPrompt = (
  item: DressUpItemId,
  color: DressUpColor['id'],
  enabled = true,
  onError?: () => void,
): Promise<void> => playRecordedVoice(PROMPTS[item][color], enabled, onError, true);

export const playDressUpCompletion = (enabled = true): Promise<void> =>
  playRecordedVoice(COMPLETION, enabled);

export const playDressUpSelection = (enabled = true): Promise<void> =>
  playRecordedVoice(CHARACTER_CHOICE, enabled);

// Use the outfit step to keep spoken and visible praise together after resume.
// onFinished runs after playback (or an unavailable/muted recording), never on
// explicit cancellation. The returned promise still reports playback setup.
export const playDressUpPraise = (step: number, enabled = true, onFinished?: () => void): Promise<void> =>
  playRecordedVoice(PRAISES[step % PRAISES.length].source, enabled, undefined, false, onFinished);

