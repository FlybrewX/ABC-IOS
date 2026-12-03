# Codex task: three reward stickers for the new games

A child earns a sticker the first time they win each game. Twelve of the fifteen stickers are drawn. The three for the new games still show plain emoji in the sticker book and the reward pop-up:

- **Hungry Monster** shows 🍪
- **Memory Cards** shows 🃏
- **Alphabet Train** shows 🚂

Please draw these three as matching die-cut stickers.

**Don't edit any code.** Claude will add them to `src/data/stickerImages.ts`.

## Deliverables

| Sticker | File to create | Subject |
|---|---|---|
| Cookie (Hungry Monster) | `assets/images/stickers/sticker-cookie.png` | one round golden chocolate-chip cookie with a small bite taken out of it |
| Cards (Memory Cards) | `assets/images/stickers/sticker-cards.png` | two playing cards fanned slightly: a white card showing a bold red capital **A**, and a white card showing a shiny red apple, with one violet star card back peeking out behind them |
| Train (Alphabet Train) | `assets/images/stickers/sticker-train.png` | the toy engine from `mode_12.png` in side view: red cab, blue boiler, yellow headlight, dark chimney with one round white puff of smoke, and no driver |

- **Canvas:** 512 × 512 RGBA PNG, the same as the other stickers.
- **Transparency:** everything outside the sticker and its short drop shadow is truly transparent (alpha 0).
- **File size:** under 300 KB each. The others are about 190–250 KB.
- **Prompt notes:** save one per sticker, in the same format as `docs/art-prompts/stickers/sticker-bingo.prompt.md`:
  - `docs/art-prompts/stickers/sticker-cookie.prompt.md`
  - `docs/art-prompts/stickers/sticker-cards.prompt.md`
  - `docs/art-prompts/stickers/sticker-train.prompt.md`

  Don't put prompt notes in `assets/`, because everything in `assets/` ships inside the app.
- **Don't overwrite or delete** any existing file.

## Match the existing set exactly

**Main finish reference:** `assets/images/stickers/sticker-bingo.png`. Also look at `sticker-apple.png` and `sticker-rocket.png`. Copy their:
- **Border:** a thick, even, **pure white die-cut border** that follows the object's outline. It is about 6% of the object's width, the wide version from the Bingo sticker's "white border refinement" pass.
- **Shadow:** a very soft, short lavender-grey drop shadow just outside the white line, well inside the canvas.
- **Rendering:** a plush, glossy 3D toy look with broad shiny highlights and saturated jewel colours.
- **Framing:** one big object centred on the canvas, with at least 30 px of empty margin all round.

**Small size:** stickers are shown at about 96 px, so each one must read clearly at that size: one bold shape with very little small detail.

**Match the games:**
- The cookie matches the in-game cookies: golden, with dark chocolate chips.
- The cards match the Memory Cards game: white fronts with a soft grey-blue edge, and violet backs with a white star.
- The train matches `assets/images/ui/mode_12.png`.

## Rules

- **Letters:** the only letter allowed is the single **A** on the Cards sticker. No other letters, words, numbers, logos or watermark.
- **Never scary:** friendly and cute.
- **Nothing cropped:** the full silhouette, white border and shadow stay inside the canvas.

## Checks before you finish

1. **Format:** each file is 512 × 512 RGBA, and its four corner pixels have alpha 0.
2. **Contact sheet:** save `docs/NEW_STICKERS_CONTACT_SHEET.jpg`. It shows the three new stickers next to `sticker-bingo.png` and `sticker-apple.png`, at full size and at 96 px.
   - They must look like one set: same border thickness, shadow, lighting and saturation.
3. **Report:** reply with the file paths you created and anything you couldn't match.
