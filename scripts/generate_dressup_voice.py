"""Generate bundled Color Closet prompts from the girl's existing mode-intro voice.

Offline generation tool only: Python and the speech models are not app dependencies.
See assets/sounds/dress-up/README.md for provenance and setup.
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
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--cache', type=Path, required=True)
parser.add_argument('--recognizer', type=Path, help='Optional local faster-whisper model directory')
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
COLORS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white']
# Preserve item indices for existing generation seeds. Gameplay puts watch before bag.
ITEMS = [('tshirt', 'T-shirt'), ('pants', 'pants'), ('shoes', 'shoes'), ('cap', 'cap'), ('gloves', 'gloves'), ('socks', 'socks'),
         ('headphones', 'headphones'), ('sunglasses', 'sunglasses'), ('bag', 'bag'), ('watch', 'watch'),
         ('skirt', 'skirt'), ('hat', 'hat')]
PROMPTS = [
    {'file': item + '-' + color + '.wav', 'item': item, 'color': color,
     'text': 'Find the ' + color + ' ' + label + '.',
     'seed': 2026102600 + item_index * 100 + color_index * 5}
    for item_index, (item, label) in enumerate(ITEMS)
    for color_index, color in enumerate(COLORS)
]
PRAISE = [
    ('good-job.wav', 'Good job!'),
    ('well-done.wav', 'Well done!'),
    ('you-did-it.wav', 'You did it!'),
    ('great-listening.wav', 'Great listening!'),
    ('thats-right.wav', "That's right!"),
    ('nice-work.wav', 'Nice work!'),
    ('perfect-match.wav', 'Perfect match!'),
    ('hooray.wav', 'Hooray!'),
    ('you-found-it.wav', 'You found it!'),
]
PROMPTS.extend({'file': name, 'kind': 'praise', 'text': text,
                'seed': 2026103300 if index == 0 else 2026105000 + index * 100,
                'max_seconds': 2.6}
               for index, (name, text) in enumerate(PRAISE))
PROMPTS.append({'file': 'outfit-ready.wav', 'kind': 'completion',
                'text': 'You did it! Your outfit is ready!', 'seed': 2026106000})
PROMPTS.append({'file': 'choose-character.wav', 'kind': 'setup',
                'text': 'Choose a boy or girl.', 'seed': 2026110400, 'max_seconds': 4})

torch.set_num_threads(6)
torch.set_num_interop_threads(2)
args.output.mkdir(parents=True, exist_ok=True)
args.cache.mkdir(parents=True, exist_ok=True)
parts = []
sources = []
for name in REFERENCES:
    path = PROJECT / 'assets' / 'sounds' / name
    wav, rate = sf.read(path, dtype='float32')
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    indices = np.flatnonzero(np.abs(wav) > max(float(np.max(np.abs(wav))) * .015, .0005))
    if len(indices):
        wav = wav[max(0, indices[0] - int(rate * .05)):min(len(wav), indices[-1] + int(rate * .08))]
    wav = librosa.resample(wav, orig_sr=rate, target_sr=24000)
    parts.extend([wav, np.zeros(1920, dtype=np.float32)])
    sources.append({'file': 'assets/sounds/' + path.name, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()})
reference = np.concatenate(parts).astype(np.float32)[:24000 * 15]
reference_path = args.cache / 'dressup-intro-voice-reference.wav'
sf.write(reference_path, reference, 24000, subtype='PCM_16')
print('Loading local voice and speech-check models.', flush=True)
model = ChatterboxTurboTTS.from_local(args.checkpoint, 'cpu', nano=True)
speaker = model.ve.embeds_from_wavs([reference], sample_rate=24000)[0]
# The source already has consistent volume. Keeping it avoids float64 promotion
# in the optional upstream loudness normalizer with recent NumPy releases.
model.prepare_conditionals(str(reference_path), norm_loudness=False)
recognizer = WhisperModel(str(args.recognizer) if args.recognizer else 'base.en', device='cpu', compute_type='int8', cpu_threads=4,
                         download_root=str(args.cache / 'whisper'), local_files_only=True)
manifest_path = args.output / 'manifest.json'
manifest = {
    'model': 'ResembleAI/chatterbox-nano',
    'model_revision': args.checkpoint.name,
    'method': 'Locally generated speech conditioned on the existing girl mode-intro recordings.',
    'sample_rate': model.sr,
    'reference_sources': sources,
    'clips': [],
}
if manifest_path.exists():
    previous = json.loads(manifest_path.read_text(encoding='utf-8'))
    if previous.get('reference_sources') != sources or previous.get('model_revision') != args.checkpoint.name:
        raise RuntimeError('The output folder contains a different voice reference or model; choose a new output folder.')
    expected_text = {prompt['file']: prompt['text'] for prompt in PROMPTS}
    manifest['clips'] = [entry for entry in previous.get('clips', [])
                         if (args.output / entry['file']).is_file()
                         and entry.get('text') == expected_text.get(entry['file'])
                         and hashlib.sha256((args.output / entry['file']).read_bytes()).hexdigest() == entry['sha256']]
existing = {entry['file'] for entry in manifest['clips']}

for prompt in PROMPTS:
    name = prompt['file']
    if name in existing:
        entry = next(clip for clip in manifest['clips'] if clip['file'] == name)
        entry.update({key: value for key, value in prompt.items() if key != 'seed'})
        continue
    text = prompt['text']
    best = None
    for attempt in range(5):
        seed = prompt['seed'] + attempt
        torch.manual_seed(seed)
        # Suppress per-frame progress; report each complete checked prompt.
        with open(os.devnull, 'w') as quiet, contextlib.redirect_stdout(quiet), contextlib.redirect_stderr(quiet):
            audio = model.generate(text, temperature=[.65, .6, .7, .55, .75][attempt],
                                   top_p=.9, repetition_penalty=1.2).squeeze().numpy()
        seconds = len(audio) / model.sr
        if not .75 <= seconds <= prompt.get('max_seconds', 6) or not np.isfinite(audio).all():
            continue
        peak = float(np.max(np.abs(audio)))
        if peak > .94:
            audio = audio * (.94 / peak)
        if float(np.sqrt(np.mean(audio ** 2))) < .004:
            continue
        samples = librosa.resample(audio, orig_sr=model.sr, target_sr=16000)
        # Passing samples avoids depending on optional MP3/video decoders.
        segments, _ = recognizer.transcribe(samples, language='en', beam_size=5,
                                            vad_filter=False, condition_on_previous_text=False)
        transcript = ' '.join(segment.text.strip() for segment in segments)
        normalized = re.sub('[^a-z]', '', transcript.lower()).replace('teeshirt', 'tshirt')
        expected = re.sub('[^a-z]', '', text.lower())
        if normalized != expected:
            print('Retry ' + name + ': heard ' + repr(transcript), flush=True)
            continue
        embedding = model.ve.embeds_from_wavs([audio], sample_rate=model.sr)[0]
        similarity = float(np.dot(speaker, embedding))
        if best is None or similarity > best[0]:
            best = (similarity, audio.copy(), transcript, seed, seconds)
        if similarity >= .79:
            break
    if best is None or best[0] < .75:
        raise RuntimeError('No verified voice match for ' + name)
    similarity, audio, transcript, seed, seconds = best
    path = args.output / name
    sf.write(path, audio, model.sr, subtype='PCM_16')
    entry = {**prompt, 'transcript': transcript,
             'seconds': round(seconds, 3), 'speaker_similarity': round(similarity, 4),
             'seed': seed, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    manifest['clips'].append(entry)
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(str(len(manifest['clips'])) + '/' + str(len(PROMPTS)) + ' ' + name + ': verified; voice ' + str(round(similarity, 3)), flush=True)
manifest_path.write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print('All ' + str(len(PROMPTS)) + ' prompts verified and saved.', flush=True)
