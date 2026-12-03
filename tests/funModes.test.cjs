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
const plain = v => JSON.parse(JSON.stringify(v));
const m = load('src/data/funModes.ts');

// Small deterministic random for repeatable rounds.
const seeded = seed => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

test('level grows with finished rounds and stops at the top level', () => {
  assert.equal(m.levelFromWins(0, 4), 1);
  assert.equal(m.levelFromWins(2, 4), 3);
  assert.equal(m.levelFromWins(99, 4), 4);
});

test('monster cookies: distinct letters, target included, right count and kind per level', () => {
  for (let seed = 1; seed < 200; seed += 1) {
    for (const [level, count] of [[1, 3], [2, 4], [3, 3], [4, 4]]) {
      const r = plain(m.monsterRound(level, seed % 3, null, seeded(seed)));
      assert.equal(r.options.length, count);
      assert.equal(new Set(r.options).size, count);
      assert.ok(r.options.includes(r.target));
    }
  }
  assert.equal(m.monsterRound(1, 0, null, seeded(3)).show, 'letter');
  assert.equal(m.monsterRound(3, 0, null, seeded(3)).show, 'picture');
  assert.equal(m.monsterRound(4, 0, null, seeded(3)).show, 'letter');
  assert.equal(m.monsterRound(4, 1, null, seeded(3)).show, 'picture');
  assert.equal(m.monsterRound(5, 0, null, seeded(3)).show, 'small');
  assert.equal(m.monsterRound(5, 1, null, seeded(3)).show, 'picture');
  assert.equal(m.monsterRound(5, 0, null, seeded(3)).options.length, 4);
});

test('top levels switch to small letters', () => {
  assert.equal(m.memoryPartnerForLevel(3), 'picture');
  assert.equal(m.memoryPartnerForLevel(m.MEMORY_MAX_LEVEL), 'small');
  const deck = plain(m.memoryDeck(6, seeded(5), undefined, 'small'));
  [...new Set(deck.map(c => c.letter))].forEach(l => {
    assert.deepEqual(deck.filter(c => c.letter === l).map(c => c.kind).sort(), ['letter', 'small']);
  });
  assert.equal(m.isMemoryPair(deck.find(c => c.kind === 'letter'), deck.find(c => c.kind === 'small' && c.letter === deck.find(d => d.kind === 'letter').letter)), true);
  for (let seed = 1; seed < 300; seed += 1) {
    const r = plain(m.monsterRound(5, 0, null, seeded(seed), 'I'));
    assert.ok(!r.options.includes('L'), 'small l never sits next to a capital I request');
    const d = plain(m.memoryDeck(6, seeded(seed), seed % 2 ? 'I' : 'L', 'small'));
    assert.ok(!(d.some(c => c.letter === 'I') && d.some(c => c.letter === 'L')), 'I and L never share a small deck');
  }
  assert.equal(m.trainRound(4, seeded(2)).small, false);
  assert.equal(m.trainRound(m.TRAIN_MAX_LEVEL, seeded(2)).small, true);
});

test('the monster never asks for the same letter twice in a row', () => {
  let previous = null;
  const random = seeded(42);
  for (let i = 0; i < 300; i += 1) {
    const r = m.monsterRound(2, i, previous, random);
    assert.notEqual(r.target, previous);
    previous = r.target;
  }
});

test('memory deck has one letter and one picture card per letter', () => {
  for (const level of [1, 2, 3, 4]) {
    const pairs = m.memoryPairsForLevel(level);
    const deck = plain(m.memoryDeck(pairs, seeded(level * 7)));
    assert.equal(deck.length, pairs * 2);
    assert.equal(new Set(deck.map(c => c.id)).size, deck.length);
    const letters = [...new Set(deck.map(c => c.letter))];
    assert.equal(letters.length, pairs);
    letters.forEach(l => {
      assert.deepEqual(deck.filter(c => c.letter === l).map(c => c.kind).sort(), ['letter', 'picture']);
    });
    const grid = m.memoryGrid(pairs);
    assert.equal(grid.cols * grid.rows, pairs * 2);
  }
});

test('a memory pair is the same letter on a letter card and a picture card', () => {
  const a = { id: 'A-letter', letter: 'A', kind: 'letter' };
  assert.equal(m.isMemoryPair(a, { id: 'A-picture', letter: 'A', kind: 'picture' }), true);
  assert.equal(m.isMemoryPair(a, { id: 'B-picture', letter: 'B', kind: 'picture' }), false);
  assert.equal(m.isMemoryPair(a, a), false);
});

