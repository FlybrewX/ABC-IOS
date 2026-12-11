const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

function compile(file) {
  const exports = {};
  const { outputText } = ts.transpileModule(readFileSync(resolve(__dirname, '../src/data', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  runInNewContext(outputText, { exports });
  return exports;
}
const { getBingoLines } = compile('alphabetBingo.ts');
const { getBingoLineSegments } = compile('bingoWin.ts');

for (const size of [3, 4, 5]) {
  test(`${size}x${size}: winning strokes pass through each letter center for every row, column, and diagonal`, () => {
    for (const [width, height, gap] of [[260, 90, 5], [60, 130, 8], [44, 44, 5]]) {
      const lines = getBingoLines(size);
      const segments = getBingoLineSegments(lines, size, width, height, gap);
      assert.equal(segments.length, size * 2 + 2);
      segments.forEach((segment, index) => {
        lines[index].forEach((cell, position) => {
          const t = position / (size - 1);
          const x = segment.x1 + (segment.x2 - segment.x1) * t;
          const y = segment.y1 + (segment.y2 - segment.y1) * t;
          assert(Math.abs(x - ((cell % size) * (width + gap) + width / 2)) < 1e-8);
          assert(Math.abs(y - (Math.floor(cell / size) * (height + gap) + height / 2)) < 1e-8);
          assert(x > 0 && x < size * width + (size - 1) * gap);
          assert(y > 0 && y < size * height + (size - 1) * gap);
        });
      });
    }
  });
}

test('there is no stroke without a winning line, and simultaneous wins retain every stroke', () => {
  assert.equal(getBingoLineSegments([], 3, 100, 100, 5).length, 0);
  const lines = [[0, 1, 2], [0, 3, 6], [0, 4, 8]];
  const segments = getBingoLineSegments(lines, 3, 100, 80, 5);
  assert.equal(segments.length, 3);
  assert(segments[0].x2 > segments[0].x1 && segments[0].y2 === segments[0].y1);
  assert(segments[1].x2 === segments[1].x1 && segments[1].y2 > segments[1].y1);
  assert(segments[2].x2 > segments[2].x1 && segments[2].y2 > segments[2].y1);
});
