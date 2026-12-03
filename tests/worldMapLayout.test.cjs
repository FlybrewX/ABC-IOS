const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const layout = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/utils/worldMapLayout.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: layout });

test('all eight map activities fit phone landscapes, including safe areas and the header', () => {
  for (const [width, height] of [[568, 320], [667, 375], [740, 360], [844, 390], [896, 414], [956, 440]]) {
    for (const [sideInset, bottomInset] of [[0, 0], [44, 21]]) {
      const availableWidth = width - sideInset * 2 - 24;
      const availableHeight = height - bottomInset - 72;
      const grid = layout.getWorldMapGridLayout(availableWidth, availableHeight, 8, true);
      assert.equal(grid.columns, 4);
      assert.equal(grid.rows, 2);
      assert(grid.cardWidth * 4 + grid.gap * 3 <= availableWidth);
      assert(grid.cardHeight * 2 + grid.gap <= availableHeight);
      assert(grid.cardWidth >= 44 && grid.cardHeight >= 44);
      assert(grid.bubbleSize + 50 <= grid.cardHeight);
      assert(grid.bubbleSize + 12 <= grid.cardWidth);
    }
  }
});

test('portrait phones show every activity in four rows without scrolling', () => {
  for (const [width, height, verticalInsets] of [[320, 568, 20], [375, 667, 40], [390, 844, 81], [430, 932, 93]]) {
    const availableWidth = width - 24;
    const availableHeight = height - verticalInsets - 72;
    const grid = layout.getWorldMapGridLayout(availableWidth, availableHeight, 8, false);
    assert.equal(grid.columns, 2);
    assert.equal(grid.rows, 4);
    assert(grid.cardWidth * 2 + grid.gap <= availableWidth);
    assert(grid.cardHeight * 4 + grid.gap * 3 <= availableHeight);
    assert(grid.bubbleSize + 50 <= grid.cardHeight);
  }
});

test('adding an activity allocates another row instead of pushing the grid beyond its viewport', () => {
  const grid = layout.getWorldMapGridLayout(732, 297, 9, true);
  assert.equal(grid.rows, 3);
  assert(grid.cardHeight * grid.rows + grid.gap * (grid.rows - 1) <= 297);
  assert(grid.cardWidth * grid.columns + grid.gap * (grid.columns - 1) <= 732);
});

test('fourteen games fit a phone landscape in three rows of five', () => {
  for (const [width, height] of [[568, 320], [667, 375], [844, 390], [956, 440]]) {
    const w = width - 24, h = height - 72;
    const grid = layout.getWorldMapGridLayout(w, h, 14, true);
    assert.equal(grid.columns, 5);
    assert.equal(grid.rows, 3);
    assert(grid.cardWidth * 5 + grid.gap * 4 <= w);
    assert(grid.cardHeight * 3 + grid.gap * 2 <= h);
    assert(grid.bubbleSize + 50 <= grid.cardHeight);
  }
});
