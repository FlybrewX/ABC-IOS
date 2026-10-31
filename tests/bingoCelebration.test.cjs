const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const { outputText } = ts.transpileModule(readFileSync(resolve(__dirname, '../src/data/bingoCelebration.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const data = {};
runInNewContext(outputText, { exports: data });
const { BINGO_CELEBRATIONS, chooseBingoCelebration } = data;

test('all nine encouragements are reachable for the first Bingo win', () => {
  assert.equal(BINGO_CELEBRATIONS.length, 9);
  assert.equal(new Set(BINGO_CELEBRATIONS.map(phrase => phrase.id)).size, 9);
  assert.equal(new Set(BINGO_CELEBRATIONS.map(phrase => phrase.text)).size, 9);
  for (let i = 0; i < 9; i++) {
    assert.equal(chooseBingoCelebration(null, () => (i + 0.5) / 9), BINGO_CELEBRATIONS[i]);
  }
});

test('a new Bingo win never immediately repeats the previous phrase', () => {
  const original = JSON.stringify(BINGO_CELEBRATIONS);
  for (const previous of BINGO_CELEBRATIONS) {
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const phrase = chooseBingoCelebration(previous.id, () => (i + 0.5) / 8);
      assert.notEqual(phrase.id, previous.id);
      seen.add(phrase.id);
    }
    assert.equal(seen.size, 8);
  }
  assert.equal(JSON.stringify(BINGO_CELEBRATIONS), original);
});

test('even a constant random input cannot repeat praise on consecutive rounds', () => {
  let previous = null;
  for (let round = 0; round < 30; round++) {
    const phrase = chooseBingoCelebration(previous, () => 0);
    assert.notEqual(phrase.id, previous);
    previous = phrase.id;
  }
});