test('train cars are consecutive letters with gaps after the first car', () => {
  for (let seed = 1; seed < 300; seed += 1) {
    for (const [level, cars, gaps, choices] of [[1, 4, 1, 3], [2, 5, 1, 3], [3, 5, 2, 4], [4, 6, 2, 4], [5, 6, 2, 4]]) {
      const r = plain(m.trainRound(level, seeded(seed)));
      assert.equal(r.cars.length, cars);
      r.cars.forEach((c, i) => i > 0 && assert.equal(c.charCodeAt(0), r.cars[i - 1].charCodeAt(0) + 1));
      assert.equal(r.gaps.length, gaps);
      assert.ok(r.gaps.every(g => g >= 1 && g < cars));
      assert.equal(new Set(r.gaps).size, gaps);
      assert.equal(r.choices.length, choices);
      assert.equal(new Set(r.choices).size, choices);
      r.gaps.forEach(g => assert.ok(r.choices.includes(r.cars[g])));
      const distractors = r.choices.filter(c => !r.gaps.some(g => r.cars[g] === c));
      distractors.forEach(d => assert.ok(!r.cars.includes(d)));
    }
  }
});

test('hungry monster level 1 is a short round', () => {
  assert.equal(m.monsterFeedsForLevel(1), 6);
  assert.equal(m.monsterFeedsForLevel(2), m.MONSTER_FEEDS_PER_ROUND);
  assert.equal(m.monsterFeedsForLevel(4), m.MONSTER_FEEDS_PER_ROUND);
});

test('touch & move splits the alphabet into shorter rounds for new players', () => {
  const sizes = w => plain(m.touchChunks(w)).map(c => c.length);
  assert.deepEqual(sizes(0), [6, 7, 6, 7]);
  assert.deepEqual(sizes(1), [13, 13]);
  assert.deepEqual(sizes(5), [26]);
  for (const w of [0, 1, 5]) assert.equal(plain(m.touchChunks(w)).flat().join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert.deepEqual(plain(m.touchChunks(0))[0], ['A', 'B', 'C', 'D', 'E', 'F']);
});

test("today's letter can lead every round generator", () => {
  for (const L of ['A', 'B', 'M', 'Y', 'Z']) {
    assert.equal(m.monsterRound(1, 0, null, Math.random, L).target, L);
    assert.ok(plain(m.memoryDeck(3, Math.random, L)).some(c => c.letter === L));
    for (let level = 1; level <= m.TRAIN_MAX_LEVEL; level++) {
      const t = plain(m.trainRound(level, Math.random, L));
      if (L !== 'A') assert.ok(t.gaps.some(g => t.cars[g] === L), `${L} level ${level}: ${t.cars.join('')} gaps ${t.gaps}`);
      assert.ok(t.gaps.every(g => g > 0));
      assert.ok(t.choices.length >= t.gaps.length);
    }
  }
  // Without a featured letter the previous target is never repeated.
  assert.notEqual(m.monsterRound(1, 0, 'Q', Math.random, 'Q').target, 'Q');
});

test('star catcher: targets lead with today\'s letter and never fall as their own distractor', () => {
  for (let seed = 1; seed < 200; seed += 1) {
    for (const level of [1, 2, 3]) {
      const r = plain(m.catcherRound(level, seeded(seed), seed % 2 ? 'M' : undefined));
      assert.equal(r.targets.length, level === 1 ? 2 : 3);
      assert.equal(new Set(r.targets).size, r.targets.length);
      if (seed % 2) assert.equal(r.targets[0], 'M');
      r.distractors.forEach((d, i) => {
        assert.equal(d.length, level === 1 ? 1 : level === 2 ? 2 : 3);
        assert.ok(!d.includes(r.targets[i]));
      });
    }
  }
  // Two wrong stars in a row always bring the target next.
  assert.equal(m.nextStarLetter('A', ['B'], 2, () => 0.99), 'A');
  assert.equal(m.nextStarLetter('A', ['B'], 0, () => 0.99), 'B');
  assert.ok(m.catcherSpeed(3).fallMs < m.catcherSpeed(1).fallMs);
});

test('echo drums: patterns grow, use real drums and never repeat a drum back to back', () => {
  for (let seed = 1; seed < 200; seed += 1) {
    for (const level of [1, 2, 3]) {
      const r = plain(m.drumsRound(level, seeded(seed), 'K'));
      assert.equal(r.letters.length, level === 1 ? 3 : 4);
      assert.equal(new Set(r.letters).size, r.letters.length);
      assert.equal(r.letters[r.patterns[0][0]], 'K');
      let last = 0;
      for (const pattern of r.patterns) {
        assert.ok(pattern.length >= last);
        last = pattern.length;
        pattern.forEach((d, i) => {
          assert.ok(d >= 0 && d < r.letters.length);
          if (i > 0) assert.notEqual(d, pattern[i - 1]);
        });
      }
    }
  }
});

test('letter garden: every pot is asked for once, today\'s letter first', () => {
  for (let seed = 1; seed < 200; seed += 1) {
    for (const level of [1, 2, 3]) {
      const r = plain(m.gardenRound(level, seeded(seed), seed % 2 ? 'G' : undefined));
      assert.equal(r.pots.length, level + 2);
      assert.equal(new Set(r.pots).size, r.pots.length);
      assert.deepEqual([...r.order].sort(), [...r.pots].sort());
      if (seed % 2) assert.equal(r.order[0], 'G');
    }
  }
  assert.ok(m.gardenGrowMs(3) > m.gardenGrowMs(1));
});
