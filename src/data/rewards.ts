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
  /** Correct answers per letter (A–Z) across all letter games, for the parent report. */
  letters: Record<string, number>;
  /** Locked games the child has already had their one free try of. */
  triedActivities: ActivityId[];
  /** Rounds finished today, for the daily goal on Home. */
  dailyWins: { day: string; count: number };
};

export const EMPTY_PROGRESS: Progress = {
  version: 1,
  wins: {},
  seenStickers: [],
  playDays: [],
  childName: '',
  letters: {},
  triedActivities: [],
  dailyWins: { day: '', count: 0 },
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
  firstWin('monster', 'cookie', '🍪', 'Cookie', 'Hungry Monster'),
  firstWin('memory', 'cards', '🃏', 'Cards', 'Memory Cards'),
  firstWin('train', 'train', '🚂', 'Train', 'Alphabet Train'),
  firstWin('catcher', 'shooting-star', '🌠', 'Shooting Star', 'Star Catcher'),
  firstWin('drums', 'drum', '🥁', 'Drum', 'Echo Drums'),
  firstWin('garden', 'flower', '🌻', 'Sunflower', 'Letter Garden'),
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
  /** This win completed today's goal. */
  dailyGoalReached: boolean;
};

// ---- Daily goal and streak -------------------------------------------------------

/** Finished rounds that fill today's three stars on Home. */
export const DAILY_GOAL = 3;

export const todayWinCount = (p: Progress, now: Date) =>
  p.dailyWins && p.dailyWins.day === dayKey(now) ? p.dailyWins.count : 0;

/** Days in a row with a finished round, ending today (or yesterday, if today has no win yet). */
export const playStreak = (p: Progress, now: Date) => {
  const days = new Set(p.playDays);
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(date))) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(date))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
};

export const applyWin = (p: Progress, activity: ActivityId, now: Date): WinResult => {
  const today = dayKey(now);
  const next: Progress = {
    ...p,
    wins: { ...p.wins, [activity]: winsOf(p, activity) + 1 },
    playDays: p.playDays.includes(today) ? p.playDays : [...p.playDays, today].slice(-60),
    dailyWins: { day: today, count: todayWinCount(p, now) + 1 },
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
    dailyGoalReached: next.dailyWins.count === DAILY_GOAL,
  };
};

// ---- Story map ---------------------------------------------------------------------

/** Journey order on the World Map: the free games first, then the rest. */
export const JOURNEY: ActivityId[] = [
  'touch', 'bubble', 'tracing', 'image', 'monster', 'garden', 'peekaboo', 'memory', 'catcher', 'lanes', 'train', 'drums', 'dressUp', 'bingo',
];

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

// ---- Parent report -----------------------------------------------------------------

export const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Adds one correct answer for each given letter (non A–Z input is ignored). */
export const addLetterPractice = (p: Progress, letters: string[]): Progress => {
  const counts = { ...p.letters };
  letters.forEach(raw => {
    const letter = raw.toUpperCase();
    if (letter.length === 1 && letter >= 'A' && letter <= 'Z') counts[letter] = (counts[letter] ?? 0) + 1;
  });
  return { ...p, letters: counts };
};

export type LetterLevel = 'new' | 'practicing' | 'strong';
/** 'strong' after 8 correct answers: enough repetition across games to count as known. */
export const STRONG_LETTER_COUNT = 8;
export const letterLevel = (count: number): LetterLevel =>
  count >= STRONG_LETTER_COUNT ? 'strong' : count > 0 ? 'practicing' : 'new';

export const letterSummary = (p: Progress) => {
  const levels = ALPHABET_LETTERS.map(l => letterLevel(p.letters[l] ?? 0));
  return {
    strong: levels.filter(l => l === 'strong').length,
    practicing: levels.filter(l => l === 'practicing').length,
    fresh: levels.filter(l => l === 'new').length,
  };
};

/** The `count` least practised letters, alphabetical among equals. */
export const lettersToPractice = (p: Progress, count = 3) =>
  [...ALPHABET_LETTERS].sort((a, b) => (p.letters[a] ?? 0) - (p.letters[b] ?? 0)).slice(0, count);

/** The last `count` days ending today, oldest first, with whether the child played. */
export const recentDays = (p: Progress, today: Date, count = 7) =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (count - 1 - i));
    return { key: dayKey(date), weekday: 'SMTWTFS'[date.getDay()], played: p.playDays.includes(dayKey(date)) };
  });

/** Games with at least one finished round, most played first (journey order among equals). */
export const favouriteGames = (p: Progress) =>
  JOURNEY.map(id => ({ id, wins: winsOf(p, id) }))
    .filter(g => g.wins > 0)
    .sort((a, b) => b.wins - a.wins);

// ---- Try a locked game once --------------------------------------------------------

export const canTryActivity = (p: Progress, id: ActivityId) => !p.triedActivities.includes(id);

export const markActivityTried = (p: Progress, id: ActivityId): Progress =>
  p.triedActivities.includes(id) ? p : { ...p, triedActivities: [...p.triedActivities, id] };
