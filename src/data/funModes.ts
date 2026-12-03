// Round generators for Hungry Monster, Memory Cards and Alphabet Train.
// Pure functions so they can be unit tested (tests/funModes.test.cjs).

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

type Random = () => number;

const shuffle = <T,>(items: T[], random: Random): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** Distinct random letters, never including any in `exclude`. */
const pickLetters = (count: number, exclude: string[], random: Random) =>
  shuffle(ALPHABET.filter(l => !exclude.includes(l)), random).slice(0, count);

/** Level from finished rounds, so a child keeps their progress between visits. */
export const levelFromWins = (wins: number, maxLevel: number) => Math.min(maxLevel, Math.max(1, wins + 1));

// ---- Touch & Move -----------------------------------------------------------------

/** Letters per short round: little ones fill the board in four bites, then two, then all at once. */
export const touchRoundSizes = (wins: number): number[] => (wins <= 0 ? [6, 7, 6, 7] : wins <= 2 ? [13, 13] : [26]);

/** The alphabet split into consecutive short rounds (A–F, G–M, ...). */
export const touchChunks = (wins: number): string[][] => {
  const chunks: string[][] = [];
  let start = 0;
  for (const size of touchRoundSizes(wins)) {
    chunks.push(ALPHABET.slice(start, start + size));
    start += size;
  }
  return chunks;
};

// ---- Hungry Monster ----------------------------------------------------------------

export const MONSTER_FEEDS_PER_ROUND = 10;
export const MONSTER_MAX_LEVEL = 5;
/** Level 1 is short so the youngest children reach the party quickly. */
export const monsterFeedsForLevel = (level: number) => (level <= 1 ? 6 : MONSTER_FEEDS_PER_ROUND);

export type MonsterRound = {
  target: string;
  /** Letters on the cookies, target included, in display order. */
  options: string[];
  /**
   * 'letter': cookies show capital letters. 'small': cookies show small letters for a capital
   * target (A → a). 'picture': cookies show pictures; feed the one that starts with target.
   */
  show: 'letter' | 'small' | 'picture';
};

/**
 * Level 1: 3 letter cookies. Level 2: 4 letter cookies. Level 3: 3 picture cookies.
 * Level 4: 4 cookies, letters and pictures taking turns. Level 5: 4 cookies, small letters and
 * pictures taking turns. `previous` is never asked twice in a row.
 */
/**
 * In a rounded font a small l looks like a capital I, so with small letters on show the two
 * never appear together: the child couldn't tell them apart by looking.
 */
const LOOKALIKE_SMALL: Record<string, string> = { I: 'L', L: 'I' };

export const monsterRound = (
  level: number, feedIndex: number, previous: string | null, random: Random = Math.random, feature?: string,
): MonsterRound => {
  const target = feature && feature !== previous ? feature : pickLetters(1, previous ? [previous] : [], random)[0];
  const count = level === 1 || level === 3 ? 3 : 4;
  const show = level <= 2 ? 'letter'
    : level === 3 ? 'picture'
      : feedIndex % 2 === 1 ? 'picture'
        : level === 4 ? 'letter' : 'small';
  const avoid = show === 'small' && LOOKALIKE_SMALL[target] ? [target, LOOKALIKE_SMALL[target]] : [target];
  const options = shuffle([target, ...pickLetters(count - 1, avoid, random)], random);
  return { target, options, show };
};

// ---- Memory Cards ------------------------------------------------------------------

export const MEMORY_MAX_LEVEL = 4;
export const memoryPairsForLevel = (level: number) => (level <= 1 ? 3 : level === 2 ? 4 : 6);
/** What each capital-letter card pairs with: its picture, or (top level) its small letter. */
export type MemoryPartner = 'picture' | 'small';
export const memoryPartnerForLevel = (level: number): MemoryPartner => (level >= 4 ? 'small' : 'picture');
/** Columns × rows for a landscape screen. */
export const memoryGrid = (pairs: number) => (pairs <= 3 ? { cols: 3, rows: 2 } : pairs === 4 ? { cols: 4, rows: 2 } : { cols: 6, rows: 2 });

export type MemoryCard = { id: string; letter: string; kind: 'letter' | MemoryPartner };

/** One capital-letter card and one partner card (picture or small letter) per letter, shuffled. */
export const memoryDeck = (
  pairs: number, random: Random = Math.random, feature?: string, partner: MemoryPartner = 'picture',
): MemoryCard[] => {
  const letters = feature ? [feature, ...pickLetters(pairs - 1, [feature], random)] : pickLetters(pairs, [], random);
  // Capital I and small l look alike, so a small-letter deck never has both I and L.
  if (partner === 'small' && letters.includes('I') && letters.includes('L')) {
    const drop = letters.indexOf(feature === 'L' ? 'I' : 'L');
    letters[drop] = pickLetters(1, letters, random)[0];
  }
  const cards: MemoryCard[] = letters.flatMap(letter => [
    { id: `${letter}-letter`, letter, kind: 'letter' as const },
    { id: `${letter}-${partner}`, letter, kind: partner },
  ]);
  return shuffle(cards, random);
};

export const isMemoryPair = (a: MemoryCard, b: MemoryCard) => a.letter === b.letter && a.kind !== b.kind;

// ---- Alphabet Train ----------------------------------------------------------------

export const TRAINS_PER_ROUND = 5;
export const TRAIN_MAX_LEVEL = 5;

export type TrainRound = {
  /** Consecutive letters, one per car, left to right. */
  cars: string[];
  /** Indexes of cars with a missing letter. */
  gaps: number[];
  /** Letter blocks to drag: every missing letter plus distractors, shuffled. */
  choices: string[];
  /** Top level: the whole train (cars and blocks) is written in small letters. */
  small: boolean;
};

const trainShape = (level: number) =>
  level <= 1 ? { cars: 4, gaps: 1, choices: 3 }
    : level === 2 ? { cars: 5, gaps: 1, choices: 3 }
      : level === 3 ? { cars: 5, gaps: 2, choices: 4 }
        : { cars: 6, gaps: 2, choices: 4 };

/** Gaps are never on the first car, so the child always has a letter to count on from. */
export const trainRound = (level: number, random: Random = Math.random, feature?: string): TrainRound => {
  const shape = trainShape(level);
  const maxStart = ALPHABET.length - shape.cars;
  const featureAt = feature ? ALPHABET.indexOf(feature) : -1;
  // With a featured letter, put the train where that letter is one of the gaps (never the first car).
  const start = featureAt >= 0
    ? Math.max(0, Math.min(maxStart, featureAt - 1 - Math.floor(random() * (shape.cars - 1))))
    : Math.floor(random() * (maxStart + 1));
  const cars = ALPHABET.slice(start, start + shape.cars);
  const forced = featureAt - start >= 1 ? featureAt - start : -1;
  const others = shuffle(Array.from({ length: shape.cars - 1 }, (_, i) => i + 1).filter(i => i !== forced), random);
  const gaps = (forced >= 1 ? [forced, ...others] : others)
    .slice(0, shape.gaps)
    .sort((a, b) => a - b);
  const missing = gaps.map(i => cars[i]);
  const distractors = pickLetters(shape.choices - missing.length, cars, random);
  return { cars, gaps, choices: shuffle([...missing, ...distractors], random), small: level >= 5 };
};
