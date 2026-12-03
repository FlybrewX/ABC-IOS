// Fits the whole open scrapbook (1536×1024 art, 3:2) on screen and places the content on
// its pages: the pet on the left page, a 4×4 sticker grid on the right page.

export const BOOK_ASPECT = 1536 / 1024;
// Fractions of the book image taken by its decorated border and the centre spine.
const EDGE_X = 0.085;
const EDGE_Y = 0.1;
const SPINE = 0.035;
export const STICKER_COLUMNS = 4;
export const STICKER_ROWS = 4;

export type StickerBookLayout = {
  bookWidth: number;
  bookHeight: number;
  page: { width: number; height: number; top: number; leftX: number; rightX: number };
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
  const labelHeight = pageHeight < 300 ? 12 : 16;
  const slot = Math.floor(Math.min(
    (pageWidth - gap * (STICKER_COLUMNS - 1)) / STICKER_COLUMNS,
    (pageHeight - gap * (STICKER_ROWS - 1)) / STICKER_ROWS - labelHeight,
    120,
  ));
  return {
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
