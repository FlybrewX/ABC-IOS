const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const { outputText } = ts.transpileModule(readFileSync(resolve(__dirname, '../src/data/alphabetBingo.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
const bingo = {};
runInNewContext(outputText, { exports: bingo });
const { createBingoRound, reduceBingoRound, getBingoLines, getWinningBingoLines, getBingoProgress, moveBingoFocus } = bingo;

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

for (const size of [3, 4, 5]) {
  for (const mode of ['uppercase', 'lowercase']) {
    test(`${size}x${size} ${mode}: unique board, shuffled calls, reachable bingo across 100 rounds`, () => {
      const arrangements = new Set();
      for (let seed = 1; seed <= 100; seed++) {
        let round = createBingoRound(size, mode, seeded(seed));
        const initial = JSON.stringify(round);
        assert.equal(round.cells.length, size * size);
        assert.equal(new Set(round.cells.map(cell => cell.letter)).size, size * size);
        assert.equal(new Set(round.callQueue).size, size * size);
        assert.deepEqual([...round.callQueue].sort(), [...round.cells].map(cell => cell.letter).sort());
        assert(round.cells.every(cell => cell.display === (mode === 'lowercase' ? cell.letter.toLowerCase() : cell.letter)));
        arrangements.add(round.cells.map(cell => cell.letter).join(''));
        const calls = new Set();
        while (round.phase !== 'won') {
          const target = round.callQueue[round.callIndex];
          assert(!calls.has(target));
          calls.add(target);
          const index = round.cells.findIndex(cell => cell.letter === target);
          assert(index >= 0 && !round.cells[index].marked);
          const previous = round;
          round = reduceBingoRound(round, { type: 'select', index });
          assert.equal(previous.cells[index].marked, false, 'selection does not mutate previous state');
          assert.equal(round.cells.filter(cell => cell.marked).length, calls.size);
          if (round.phase !== 'won') round = reduceBingoRound(round, { type: 'advance' });
          assert(calls.size <= size * size);
        }
        assert(getWinningBingoLines(round).length > 0);
        assert.equal(getBingoProgress(round), size);
        assert.notEqual(JSON.stringify(round), initial);
      }
      assert(arrangements.size > 95, 'boards vary between seeded rounds');
    });
  }

  test(`${size}x${size}: all rows, columns, and both diagonals win, partial lines do not`, () => {
    const round = createBingoRound(size, 'uppercase');
    const lines = getBingoLines(size);
    assert.equal(lines.length, size * 2 + 2);
    assert.equal(new Set(lines.map(line => [...line].sort().join(','))).size, size * 2 + 2);
    for (const line of lines) {
      const cells = round.cells.map((cell, index) => ({ ...cell, marked: line.includes(index) }));
      assert.equal(getWinningBingoLines({ size, cells }).length, 1);
      cells[line[0]].marked = false;
      assert.equal(getWinningBingoLines({ size, cells }).length, 0);
      assert.equal(getBingoProgress({ ...round, cells }), size - 1);
    }
  });
}

test('wrong, out-of-range, duplicate, paused, and rapid selections never repeat scoring or consume a call', () => {
  const initial = createBingoRound(3, 'uppercase');
  const index = initial.cells.findIndex(cell => cell.letter === initial.callQueue[0]);
  const wrong = (index + 1) % 9;
  assert.equal(reduceBingoRound(initial, { type: 'select', index: wrong }), initial);
  assert.equal(reduceBingoRound(initial, { type: 'select', index: -1 }), initial);
  assert.equal(reduceBingoRound(initial, { type: 'select', index: 99 }), initial);
  assert.equal(reduceBingoRound(initial, { type: 'advance' }), initial);
  let round = reduceBingoRound(initial, { type: 'pause' });
  assert.equal(reduceBingoRound(round, { type: 'select', index }), round);
  round = reduceBingoRound(round, { type: 'resume' });
  round = reduceBingoRound(round, { type: 'select', index });
  assert.equal(round.phase, 'feedback');
  assert.equal(reduceBingoRound(round, { type: 'select', index }), round);
  const nextIndex = round.cells.findIndex(cell => cell.letter === round.callQueue[1]);
  assert.equal(reduceBingoRound(round, { type: 'select', index: nextIndex }), round);
  round = reduceBingoRound(round, { type: 'pause' });
  assert.equal(reduceBingoRound(round, { type: 'advance' }), round);
  round = reduceBingoRound(round, { type: 'resume' });
  round = reduceBingoRound(round, { type: 'advance' });
  assert.equal(round.callIndex, 1);
  assert.equal(reduceBingoRound(round, { type: 'select', index }), round);
  assert.equal(round.cells.filter(cell => cell.marked).length, 1);
});

test('one final mark can complete several lines and a won board cannot advance or score', () => {
  let round = createBingoRound(3, 'uppercase');
  round = { ...round, cells: round.cells.map((cell, index) => ({ ...cell, marked: index !== 4 })), callQueue: [round.cells[4].letter], callIndex: 0 };
  round = reduceBingoRound(round, { type: 'select', index: 4 });
  assert.equal(round.phase, 'won');
  assert.equal(getWinningBingoLines(round).length, 8);
  assert.equal(reduceBingoRound(round, { type: 'advance' }), round);
  assert.equal(reduceBingoRound(round, { type: 'select', index: 4 }), round);
});

test('the third correct answer can win Easy, remains locked, and does not consume a fourth call', () => {
  let round = createBingoRound(3, 'uppercase', seeded(24));
  const firstCalls = [...round.cells].slice(0, 3).map(cell => cell.letter);
  round = { ...round, callQueue: [...firstCalls, ...round.callQueue.filter(letter => !firstCalls.includes(letter))] };
  for (let answered = 0; answered < 3; answered++) {
    const index = round.cells.findIndex(cell => cell.letter === firstCalls[answered]);
    round = reduceBingoRound(round, { type: 'select', index });
    assert.equal(round.cells.filter(cell => cell.marked).length, answered + 1);
    assert.equal(reduceBingoRound(round, { type: 'select', index }), round);
    if (answered < 2) {
      assert.equal(round.phase, 'feedback');
      round = reduceBingoRound(round, { type: 'advance' });
    }
  }
  assert.equal(round.phase, 'won');
  assert.equal(round.callIndex, 2);
  assert.equal(getWinningBingoLines(round).length, 1);
  const fourth = round.cells.findIndex(cell => cell.letter === round.callQueue[3]);
  assert.equal(reduceBingoRound(round, { type: 'select', index: fourth }), round);
  assert.equal(reduceBingoRound(round, { type: 'advance' }), round);
  assert.equal(getBingoProgress(round), 3);
});

test('three correct answers on larger boards advance safely without an early win', () => {
  for (const size of [4, 5]) {
    let round = createBingoRound(size, 'uppercase', seeded(24));
    for (let answered = 0; answered < 3; answered++) {
      const index = round.cells.findIndex(cell => cell.letter === round.callQueue[round.callIndex]);
      round = reduceBingoRound(round, { type: 'select', index });
      assert.equal(round.phase, 'feedback');
      round = reduceBingoRound(round, { type: 'advance' });
    }
    assert.equal(round.phase, 'playing');
    assert.equal(round.callIndex, 3);
    assert.equal(round.cells.filter(cell => cell.marked).length, 3);
  }
});

test('restarting creates fresh independent board and call state', () => {
  const old = createBingoRound(5, 'uppercase', seeded(123));
  old.cells[0].marked = true;
  old.callQueue.pop();
  const fresh = createBingoRound(5, 'lowercase', seeded(456));
  assert.equal(fresh.callQueue.length, 25);
  assert(fresh.cells.every(cell => !cell.marked));
  assert.equal(fresh.callIndex, 0);
  assert.equal(fresh.paused, false);
});

test('directional movement wraps within each board and reaches every cell', () => {
  for (const size of [3, 4, 5]) {
    assert.equal(moveBingoFocus(0, size, 'left'), size - 1);
    assert.equal(moveBingoFocus(size - 1, size, 'right'), 0);
    assert.equal(moveBingoFocus(0, size, 'up'), size * (size - 1));
    assert.equal(moveBingoFocus(size * size - 1, size, 'down'), size - 1);
    const reached = new Set();
    let index = 0;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) { reached.add(index); index = moveBingoFocus(index, size, 'right'); }
      index = moveBingoFocus(index, size, 'down');
    }
    assert.equal(reached.size, size * size);
  }
});


test('the bingo board grows with the child', () => {
  assert.equal(bingo.suggestedBingoSize(0), 3);
  assert.equal(bingo.suggestedBingoSize(2), 4);
  assert.equal(bingo.suggestedBingoSize(5), 5);
  assert.equal(bingo.nextBingoSize(3, 1), 3);
  assert.equal(bingo.nextBingoSize(3, 2), 4);
  assert.equal(bingo.nextBingoSize(4, 2), 5);
  assert.equal(bingo.nextBingoSize(5, 9), 5);
});
