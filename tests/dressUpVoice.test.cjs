const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve, basename } = require('node:path');
const { runInNewContext } = require('node:vm');
const { createHash } = require('node:crypto');
const ts = require('typescript');

const audioDirectory = resolve(__dirname, '../src/audio');
const source = readFileSync(resolve(audioDirectory, 'dressUpVoice.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});

function setup({ initAudio = async () => {}, failCreate = false } = {}) {
  const assets = [];
  const players = [];
  const exports = {};
  const timers = new Map();
  let timerId = 0;
  const requireMock = name => {
    if (name.endsWith('.wav')) {
      const path = resolve(audioDirectory, name);
      assets.push(path);
      return path;
    }
    if (name === './audio') return { initAudio };
    if (name === 'expo-audio') return {
      createAudioPlayer(source) {
        if (failCreate) throw Error('Audio unavailable');
        const player = {
          source, played: 0, paused: 0, removed: 0, subscriptionRemoved: 0,
          listener: null,
          addListener(name, callback) {
            assert.equal(name, 'playbackStatusUpdate');
            this.listener = callback;
            return { remove: () => { this.subscriptionRemoved++; } };
          },
          play() { this.played++; },
          pause() { this.paused++; },
          remove() { this.removed++; },
          emit(status) { this.listener(status); },
        };
        players.push(player);
        return player;
      },
    };
    throw Error('Unexpected dependency: ' + name);
  };
  runInNewContext(outputText, {
    exports, require: requireMock, console: { warn() {} },
    setTimeout(callback, delay) { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
  });
  const runNextTimer = async () => {
    const [id, timer] = [...timers.entries()][0];
    timers.delete(id);
    timer.callback();
    await new Promise(resolve => setImmediate(resolve));
  };
  return { ...exports, assets, players, timers, runNextTimer };
}

test('all clothing prompts and completion praise have real bundled recordings', () => {
  const { assets } = setup();
  const items = ['tshirt', 'pants', 'shoes', 'cap', 'gloves', 'socks', 'headphones', 'sunglasses', 'watch', 'bag', 'skirt', 'hat'];
  const colors = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white'];
  const names = [...items.flatMap(item => colors.map(color => item + '-' + color + '.wav')),
    'good-job.wav', 'well-done.wav', 'you-did-it.wav', 'great-listening.wav',
    'thats-right.wav', 'nice-work.wav', 'perfect-match.wav', 'hooray.wav', 'you-found-it.wav', 'outfit-ready.wav', 'choose-character.wav'];
  assert.equal(assets.length, names.length);
  assert.equal(new Set(assets).size, names.length);
  for (const name of names) {
    const path = assets.find(asset => basename(asset) === name);
    assert(path && existsSync(path), 'Missing recording: ' + name);
    const wav = readFileSync(path);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert(wav.length > 24000, 'Recording must contain spoken audio: ' + name);
  }
});

test('the character-selection instruction uses its recording once without a repeat timer', async () => {
  const voice = setup();
  await voice.playDressUpSelection();
  const selection = voice.players[0];
  assert.equal(basename(selection.source), 'choose-character.wav');
  assert.equal(selection.played, 1);
  selection.emit({ didJustFinish: true });
  assert.equal(selection.removed, 1);
  assert.equal(voice.timers.size, 0);
});

test('starting the game or leaving cancels character-selection playback, including pending audio', async () => {
  const voice = setup();
  await voice.playDressUpSelection();
  const selection = voice.players[0];
  await voice.playDressUpPrompt('tshirt', 'blue');
  assert.equal(selection.removed, 1);
  selection.emit({ didJustFinish: true });
  assert.equal(voice.players[1].removed, 0);
  voice.stopDressUpPrompt();
  assert.equal(voice.players[1].removed, 1);

  let release;
  const pending = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const loading = pending.playDressUpSelection();
  pending.stopDressUpPrompt();
  release();
  await loading;
  assert.equal(pending.players.length, 0);
  assert.equal(pending.timers.size, 0);
});

test('character-selection narration obeys mute without initializing audio', async () => {
  let initializations = 0;
  const voice = setup({ initAudio: async () => { initializations++; } });
  await voice.playDressUpSelection(false);
  assert.equal(initializations, 0);
  assert.equal(voice.players.length, 0);
  await voice.playDressUpSelection();
  await voice.playDressUpSelection(false);
  assert.equal(initializations, 1);
  assert.equal(voice.players[0].removed, 1);
});

test('completion praise replaces the prompt, obeys mute, and stops for restart or navigation', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('gloves', 'green');
  await voice.playDressUpCompletion();
  const praise = voice.players[1];
  assert.equal(basename(praise.source), 'outfit-ready.wav');
  assert.equal(praise.played, 1);
  assert.equal(voice.players[0].removed, 1);

  await voice.playDressUpPrompt('tshirt', 'blue');
  assert.equal(praise.removed, 1);
  praise.emit({ didJustFinish: true });
  assert.equal(voice.players[2].removed, 0);

  await voice.playDressUpCompletion(false);
  assert.equal(voice.players.length, 3);
  assert.equal(voice.players[2].removed, 1);
  await voice.playDressUpCompletion();
  voice.stopDressUpPrompt();
  assert.equal(voice.players[3].removed, 1);
});

test('leaving cancels completion praise while audio initializes', async () => {
  let release;
  const voice = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const pending = voice.playDressUpCompletion();
  voice.stopDressUpPrompt();
  release();
  await pending;
  assert.equal(voice.players.length, 0);
});

test('each item and color plays its own prompt and replaces the previous one', async () => {
  const voice = setup();
  for (const item of ['tshirt', 'pants', 'shoes', 'cap', 'gloves', 'socks', 'headphones', 'sunglasses', 'watch', 'bag', 'skirt', 'hat']) {
    for (const color of ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white']) {
      const previous = voice.players.at(-1);
      await voice.playDressUpPrompt(item, color);
      const current = voice.players.at(-1);
      assert.equal(basename(current.source), item + '-' + color + '.wav');
      assert.equal(current.played, 1);
      if (previous) {
        assert.equal(previous.paused, 1);
        assert.equal(previous.removed, 1);
        assert.equal(previous.subscriptionRemoved, 1);
      }
    }
  }
  voice.stopDressUpPrompt();
  assert.equal(voice.players.at(-1).removed, 1);
});

test('sound off stops a playing prompt without initializing or starting another', async () => {
  let initialized = 0;
  const voice = setup({ initAudio: async () => { initialized++; } });
  await voice.playDressUpPrompt('pants', 'blue');
  await voice.playDressUpPrompt('cap', 'red', false);
  assert.equal(initialized, 1);
  assert.equal(voice.players.length, 1);
  assert.equal(voice.players[0].removed, 1);
});

test('navigation or a correct answer cancels a prompt waiting for audio initialization', async () => {
  let release;
  const voice = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const pending = voice.playDressUpPrompt('gloves', 'pink');
  voice.stopDressUpPrompt();
  release();
  await pending;
  assert.equal(voice.players.length, 0);
});

test('replaying during initialization starts only the most recent prompt', async () => {
  const releases = [];
  const voice = setup({ initAudio: () => new Promise(resolve => releases.push(resolve)) });
  const first = voice.playDressUpPrompt('tshirt', 'red');
  const second = voice.playDressUpPrompt('pants', 'blue');
  releases[1]();
  await second;
  releases[0]();
  await first;
  assert.equal(voice.players.length, 1);
  assert.equal(basename(voice.players[0].source), 'pants-blue.wav');
});

test('stale status events cannot stop a newer prompt or report a false failure', async () => {
  let errors = 0;
  const voice = setup();
  await voice.playDressUpPrompt('shoes', 'green', true, () => errors++);
  const previous = voice.players[0];
  await voice.playDressUpPrompt('socks', 'white', true, () => errors++);
  previous.emit({ error: 'Old failure' });
  previous.emit({ didJustFinish: true });
  assert.equal(errors, 0);
  assert.equal(voice.players[1].removed, 0);
});

test('playback failures release the player and trigger the written-prompt fallback once', async () => {
  let errors = 0;
  const voice = setup();
  await voice.playDressUpPrompt('cap', 'orange', true, () => errors++);
  const player = voice.players[0];
  player.emit({ error: 'Cannot load recording' });
  player.emit({ error: 'Late repeated error' });
  assert.equal(errors, 1);
  assert.equal(player.removed, 1);
  assert.equal(player.subscriptionRemoved, 1);
});

test('synchronous creation failure uses the same fallback', async () => {
  let errors = 0;
  const voice = setup({ failCreate: true });
  await voice.playDressUpPrompt('pants', 'brown', true, () => errors++);
  assert.equal(errors, 1);
});

test('finished prompts release their resources and can be replayed', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('socks', 'black');
  voice.players[0].emit({ didJustFinish: true });
  assert.equal(voice.players[0].removed, 1);
  await voice.playDressUpPrompt('socks', 'black');
  assert.equal(voice.players[1].played, 1);
});

test('prompts repeat the full color and item only after finishing and a listening pause', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('headphones', 'pink');
  assert.equal(voice.timers.size, 0, 'Do not interrupt an unfinished prompt');
  const first = voice.players[0];
  first.emit({ didJustFinish: true });
  assert.equal(first.removed, 1);
  assert.equal(voice.timers.size, 1);
  assert.equal([...voice.timers.values()][0].delay, 4000);
  first.emit({ didJustFinish: true });
  assert.equal(voice.timers.size, 1, 'Duplicate status events cannot start extra repeats');
  await voice.runNextTimer();
  assert.equal(voice.players.length, 2);
  assert.equal(basename(voice.players[1].source), 'headphones-pink.wav');
  assert.equal(voice.players[1].played, 1);
  voice.players[1].emit({ didJustFinish: true });
  assert.equal(voice.timers.size, 1, 'Continue repeating while choosing');
});

