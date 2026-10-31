import { createAudioPlayer, type AudioPlayer, type AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';
import { getSoundFile, initAudio } from './audio';
import type { BingoCelebrationId } from '../data/bingoCelebration';

export type BingoSetupInstruction = 'letters' | 'board';

const NARRATION: Record<'welcome' | BingoSetupInstruction, AudioSource> = {
  welcome: require('../../assets/sounds/bingo/welcome.wav'),
  letters: require('../../assets/sounds/bingo/pick-letters.wav'),
  board: require('../../assets/sounds/bingo/pick-board.wav'),
};
const CORRECT_FEEDBACK: AudioSource = require('../../assets/sounds/bingo/correct.wav');
const BINGO_WIN: AudioSource = require('../../assets/sounds/bingo/yay-bingo.wav');
const CELEBRATIONS: Record<BingoCelebrationId, AudioSource> = {
  'good-job': require('../../assets/sounds/dress-up/good-job.wav'),
  'well-done': require('../../assets/sounds/dress-up/well-done.wav'),
  'you-did-it': require('../../assets/sounds/dress-up/you-did-it.wav'),
  'great-listening': require('../../assets/sounds/dress-up/great-listening.wav'),
  'thats-right': require('../../assets/sounds/dress-up/thats-right.wav'),
  'nice-work': require('../../assets/sounds/dress-up/nice-work.wav'),
  'perfect-match': require('../../assets/sounds/dress-up/perfect-match.wav'),
  hooray: require('../../assets/sounds/dress-up/hooray.wav'),
  'you-found-it': require('../../assets/sounds/dress-up/you-found-it.wav'),
};

/** A single cancellable channel for calls, replays, feedback, and celebration. */
export const createBingoAudio = () => {
  let generation = 0;
  let setupRequest = 0;
  let welcomePlayback: Promise<boolean> | null = null;
  let release: (() => void) | null = null;
  let speechBarrier: Promise<unknown> = Promise.resolve();

  const stop = () => {
    generation += 1;
    setupRequest += 1;
    welcomePlayback = null;
    release?.();
    release = null;
    // Serialize native speech cancellation so a late stop cannot cut off a replay.
    speechBarrier = speechBarrier.then(() => Speech.stop()).catch(() => {});
  };

  const recorded = (source: AudioSource, request: number, volume: number): Promise<boolean> => new Promise(resolve => {
    let player: AudioPlayer | null = null;
    let subscription: { remove: () => void } | null = null;
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { subscription?.remove(); } catch {}
      try { player?.pause(); } catch {}
      try { player?.remove(); } catch {}
      if (request === generation) release = null;
      resolve(success);
    };
    // Loading errors and blocked browser autoplay must never lock the game.
    const timer = setTimeout(() => finish(false), 8000);
    release = () => finish(false);
    try {
      player = createAudioPlayer(source, { updateInterval: 100 });
      player.volume = volume;
      subscription = player.addListener('playbackStatusUpdate', status => {
        if (request !== generation) return;
        if (status.error) finish(false);
        else if (status.didJustFinish) finish(true);
      });
      player.play();
    } catch { finish(false); }
  });

  const spoken = async (text: string, request: number): Promise<boolean> => {
    // Prefer a device's US voice. A locale request is still supplied when voice
    // discovery is delayed (common on the web before the first interaction).
    let voice: string | undefined;
    let voiceTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const voices = await Promise.race([
        Speech.getAvailableVoicesAsync(),
        new Promise<Speech.Voice[]>(resolve => { voiceTimer = setTimeout(() => resolve([]), 1500); }),
      ]);
      voice = voices.find(item => item.language.replace('_', '-').toLowerCase() === 'en-us')?.identifier;
    } catch {} finally { clearTimeout(voiceTimer); }
    if (request !== generation) return false;
    return new Promise(resolve => {
      let settled = false;
      const finish = (success: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (request === generation) release = null;
        resolve(success);
      };
      const timer = setTimeout(() => {
        if (request !== generation) return;
        finish(false);
        stop();
      }, 10000);
      release = () => finish(false);
      try {
        Speech.speak(text, {
          language: 'en-US', voice, rate: 0.8,
          onDone: () => finish(true), onStopped: () => finish(false), onError: () => finish(false),
        });
      } catch { finish(false); }
    });
  };

  const play = async (source: AudioSource | null, fallback: string | null, enabled: boolean, volume = 1): Promise<boolean> => {
    stop();
    const request = generation;
    if (!enabled) return true;
    await speechBarrier;
    if (request !== generation) return false;
    try { await initAudio(); } catch {}
    if (request !== generation) return false;
    if (source && await recorded(source, request, volume)) return true;
    if (request !== generation || !fallback) return false;
    return spoken(fallback, request);
  };

  return {
    stop,
    playWelcome: (enabled: boolean) => {
      const playback = play(NARRATION.welcome, null, enabled);
      welcomePlayback = playback;
      void playback.then(() => { if (welcomePlayback === playback) welcomePlayback = null; });
      return playback;
    },
    playInstruction: async (instruction: BingoSetupInstruction, enabled: boolean): Promise<boolean> => {
      if (!enabled) { stop(); return true; }
      const request = ++setupRequest;
      // Do not cut off the greeting with the first page's automatic instruction.
      // Page changes replace the pending instruction; starting/leaving cancels it.
      if (welcomePlayback) await welcomePlayback;
      if (request !== setupRequest) return false;
      return play(NARRATION[instruction], null, true);
    },
    playLetter: (letter: string, enabled: boolean) =>
      play(getSoundFile(letter), `Find the letter ${letter === 'Z' ? 'zee' : letter}.`, enabled),
    playFeedback: (kind: 'correct' | 'wrong' | 'sparkle', enabled: boolean) =>
      play(kind === 'correct' ? CORRECT_FEEDBACK : getSoundFile(kind), null, enabled, kind === 'correct' ? 0.25 : 1),
    playCelebration: (phrase: BingoCelebrationId, enabled: boolean) =>
      play(CELEBRATIONS[phrase], null, enabled),
    playBingoWin: (enabled: boolean) => play(BINGO_WIN, null, enabled),
  };
};
