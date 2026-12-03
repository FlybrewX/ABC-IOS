const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const load = file => {
  const exports = {};
  runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, require });
  return exports;
};

// Values from the vm sandbox have their own Array prototype, so compare plain copies.
const same = (actual, expected) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);

const r = load('src/data/rewards.ts');
const bingo = load('src/data/alphabetBingo.ts');
const day = (d) => new Date(2026, 11, d, 10);

const winMany = (activities, start = r.EMPTY_PROGRESS) =>
  activities.reduce((acc, [activity, d]) => {
    const result = r.applyWin(acc.progress, activity, day(d));
    return { progress: result.progress, results: [...acc.results, result] };
  }, { progress: start, results: [] });

test('the first win in a game gives that game’s sticker once', () => {
  const first = r.applyWin(r.EMPTY_PROGRESS, 'bubble', day(1));
  same(first.newStickers.map(s => s.id), ['bubble']);
  const second = r.applyWin(first.progress, 'bubble', day(1));
  same(second.newStickers.map(s => s.id), []);
  assert.equal(second.progress.wins.bubble, 2);
});

test('milestone stickers arrive at 5 wins and after 3 play days', () => {
  const { results, progress } = winMany([['touch', 1], ['touch', 1], ['touch', 2], ['touch', 2], ['touch', 3]]);
  const ids = results.flatMap(x => x.newStickers.map(s => s.id));
  same(ids, ['star', 'music', 'crown']);
  same(progress.playDays, ['2026-12-01', '2026-12-02', '2026-12-03']);
  same(progress.seenStickers, ['star', 'music', 'crown']);
});

test('the egg hatches on the first win and grows at each stage', () => {
  let p = r.EMPTY_PROGRESS;
  const grew = [];
  for (let i = 0; i < 40; i++) {
    const result = r.applyWin(p, 'bingo', day(1));
    if (result.petGrewTo) grew.push([r.totalWins(result.progress), result.petGrewTo.name]);
    p = result.progress;
  }
  same(grew, [[1, 'Hatchling'], [4, 'Chick'], [10, 'Little Bird'], [20, 'Parrot'], [40, 'Peacock']]);
  assert.equal(r.petGrowth(p), 1);
  assert.equal(r.petGrowth(r.EMPTY_PROGRESS), 0);
});

test('every third win brings the surprise parade', () => {
  const { results } = winMany([['touch', 1], ['bubble', 1], ['tracing', 1], ['touch', 1], ['touch', 1], ['touch', 1]]);
  same(results.map(x => x.surprise), [false, false, true, false, false, true]);
});

test('the pet waits on the first open game not yet finished', () => {
  const locked = id => !['touch', 'bubble', 'tracing'].includes(id);
  const open = () => false;
  assert.equal(r.nextAdventure(r.EMPTY_PROGRESS, locked), 'touch');
  const { progress } = winMany([['touch', 1], ['bubble', 1]]);
  assert.equal(r.nextAdventure(progress, locked), 'tracing');
  const allFree = winMany([['tracing', 1]], progress).progress;
  assert.equal(r.nextAdventure(allFree, locked), null);
  assert.equal(r.nextAdventure(allFree, open), 'image');
});

test('names are cleaned to letters and featured first', () => {
  assert.equal(r.cleanChildName(' Sa-ra 2 '), 'SARA');
  assert.equal(r.cleanChildName('Maximilianus'), 'MAXIMILIAN');
  same(r.nameLetters('Sara'), ['S', 'A', 'R']);
  const letters = r.lettersWithName('Sara', 10, () => 0.3);
  same(letters.slice(0, 3), ['S', 'A', 'R']);
  assert.equal(new Set(letters).size, 10);
  assert.equal(r.lettersWithName('', 10).length, 10);
});

test('letter of the day changes daily and covers the whole alphabet', () => {
  const seen = new Set();
  for (let d = 0; d < 26; d++) seen.add(r.letterOfTheDay(new Date(2026, 0, 1 + d)));
  assert.equal(seen.size, 26);
  assert.equal(r.letterOfTheDay(new Date(2026, 5, 3, 1)), r.letterOfTheDay(new Date(2026, 5, 3, 23)));
});

test('Bingo boards always include the name letters', () => {
  for (const size of [3, 4, 5]) {
    for (let i = 0; i < 50; i++) {
      const round = bingo.createBingoRound(size, 'uppercase', Math.random, ['S', 'A', 'R']);
      const letters = round.cells.map(c => c.letter);
      assert.equal(letters.length, size * size);
      assert.equal(new Set(letters).size, size * size);
      for (const l of ['S', 'A', 'R']) assert(letters.includes(l));
      same([...round.callQueue].sort(), [...letters].sort());
    }
  }
  const long = bingo.createBingoRound(3, 'uppercase', Math.random, 'ABCDEFGHIJKL'.split(''));
  assert.equal(long.cells.length, 9);
});
