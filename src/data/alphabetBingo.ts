export type BingoMode = 'uppercase' | 'lowercase';
export type BingoSize = 3 | 4 | 5;
export type BingoDirection = 'left' | 'right' | 'up' | 'down';

export const BINGO_MODES: { id: BingoMode; title: string; example: string; hint: string }[] = [
  { id: 'uppercase', title: 'Uppercase Letters', example: 'ABC', hint: 'Listen and find a capital letter.' },
  { id: 'lowercase', title: 'Lowercase Letters', example: 'abc', hint: 'Listen and find a small letter.' },
];

export const BINGO_DIFFICULTIES: { size: BingoSize; title: string }[] = [
  { size: 3, title: 'Easy' }, { size: 4, title: 'Medium' }, { size: 5, title: 'Hard' },
];

/** The board that suits a child who has won `wins` Bingo games so far. */
export const suggestedBingoSize = (wins: number): BingoSize => (wins < 2 ? 3 : wins < 5 ? 4 : 5);

/** After two wins on the same board, "Play again" moves up one size. */
export const BINGO_WINS_TO_GROW = 2;
export const nextBingoSize = (size: BingoSize, winsAtSize: number): BingoSize =>
  winsAtSize >= BINGO_WINS_TO_GROW && size < 5 ? ((size + 1) as BingoSize) : size;

export type BingoCell = { letter: string; display: string; marked: boolean };
export type BingoRound = {
  size: BingoSize;
  mode: BingoMode;
  cells: BingoCell[];
  callQueue: string[];
  callIndex: number;
  phase: 'playing' | 'feedback' | 'won';
  paused: boolean;
};

export const shuffleBingo = <T,>(items: readonly T[], random: () => number = Math.random): T[] => {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// `featured` letters (the child's name in name mode) are always on the board.
export const createBingoRound = (
  size: BingoSize, mode: BingoMode, random = Math.random, featured: readonly string[] = [],
): BingoRound => {
  const must = [...new Set(featured.map(l => l.toUpperCase()).filter(l => /^[A-Z]$/.test(l)))].slice(0, size * size);
  const others = shuffleBingo('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(l => !must.includes(l)), random);
  const letters = shuffleBingo([...must, ...others.slice(0, size * size - must.length)], random);
  return {
    size, mode,
    cells: letters.map((letter, index) => ({
      letter,
      display: mode === 'lowercase' ? letter.toLowerCase() : letter,
      marked: false,
    })),
    callQueue: shuffleBingo(letters, random),
    callIndex: 0,
    phase: 'playing',
    paused: false,
  };
};

export const getBingoLines = (size: BingoSize): number[][] => [
  ...Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => row * size + col)),
  ...Array.from({ length: size }, (_, col) => Array.from({ length: size }, (_, row) => row * size + col)),
  Array.from({ length: size }, (_, i) => i * size + i),
  Array.from({ length: size }, (_, i) => i * size + size - 1 - i),
];

export const getWinningBingoLines = (round: Pick<BingoRound, 'size' | 'cells'>) =>
  getBingoLines(round.size).filter(line => line.every(index => round.cells[index].marked));

export const getBingoProgress = (round: BingoRound) => Math.max(
  ...getBingoLines(round.size).map(line => line.filter(index => round.cells[index].marked).length),
);

export type BingoAction =
  | { type: 'select'; index: number }
  | { type: 'advance' }
  | { type: 'pause' }
  | { type: 'resume' };

// Invalid, rapid, marked, and paused selections never change the call or score.
export const reduceBingoRound = (round: BingoRound, action: BingoAction): BingoRound => {
  if (action.type === 'pause') return { ...round, paused: true };
  if (action.type === 'resume') return { ...round, paused: false };
  if (round.paused || round.phase === 'won') return round;
  if (action.type === 'advance') {
    return round.phase === 'feedback' && round.callIndex + 1 < round.callQueue.length
      ? { ...round, phase: 'playing', callIndex: round.callIndex + 1 } : round;
  }
  if (round.phase !== 'playing') return round;
  const cell = round.cells[action.index];
  if (!cell || cell.marked || cell.letter !== round.callQueue[round.callIndex]) return round;
  const cells = round.cells.map((item, index) => index === action.index ? { ...item, marked: true } : item);
  return { ...round, cells, phase: getWinningBingoLines({ ...round, cells }).length ? 'won' : 'feedback' };
};

export const moveBingoFocus = (index: number, size: BingoSize, direction: BingoDirection): number => {
  const row = Math.floor(index / size);
  const col = index % size;
  if (direction === 'left') return row * size + (col + size - 1) % size;
  if (direction === 'right') return row * size + (col + 1) % size;
  if (direction === 'up') return ((row + size - 1) % size) * size + col;
  return ((row + 1) % size) * size + col;
};
