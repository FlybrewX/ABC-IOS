# Task: Recreate the 26 picture-word images for ABC Touch & Move

You are working in the ABC Touch & Move repo (Expo / React Native, landscape kids' learning app for ages 2–5).
Your job is ONLY to create image files. Do not edit any code. Four games share these pictures:
Picture Match, Image Lanes, Letter Tracing, and Letter Peekaboo. The current files are low resolution
(130–250 px), have uneven sizes and framing, and look blurry when enlarged on iPad.

## Files

Replace each file in `assets/images/letters/` with the SAME file name, so the code picks it up unchanged.
Before replacing, copy the 26 originals to `docs/letters-v1/` (outside `assets/`, which ships inside the app).

| Letter | File | Picture |
| --- | --- | --- |
| A | apple.png | shiny red apple with a green leaf |
| B | ball.png | colorful striped beach ball |
| C | cat.png | friendly orange kitten, sitting |
| D | doll.png | soft rag doll with yarn hair and a simple dress (generic toy, no brand look) |
| E | egg.png | one smooth cream egg, slightly tilted |
| F | fish.png | cheerful orange fish |
| G | goat.png | smiling little goat with small horns |
| H | hat.png | bright sun hat with a ribbon |
| I | icecream.png | ice cream cone with two scoops |
| J | jump.png | the app's mascot boy mid-jump, arms up, joyful (see references) |
| K | kite.png | diamond kite with a bow tail |
| L | lamb.png | fluffy white lamb (the current file wrongly shows a table lamp: do not reuse it) |
| M | moon.png | smiling crescent moon with a small star |
| N | net.png | butterfly net with a wooden handle |
| O | owl.png | round, wide-eyed owl |
| P | pet.png | happy puppy with a collar |
| Q | queen.png | friendly cartoon queen with a crown and cape (fictional, not a real person) |
| R | rain.png | fluffy cloud with falling raindrops |
| S | sun.png | smiling sun with rays |
| T | train.png | toy steam train with a carriage |
| U | umbrella.png | open red umbrella |
| V | van.png | friendly blue van |
| W | whale.png | smiling blue whale with a water spout |
| X | xylophone.png | rainbow xylophone with two mallets |
| Y | yoyo.png | yo-yo with its string |
| Z | zebra.png | cute zebra, standing |

If you already drew any of these for the Peekaboo redesign, reuse them so all four games match.

## Style (match the existing app art)

Open these as style references first:
- `assets/images/stickers/sticker-apple.png`, `sticker-star.png`, `sticker-rocket.png` (same rendering, but no sticker border)
- `assets/images/ui/mode_1.png`, `mode_2.png` (mascot boy identity, for `jump.png`)

Rules for every picture:
- Polished, playful 3D cartoon rendering: soft sculpted volumes, glossy highlights, rich saturated colors.
  Friendly faces on animals and objects where it fits. One consistent set.
- 512 × 512 PNG, real transparent alpha. No background, border, sticker outline, shadow box, text, letters, or watermark.
- The subject fills about 80% of the canvas, centered, with even transparent padding, so all 26 look the
  same size side by side.
- Must read clearly at 48 px (Image Lanes on a small phone) and stay sharp at 300 px (Picture Match on iPad).
- Next to each PNG save `<name>.prompt.md` with the tool used, the references, and the final prompt.

## When you're done

- Confirm all 26 files are 512 × 512 RGBA PNGs with transparency.
- Make sure the files can be read by the user's normal Windows account. Run
  `icacls "assets\images\letters\*" /reset` so they inherit the folder's permissions; last time the sticker
  files were left unreadable.
- Save a contact sheet of all 26 at 96 px and at 48 px as `docs/LETTER_PICTURES_CONTACT_SHEET.jpg`.
- Do not commit.
