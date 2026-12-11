# Alphabet Bingo narration

`correct.wav` is Bingo's original 0.28-second, two-note success chime. It uses soft
attack/fade edges and plays at 25% volume. The next letter follows this short
effect and a 400 ms settling pause. It replaces the shared long cheer for Bingo.
Generate it with `python scripts/generate_bingo_chime.py` (standard library only).
This nonverbal effect is separate from the narrated clips in `manifest.json`.

Before the result screen, `yay-bingo.wav` says “Yay, Bingo!” while the winning
line draws across the board. This 1.56-second recording uses the same girl's
voice as the setup. The result waits for both the line presentation and this
recording to finish, then randomly selects one of the nine existing girl-voice praise
recordings in `../dress-up/`, without repeating the previous win's phrase.
The recording plays once and matches the text on the full-screen celebration.
Those shared recordings are verified in `../dress-up/manifest.json`; they use
the same mode-intro voice reference as the Bingo greeting. Starting again,
changing options, muting, or leaving cancels the active phrase.

Bundled offline narration:

- `welcome.wav`: “Welcome to Alphabet Bingo!”
- `pick-letters.wav`: “Pick your letters!”
- `pick-board.wav`: “Pick your board. Tap a board to play!”
- `yay-bingo.wav`: “Yay, Bingo!”

These are newly synthesized clips matched locally to the girl's voice in the
existing `intro_play.mp3`, `intro_bubblePop.mp3`, and `intro_imageMode.mp3`
recordings. The original recordings are preserved. This uses the same local
Chatterbox Nano workflow used for the Color Closet pack, with the **mode-intro
recordings** as its voice reference. Playback does not use a system TTS voice for
the greeting or setup instructions.

Model: `ResembleAI/chatterbox-nano`, revision
`71ccd1d0081b430592cea481f4307e764e07bc64` (MIT).
Format: mono, 24 kHz, 16-bit PCM WAV, peak limited to 0.94.
Every clip's complete wording was checked with local speech recognition.
`manifest.json` records reference-file hashes, wording, recognized transcripts,
speaker comparison scores, generation seeds, durations, and output hashes.

The welcome plays on entry before the current setup page's instruction. Choosing
letters during the welcome queues the board instruction instead. Starting a game,
muting, or leaving cancels the greeting and any waiting instruction. A failed
recording leaves the visual choices usable without substituting another voice.

Regenerate with the existing local development environment and downloaded models:

```powershell
python scripts/generate_bingo_voice.py --checkpoint <nano-checkpoint-directory> --cache <temporary-model-cache> --output assets/sounds/bingo
```

Python, Chatterbox, PyTorch, librosa, soundfile, and faster-whisper are development
tools only. No app dependencies, network speech services, or model weights were
added to the app.
