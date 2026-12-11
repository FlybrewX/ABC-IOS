# Codex task: art for Star Catcher, Echo Drums and Letter Garden

Three new games were just added to the app. They play well, but every piece in them is drawn in code with flat shapes and gradients. They also show emoji on the World Map (🌠 🥁 🌻) and in the sticker book. Please make a full art set for all three, so they match Hungry Monster and Alphabet Train.

**Don't edit any code.** Claude will wire the art in. Because of that, the file names, canvas sizes and anchor points below are strict: the game places each sprite by these numbers.

## How the games play (so the art fits)

- **Star Catcher:** a night sky. Gold stars, each carrying a letter, fall from the top. The child slides a basket along the bottom to catch the stars with the called letter.
- **Echo Drums:** a theatre stage with 3–4 friendly drums in a row. Each drum has a letter on its skin. The drums play a pattern, and the child taps it back in the same order. A drum lights up and bounces when it plays.
- **Letter Garden:** a sunny garden with 3–5 flower pots in a row. Each pot has a letter on its label. The child presses and holds the pot with the called letter. A watering can appears and pours, a stem grows up out of the soil, and it blooms into a flower with the letter's picture in the middle.

## Style references (attach to every generation)

- `assets/images/ui/mode_11.png`, `mode_12.png` and `mode_13.png` are the newest World Map badges. **The three new badges must match them**: same mascot boy, framing, border, lighting and finish.
- `assets/images/monster/monster-room.jpg` and `assets/images/train/train-country.jpg` show the painted-background style.
- `assets/images/monster/monster-green-idle.png` and `assets/images/train/train-engine.png` show the sprite style.
- `assets/images/stickers/sticker-cookie.png` and `sticker-train.png` show the sticker style.

**Look:** glossy, softly sculpted 3D cartoon with rounded edges, soft bounce light and saturated but friendly colours. It must be cute and never scary, including the night scene.

**Backgrounds** are quieter and more pastel than the sprites, so the sprites and letters stand out.

## Shared rules

- **No words, letters, numbers or logos** in any artwork. The game draws every letter itself.
- **Sprites** are RGBA PNGs. Everything outside the object must be truly transparent (alpha 0):
  - no white or checkerboard background;
  - no drop shadow baked onto the canvas edge;
  - a soft contact shadow under a pot, drum or basket is fine.
- **Backgrounds** are opaque. Ship them as JPG at quality 86, 2048 × 1536.
- **File size:** keep each sprite PNG under 450 KB. Use pngquant or oxipng if they're available.
- **Prompt notes:** save one `.prompt.md` per file, using the same format as `docs/art-prompts/monster/monster-room.prompt.md`:
  - game art goes in `docs/art-prompts/catcher/`, `docs/art-prompts/drums/` and `docs/art-prompts/garden/`;
  - badge notes go in `docs/art-prompts/ui/`;
  - sticker notes go in `docs/art-prompts/stickers/`.

  Don't put them in `assets/`, because everything in `assets/` ships inside the app.
- **Don't overwrite or delete** any existing file.

### How backgrounds get cropped

Backgrounds are drawn "cover", so they get cropped differently on each device:
- **iPad** shows almost the whole image.
- **A landscape iPhone** (about 2.2:1) loses about **19% at the top and 19% at the bottom**.

Keep everything that matters between **22% and 78% of the height**. The top and bottom bands must be calm sky, wall or ground that can be lost.

### Colour sets made by recolouring

Some sprites come in several colours (drums, flowers). For each of them:
1. Draw the first colour.
2. Make the other colours with a script that hue-shifts only the coloured body parts. Eyes, faces, skins, centres and outlines stay exactly as they are.

Don't regenerate them. Every colour must match the first one pixel for pixel, apart from the hue.

---

## Part 1: Star Catcher — folder `assets/images/catcher/`

### 1a. Background — `catcher-sky.jpg`

**Scene:** a calm, friendly night sky:
- deep blue to soft violet;
- a glowing crescent moon in the upper right, with no face;
- a few soft clouds;
- rolling dark-teal hills along the bottom.

**Layout:**
- **The middle of the image (x 5%–90%, y 10%–70%) must stay empty**: only tiny pin-prick stars, and no big or bright stars. The game's falling stars must be the only big stars on screen, or a child will try to catch the painted ones.
- **The hills start at about 74% of the height** and fill the bottom. The game puts the basket on them.

### 1b. Falling star — `catcher-star.png` (512 × 512 RGBA)

**Look:** a plump, glossy golden five-point star with rounded points and a soft warm glow on its edge. It has **no face**.

**Centre:** an **empty pale-cream circle**, completely blank. The game draws a letter on it.
- Circle centre: **x = 50%, y = 54%**. A five-point star's visual centre sits a little low, so it isn't at 50%.
- Circle diameter: **44% of the canvas width**.

**Fit:**
- The star fills the canvas with about a 4% margin.
- The top point is at the top centre.
- **No trail and no sparkles**, because the game draws the trail.

### 1c. Basket — two layers, `catcher-basket-back.png` and `catcher-basket-front.png` (1024 × 576 RGBA each)

