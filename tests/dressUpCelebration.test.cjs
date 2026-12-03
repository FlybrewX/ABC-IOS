const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const { outputText } = ts.transpileModule(readFileSync(resolve(__dirname, '../src/utils/dressUpCelebration.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});

function setup({ muted = false } = {}) {
  let finishHold, finishPraise, advances = 0, cancelled = 0;
  const exports = {};
  runInNewContext(outputText, {
    exports,
    setTimeout(callback, delay) { assert.equal(delay, 2000); finishHold = callback; return 1; },
    clearTimeout() { cancelled++; },
  });
  const cancel = exports.startDressUpCelebration(
    onFinished => { finishPraise = onFinished; if (muted) onFinished(); },
    () => { advances++; },
  );
  return { cancel, finishHold: () => finishHold(), finishPraise: () => finishPraise(), get advances() { return advances; }, get cancelled() { return cancelled; } };
}

test('slow or delayed praise finishes completely before the next clothing item starts', () => {
  const celebration = setup();
  celebration.finishHold();
  assert.equal(celebration.advances, 0, 'A three-second timer alone cannot interrupt speech');
  celebration.finishPraise();
  assert.equal(celebration.advances, 1);
});

test('short or muted praise still leaves time to enjoy the outfit', () => {
  for (const muted of [false, true]) {
    const celebration = setup({ muted });
    if (!muted) celebration.finishPraise();
    assert.equal(celebration.advances, 0);
    celebration.finishHold();
    assert.equal(celebration.advances, 1);
  }
});

test('repeated audio events cannot advance or score the outfit twice', () => {
  const celebration = setup();
  celebration.finishHold();
  celebration.finishPraise();
  celebration.finishPraise();
  celebration.finishHold();
  assert.equal(celebration.advances, 1);
});

test('leaving, restarting, or backgrounding cancels pending transitions and ignores late events', () => {
  for (const first of ['hold', 'praise', 'neither']) {
    const celebration = setup();
    if (first === 'hold') celebration.finishHold();
    if (first === 'praise') celebration.finishPraise();
    celebration.cancel();
    celebration.finishHold();
    celebration.finishPraise();
    assert.equal(celebration.advances, 0);
    assert.equal(celebration.cancelled, 1);
  }
});
