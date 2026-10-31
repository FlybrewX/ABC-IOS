# Alphabet Bingo

Alphabet Bingo is integrated into the existing Expo / React Native app. Open it
from the World Map's Alphabet Bingo bubble. The home page links to the World Map.
Existing activities and access settings remain available. No dependencies were added.

## Launch

```sh
npm install             # only if dependencies are not already installed
npm run web             # desktop browser, mouse and keyboard
npm start               # run the existing development build on a phone/tablet
```

In PowerShell with script execution disabled, use `npm.cmd` and `npx.cmd`.
Native builds retain the app's existing landscape orientation. The web screen
also supports portrait windows. The completion and pause screens fit all their
actions without scrolling, including small landscape phones.

Setup has two separate pages with large tap targets and short spoken prompts:
first tap Big letters (uppercase) or Small letters (lowercase).
Next, tap a picture of the Easy (3×3), Medium
(4×4), or Hard (5×5) board. The game starts immediately, without a Start button.
Back to letters lets a player change the first choice before starting.
The two letter choices fill the first page side by side. They resize to the
available space without scrolling.
Complete a row, column, or either diagonal to win. Play Again makes a fresh board
with the same options; Change Options returns to the Bingo setup screen.
The full-screen celebration shows Play Again, Change Options, and Main Menu as
three large icon buttons side by side in landscape, or stacked in portrait.
Each win says a randomly chosen encouragement in the girl's existing voice,
with matching text and no immediate repeat from the previous win.

After the winning tile flips, a gold line draws through every completed row,
column, or diagonal. The header and the girl's voice say “Yay, Bingo!” The board
remains visible for the 850 ms draw and an 850 ms hold; the result screen also
waits for that short recording to finish. The result then plays its existing
random encouragement. Muted games retain the line animation and written callout.
Backgrounding during the sequence pauses it; Continue safely replays the sequence.
The celebration appears inside the game screen. It does not present a native modal. Starting again or leaving
cancels the pending celebration, and tile/reward animations stop when their views
close. The board locks as soon as a line is complete, including a win on exactly
the third answer on Easy.

The new action layout was checked without scrolling at 568×320, 667×375,
844×390, 1024×768, 1254×620, and 390×844. Previews:
[landscape win screen](alphabet-bingo-win-landscape.png),
[small landscape phone](alphabet-bingo-win-small-landscape.png), and
[portrait win screen](alphabet-bingo-win-portrait.png).
Repeated sound-on wins confirmed that the recorded phrase matches the text,
consecutive rounds use different phrases, and immediate Play Again stops the
active voice safely. Change Options, Main Menu, pause/resume, and a muted 5×5
win were also checked. The live iOS development bundle resolves the new screen
and all its existing voice assets.

## Controls

- Touch/mouse: tap or click an unmarked letter.
- Movement: swipe across the board to move the highlighted selection, then tap a letter.
  This uses the same Gesture Handler / Reanimated stack as the app's drag games.
- Web keyboard: arrows or WASD move the highlighted selection; Enter or Space
  chooses it. Tab reaches setup and toolbar buttons normally. Native keyboard
  focus follows the operating system;
  the custom arrow/WASD shortcuts are web controls.
- The current call repeats automatically five seconds after its audio finishes,
  until the child finds it. A mistake gives gentle feedback and repeats the clue.
- Backgrounding the app or hiding the browser tab pauses it safely. Continue
  replays the current prompt or safely finishes the pending correct-answer transition.
- The small home icon stops Bingo audio and returns to the existing lobby.
  The sound icon updates the shared `soundEnabled` setting. Play Again on the
  win screen creates a fresh board with the same options.

During play, the grid fills the screen beneath a small strip for home, sound, and
line progress. Tiles stretch to use the available width and height, with larger
letters. The listening heading, replay button, arrow buttons, Choose button,
manual pause, and restart controls are removed. Setup remains two separate pages.

The outlined tile is the current movement selection, not an answer hint. Correct
tiles flip over in 300 ms to show the existing Alphabet Bingo game icon on a
colorful back. Answered tiles stay turned over and cannot score again; Play Again
starts with every letter face up. Mistakes leave the call and score
unchanged. The small progress counter shows the most complete line.

