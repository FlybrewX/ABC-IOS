// Fits the whole open scrapbook (1536×1024 art, 3:2) on screen and places the content on
// its pages: the pet on the left page, a 5×4 sticker grid on the right page. On the smallest
// phones that grid would be too small to tap, so it becomes 4×5 without name labels.

export const BOOK_ASPECT = 1536 / 1024;
// Fractions of the book image taken by its decorated border and the centre spine.
const EDGE_X = 0.085;
const EDGE_Y = 0.1;
const SPINE = 0.035;
export const STICKER_COLUMNS = 5;
export const STICKER_ROWS = 4;
export const MIN_STICKER_SLOT = 36;

export type StickerBookLayout = {
  bookWidth: number;
  bookHeight: number;
  page: { width: number; height: number; top: number; leftX: number; rightX: number };
  columns: number;
  rows: number;
  slot: number;
  gap: number;
  labelHeight: number;
};

/**
 * @param width  usable width (screen minus side safe areas and the back button gutter)
 * @param height usable height (screen minus top and bottom safe areas)
 */
export const getStickerBookLayout = (width: number, height: number): StickerBookLayout => {
  const bookWidth = Math.floor(Math.min(width, height * BOOK_ASPECT));
  const bookHeight = Math.floor(bookWidth / BOOK_ASPECT);
  const pageWidth = bookWidth * (0.5 - EDGE_X - SPINE);
  const pageHeight = bookHeight * (1 - 2 * EDGE_Y);
  const gap = Math.max(4, Math.round(pageWidth * 0.03));
  const fit = (columns: number, rows: number, labelHeight: number) => Math.floor(Math.min(
    (pageWidth - gap * (columns - 1)) / columns,
    (pageHeight - gap * (rows - 1)) / rows - labelHeight,
    120,
  ));
  let columns = STICKER_COLUMNS;
  let rows = STICKER_ROWS;
  let labelHeight = pageHeight < 300 ? 12 : 16;
  let slot = fit(columns, rows, labelHeight);
  if (slot < MIN_STICKER_SLOT) {
    columns = STICKER_ROWS;
    rows = STICKER_COLUMNS;
    labelHeight = 0;
    slot = fit(columns, rows, labelHeight);
  }
  return {
    columns,
    rows,
    bookWidth,
    bookHeight,
    page: {
      width: Math.floor(pageWidth),
      height: Math.floor(pageHeight),
      top: Math.round(bookHeight * EDGE_Y),
      leftX: Math.round(bookWidth * EDGE_X),
      rightX: Math.round(bookWidth * (0.5 + SPINE)),
    },
    slot,
    gap,
    labelHeight,
  };
};