**Look:** a wide, friendly woven wicker basket in honey-brown, seen from the front and a little above, so you can see into its open top. It has two small round handles on the sides.

**Why two layers:** the game draws the back layer, then the caught star, then the front layer, so a star drops **into** the basket.
- **Back layer:** the inside and the back half of the rim.
- **Front layer:** the front wall, the front half of the rim and the handles.

Both layers share one canvas, so laid on top of each other they make one whole basket.

**Anchors (identical in both files):**
- The basket spans **x 6%–94%**. The handles may reach x 2% and 98%.
- The rim's opening (the dark inside of the basket) spans **x 14%–86%** and **y 14%–34%**.
- The bottom of the basket sits at **y = 96%**.

**Extra file:** `catcher-basket-preview.png` (1024 × 576 RGBA), with the two layers merged, used only on the contact sheet.

---

## Part 2: Echo Drums — folder `assets/images/drums/`

### 2a. Background — `drums-stage.jpg`

**Scene:** a cosy little puppet-theatre stage:
- plum-red velvet curtains hanging on the left (x 0%–12%) and right (x 88%–100%), with a scalloped curtain valance along the top;
- a dark plum backdrop with a few soft golden fairy lights;
- a warm wooden stage floor.

**Layout:**
- **The floor's front edge is at about 72% of the height.** The drums stand on the floor between 40% and 85%.
- **The middle (x 14%–86%, y 22%–85%) must stay plain**: no props, no instruments. The game puts the drums and a status pill there.
- A very soft pool of light on the floor at the centre is welcome. Don't add a strong spotlight beam; the game adds one per drum.

### 2b. Drums — rest and hit, four colours (1024 × 1024 RGBA each)

**Look:** a chubby, friendly toy drum standing upright, seen from the front and a little above:
- a glossy coloured shell with two gold rim bands and small gold lugs;
- a **cute face on the front of the shell**: big shiny eyes and a small smile;
- a **cream drum skin on top, seen as an ellipse and left completely blank**. The game draws the letter on it.

**Anchors (identical in every drum file):**
- The drum spans **x 8%–92%**, and its bottom sits at **y = 96%**.
- **Skin ellipse:** centre **x = 50%, y = 22%**, width **76%** of the canvas, height **28%** of the canvas.
- **Face:** inside **x 25%–75%, y 48%–82%**.

**Poses:**

| File | Pose |
|---|---|
| `drum-red-rest.png` | Waiting: friendly smile, eyes open. |
| `drum-red-hit.png` | Being played: eyes squeezed happy (^ ^), mouth a round open "O". Add two short curved bounce lines beside the top rim, inside the canvas. The skin ellipse stays in exactly the same place. |

**Colours:** shell colour / darker shade. Make red first, then recolour it (see "Colour sets made by recolouring"):
- `red` `#FF6B7F` / `#C93D55`
- `blue` `#4FA8FF` / `#2B74C7`
- `green` `#3FCB8E` / `#22935F`
- `orange` `#FFB13D` / `#C97F12`

That makes 8 drum PNGs in total: `drum-<colour>-rest.png` and `drum-<colour>-hit.png`.

### 2c. Spotlight — `drums-spotlight.png` (512 × 1024 RGBA)

**Look:** a soft, warm, cream-yellow cone of stage light coming down from the top, fading to fully transparent at the edges and bottom. It has no hard edges.

**Use:** the game lays it over a drum while that drum plays.

**Fit:**
- The cone's narrow top is at the top centre.
- It widens to the full canvas width at about 85% of the height.

---

## Part 3: Letter Garden — folder `assets/images/garden/`

### 3a. Background — `garden-yard.jpg`

**Scene:** a sunny little back garden:
- pastel sky, a few soft clouds and a warm sun in the upper right;
- a low white picket fence running across the whole width;
- a few round bushes behind the fence;
- soft lawn in front of the fence.

**Layout:**
- **The fence runs across the whole image between 50% and 64% of the height.**
- **The lawn below the fence (y 64%–100%) must stay plain.** The game stands the pots there, in a centred row.
- **Keep the sky above the fence open (x 15%–85%, y 22%–50%)**: no trees or tall flowers. The stems grow and bloom up into that space.

### 3b. Flower pot — `garden-pot.png` (512 × 512 RGBA)

**Look:** a classic glossy terracotta pot seen from the front, with a thick rolled rim. Dark, crumbly soil is just visible at the top.

**Label:** on the front of the pot is a **blank cream wooden label tag**, tied on with a little string. The game writes the letter on it.
- Tag centre: **x = 50%, y = 62%**.
- Tag size: **40% of the canvas width × 30% of the canvas height**.

**Anchors:**
- The pot spans **x 6%–94%**, and its bottom sits at **y = 96%**.
- **The middle of the soil surface is at x = 50%, y = 14%.** The game grows the stem up from that point.
- **No plant in the pot**: the game draws the stem and leaves.

### 3c. Bloom — five colours, `garden-flower-<colour>.png` (512 × 512 RGBA each)

