import type { BingoSize } from './alphabetBingo';

export const BINGO_WIN_TIMING = { flip: 350, draw: 850, hold: 850 } as const;

export type BingoLineSegment = { x1: number; y1: number; x2: number; y2: number };

export const getBingoLineSegments = (
  lines: readonly (readonly number[])[], size: BingoSize,
  cellWidth: number, cellHeight: number, gap: number,
): BingoLineSegment[] => lines.map(line => {
  const center = (index: number) => ({
    x: (index % size) * (cellWidth + gap) + cellWidth / 2,
    y: Math.floor(index / size) * (cellHeight + gap) + cellHeight / 2,
  });
  const start = center(line[0]);
  const end = center(line[line.length - 1]);
  return { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
});
