const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const m = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/config/priceTest.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: m });

const BASE = 'com.flybrewx.abc.fullunlock';
const TEST = 'com.flybrewx.abc.fullunlock.b';

test('groups split 50/50', () => {
  assert.equal(m.drawPriceGroup(() => 0), 'a');
  assert.equal(m.drawPriceGroup(() => 0.49), 'a');
  assert.equal(m.drawPriceGroup(() => 0.5), 'b');
  assert.equal(m.drawPriceGroup(() => 0.99), 'b');
});

test('only group b is offered the test product', () => {
  assert.equal(m.unlockProductIdFor('a', BASE, TEST, true), BASE);
  assert.equal(m.unlockProductIdFor('b', BASE, TEST, true), TEST);
  assert.equal(m.unlockProductIdFor(undefined, BASE, TEST, true), BASE);
});

test('switching the test off, or a missing test product, offers the base product', () => {
  assert.equal(m.unlockProductIdFor('b', BASE, TEST, false), BASE);
  assert.equal(m.unlockProductIdFor('b', BASE, '', true), BASE);
});

test('stored values other than a or b are not trusted as a group', () => {
  assert.equal(m.isPriceGroup('a'), true);
  assert.equal(m.isPriceGroup('b'), true);
  for (const v of [null, '', 'c', 'A', 1]) assert.equal(m.isPriceGroup(v), false);
});

test('app.json configures a test product that differs from the base product', () => {
  const iap = JSON.parse(readFileSync(resolve(__dirname, '../app.json'), 'utf8')).expo.extra.iap;
  assert.equal(iap.iosFullUnlockProductId, BASE);
  assert.equal(iap.iosPriceTestProductId, TEST);
});