**Look:** a big, cheerful, front-facing flower head with **8 round, glossy petals**. It has **no stem and no leaves**.

**Centre:** a **blank soft-yellow circle with a golden rim**. The game puts the letter's picture there.
- Circle centre: **x = 50%, y = 50%**.
- Circle diameter: **56% of the canvas width**.

**Fit:** the petals fill the canvas with about a 3% margin.

**Colours:** make pink first, then recolour it:
- `pink` `#FF8FB1`
- `orange` `#FFB13D`
- `purple` `#B48CFF`
- `red` `#FF6B7F`
- `blue` `#5CC8FF`

### 3d. Watering can — `garden-can.png` (512 × 512 RGBA)

**Look:** a cute, glossy sky-blue watering can with a round body, a top handle and a long spout. The spout points **down to the LEFT**, as if pouring.

**Anchors:**
- **The tip of the spout (where the water comes out) is at x = 8%, y = 62%.** The game starts the water drops there.
- The can's body sits in the right two-thirds of the canvas.
- **No water drops**: the game draws them.

---

## Part 4: World Map badges — folder `assets/images/ui/`

Three badges in the exact style of `mode_11.png`–`mode_13.png`: same mascot boy, same framing, same finish. **No text.**

| File | Game | Scene |
|---|---|---|
| `mode_14.png` | Star Catcher | The boy at night, holding up a wicker basket as a golden star with a sparkly trail falls into it. Crescent moon behind him. |
| `mode_15.png` | Echo Drums | The boy on a little stage with red curtains, happily playing two friendly drums (with faces) with drumsticks. Music notes pop out. |
| `mode_16.png` | Letter Garden | The boy in a sunny garden, watering a terracotta pot with a sky-blue watering can. A big pink flower is blooming out of the pot. |

**Canvas:** each badge is **1254 × 1254 RGBA**, the same as the others.

---

## Part 5: Stickers — folder `assets/images/stickers/`

A child earns a sticker the first time they win each game. Make three die-cut stickers that match the other stickers:
- same white die-cut border;
- same short drop shadow;
- **512 × 512 RGBA**;
- under 300 KB each.

| File | Game | Subject |
|---|---|---|
| `sticker-shooting-star.png` | Star Catcher | one golden shooting star with a short rainbow-tinted sparkle trail |
| `sticker-drum.png` | Echo Drums | one red toy drum from 2b (with its face, happy hit pose) and two crossed drumsticks |
| `sticker-flower.png` | Letter Garden | one sunflower-yellow bloom on a short stem with two leaves, in a small terracotta pot |

---

## Contact sheet

Save `docs/NEW_GAMES_ART_CONTACT_SHEET.jpg`. It shows:
- **All three backgrounds**, each with the phone crop (19% off the top and bottom) marked.
- **Star Catcher:**
  - the star, with a red circle on its blank centre;
  - the basket back and front layers side by side, plus the merged preview;
  - a mock-up at 844 × 390: the phone-cropped sky, three 74 px stars falling, and a 150 px basket at the bottom, with one star half inside it, between the two layers.
- **Echo Drums:**
  - all 8 drums, with a red ellipse marking the skin box on each;
  - the spotlight;
  - a mock-up at 844 × 390: the phone-cropped stage, four 150 px drums in a row on the floor, with one of them in the hit pose under the spotlight.
- **Letter Garden:**
  - the pot, with a red box on its tag and a red dot on the soil point;
  - all 5 flowers, with a red circle on each centre;
  - the watering can, with a red dot on the spout tip;
  - a mock-up at 844 × 390: the phone-cropped garden, three 110 px pots on the lawn, one of them with a green stem (draw a simple line) and a 105 px flower blooming on top, and the can pouring over another.
- **The three badges** next to `mode_11.png`–`mode_13.png`, at 120 px.
- **The three stickers** next to `sticker-cookie.png` and `sticker-train.png`, at 120 px.

---

## Checks before you finish

1. **Sizes:** every file is exactly the size listed.
2. **Transparency:** every sprite is RGBA and its four corner pixels have alpha 0.
3. **Anchors:**
   - the star centre is at (50%, 54%);
   - the basket layers line up exactly when laid on top of each other;
   - every drum has its skin ellipse at (50%, 22%) and its bottom at 96%;
   - the pot's tag is at (50%, 62%) and its soil point at (50%, 14%);
   - every flower centre is at (50%, 50%);
   - the can's spout tip is at (8%, 62%).
4. **Recolours:** every drum and flower colour matches its first colour pixel for pixel, apart from the hue.
5. **No letters** anywhere in the artwork. The star centre, drum skins, pot tag and flower centres are blank.
6. **Phone crop:** in the 844 × 390 mock-ups, nothing important is cut off.
7. **Report:** reply with the list of files you made and anything you couldn't match.

That is 36 files in total:
- Star Catcher (5): background, star, basket back, basket front, basket preview;
- Echo Drums (10): background, 8 drums, spotlight;
- Letter Garden (8): background, pot, 5 flowers, watering can;
- 3 badges;
- 3 stickers;
- the contact sheet;
- plus the prompt notes.
