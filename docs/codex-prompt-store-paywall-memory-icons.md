# Codex task: App Store art, a new paywall picture, Memory Cards art and an icon pack

ABC Touch & Move now has 14 games, and most of them have painted art. Four things still need art:

1. **App Store marketing art.** The current store screenshots show the old 8-game app on a plain cream background.
2. **The paywall picture.** It was made when there were 8 games.
3. **Memory Cards.** It is the last game still drawn with flat colours.
4. **About ten small icons** that are still phone emoji.

**Don't edit any code, and don't add any text to the art.** Claude will place everything:
- in the app, by the file names, sizes and anchor points below;
- in the App Store screenshots, where Claude adds the real game captures and the English and Arabic headlines on top of your backgrounds.

Because of that, the sizes and the empty "keep clear" areas below are strict.

## Style references (attach to every generation)

- **Mascots:**
  - `assets/images/ui/mode_11.png`–`mode_16.png` show the mascot boy.
  - `assets/images/ui/paywall-hero.png` shows the boy **and** the girl together. Keep both children looking exactly like this: same faces, hair and clothes.
- **Painted backgrounds:** `assets/images/monster/monster-room.jpg`, `assets/images/garden/garden-yard.jpg` and `assets/images/background.png`.
- **Icons and stickers:** `assets/images/icons/icon-music-on.png`, `assets/images/icons/goal-star-on.png` and `assets/images/stickers/sticker-cookie.png`.

**Look:** glossy, softly sculpted 3D cartoon with rounded edges, soft bounce light and saturated but friendly colours, like the rest of the app. It must be cute and never scary.

## Shared rules

- **No words, letters, numbers or logos** anywhere in the artwork. The only exception is decorative letter blocks, which are allowed only where this brief says so.
- **Sprites and icons** are RGBA PNGs. Everything outside the object must be truly transparent (alpha 0), with no white or checkerboard background.
- **Backgrounds** are opaque JPGs at quality 88.
- **File size:**
  - in-app sprites under 450 KB;
  - icons under 120 KB;
  - store art has no limit, but keep each file under 4 MB.
- **Prompt notes:** save one `.prompt.md` per file, using the same format as `docs/art-prompts/monster/monster-room.prompt.md`. Put them in:
  - `docs/art-prompts/store/`
  - `docs/art-prompts/ui/`
  - `docs/art-prompts/memory/`
  - `docs/art-prompts/icons/`
- **Don't overwrite or delete** any existing file. Every file below is new.

---

## Part 1: App Store marketing art — folder `marketing/art/`

This folder sits outside `assets/` on purpose: store art must not be bundled into the app.

### 1a. Screenshot backgrounds — 6 themes × 2 devices

Claude will build 6 store screenshots for iPhone and 6 for iPad, in English and Arabic. Each one is your background, a real game capture laid on top in a rounded frame, and a headline. Please paint **only the backgrounds**.

**Sizes:**
- iPhone: `store-bg-<n>-iphone.jpg`, **2796 × 1290** (landscape).
- iPad: `store-bg-<n>-ipad.jpg`, **2752 × 2064** (landscape).

**Keep-clear areas.** These will be covered by the headline and the capture, so they must be calm and low-detail: a soft colour wash or gentle gradient only, with no characters or objects.

- **iPad:**
  - headline band: **y 0%–17%**, full width;
  - capture window: **x 7%–93%, y 19%–96%**.
- **iPhone:**
  - headline panel: **x 0%–30%**, full height. Claude stacks the headline there, so it must be calm.
  - capture window: **x 32%–97%, y 7%–93%**.

**Where the decoration goes:** only in the leftover margins, around the outside of the capture window and in the corners. Use soft floating shapes: stars, clouds, confetti dots, small sparkles, and the theme objects listed below. Keep the decoration light, so the capture stays the hero.

**The 6 themes** (one colour mood each, so the set reads as a sequence when scrolled):

| n | Theme | Colour mood | Margin decoration |
|---|---|---|---|
| 1 | All 14 games | warm cream to sky blue | a few floating round game badges, as plain coloured circles (no mascot faces, because Claude will place the real badges), stars, and decorative wooden letter blocks (allowed here only) |
| 2 | Hungry Monster | mint to soft green | cookies, crumbs |
| 3 | Alphabet Train | sky blue to soft yellow | puffs of smoke, a little track curling around a corner |
| 4 | The three new games | deep violet to night blue | gold stars, a drum and drumsticks, small flowers |
| 5 | Learning that feels like play (Memory Cards and Letter Garden) | soft lilac to pink | playing cards and petals |
| 6 | Rewards and daily progress | peach to gold | stickers, ribbons, a trophy and confetti |

### 1b. Mascot cut-outs for the screenshots (2000 × 2000 RGBA each)

Claude will place these beside a capture, partly overlapping its frame, on some screenshots.

| File | Pose |
|---|---|
| `mascot-boy-point.png` | The boy, full body, pointing up and to the right with one hand, excited, mouth open in a smile |
| `mascot-boy-cheer.png` | The boy, full body, both arms up, cheering |
| `mascot-girl-wave.png` | The girl, full body, waving happily |
| `mascot-duo-hug.png` | The boy and the girl side by side, arms around each other's shoulders, both smiling at the viewer |

**Fit:** each character fills the canvas height with a 3% margin. The feet sit at **y = 97%**.

### 1c. Promo banner — `promo-banner.jpg` (1920 × 1080)

**Use:** App Store in-app events and social posts.

**Layout:**
- **Left 46% is a calm headline area:** soft gradient only, and Claude adds the text.
- **Right side:** the boy and the girl in a sunny meadow, surrounded by a joyful burst of the games' objects:
  - a cookie, a train carriage, a memory card, a golden star, a drum, a flower, a T-shirt, a bingo card, a little door and an apple.