test('correct answers, leaving, mute, and replay cancel queued repeats', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('sunglasses', 'red');
  voice.players[0].emit({ didJustFinish: true });
  const staleRepeat = [...voice.timers.values()][0].callback;
  voice.stopDressUpPrompt();
  assert.equal(voice.timers.size, 0);
  staleRepeat();
  assert.equal(voice.players.length, 1, 'Cancelled timer cannot revive old speech');

  await voice.playDressUpPrompt('bag', 'blue');
  voice.players[1].emit({ didJustFinish: true });
  await voice.playDressUpPrompt('bag', 'blue', false);
  assert.equal(voice.timers.size, 0);
  assert.equal(voice.players.length, 2);

  await voice.playDressUpPrompt('bag', 'green');
  voice.players[2].emit({ didJustFinish: true });
  await voice.playDressUpPrompt('bag', 'green');
  assert.equal(voice.timers.size, 0, 'Manual replay resets the listening pause');
  assert.equal(voice.players.length, 4);
});

test('completion praise plays once and clears the final item repeat', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('bag', 'purple');
  voice.players[0].emit({ didJustFinish: true });
  await voice.playDressUpCompletion();
  assert.equal(voice.timers.size, 0);
  voice.players[1].emit({ didJustFinish: true });
  assert.equal(voice.timers.size, 0);
});

