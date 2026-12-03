const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const sc = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/utils/screenClass.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: sc });

test('every landscape iPhone gets the compact phone layout', () => {
  for (const [w, h] of [[568, 320], [667, 375], [736, 414], [812, 375], [844, 390], [932, 430], [956, 440]]) {
    assert.equal(sc.isCompactLandscapeSize(w, h), true, `${w}x${h}`);
  }
});

test('iPads and portrait screens do not', () => {
  for (const [w, h] of [[1024, 768], [1133, 744], [1194, 834], [1366, 1024], [390, 844], [768, 1024]]) {
    assert.equal(sc.isCompactLandscapeSize(w, h), false, `${w}x${h}`);
  }
  assert.equal(sc.isTabletSized(1133, 744), true, 'iPad mini');
});
