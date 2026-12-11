"""Generate and verify Bingo narration from the existing mode-intro voice.

Offline development tool only. Uses the same locally installed Chatterbox Nano
and speech-check workflow as generate_dressup_voice.py; no app dependencies.
"""

import argparse
import contextlib
import hashlib
import json
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--checkpoint', type=Path, required=True)
parser.add_argument('--cache', type=Path, required=True)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
for name, directory in [('HF_HOME', 'hf-cache'), ('TORCH_HOME', 'torch-cache'), ('NUMBA_CACHE_DIR', 'numba-cache')]:
    os.environ.setdefault(name, str(args.cache / directory))
os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
os.environ.setdefault('HF_HUB_OFFLINE', '1')

import librosa
import numpy as np
import soundfile as sf
import torch
from chatterbox.tts_turbo import ChatterboxTurboTTS
from faster_whisper import WhisperModel

PROJECT = Path(__file__).resolve().parents[1]
REFERENCES = ['intro_play.mp3', 'intro_bubblePop.mp3', 'intro_imageMode.mp3']
PROMPTS = [
    ('welcome.wav', 'Welcome to Alphabet Bingo!'),
    ('pick-letters.wav', 'Pick your letters!'),
    ('pick-board.wav', 'Pick your board. Tap a board to play!'),
    ('yay-bingo.wav', 'Yay, Bingo!'),
]

torch.set_num_threads(6)
torch.set_num_interop_threads(2)
args.cache.mkdir(parents=True, exist_ok=True)
args.output.mkdir(parents=True, exist_ok=True)
parts, sources = [], []
for name in REFERENCES:
    path = PROJECT / 'assets' / 'sounds' / name
    wav, rate = sf.read(path, dtype='float32')
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    audible = np.flatnonzero(np.abs(wav) > max(float(np.max(np.abs(wav))) * .015, .0005))
    if len(audible):
        wav = wav[max(0, audible[0] - int(rate * .05)):min(len(wav), audible[-1] + int(rate * .08))]
    parts.extend([librosa.resample(wav, orig_sr=rate, target_sr=24000), np.zeros(1920, dtype=np.float32)])
    sources.append({'file': 'assets/sounds/' + name, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()})
reference = np.concatenate(parts).astype(np.float32)[:24000 * 15]
reference_path = args.cache / 'bingo-intro-voice-reference.wav'
sf.write(reference_path, reference, 24000, subtype='PCM_16')

print('Loading local voice and speech-check models.', flush=True)
model = ChatterboxTurboTTS.from_local(args.checkpoint, 'cpu', nano=True)
speaker = model.ve.embeds_from_wavs([reference], sample_rate=24000)[0]
model.prepare_conditionals(str(reference_path), norm_loudness=False)
recognizer = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=4,
                         download_root=str(args.cache / 'whisper'), local_files_only=True)
manifest = {
    'model': 'ResembleAI/chatterbox-nano', 'model_revision': args.checkpoint.name,
    'method': 'Locally synthesized narration conditioned on the existing girl mode-intro recordings.',
    'sample_rate': model.sr, 'reference_sources': sources, 'clips': [],
}
manifest_path = args.output / 'manifest.json'
if manifest_path.exists():
    previous = json.loads(manifest_path.read_text(encoding='utf-8'))
    if previous.get('reference_sources') != sources or previous.get('model_revision') != args.checkpoint.name:
        raise RuntimeError('Existing narration uses different voice references or model.')
    manifest['clips'] = previous.get('clips', [])

for index, (name, text) in enumerate(PROMPTS):
    path = args.output / name
    existing = next((clip for clip in manifest['clips'] if clip['file'] == name), None)
    if existing and existing['text'] == text and path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == existing['sha256']:
        print(name + ': existing verified recording retained', flush=True)
        continue
    best = None
    for attempt in range(6):
        seed = 2026102600 + 5000 + index * 100 + attempt
        torch.manual_seed(seed)
        with open(os.devnull, 'w') as quiet, contextlib.redirect_stdout(quiet), contextlib.redirect_stderr(quiet):
            audio = model.generate(text, temperature=[.65, .6, .7, .55, .75, .6][attempt],
                                   top_p=.9, repetition_penalty=1.2).squeeze().numpy()
        seconds = len(audio) / model.sr
        if not .6 <= seconds <= (3 if name == 'yay-bingo.wav' else 7) or not np.isfinite(audio).all():
            continue
        peak = float(np.max(np.abs(audio)))
        if peak > .94:
            audio = audio * (.94 / peak)
        if float(np.sqrt(np.mean(audio ** 2))) < .004:
            continue
        samples = librosa.resample(audio, orig_sr=model.sr, target_sr=16000)
        segments, _ = recognizer.transcribe(samples, language='en', beam_size=5,
                                            vad_filter=False, condition_on_previous_text=False)
        transcript = ' '.join(segment.text.strip() for segment in segments)
        if re.sub('[^a-z]', '', transcript.lower()) != re.sub('[^a-z]', '', text.lower()):
            print('Retry ' + name + ': heard ' + repr(transcript), flush=True)
            continue
        embedding = model.ve.embeds_from_wavs([audio], sample_rate=model.sr)[0]
        similarity = float(np.dot(speaker, embedding))
        if best is None or similarity > best[0]:
            best = (similarity, audio.copy(), transcript, seed, seconds)
        if similarity >= .8:
            break
    if best is None or best[0] < .75:
        raise RuntimeError('No verified voice match for ' + name)
    similarity, audio, transcript, seed, seconds = best
    sf.write(path, audio, model.sr, subtype='PCM_16')
    manifest['clips'] = [clip for clip in manifest['clips'] if clip['file'] != name]
    manifest['clips'].append({
        'file': name, 'text': text, 'transcript': transcript, 'seed': seed,
        'seconds': round(seconds, 3), 'speaker_similarity': round(similarity, 4),
        'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
    })
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(name + ': verified text; voice similarity ' + str(round(similarity, 3)), flush=True)

print('All ' + str(len(PROMPTS)) + ' Bingo narration clips verified and saved.', flush=True)
