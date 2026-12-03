const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const access = {};
runInNewContext(ts.transpileModule(readFileSync(resolve(__dirname, '../src/config/access.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: access });

const locked = { isPaid: false, legacyFreeAccess: false };
const ALL = ['touch', 'image', 'bubble', 'tracing', 'peekaboo', 'lanes', 'dressUp', 'bingo'];

test('three activities stay free and the other five lock for new families', () => {
  assert.equal(access.PAID_UNLOCK_ENABLED, true);
  assert.deepEqual(ALL.filter(id => !access.isActivityLocked(id, locked)), ['touch', 'bubble', 'tracing']);
});

test('a purchase or an early install opens every activity', () => {
  for (const state of [{ isPaid: true, legacyFreeAccess: false }, { isPaid: false, legacyFreeAccess: true }]) {
    assert.equal(access.hasFullAccess(state), true);
    assert.deepEqual(ALL.filter(id => access.isActivityLocked(id, state)), []);
  }
});

test('settings saved before paid unlock mark an early family', () => {
  assert.equal(access.isLegacyStoredSettings({ soundEnabled: true, isPaid: false }), true);
  assert.equal(access.isLegacyStoredSettings({ soundEnabled: true, settingsVersion: 2 }), false);
  assert.equal(access.isLegacyStoredSettings(null), false);
});

test('only production downloads of older builds count as early installs', () => {
  const first = access.FIRST_PAID_BUILD;
  assert.equal(access.isLegacyAppTransaction({ environment: 'Production', originalAppVersion: '24' }), true);
  assert.equal(access.isLegacyAppTransaction({ environment: 'Production', originalAppVersion: '1.0' }), true);
  assert.equal(access.isLegacyAppTransaction({ environment: 'Production', originalAppVersion: String(first) }), false);
  assert.equal(access.isLegacyAppTransaction({ environment: 'Sandbox', originalAppVersion: '1.0' }), false);
  assert.equal(access.isLegacyAppTransaction({ environment: 'Production', originalAppVersion: '' }), false);
  assert.equal(access.isLegacyAppTransaction(null), false);
});

test('the shipped iOS build is not old enough to be treated as an early install', () => {
  const appJson = JSON.parse(readFileSync(resolve(__dirname, '../app.json'), 'utf8'));
  assert(Number(appJson.expo.ios.buildNumber) >= access.FIRST_PAID_BUILD,
    `app.json buildNumber must be >= FIRST_PAID_BUILD (${access.FIRST_PAID_BUILD}) or every new download unlocks for free`);
});

test('the paywall names every locked game', () => {
  const paid = access.ALL_ACTIVITY_IDS.filter(id => access.isActivityLocked(id, locked));
  assert.equal(access.PAID_ACTIVITY_NAMES.join(), paid.map(id => access.ACTIVITY_NAMES[id]).join());
  assert.equal(access.PAID_ACTIVITY_NAMES.length, 11);
  for (const id of access.ALL_ACTIVITY_IDS) assert.ok(access.ACTIVITY_NAMES[id], id);
});
