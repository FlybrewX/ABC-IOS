# Audio Files

This directory contains the audio assets used by the ABC Learning app.

## Current Audio Files

### Letter Sounds (A-Z)
- Pronunciation of each letter.
- Examples: `a.wav`, `b.wav`, `c.wav`, etc.
- **Note**: Some files are capitalized: `L.wav`, `M.wav`.

### Word Sounds (A-Z)
- Full word pronunciation associated with each letter.
- Examples: `Apple.wav`, `Ball.wav`, `CAt.wav`, `Whale.wav`, `zebra.wav`.

### UI & Background
- `bg_music.mp3`: Play screen background music.
- `home_bg_music.mp3`: Home screen background music.
- `alphabet-song.mp3`: The ABC song played after completing the alphabet.
- `correct.mp3`: Sound for correct letter placement.
- `wrong.mp3`: Sound for incorrect letter placement.
- `sparkle.mp3`: Winning effect sound.

### Color Closet
- `dress-up/`: 100 offline color-and-item prompts, covering all ten clothing/accessory types and ten colors, matched to the girl's mode-intro voice. Includes watch prompts for the step before the backpack. Prompts repeat after a four-second listening pause until the child answers.
- `dress-up/`: nine varied correct-answer phrases, including “Well done!”, “Great listening!”, and “Perfect match!”, plus “You did it! Your outfit is ready!” at completion. All use the same girl's voice as the clothing prompts.
- All Color Closet speech uses the same mode-intro voice reference as Bingo's greeting and setup instructions.
- See `dress-up/README.md` and `dress-up/manifest.json` for sources and generation details.

## Format & Requirements

### Alphabet Bingo
- `bingo/`: offline “Welcome to Alphabet Bingo!”, both setup instructions, and “Yay, Bingo!”,
  matched from the girl's existing mode-intro recordings. See `bingo/README.md`
  and `bingo/manifest.json` for the source recordings and generation details.
- Uses `bingo/correct.wav`, a quiet 0.28-second correct-answer chime. Reuses the A–Z letter-name recordings and existing wrong-answer effect. Wins say “Yay, Bingo!” while drawing the winning line, then choose one of the nine girl-voice praise recordings shared with Color Closet.
- Missing letter recordings fall back to speech. Mute or unavailable speech enables
  written clues. See [the Bingo guide](../../docs/alphabet-bingo.md) for details.

- **Letter & Word Sounds**: Mostly `.wav` format.
- **Music & Effects**: Mostly `.mp3` format.
- The filenames are case-sensitive and must match the mappings in `src/audio/audio.ts`.
