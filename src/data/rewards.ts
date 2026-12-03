import type { ActivityId } from '../config/access';

// Everything here is pure so it can be unit tested (tests/rewards.test.cjs).

export type Progress = {
  version: 1;
  /** Finished rounds per activity. */
  wins: Partial<Record<ActivityId, number>>;
  /** Sticker ids the child has already been shown, in the order earned. */
  seenStickers: string[];
  /** Local calendar days (YYYY-MM-DD) with at least one finished round, newest last, max 60. */
  playDays: string[];
  /** Child's first name for name mode: A–Z only, stored on this device only. */
  childName: string;
};

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  wins: {},
  seenStickers: [],
  playDays: [],
  childName: '',
};

export type Sticker = {
  id: string;
  emoji: string;
  label: string;
  /** Shown under an empty slot so a parent can tell how to earn it. */
  hint: string;
  activity?: ActivityId;
  earned: (p: Progress) => boolean;
};

const winsOf = (p: Progress, id: ActivityId) => p.wins[id] ?? 0;
export const totalWins = (p: Progress) =>
  Object.values(p.wins).reduce((sum, n) => sum + (n ?? 0), 0);

const firstWin = (activity: ActivityId, id: string, emoji: string, label: string, game: string): Sticker => ({
  id, emoji, label, activity, hint: `Finish ${game}`, earned: p => winsOf(p, activity) > 0,
});

export const STICKERS: Sticker[] = [
  firstWin('touch', 'star', '⭐', 'Star', 'Touch & Move'),
  firstWin('bubble', 'bubble', '🫧', 'Bubble', 'Bubble Pop'),
  firstWin('tracing', 'pencil', '✏️', 'Pencil', 'Letter Tracing'),
  firstWin('image', 'apple', '🍎', 'Apple', 'Picture Match'),
  firstWin('peekaboo', 'door', '🚪', 'Door', 'Peekaboo'),
  firstWin('lanes', 'rainbow', '🌈', 'Rainbow', 'Image Lanes'),
  firstWin('dressUp', 'tshirt', '👕', 'T-Shirt', 'Color Closet'),
  firstWin('bingo', 'bingo', '🎯', 'Bingo', 'Alphabet Bingo'),
  { id: 'music', emoji: '🎵', label: 'Music', hint: 'Play on 3 different days', earned: p => p.playDays.length >= 3 },
  { id: 'crown', emoji: '👑', label: 'Crown', hint: 'Finish 5 games', earned: p => totalWins(p) >= 5 },
  { id: 'rocket', emoji: '🚀', label: 'Rocket', hint: 'Finish 15 games', earned: p => totalWins(p) >= 15 },
  { id: 'heart', emoji: '💖', label: 'Heart', hint: 'Finish 30 games', earned: p => totalWins(p) >= 30 },
];

export const earnedStickerIds = (p: Progress) => STICKERS.filter(s => s.earned(p)).map(s => s.id);

// ---- Pet ---------------------------------------------------------------------------

export type PetStage = { level: number; emoji: string; name: string; minWins: number; line: string };

export const PET_STAGES: PetStage[] = [
  { level: 0, emoji: '🥚', name: 'Egg', minWins: 0, line: 'Something is inside! Play a game to warm me up.' },
  { level: 1, emoji: '🐣', name: 'Hatchling', minWins: 1, line: 'I hatched! Let’s play more letters!' },
  { level: 2, emoji: '🐥', name: 'Chick', minWins: 4, line: 'I’m growing! Letters make me strong.' },
  { level: 3, emoji: '🐤', name: 'Little Bird', minWins: 10, line: 'Look, I can almost fly!' },
  { level: 4, emoji: '🦜', name: 'Parrot', minWins: 20, line: 'I can say every letter with you!' },
  { level: 5, emoji: '🦚', name: 'Peacock', minWins: 40, line: 'You helped me grow all the way!' },
];

export const petStageFor = (p: Progress) =>
  [...PET_STAGES].reverse().find(stage => totalWins(p) >= stage.minWins) ?? PET_STAGES[0];

/** 0..1 progress toward the next stage; 1 at the final stage. */
export const petGrowth = (p: Progress) => {
  const stage = petStageFor(p);
  const next = PET_STAGES[stage.level + 1];
  if (!next) return 1;
  return (totalWins(p) - stage.minWins) / (next.minWins - stage.minWins);
};

// ---- Recording a win ---------------------------------------------------------------

export const dayKey = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export type WinResult = {
  progress: Progress;
  newStickers: Sticker[];
  petGrewTo: PetStage | null;
  /** Every third finished round gets a surprise parade. */
  surprise: boolean;
};

export const applyWin = (p: Progress, activity: ActivityId, now: Date): WinResult => {
  const today = dayKey(now);
  const next: Progress = {
    ...p,
    wins: { ...p.wins, [activity]: winsOf(p, activity) + 1 },
    playDays: p.playDays.includes(today) ? p.playDays : [...p.playDays, today].slice(-60),
  };
  const newStickers = STICKERS.filter(s => s.earned(next) && !p.seenStickers.includes(s.id));
  next.seenStickers = [...p.seenStickers, ...newStickers.map(s => s.id)];
  const before = petStageFor(p);
  const after = petStageFor(next);
  return {
    progress: next,
    newStickers,
    petGrewTo: after.level > before.level ? after : null,
    surprise: totalWins(next) % 3 === 0,
  };
};

// ---- Story map ---------------------------------------------------------------------

/** Journey order on the World Map: the free games first, then the rest. */
export const JOURNEY: ActivityId[] = ['touch', 'bubble', 'tracing', 'image', 'peekaboo', 'lanes', 'dressUp', 'bingo'];

/** The first open activity on the journey not yet finished, or null when all are done. */
export const nextAdventure = (p: Progress, isLocked: (id: ActivityId) => boolean) =>
  JOURNEY.find(id => !isLocked(id) && winsOf(p, id) === 0) ?? null;

// ---- Name mode and letter of the day -----------------------------------------------

export const cleanChildName = (raw: string) => raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);

/** Unique letters of the name, in the order they appear. */
export const nameLetters = (name: string) => [...new Set(cleanChildName(name).split(''))];

/** `count` distinct letters: the name's letters first (up to count), then random others. */
export const lettersWithName = (name: string, count: number, random: () => number = Math.random) => {
  const featured = nameLetters(name).slice(0, count);
  const rest = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !featured.includes(l));
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...featured, ...rest.slice(0, count - featured.length)];
};

/** Same letter for everyone on a given day, cycling through the alphabet. */
export const letterOfTheDay = (date: Date) => {
  const days = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return String.fromCharCode(65 + (((days * 7) % 26) + 26) % 26);
};
