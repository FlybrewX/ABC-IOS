import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ActivityId } from '../config/access';
import { addLetterPractice, applyWin, cleanChildName, EMPTY_PROGRESS, markActivityTried, Progress, WinResult } from '../data/rewards';

const PROGRESS_KEY = '@abc_touch_move_progress';

export const loadProgress = async (): Promise<Progress> => {
  try {
    const stored = await AsyncStorage.getItem(PROGRESS_KEY);
    return stored ? { ...EMPTY_PROGRESS, ...JSON.parse(stored) } : EMPTY_PROGRESS;
  } catch (error) {
    console.warn('[Progress] load failed:', error);
    return EMPTY_PROGRESS;
  }
};

const saveProgress = async (progress: Progress) => {
  try {
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('[Progress] save failed:', error);
  }
};

// Writes run one after another so two quick wins never overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
const serial = <T,>(task: () => Promise<T>): Promise<T> => {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
};

export const setChildName = (name: string) =>
  serial(async () => {
    const progress = await loadProgress();
    const updated = { ...progress, childName: cleanChildName(name) };
    await saveProgress(updated);
    return updated;
  });

export const resetProgress = () =>
  serial(async () => {
    // Keep the name, and keep free tries used so a reset doesn't hand out new ones.
    const { childName, triedActivities } = await loadProgress();
    await saveProgress({ ...EMPTY_PROGRESS, childName, triedActivities });
  });

// ---- Win events ---------------------------------------------------------------------

type WinListener = (result: WinResult) => void;
const listeners = new Set<WinListener>();

export const onWinCelebration = (listener: WinListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Call once when a child finishes a round. Records it, then lets the reward overlay
 * show any new sticker, pet growth, or surprise parade.
 */
export const celebrateWin = (activity: ActivityId) => {
  void serial(async () => {
    const result = applyWin(await loadProgress(), activity, new Date());
    await saveProgress(result.progress);
    listeners.forEach(listener => listener(result));
  });
};

// ---- Letter practice and free tries ------------------------------------------------

let pendingLetters: string[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Call when the child gets a letter right. Answers are saved in small batches so quick
 * games (Bubble Pop) don't write to storage on every tap.
 */
export const recordLetter = (letter: string) => {
  pendingLetters.push(letter);
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const batch = pendingLetters;
    pendingLetters = [];
    void serial(async () => saveProgress(addLetterPractice(await loadProgress(), batch)));
  }, 1500);
};

export const spendActivityTry = (activity: ActivityId) =>
  serial(async () => {
    const updated = markActivityTried(await loadProgress(), activity);
    await saveProgress(updated);
    return updated;
  });
