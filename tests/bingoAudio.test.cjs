const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve, basename } = require('node:path');
const { createHash } = require('node:crypto');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');
const compile = path => ts.transpileModule(readFileSync(resolve(__dirname, path), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const data = {};
runInNewContext(compile('../src/data/alphabetBingo.ts'), { exports: data });
const source = compile('../src/audio/bingoAudio.ts');
const celebrationData = {};
runInNewContext(compile('../src/data/bingoCelebration.ts'), { exports: celebrationData });
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup({ initAudio = async () => {}, failCreate = false, voiceList = [{ language: 'en-US', identifier: 'us-voice' }], stopSpeech = async () => {} } = {}) {
  const players = [], speech = [], timers = new Map(), assets = [];
  let nextTimer = 0, stops = 0;
  const exports = {};
  runInNewContext(source, {
    exports,
    setTimeout(fn, ms) { const id = ++nextTimer; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    require(name) {
      if (name.endsWith('.wav')) {
        const path = resolve(__dirname, '../src/audio', name);
        assets.push(path);
        return path;
      }
      if (name === '../data/alphabetBingo') return data;
      if (name === './audio') return { initAudio, getSoundFile: letter => letter + '.wav' };
      if (name === 'expo-speech') return {
        stop: async () => { stops++; await stopSpeech(stops); }, getAvailableVoicesAsync: async () => voiceList,
        speak: (text, options) => speech.push({ text, options }),
      };
      if (name === 'expo-audio') return {
        createAudioPlayer(source) {
          if (failCreate) throw Error('Failed to load');
          const player = {
            source, played: 0, paused: 0, removed: 0, unsubscribed: 0,
            addListener(_, callback) { this.emit = callback; return { remove: () => this.unsubscribed++ }; },
            play() { this.played++; }, pause() { this.paused++; }, remove() { this.removed++; },
          };
          players.push(player); return player;
        },
      };
      throw Error('Unexpected import: ' + name);
    },
  });
  return { ...exports.createBingoAudio(), players, speech, timers, assets, get stops() { return stops; } };
}

test('welcome and setup narration have verified bundled recordings from the existing intro voice', () => {
  const audio = setup();
  const narration = audio.assets.filter(path => ['welcome.wav', 'pick-letters.wav', 'pick-board.wav', 'yay-bingo.wav'].includes(basename(path)));
  assert.deepEqual(narration.map(path => basename(path)), ['welcome.wav', 'pick-letters.wav', 'pick-board.wav', 'yay-bingo.wav']);
  const manifest = JSON.parse(readFileSync(resolve(__dirname, '../assets/sounds/bingo/manifest.json'), 'utf8'));
  assert.deepEqual(manifest.reference_sources.map(item => basename(item.file)), ['intro_play.mp3', 'intro_bubblePop.mp3', 'intro_imageMode.mp3']);
  assert.equal(manifest.clips.length, 4);
  for (const path of narration) {
    assert(existsSync(path));
    const wav = readFileSync(path);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert(wav.length > 24000);
    const clip = manifest.clips.find(item => item.file === basename(path));
    assert(clip && clip.speaker_similarity >= 0.75);
    assert.equal(createHash('sha256').update(wav).digest('hex'), clip.sha256);
    assert.equal(clip.transcript.toLowerCase().replace(/[^a-z]/g, ''), clip.text.toLowerCase().replace(/[^a-z]/g, ''));
  }
});

test('Yay, Bingo uses the girl recording, replaces the last call, and finishes before the following praise', async () => {
  const audio = setup();
  const call = audio.playLetter('A', true);
  await flush();
  const yay = audio.playBingoWin(true);
  await flush();
  assert.equal(await call, false);
  assert.equal(audio.players[0].removed, 1);
  const player = audio.players[1];
  assert.equal(basename(player.source), 'yay-bingo.wav');
  assert.equal(player.played, 1);
  player.emit({ didJustFinish: true });
  assert.equal(await yay, true);
  assert.equal(player.removed, 1);
  assert.equal(audio.timers.size, 0);
  const praise = audio.playCelebration('good-job', true);
  await flush();
  assert.equal(basename(audio.players[2].source), 'good-job.wav');
  audio.players[2].emit({ didJustFinish: true });
  assert.equal(await praise, true);
  assert.equal(audio.speech.length, 0);
});

test('Yay, Bingo obeys mute, cancels on leaving, and releases a failed or stalled recording', async () => {
  const muted = setup();
  assert.equal(await muted.playBingoWin(false), true);
  assert.equal(muted.players.length, 0);
  const leaving = setup();
  const playback = leaving.playBingoWin(true);
  await flush();
  leaving.stop();
  assert.equal(await playback, false);
  assert.equal(leaving.players[0].removed, 1);
  assert.equal(leaving.timers.size, 0);
  const failed = setup({ failCreate: true });
  assert.equal(await failed.playBingoWin(true), false);
  assert.equal(failed.speech.length, 0);
  const stalled = setup();
  const pending = stalled.playBingoWin(true);
  await flush();
  [...stalled.timers.values()][0].fn();
  assert.equal(await pending, false);
  assert.equal(stalled.players[0].removed, 1);
});

test('every Bingo celebration plays its matching verified girl-voice recording once', async () => {
  const audio = setup();
  const manifest = JSON.parse(readFileSync(resolve(__dirname, '../assets/sounds/dress-up/manifest.json'), 'utf8'));
  const bingoManifest = JSON.parse(readFileSync(resolve(__dirname, '../assets/sounds/bingo/manifest.json'), 'utf8'));
  assert.deepEqual(manifest.reference_sources, bingoManifest.reference_sources);
  for (const phrase of celebrationData.BINGO_CELEBRATIONS) {
    const path = resolve(__dirname, '../assets/sounds/dress-up', phrase.id + '.wav');
    assert(audio.assets.includes(path) && existsSync(path));
    const clip = manifest.clips.find(clip => clip.file === phrase.id + '.wav');
    assert.equal(clip.text, phrase.text);
    assert(clip.speaker_similarity >= 0.75);
    const pending = audio.playCelebration(phrase.id, true);
    await flush();
    const player = audio.players.at(-1);
    assert.equal(player.source, path);
    assert.equal(player.played, 1);
    player.emit({ didJustFinish: true });
    assert.equal(await pending, true);
    assert.equal(player.removed, 1);
    assert.equal(audio.timers.size, 0, 'Praise never repeats on its own');
  }
  assert.equal(audio.speech.length, 0, 'No system voice replaces the girl recordings');
});

test('win praise replaces the last call and Play Again cancels the praise without overlap', async () => {
  const audio = setup();
  const call = audio.playLetter('A', true);
  await flush();
  const praise = audio.playCelebration('well-done', true);
  await flush();
  assert.equal(await call, false);
  assert.equal(audio.players[0].removed, 1);
  assert.equal(basename(audio.players[1].source), 'well-done.wav');
  const nextRound = audio.playLetter('B', true);
  await flush();
  assert.equal(await praise, false);
  assert.equal(audio.players[1].removed, 1);
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(audio.players[2].removed, 0);
  audio.players[2].emit({ didJustFinish: true });
  assert.equal(await nextRound, true);
});

test('muting or leaving cancels pending win praise', async () => {
  const muted = setup();
  assert.equal(await muted.playCelebration('good-job', false), true);
  assert.equal(muted.players.length, 0);
  let release;
  const audio = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const pending = audio.playCelebration('you-did-it', true);
  await flush();
  audio.stop();
  release();
  assert.equal(await pending, false);
  assert.equal(audio.players.length, 0);
});

test('a failed celebration releases audio without substituting another voice or locking the game', async () => {
  const audio = setup({ failCreate: true });
  assert.equal(await audio.playCelebration('nice-work', true), false);
  assert.equal(audio.speech.length, 0);
  assert.equal(audio.timers.size, 0);
});

test('the greeting finishes before the letters instruction, with no system-voice substitution', async () => {
  const audio = setup();
  const welcome = audio.playWelcome(true);
  const instruction = audio.playInstruction('letters', true);
  await flush();
  assert.equal(audio.players.length, 1);
  assert.equal(basename(audio.players[0].source), 'welcome.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(await welcome, true);
  await flush();
  assert.equal(audio.players.length, 2);
  assert.equal(basename(audio.players[1].source), 'pick-letters.wav');
  assert.equal(audio.players[0].removed, 1);
  assert.equal(audio.speech.length, 0);
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(await instruction, true);
});

test('choosing letters during the welcome queues only the current board-page prompt', async () => {
  const audio = setup();
  const welcome = audio.playWelcome(true);
  const letters = audio.playInstruction('letters', true);
  const board = audio.playInstruction('board', true);
  await flush();
  assert.equal(audio.players.length, 1);
  audio.players[0].emit({ didJustFinish: true });
  await welcome;
  await flush();
  assert.equal(await letters, false);
  assert.equal(audio.players.length, 2);
  assert.equal(basename(audio.players[1].source), 'pick-board.wav');
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(await board, true);
});

test('leaving or muting during the welcome cancels both the greeting and queued setup prompt', async () => {
  for (const mute of [false, true]) {
    const audio = setup();
    const welcome = audio.playWelcome(true);
    const letters = audio.playInstruction('letters', true);
    await flush();
    if (mute) await audio.playInstruction('board', false);
    else audio.stop();
    await flush();
    assert.equal(await welcome, false);
    assert.equal(await letters, false);
    assert.equal(audio.players.length, 1);
    assert.equal(audio.players[0].removed, 1);
    audio.players[0].emit({ didJustFinish: true });
    assert.equal(audio.players.length, 1);
    assert.equal(audio.speech.length, 0);
    assert.equal(audio.timers.size, 0);
  }
});

test('muted entry never starts narration, and reentering can play a new greeting', async () => {
  const audio = setup();
  assert.equal(await audio.playWelcome(false), true);
  assert.equal(await audio.playInstruction('letters', false), true);
  assert.equal(audio.players.length, 0);
  const welcome = audio.playWelcome(true);
  await flush();
  assert.equal(basename(audio.players[0].source), 'welcome.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(await welcome, true);
});

test('starting quickly skips the welcome and cannot leak a delayed setup prompt into gameplay', async () => {
  const audio = setup();
  const welcome = audio.playWelcome(true);
  const board = audio.playInstruction('board', true);
  await flush();
  const letter = audio.playLetter('A', true);
  await flush();
  assert.equal(await welcome, false);
  assert.equal(await board, false);
  assert.equal(audio.players.length, 2);
  assert.equal(audio.players[1].source, 'A.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(audio.players.length, 2);
  assert.equal(audio.players[1].removed, 0);
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(await letter, true);
});

test('letter-name mode reuses recordings and releases completed players', async () => {
  const audio = setup();
  const pending = audio.playLetter('B', true);
  await flush();
  assert.equal(audio.players[0].source, 'B.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(await pending, true);
  assert.equal(audio.speech.length, 0);
  assert.equal(audio.players[0].removed, 1);
  assert.equal(audio.players[0].unsubscribed, 1);
  assert.equal(audio.timers.size, 0);
});

test('a missing letter recording falls back to the US voice', async () => {
  const audio = setup({ failCreate: true });
  const pending = audio.playLetter('X', true);
  await flush();
  assert.equal(audio.players.length, 0);
  assert.equal(audio.speech[0].text, 'Find the letter X.');
  assert.equal(audio.speech[0].options.language, 'en-US');
  assert.equal(audio.speech[0].options.voice, 'us-voice');
  audio.speech[0].options.onDone();
  assert.equal(await pending, true);
  assert.equal(audio.timers.size, 0);
});

test('starting a game cancels the recorded setup instruction before playing a letter', async () => {
  const audio = setup();
  const instruction = audio.playInstruction('board', true);
  await flush();
  assert.equal(basename(audio.players[0].source), 'pick-board.wav');
  const letter = audio.playLetter('A', true);
  await flush();
  assert.equal(await instruction, false);
  assert.equal(audio.players[1].source, 'A.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(audio.players[1].removed, 0);
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(await letter, true);
});

test('replay replaces playback; stale completion/error events cannot stop the new call', async () => {
  const audio = setup();
  const first = audio.playLetter('A', true);
  await flush();
  const second = audio.playLetter('C', true);
  await flush();
  assert.equal(await first, false);
  assert.equal(audio.players[0].removed, 1);
  audio.players[0].emit({ didJustFinish: true });
  audio.players[0].emit({ error: 'Late failure' });
  assert.equal(audio.players[1].removed, 0);
  audio.players[1].emit({ didJustFinish: true });
  assert.equal(await second, true);
  assert.equal(audio.speech.length, 0);
});

test('feedback replaces a call and subsequent calls replace feedback, with no overlap', async () => {
  const audio = setup();
  const prompt = audio.playLetter('D', true);
  await flush();
  const feedback = audio.playFeedback('correct', true);
  await flush();
  assert.equal(await prompt, false);
  assert.equal(audio.players[0].removed, 1);
  assert.equal(audio.players[1].source, resolve(__dirname, '../assets/sounds/bingo/correct.wav'));
  const next = audio.playLetter('E', true);
  await flush();
  assert.equal(await feedback, false);
  assert.equal(audio.players[1].removed, 1);
  audio.players[2].emit({ didJustFinish: true });
  assert.equal(await next, true);
});

test('correct feedback uses a quiet bundled chime under a third of a second', async () => {
  const audio = setup();
  const path = resolve(__dirname, '../assets/sounds/bingo/correct.wav');
  const wav = readFileSync(path);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  let byteRate = 0, dataSize = 0, dataOffset = 0;
  for (let offset = 12; offset + 8 <= wav.length;) {
    const kind = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (kind === 'fmt ') {
      assert.equal(wav.readUInt16LE(offset + 8), 1, 'PCM audio');
      assert.equal(wav.readUInt16LE(offset + 10), 1, 'Mono');
      assert.equal(wav.readUInt16LE(offset + 22), 16, '16-bit audio');
      byteRate = wav.readUInt32LE(offset + 16);
    } else if (kind === 'data') { dataSize = size; dataOffset = offset + 8; }
    offset += 8 + size + (size % 2);
  }
  assert(byteRate > 0 && dataSize > 0);
  assert(dataSize / byteRate >= 0.2 && dataSize / byteRate < 0.333, 'Keep reward audio short');
  assert.equal(wav.readInt16LE(dataOffset), 0, 'Quiet start avoids a click');
  assert.equal(wav.readInt16LE(dataOffset + dataSize - 2), 0, 'Quiet ending avoids a click');

  const feedback = audio.playFeedback('correct', true);
  await flush();
  assert.equal(audio.players[0].source, path);
  assert.equal(audio.players[0].volume, 0.25);
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(await feedback, true);
  assert.equal(audio.players[0].removed, 1);
  assert.equal(audio.timers.size, 0);
  assert.equal(await audio.playFeedback('correct', false), true);
  assert.equal(audio.players.length, 1, 'Mute does not start a reward sound');
});

test('mute stops recordings and speech and never creates another player', async () => {
  const audio = setup();
  const first = audio.playLetter('B', true);
  await flush();
  assert.equal(await audio.playFeedback('wrong', false), true);
  assert.equal(await first, false);
  assert.equal(audio.players.length, 1);
  assert.equal(audio.players[0].removed, 1);
  const speechAudio = setup({ failCreate: true });
  const spoken = speechAudio.playLetter('C', true);
  await flush();
  speechAudio.stop();
  await flush();
  assert.equal(await spoken, false);
  assert(speechAudio.stops >= 2);
  assert.equal(speechAudio.timers.size, 0);
  assert.equal(audio.timers.size, 0);
});

test('pause, restart, and leaving invalidate calls still waiting for audio initialization', async () => {
  let release;
  const audio = setup({ initAudio: () => new Promise(resolve => { release = resolve; }) });
  const pending = audio.playLetter('F', true);
  await flush();
  audio.stop(); release();
  assert.equal(await pending, false);
  assert.equal(audio.players.length, 0);
  assert.equal(audio.speech.length, 0);
});

test('rapid replays during initialization play only the last requested letter', async () => {
  const releases = [];
  const audio = setup({ initAudio: () => new Promise(resolve => releases.push(resolve)) });
  const first = audio.playLetter('G', true);
  await flush();
  const last = audio.playLetter('H', true);
  await flush();
  releases[1](); await flush(); releases[0](); await flush();
  assert.equal(await first, false);
  assert.equal(audio.players.length, 1);
  assert.equal(audio.players[0].source, 'H.wav');
  audio.players[0].emit({ didJustFinish: true });
  assert.equal(await last, true);
});

test('missing recording falls back to US speech; speech failure reports the written-clue fallback', async () => {
  const audio = setup({ failCreate: true, voiceList: [] });
  const pending = audio.playLetter('Z', true);
  await flush();
  assert.equal(audio.speech[0].text, 'Find the letter zee.');
  assert.equal(audio.speech[0].options.language, 'en-US');
  audio.speech[0].options.onError(Error('Speech unavailable'));
  assert.equal(await pending, false);
  assert.equal(audio.timers.size, 0);
});

test('a recording load timeout uses speech, and a speech timeout does not lock the round', async () => {
  const audio = setup();
  const pending = audio.playLetter('I', true);
  await flush();
  [...audio.timers.values()].find(timer => timer.ms === 8000).fn();
  await flush();
  assert.equal(audio.players[0].removed, 1);
  assert.equal(audio.speech.length, 1);
  [...audio.timers.values()].find(timer => timer.ms === 10000).fn();
  assert.equal(await pending, false);
  assert.equal(audio.timers.size, 0);
});

test('replay waits for a timed-out native speech cancellation to finish', async () => {
  let releaseStop;
  const audio = setup({ failCreate: true, stopSpeech: count => count === 2 ? new Promise(resolve => { releaseStop = resolve; }) : Promise.resolve() });
  const first = audio.playLetter('A', true);
  await flush();
  [...audio.timers.values()].find(timer => timer.ms === 10000).fn();
  await flush();
  assert.equal(await first, false);
  const replay = audio.playLetter('C', true);
  await flush();
  assert.equal(audio.speech.length, 1, 'new speech must wait for the old native cancellation');
  releaseStop(); await flush();
  assert.equal(audio.speech.length, 2);
  assert.equal(audio.speech[1].text, 'Find the letter C.');
  audio.speech[1].options.onDone();
  assert.equal(await replay, true);
});