### 1d. Event card — `promo-event-card.jpg` (1080 × 1920, portrait)

**Scene:** the same as the banner, rearranged for portrait.
- **Top 38%:** calm headline area.
- **Below it:** the characters and objects.

---

## Part 2: Paywall picture — `assets/images/ui/paywall-hero-14.png` (1536 × 768 RGBA)

**This is the picture parents see on the unlock screen,** so it has to say "lots of great games behind this".

**Scene:** the boy and the girl from `paywall-hero.png`, in the same poses and at the same size, opening the same golden treasure chest. Bursting out of the chest with light and sparkles, show **about twelve small glossy game objects**, one per game:
- cookie, train carriage, memory card, golden star, drum, flower, T-shirt, bingo card, little door, apple, bubble and pencil.

They should read as "a treasure full of games".

**Fit:**
- Everything stays inside **x 16%–84%, y 6%–94%**.
- Outside that, the canvas is transparent, like the current picture.
- **Keep the children's faces exactly as in `paywall-hero.png`.**

---

## Part 3: Memory Cards — folder `assets/images/memory/`

### 3a. Background — `memory-room.jpg` (2048 × 1536)

**Scene:** a cosy, sunny playroom seen from a child's height:
- a big soft wooden play table fills the lower part;
- a window with a soft sky, a bookshelf with toys and a rug are in the far background, all softly blurred.

**Layout:**
- **The table top covers x 4%–96%, y 24%–100%** and must stay plain: smooth light wood, with no objects on it. The game lays up to 16 cards on it.
- **The top band (y 0%–22%)** can hold the window and shelf, kept calm.

The image is drawn "cover". A landscape iPhone loses about 19% at the top and the bottom, so the table must still fill the screen after that crop.

### 3b. Cards (780 × 1000 RGBA each)

The game flips each card between back and front. All three files share the same canvas and card outline, so they swap without jumping.

| File | Look |
|---|---|
| `card-back.png` | Glossy violet card back with a rounded white inner border, and a single big golden star in the middle with tiny stars scattered around it. It has no letters. |
| `card-front.png` | Plain glossy cream card face with a soft rounded border in light gold. **The middle is completely blank:** the game draws a letter or a picture there. |
| `card-front-matched.png` | The same as `card-front.png`, but with a warm golden glow around the border and two tiny sparkles in the corners. This is the look of a matched pair. **The blank middle stays the same.** |

**Anchors (identical in all three files):**
- The card spans **x 3%–97%, y 2%–97%**, with corner radius about 13% of the card's width.
- A soft contact shadow under the card is fine.
- **Blank area on the front:** x 14%–86%, y 14%–86%.

---

## Part 4: Icon pack — folder `assets/images/icons/` (512 × 512 RGBA each)

These replace the last emoji in the app. Match the style of `icon-music-on.png` and `goal-star-on.png`: glossy, chunky and simple, so each one reads at 24 pt. Each icon fills the canvas with an 8% margin.

| File | Replaces | Subject |
|---|---|---|
| `icon-unlock.png` | 🔓 on "Grown-ups: unlock all games" | a golden padlock, open, with a small sparkle |
| `icon-sing.png` | 🎵 on the sing-along button | a cute microphone with two music notes floating from it |
| `note-1.png` | floating 🎵 in Touch & Move | one glossy single eighth note, in violet |
| `note-2.png` | floating 🎶 in Touch & Move | two joined eighth notes, in pink |
| `icon-party.png` | 🎉🎊 on the Touch & Move win | a party popper bursting with confetti and streamers |
| `icon-sparkle.png` | ✨ in Letter Tracing and on Home | a cluster of three golden four-point sparkles |
| `icon-balloon.png` | 🎈 in Bubble Pop and on Home | one shiny red balloon with a curly string |

The ⭐ badges and the 🔊/🔇 button in Touch & Move will reuse icons the app already has, so they don't need new art.

---

## Contact sheet

Save `docs/STORE_PAYWALL_MEMORY_ICONS_CONTACT_SHEET.jpg`. It shows:
- **All 12 screenshot backgrounds** at small size, with the keep-clear areas outlined in red. In each one, a grey placeholder rectangle sits in the capture window.
- **The 4 mascot cut-outs, the banner and the event card.**
- **The new paywall picture next to the old one,** on a white background.
- **Memory Cards:**
  - the background, with the phone crop marked;
  - the three card files side by side, with the blank area outlined in red on the fronts;
  - a mock-up at 844 × 390 of the phone-cropped room with a 4 × 3 grid of 90 px cards on the table: some face down, two face up showing a grey placeholder, and one matched pair.
- **The 7 icons** at 24 px, 48 px and 120 px, on both white and dark backgrounds.

---

## Checks before you finish

1. **Sizes:** every file is exactly the size listed.
2. **Transparency:** every sprite and icon is RGBA, and its four corner pixels have alpha 0.
3. **Keep-clear areas:** the headline and capture areas of every screenshot background are calm, and the Memory table top is plain.
4. **Matching:**
   - the three card files have identical outlines;
   - the children in the paywall picture and the cut-outs match `paywall-hero.png`.
5. **No text** anywhere. The only exception is the decorative letter blocks allowed in screenshot theme 1.
6. **Report:** reply with the list of files you made and anything you couldn't match.

That is 30 files plus the contact sheet:
- 12 screenshot backgrounds;
- 4 mascot cut-outs;
- the banner and the event card;
- the paywall picture;
- the Memory background and 3 cards;
- 7 icons;
- plus the prompt notes.
