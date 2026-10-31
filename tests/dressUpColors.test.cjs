const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

// Load the pure TypeScript data module without adding a test-runner dependency.
const source = readFileSync(resolve(__dirname, '../src/data/dressUpColors.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const data = {};
runInNewContext(outputText, { exports: data });
const { DRESS_UP_COLORS, DRESS_UP_ITEMS, createDressUpRounds } = data;

test('an outfit has ten steps, with the watch immediately before the backpack', () => {
  const expected = ['tshirt', 'pants', 'socks', 'shoes', 'cap', 'gloves', 'headphones', 'sunglasses', 'watch', 'bag'];
  assert.deepEqual([...DRESS_UP_ITEMS].map(item => item.id), expected);
  for (let game = 0; game < 100; game += 1) {
    const rounds = createDressUpRounds();
    assert.deepEqual([...rounds].map(round => round.item.id), expected);
    assert.equal(new Set(rounds.map(round => round.target.id)).size, expected.length);
  }
});

test('every clothing type has three different colors and exactly one correct choice', () => {
  const knownColors = new Set(DRESS_UP_COLORS.map(color => color.id));
  for (let game = 0; game < 100; game += 1) {
    for (const round of createDressUpRounds()) {
      assert.equal(round.choices.length, 3);
      assert.equal(new Set(round.choices.map(color => color.id)).size, 3);
      assert.equal(round.choices.filter(color => color.id === round.target.id).length, 1);
      assert(round.choices.every(color => knownColors.has(color.id)));
    }
  }
});

test('all ten colors remain available for every type of clothing across games', () => {
  assert.equal(DRESS_UP_COLORS.length, 10);
  assert.equal(new Set(DRESS_UP_COLORS.map(color => color.id)).size, 10);
  const seen = new Map(DRESS_UP_ITEMS.map(item => [item.id, new Set()]));
  for (let game = 0; game < 200; game += 1) {
    for (const round of createDressUpRounds()) seen.get(round.item.id).add(round.target.id);
  }
  for (const colors of seen.values()) assert.equal(colors.size, 10);
});

test('the answer can appear in any of the three positions', () => {
  const positions = new Set();
  for (let game = 0; game < 100; game += 1) {
    for (const round of createDressUpRounds()) {
      positions.add(round.choices.findIndex(color => color.id === round.target.id));
    }
  }
  assert.deepEqual([...positions].sort(), [0, 1, 2]);
});

test('creating or changing a session leaves the palette and other sessions intact', () => {
  const original = JSON.stringify(DRESS_UP_COLORS);
  const originalItems = JSON.stringify(DRESS_UP_ITEMS);
  const first = createDressUpRounds();
  const second = createDressUpRounds();
  first[0].choices.pop();
  first.pop();
  assert.equal(second.length, 10);
  assert(second.every(round => round.choices.length === 3));
  assert.equal(JSON.stringify(DRESS_UP_COLORS), original);
  assert.equal(JSON.stringify(DRESS_UP_ITEMS), originalItems);
});
