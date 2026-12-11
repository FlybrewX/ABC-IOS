const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const gate = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/utils/parentalGate.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: gate });

const seeded = seed => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

test('every question has a correct, keypad-sized answer that a guess will rarely hit', () => {
  const random = seeded(42);
  const kinds = new Set();
  for (let i = 0; i < 2000; i++) {
    const challenge = gate.makeGateChallenge(random);
    kinds.add(challenge.question.replace(/\d+/g, 'n'));
    const [a, op, b] = challenge.question.split(' ');
    const expected = op === '+' ? +a + +b : op === '−' ? a - b : a * b;
    assert.equal(challenge.answer, expected, challenge.question);
    assert(challenge.answer >= 9 && challenge.answer <= 100, challenge.question);
    assert(gate.isGateAnswerCorrect(challenge, String(challenge.answer)));
  }
  assert.deepEqual([...kinds].sort(), ['n + n', 'n × n', 'n − n']);
});

test('wrong, empty, and non-numeric entries are rejected', () => {
  const challenge = { question: '12 + 13', answer: 25 };
  for (const entry of ['', '24', '250', '2 5', 'abc', '-25']) {
    assert.equal(gate.isGateAnswerCorrect(challenge, entry), false, entry);
  }
  assert.equal(gate.isGateAnswerCorrect(challenge, '25'), true);
  assert.equal(gate.isGateAnswerCorrect(challenge, '025'), true);
});