test('encouragement cycles through nine phrases with matching visible text and no automatic repeats', async () => {
  const voice = setup();
  const expected = [
    ['good-job.wav', 'Good job!'], ['well-done.wav', 'Well done!'],
    ['you-did-it.wav', 'You did it!'], ['great-listening.wav', 'Great listening!'],
    ['thats-right.wav', "That's right!"], ['nice-work.wav', 'Nice work!'],
    ['perfect-match.wav', 'Perfect match!'], ['hooray.wav', 'Hooray!'],
    ['you-found-it.wav', 'You found it!'],
  ];
  for (let step = 0; step < expected.length; step++) {
    await voice.playDressUpPraise(step);
    const player = voice.players.at(-1);
    assert.equal(basename(player.source), expected[step][0]);
    assert.equal(voice.getDressUpPraise(step), expected[step][1]);
    player.emit({ didJustFinish: true });
    assert.equal(player.removed, 1);
    assert.equal(voice.timers.size, 0);
  }
  assert.equal(new Set(voice.players.map(player => player.source)).size, 9);
  assert.equal(voice.getDressUpPraise(9), 'Good job!');
  await voice.playDressUpCompletion();
  assert.equal(basename(voice.players.at(-1).source), 'outfit-ready.wav');
});

test('varied praise replaces the color prompt, respects mute, and cancels pending playback on exit', async () => {
  const voice = setup();
  await voice.playDressUpPrompt('headphones', 'pink');
  voice.players[0].emit({ didJustFinish: true });
  assert.equal(voice.timers.size, 1);
  await voice.playDressUpPraise(6);
  assert.equal(voice.timers.size, 0);
  assert.equal(basename(voice.players[1].source), 'perfect-match.wav');
  await voice.playDressUpPraise(7, false);
  assert.equal(voice.players.length, 2);
  assert.equal(voice.players[1].removed, 1);

  let release;
  const pending = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const praise = pending.playDressUpPraise(3);
  pending.stopDressUpPrompt();
  release();
  await praise;
  assert.equal(pending.players.length, 0);
});

