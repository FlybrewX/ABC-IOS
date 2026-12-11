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

test('letter practice counts A–Z answers and ignores anything else', () => {
  let p = r.addLetterPractice(r.EMPTY_PROGRESS, ['a', 'A', 'B', '1', 'ab', '']);
  same(p.letters, { A: 2, B: 1 });
  p = r.addLetterPractice(p, ['B']);
  assert.equal(p.letters.B, 2);
  same(r.EMPTY_PROGRESS.letters, {});
});

test('letters become strong after 8 correct answers', () => {
  assert.equal(r.letterLevel(0), 'new');
  assert.equal(r.letterLevel(1), 'practicing');
  assert.equal(r.letterLevel(7), 'practicing');
  assert.equal(r.letterLevel(8), 'strong');
  const p = r.addLetterPractice(r.EMPTY_PROGRESS, [...Array(8).fill('A'), 'B']);
  same(r.letterSummary(p), { strong: 1, practicing: 1, fresh: 24 });
});

test('letters to practise are the least practised, alphabetical among equals', () => {
  const p = r.addLetterPractice(r.EMPTY_PROGRESS, 'ABCDEFGHIJKLMNOPQRSTUVW'.split(''));
  same(r.lettersToPractice(p, 3), ['X', 'Y', 'Z']);
  same(r.lettersToPractice(r.EMPTY_PROGRESS, 2), ['A', 'B']);
});

test('recent days list the last week with play days marked', () => {
  const { progress } = winMany([['touch', 2], ['touch', 5]]);
  const days = r.recentDays(progress, day(7), 7);
  same(days.map(d => d.played), [false, true, false, false, true, false, false]);
  assert.equal(days[6].key, '2026-12-07');
  assert.equal(days[6].weekday, 'M');
});

test('favourite games are sorted by finished rounds', () => {
  const { progress } = winMany([['bubble', 1], ['touch', 1], ['bubble', 1], ['bingo', 1]]);
  same(r.favouriteGames(progress), [{ id: 'bubble', wins: 2 }, { id: 'touch', wins: 1 }, { id: 'bingo', wins: 1 }]);
});

test('each locked game can be tried once', () => {
  assert.equal(r.canTryActivity(r.EMPTY_PROGRESS, 'lanes'), true);
  const p = r.markActivityTried(r.EMPTY_PROGRESS, 'lanes');
  assert.equal(r.canTryActivity(p, 'lanes'), false);
  assert.equal(r.canTryActivity(p, 'bingo'), true);
  assert.equal(r.markActivityTried(p, 'lanes'), p);
});

test('the daily goal counts today\'s wins and resets the next day', () => {
  let p = r.EMPTY_PROGRESS;
  const results = [];
  for (let i = 0; i < 4; i++) { const res = r.applyWin(p, 'bubble', day(1)); results.push(res.dailyGoalReached); p = res.progress; }
  same(results, [false, false, true, false]);
  assert.equal(r.todayWinCount(p, day(1)), 4);
  assert.equal(r.todayWinCount(p, day(2)), 0);
  assert.equal(r.applyWin(p, 'bubble', day(2)).progress.dailyWins.count, 1);
});

test('the play streak counts days in a row up to today or yesterday', () => {
  const p = { ...r.EMPTY_PROGRESS, playDays: ['2026-03-01', '2026-03-03', '2026-03-04', '2026-03-05'] };
  assert.equal(r.playStreak(p, new Date(2026, 2, 5, 12)), 3);
  assert.equal(r.playStreak(p, new Date(2026, 2, 6, 12)), 3, 'not played yet today: streak still alive');
  assert.equal(r.playStreak(p, new Date(2026, 2, 7, 12)), 0);
  assert.equal(r.playStreak(r.EMPTY_PROGRESS, new Date(2026, 2, 7)), 0);
});
