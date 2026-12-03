# Color Closet voice recordings

These 120 local prompts cover twelve clothing/accessory types and ten colors. Each file is named
`<item>-<color>.wav` and says `Find the <color> <item>.`
Correct choices rotate through nine short recordings: **Good job!**, **Well done!**,
**You did it!**, **Great listening!**, **That's right!**, **Nice work!**,
**Perfect match!**, **Hooray!**, and **You found it!** The visible success badge
matches the recording, and the phrases cycle across the ten outfit steps.
`outfit-ready.wav` says **You did it! Your outfit is ready!** at completion.
All praise uses the same girl's voice as the color-and-item prompts instead of
the shared correct-answer cheer. The complete pack contains 131 recordings.

The items are T-shirt, pants, socks, shoes, cap, gloves, headphones, sunglasses,
watch, and bag, presented in that order for Boy. Girl uses a skirt in place of pants
and a flower sunhat in place of the cap, with her own top, shoes, socks, and bag details.
The child chooses among three colors per step. The new skirt and hat prompts use the
same voice references and speech-verification process as the original pack.

Color Closet first asks the child to choose Boy or Girl and tap Start.
`choose-character.wav` says **Choose a boy or girl.** in the same girl's voice,
once on entering character selection when sound is enabled. Selection narration
stops when starting, leaving, or backgrounding, and plays again when returning to selection.
No color prompt plays until the outfit game starts. Play again returns to character
selection and cancels any active prompt or celebration.

The whole pack's voice was matched locally from the girl's existing mode-intro
recordings (`intro_play.mp3`, `intro_bubblePop.mp3`, `intro_imageMode.mp3`) in `assets/sounds`,
with [Chatterbox Nano](https://huggingface.co/ResembleAI/chatterbox-nano). This is
the same voice reference as the Alphabet Bingo greeting and setup instructions. These are
newly synthesized prompts based on those recordings. The original recordings are
preserved. Playback uses `expo-audio` and works offline without a speech service.

- Model revision: `71ccd1d0081b430592cea481f4307e764e07bc64`
- Chatterbox source: `5de7a54aa4e5e2baadb0182dde554908b48b85c2`
- License: [MIT](https://github.com/resemble-ai/chatterbox/blob/master/LICENSE)
- Format: mono, 24 kHz, 16-bit PCM WAV, peak limited to 0.94.
- Every prompt was checked with local speech recognition for its complete text.

`manifest.json` records reference-file hashes, spoken text, recognized transcripts,
durations, generation seeds, speaker comparisons, and final-file hashes.

`src/audio/dressUpVoice.ts` statically includes every recording. It stops the current
voice on replay, correct answers, backgrounding, and navigation. Each prompt plays
in full, then repeats after a four-second pause while the child is choosing.
Praise and completion recordings play once; step praise is at most 2.6 seconds.
The outfit celebration lasts at least three seconds and waits for actual praise
completion before the next item, so loading delays cannot cut off the phrase.
Cancelled playback never advances the outfit. Loading/playback watchdogs let
unavailable recordings finish the visual celebration safely.
Muting cancels playback and queued repeats. Audio
failures stop repetition and show the written prompt so the child can continue.

To regenerate the pack with the local generation dependencies and downloaded models:

```powershell
python scripts/generate_dressup_voice.py --checkpoint <nano-checkpoint-directory> --cache <temporary-model-cache> --output assets/sounds/dress-up
```

When changing the reference voice, generate into a new staging directory and copy
the verified WAV files and manifest into this directory once the pack is complete.
Generation resumes from verified clips when rerun with the same reference.

The generation tool uses Chatterbox, PyTorch, librosa, soundfile, and faster-whisper.
Python and the model weights are development tools and are not bundled in the app.