[Correct-answer flip preview](alphabet-bingo-icon-flip.png). Browser checks
observed the 3D turn, confirmed that incorrect and duplicate answers do not flip
another tile, and completed wins in both letter cases on all three board sizes.
The final tile finishes turning before the celebration appears. Play Again was
also checked to restore all 25 letters on a Hard board.

## Audio

Bingo opens with “Welcome to Alphabet Bingo!” in a new recording matched from
the girl's existing mode-intro voice. Both setup instructions use recordings
matched to that voice as well. They are bundled in `assets/sounds/bingo/` and
play offline. The welcome finishes before the current page's instruction;
starting quickly, muting, or leaving cancels both the greeting and any waiting
instruction. See that folder's README and manifest for the original reference
recordings and local generation details.

Letter recognition reuses the app's bundled A–Z recordings. Correct answers play
a new 0.28-second two-note chime in `assets/sounds/bingo/correct.wav` at 25% volume.
The chime has soft attack and fade edges and is generated locally by
`scripts/generate_bingo_chime.py` with no extra dependencies. Gentle wrong
feedback reuses `wrong.mp3`. Wins use the girl's nine recorded encouragements
already bundled in `assets/sounds/dress-up/`: Good job!, Well done!, You did it!,
Great listening!, That's right!, Nice work!, Perfect match!, Hooray!, and You
found it! The chosen phrase plays once and appears on the celebration screen.
Play Again, Change Options, leaving, backgrounding, or muting cancels it safely.
Background music is stopped during this listening activity; the lobby restores
its own saved music setting when revisited. Bingo uses one cancellable channel,
so setup instructions, calls, replays, feedback, and celebrations replace one another. The next call
waits for the brief chime and a 400 ms settling pause instead of the shared long cheer.
Three sound-on correct selections in a browser check started the following
letter in 0.78–0.85 seconds, with the 0.28-second chime finished first. A test
keeps the bundled correct-answer effect below one third of a second and checks
its quiet volume, mute behavior, and player cleanup.

If a letter recording fails, recognition falls back to US English speech using
the existing `expo-speech` dependency. Voice quality and offline speech availability depend on installed device
voices; the app requests a US voice and explicitly selects one when available.

When muted, or if playback/speech fails or times out, a written clue keeps the
round playable. An incorrect answer alone never reveals the correct letter.
Switching sound back on retries a failed prompt. Players, listeners, loading
timers, automatic repeats, speech, and delayed transitions are canceled on
background pause, a new game, or departure.

## Implementation and files

| File | Responsibility |
| --- | --- |
| `src/data/alphabetBingo.ts` | Modes, difficulty sizes, Fisher–Yates shuffle, board/call creation, immutable state transitions, line detection, progress, movement |
| `src/audio/bingoAudio.ts` | Cancellable recording/speech channel, US voice choice, loading watchdogs, cleanup |
| `src/data/bingoCelebration.ts` | Random encouragement selection without consecutive repeats |
| `src/data/bingoWin.ts`, `src/components/BingoWinningLines.tsx` | Winning-line geometry, presentation timing, and animated strokes through tile centers |
| `assets/sounds/bingo/`, `scripts/generate_bingo_voice.py` | Welcome/setup and “Yay, Bingo!” narration matched from the existing mode-intro voice, verification manifest, and offline generation tool |
| `assets/images/ui/mode_10.png`, `src/components/BingoIcon.tsx` | Original mascot Bingo badge matching the other activity icons, plus shared image wrapper |
| `src/components/BingoCell.tsx` | Large responsive rectangular tiles, letter-to-game-icon flips, selected/wrong/winning styles, animations |
| `src/components/BingoSetup.tsx` | Two setup pages with large letter choices, visual board previews, spoken prompts, and automatic start |
| `src/components/BingoRoundOverlay.tsx` | Full-screen celebration/pause actions that fit landscape and portrait without a scroll view |
| `src/screens/AlphabetBingoScreen.tsx` | Setup, responsive game, controls, pause/win dialogs, settings and navigation lifecycle |
| `App.tsx`, `src/navigation/types.ts` | Typed navigation route and screen registration |
| `src/screens/ModeMapScreen.tsx` | World Map entry using the existing access rules; Bingo is not listed on the home page |
| `src/audio/audio.ts` | Exposes the existing sound-source lookup for reuse |
| `src/components/PrimaryButton.tsx` | Adds button semantics to the shared button |
| `tests/alphabetBingo.test.cjs`, `tests/bingoAudio.test.cjs` | Logic and audio lifecycle coverage without a new test dependency |
| `tests/bingoCelebration.test.cjs` | Phrase availability, random choice boundaries, and no immediate repeats |
| `tests/bingoWin.test.cjs` | Strokes through every winning tile center on rectangular and square boards, including simultaneous wins |
| `package.json`, `.gitignore`, `.easignore`, `README.md`, `assets/sounds/README.md` | Check commands, generated export exclusions, usage and audio documentation |