test('the entire voice pack uses the girl mode-intro references and verified color-and-item wording', () => {
  const project = resolve(__dirname, '..');
  const manifest = JSON.parse(readFileSync(resolve(project, 'assets/sounds/dress-up/manifest.json'), 'utf8'));
  const bingo = JSON.parse(readFileSync(resolve(project, 'assets/sounds/bingo/manifest.json'), 'utf8'));
  assert.deepEqual(manifest.reference_sources, bingo.reference_sources);
  assert.equal(manifest.clips.length, 131);
  assert.equal(manifest.clips.find(clip => clip.kind === 'setup').text, 'Choose a boy or girl.');
  const praise = manifest.clips.filter(clip => clip.kind === 'praise');
  assert.equal(praise.length, 9);
  assert(praise.every(clip => clip.seconds <= 2.6), 'Praise recordings must stay short');
  const normalized = text => text.toLowerCase().replace(/[^a-z]/g, '').replace('teeshirt', 'tshirt');
  for (const clip of manifest.clips) {
    const path = resolve(project, 'assets/sounds/dress-up', clip.file);
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), clip.sha256, clip.file);
    assert.equal(normalized(clip.transcript), normalized(clip.text), clip.file);
    assert(clip.speaker_similarity >= 0.75, clip.file);
    if (clip.item) assert.equal(normalized(clip.text), normalized(`Find the ${clip.color} ${clip.item}.`));
  }
});

test('praise completion is reported once after the full recording, not when playback starts', async () => {
  const voice = setup();
  let finished = 0;
  await voice.playDressUpPraise(0, true, () => finished++);
  assert.equal(finished, 0);
  voice.players[0].emit({ isLoaded: true, playing: true, currentTime: 0.2 });
  assert.equal(finished, 0);
  voice.players[0].emit({ didJustFinish: true });
  voice.players[0].emit({ didJustFinish: true });
  assert.equal(finished, 1);
  assert.equal(voice.players[0].removed, 1);
  assert.equal(voice.timers.size, 0);
});

test('a slow praise load receives a fresh playback deadline when the voice actually starts', async () => {
  const voice = setup();
  let finished = 0;
  await voice.playDressUpPraise(3, true, () => finished++);
  const loadingTimer = [...voice.timers.keys()][0];
  voice.players[0].emit({ isLoaded: false, playing: false, currentTime: 0 });
  assert(voice.timers.has(loadingTimer));
  voice.players[0].emit({ isLoaded: true, playing: true, currentTime: 0.1 });
  assert(!voice.timers.has(loadingTimer));
  assert.equal(voice.timers.size, 1);
  assert.equal(finished, 0);
  voice.players[0].emit({ didJustFinish: true });
  assert.equal(finished, 1);
  assert.equal(voice.timers.size, 0);
});

test('muted, failed, and stalled praise release the celebration safely', async () => {
  let finished = 0;
  const muted = setup();
  await muted.playDressUpPraise(0, false, () => finished++);
  assert.equal(finished, 1);
  assert.equal(muted.players.length, 0);
  const failed = setup({ failCreate: true });
  await failed.playDressUpPraise(1, true, () => finished++);
  assert.equal(finished, 2);
  assert.equal(failed.timers.size, 0);
  const stalled = setup();
  await stalled.playDressUpPraise(2, true, () => finished++);
  await stalled.runNextTimer();
  assert.equal(finished, 3);
  assert.equal(stalled.players[0].removed, 1);
  assert.equal(stalled.timers.size, 0);
});

test('stopping praise cancels its completion callback and loading watchdog', async () => {
  let finished = 0;
  const voice = setup();
  await voice.playDressUpPraise(0, true, () => finished++);
  voice.stopDressUpPrompt();
  voice.players[0].emit({ didJustFinish: true });
  assert.equal(finished, 0);
  assert.equal(voice.timers.size, 0);
  let release;
  const pending = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const playback = pending.playDressUpPraise(1, true, () => finished++);
  pending.stopDressUpPrompt();
  release();
  await playback;
  assert.equal(finished, 0);
  assert.equal(pending.players.length, 0);
  assert.equal(pending.timers.size, 0);
});

test('an audio initialization timeout cannot start late praise or leave the game stuck', async () => {
  let release, finished = 0;
  const voice = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const pending = voice.playDressUpPraise(0, true, () => finished++);
  await voice.runNextTimer();
  assert.equal(finished, 1);
  release();
  await pending;
  assert.equal(voice.players.length, 0);
  assert.equal(finished, 1);
});
