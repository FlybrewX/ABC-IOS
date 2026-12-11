const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const layout = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/utils/stickerBookLayout.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: layout });

// [screen width, screen height, side insets, bottom inset] for landscape phones and iPads.
const SCREENS = [
  [568, 320, 0, 0], [667, 375, 0, 0], [844, 390, 47, 21], [932, 430, 59, 21],
  [1024, 768, 0, 20], [1194, 834, 0, 20], [1366, 1024, 0, 20],
];

test('the whole open book fits on every landscape screen at 3:2', () => {
  for (const [w, h, side, bottom] of SCREENS) {
    const availW = w - side * 2 - 128;
    const availH = h - bottom - 12;
    const l = layout.getStickerBookLayout(availW, availH);
    assert(l.bookWidth <= availW && l.bookHeight <= availH, `${w}x${h}`);
    assert(Math.abs(l.bookWidth / l.bookHeight - 1.5) < 0.02, `${w}x${h}`);
  }
});

test('all stickers fit on the right page in a grid big enough to tap', () => {
  for (const [w, h, side, bottom] of SCREENS) {
    const l = layout.getStickerBookLayout(w - side * 2 - 128, h - bottom - 12);
    assert(l.columns * l.rows >= 18, `${w}x${h} only ${l.columns * l.rows} places for 18 stickers`);
    const gridW = l.slot * l.columns + l.gap * (l.columns - 1);
    const gridH = (l.slot + l.labelHeight) * l.rows + l.gap * (l.rows - 1);
    assert(gridW <= l.page.width, `${w}x${h} width ${gridW} > ${l.page.width}`);
    assert(gridH <= l.page.height, `${w}x${h} height ${gridH} > ${l.page.height}`);
    assert(l.slot >= 36, `${w}x${h} slot ${l.slot} too small to tap`);
    assert(l.page.rightX + l.page.width <= l.bookWidth);
    assert(l.page.leftX + l.page.width <= l.page.rightX, 'pages overlap');
  }
});

test('stickers stay modest on phones and grow on iPads', () => {
  const phone = layout.getStickerBookLayout(844 - 94 - 128, 390 - 21 - 12);
  const ipad = layout.getStickerBookLayout(1194 - 128, 834 - 20 - 12);
  assert(phone.slot <= 60, `phone slot ${phone.slot}`);
  assert(ipad.slot > phone.slot * 1.5);
});
