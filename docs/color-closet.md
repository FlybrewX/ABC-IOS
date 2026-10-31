# Color Closet

Open **World Map → Color Closet**. Each outfit has ten steps:
T-shirt, pants, socks, shoes, cap, gloves, headphones, sunglasses, watch, and bag.
The watch is step 9; the school backpack is step 10.
Drag the requested color onto the character from the three choices. Screen-reader
users can activate a choice instead. Correct pieces remain on the character;
after at least three seconds and the complete spoken encouragement, the next
step starts automatically. A slow audio start extends the celebration instead
of cutting off the voice.

Every spoken prompt names both the color and item, for example,
“Find the pink T-shirt” or “Find the red shoes.” It plays in full, then waits four
seconds before repeating while the child chooses. **Hear it again** restarts the
same prompt immediately. Correct answers, leaving, backgrounding, and muting
cancel speech and queued repeats. A wrong answer repeats the current request.
Correct answers hear a different short phrase from the same girl at each step:
“Good job!”, “Well done!”, “You did it!”, “Great listening!”, “That's right!”,
“Nice work!”, “Perfect match!”, “Hooray!”, and “You found it!” These nine phrases
cycle across the ten steps. The visible success
badge matches the voice. The short recordings finish before the next request;
the transition waits for the actual playback-finished event, including loading
time. Muted praise keeps the three-second visual celebration. Loading and
playback watchdogs prevent an unavailable recording from blocking the game.
Completion plays “You did it! Your outfit is ready!” once.

All 100 prompts, nine praise phrases, and the completion message are bundled offline and use the same
girl's mode-intro recordings as the voice reference, including the headphones,
sunglasses, watch, and bag. See the [recording notes](../assets/sounds/dress-up/README.md)
and [verification manifest](../assets/sounds/dress-up/manifest.json). Sound-off
play and audio failures show the written color-and-item request.

The accessories share the existing SVG fabric, outlines, and highlights. Their
choice pictures and worn pieces use the selected color. The worn T-shirt has a
dedicated outline fitted to the base character's neck, shoulders, upper arms,
and waist. Rounded sleeve openings, a ribbed collar, curved hems, and soft chest
and side shading replace the stretched thumbnail. Sunglasses sit over the
eyes, the headphone band follows the cap's crown behind the brim with smaller
cushions aligned to the ears. The watch sits on the left wrist above the glove.
Its worn strap runs across the wrist, perpendicular to the forearm, with curved
ends and edge shading to show it wrapping around. The dial is centered on the
band; the selection picture retains its open, vertical watch strap.
The backpack is centered on the torso's axis, behind the body, with mirrored
padded straps over both shoulders that connect near the waist. Its sides peek
out evenly rather than leaving a whole bag floating beside one arm.
The backpack choices have a carry handle, front
zip pocket, side pockets, and a small star patch. The cap's
front and star stay unobstructed. Without a cap, the band follows the hair.
All ten progress icons resize to the available space. Short landscape screens
use tighter spacing and shorter instructions to keep the choices and progress visible.
Before shoes are selected, socks cover the whole foot. Adding shoes clips both
socks to fitted cuffs at the curved shoe openings, including their seams and
outlines, so no sock fabric sticks out beside the shoes or below the soles.

The drag surface contains an accessible button instead of attaching the gesture
directly to that button. This keeps pointer capture working on the web while
preserving screen-reader activation. Clothing choices and their gesture/callbacks
remain stable when the parent updates its drag hint.

Run with `npm start` in Expo Go or `npm run web`. Verify a wrong color does not
advance, a correct color dresses the character once, all ten steps complete,
and **Play again** creates a fresh outfit. Check the prompt repeats when waiting,
stops during celebration, and stops when leaving or backgrounding the app.

Development checks:

```powershell
npm run typecheck
npm test
```

Tests cover round order, ten available colors, three distinct choices per round,
all 100 prompt mappings, voice-reference provenance, recording hashes and spoken
text, varied encouragement, praise duration, repeat timing, cancellation, stale
events, mute, and playback failures.
`src/utils/dressUpCelebration.ts` coordinates the visual hold and audio finish;
`tests/dressUpCelebration.test.cjs` covers slow praise, short/muted praise,
duplicate callbacks, and cancellation. Audio regressions also cover delayed
starts, loading/playback timeouts, and late initialization after cancellation.

Browser checks completed a full ten-step outfit, rejected a wrong watch
color, confirmed prompt repetition, tested Play again, checked cancellation on
exit, and verified sound-off entry. A second ten-step playthrough at 568×320
confirmed that all choices and all ten progress icons remain visible, including
during success feedback. Layouts were also checked at 1254×620, 390×844,
and 844×390. Web and iOS Hermes exports also passed, and the live iOS Metro
bundle and all ten watch recordings returned successfully. A physical iPhone was not
available in this Windows workspace.

A further full playthrough verified all nine different encouragement recordings
and the new completion recording play once each. Success badges matched the
spoken phrases, and praise finished before the following color request.

The praise-interruption fix passed all 80 tests, TypeScript, and web/iOS Hermes
exports. A browser test deliberately delayed “Good job!” by 4.2 seconds: the
screen stayed on that outfit and played the full phrase before announcing the
next item at approximately 5.6 seconds. A full ten-item playthrough verified
every encouragement and the final outfit message. Background/resume replayed
the encouragement safely; leaving during praise cancelled playback with no
late prompt or transition. The live iOS Metro bundle includes the fix.

Previews: [headphone choices on a phone](color-closet-headphones-phone.png),
[worn headphones and sunglass choices](color-closet-sunglasses-phone.png),
[schoolbag choices](color-closet-schoolbag-choices.png),
[completed outfit on a phone](color-closet-complete-phone-landscape.png),
and [completed outfit on desktop](color-closet-complete.png).

The [cap and headphones fit preview](color-closet-cap-headphones-fit.png) shows
the band tucked behind the cap, with the cushions beside the ears.

Schoolbag previews: [backpack color choices](color-closet-schoolbag-choices.png)
and [the backpack worn behind the shoulders](color-closet-school-backpack.png),
also checked [on a portrait phone](color-closet-school-backpack-phone.png).
The schoolbag artwork reuses the selected color and the existing recorded bag
prompts. A full outfit playthrough confirmed the watch is worn at step 9 and
the backpack completes step 10, retaining all ten pieces.

Watch previews: [three color choices](color-closet-watch-choices.png),
[fitted wrist strap with and without gloves](color-closet-watch-strap-fit.png).
The updated fit was checked in orange, blue, and white, with a centered dial,
a band running across the wrist, and clear space above the glove cuff.
Small landscape previews: [watch choices](color-closet-watch-small-landscape.png)
and [the completed ten-item outfit](color-closet-complete-small-landscape.png).

T-shirt fit previews: [four colors and the complete outfit](color-closet-tshirt-fit.png),
[in-game landscape phone](color-closet-tshirt-phone-landscape.png), and
[small landscape phone](color-closet-tshirt-small-landscape.png). The in-game check
rejected a wrong shirt color, dressed the character in the spoken target color,
and confirmed the fitted shirt persists when the pants step begins.

Sock/shoe fit previews: [close-ups before and after shoes](color-closet-socks-shoes-fit.png),
[socks before shoes in gameplay](color-closet-socks-before-shoes-phone.png),
[shoes added](color-closet-socks-shoes-phone.png), and
[small landscape phone](color-closet-socks-shoes-small-landscape.png). A gameplay
check confirmed full socks at the shoe-selection step, then clipping on both
feet immediately after shoes are worn, with shoes still layered above socks.