Each board has unique A–Z identities, displayed entirely in the selected case.
Its independently shuffled queue contains exactly the board's letters. A correct answer is marked
once before checking all `2 × size + 2` lines; the next queue entry is exposed
only after feedback. A synchronous round reference prevents double-click and
stale-timer scoring. Background pause preserves the state instead of rebuilding a round.

## Verification

```sh
npm test
npm run typecheck
npx expo export --platform web --output-dir .bingo-export
npx expo export --platform ios --output-dir .bingo-native-export
```

The repository has no configured lint command. The typecheck excludes JavaScript
inputs because this workspace contains previously generated JavaScript exports.
The iOS export verifies the native Metro/Hermes bundle; signing, installation,
and native device testing still require the existing iOS build workflow.

Automated tests cover 100 seeded rounds for each of all six combinations (600
rounds), all horizontal/vertical/diagonal lines, partial and simultaneous lines,
unique/on-board/unmarked calls, case rendering, immutable updates, incorrect and
double selections, pause during feedback, restart independence, and movement.
Explicit regressions cover winning Easy on the third answer without consuming a
fourth call and advancing past three correct answers on Medium and Hard.
Winning-line tests cover every row, column, and diagonal for all board sizes,
including wide and tall tiles. The new narrated win has bundled-file hash,
wording, girl-voice provenance, sequencing, mute, cancellation, failure, and
timeout checks.
Audio mocks verify mute, US speech fallback, replay races, stale callbacks,
initialization cancellation, recording failure, speech failure, and timeouts.

Browser checks exercise both modes across all three board sizes using written clues,
duplicate clicks, wrong feedback, real arrow-key/Enter selection, pause/resume,
and phone layouts. Audio tests verify sequencing and locale requests; actual
voice quality and touch/swipe feel should also be checked on a physical iPhone
or tablet.

The [animated winning-line preview](alphabet-bingo-winning-line.png) shows an
Easy win on exactly the third correct answer. Browser checks observed a growing
stroke ending at the winning tile centers for rows, columns, both diagonals,
and all board sizes. The board remained visible for approximately 2.1 seconds;
the recorded “Yay, Bingo!” finished before the result's praise. Muted wins,
Play Again clearing the line, background pause/Continue, and leaving during the
line animation were also verified. The live iOS bundle and new WAV returned
successfully from Metro.

The updated [World Map](alphabet-bingo-world-map.png) shows the generated mascot
badge alongside the existing activity icons. Its generation prompt is saved in
[`mode_10.prompt.md`](../assets/images/ui/mode_10.prompt.md).

Setup pages: [pick letters](alphabet-bingo-setup.png),
[letters on a landscape phone](alphabet-bingo-letters-phone-landscape.png),
[letters on a portrait phone](alphabet-bingo-letters-phone-portrait.png),
[pick a board](alphabet-bingo-boards.png), [board choices on a landscape phone](alphabet-bingo-setup-phone-landscape.png),
and [board choices on a portrait phone](alphabet-bingo-setup-phone-portrait.png).

Earlier gameplay references: [desktop board](alphabet-bingo-board.png), [celebration](alphabet-bingo-win.png),
[phone landscape](alphabet-bingo-phone-landscape.png), and
[phone portrait](alphabet-bingo-phone-portrait.png).

For a quick manual pass, choose letters, verify that only board choices appear
on the next page, go Back to letters, and pick again. Tap each board size and
check that it starts automatically with the selected letters and grid size.
Verify the board fills the play area and has no listening panel, replay, arrow,
pause, or restart buttons. Wait for an automatic repeat, make a mistake, select
the right tile twice quickly, and win. Verify Play Again resets progress;
background the app and check that Continue retains the board; toggle sound
and revisit Bingo to check persistence; return to the World Map and open an
existing activity.
