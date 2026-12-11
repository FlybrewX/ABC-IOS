# Codex task: in-game art for Hungry Monster and Alphabet Train

Hungry Monster and Alphabet Train play well, but they still look like prototypes. They use flat gradient backgrounds and a monster and train built from plain coloured shapes in code. The other games use polished painted art. Please make a full art set for both games so they look as good as their new World Map badges.

**Don't edit any code.** Claude will wire the art in. Because of that, the file names, canvas sizes and anchor points below are strict: the game places each sprite by these numbers.

## Style references (attach to every generation)

- `assets/images/ui/mode_11.png` is the Hungry Monster badge. **The in-game monster must look like this monster**: same shape, horns, face and colours.
- `assets/images/ui/mode_12.png` is the Alphabet Train badge. **The in-game train must look like this train.**
- `assets/images/background.png` and `assets/images/dressup/closet-room.jpg` show the painted-background style used by the other games.

**Look:** glossy, softly sculpted 3D cartoon with rounded edges, soft bounce light and saturated but friendly colours. It must be cute and never scary.

**Backgrounds** are quieter and more pastel than the characters, so the characters and letters stand out.

## Shared rules

- **No words, letters, numbers or logos** in any artwork. The game draws every letter itself.
- **Sprites** are RGBA PNGs. Everything outside the object must be truly transparent (alpha 0):
  - no white or checkerboard background;
  - no drop shadow baked onto the canvas edge;
  - a soft contact shadow under feet or wheels is fine.
- **Backgrounds** are opaque. Ship them as JPG at quality 86, like `closet-room.jpg`.
- **File size:** keep each sprite PNG under 600 KB. Use pngquant or oxipng if they're available.
- **Prompt notes:** save one `.prompt.md` per file in `docs/art-prompts/monster/` and `docs/art-prompts/train/`, using the same format as `docs/art-prompts/dressup/closet-room.prompt.md`. Don't put them in `assets/`, because everything in `assets/` ships inside the app.
- **Don't overwrite or delete** any existing file.

### How backgrounds get cropped

Backgrounds are 2048 × 1536 (4:3) and are drawn "cover", so they get cropped differently on each device:
- **iPad** shows almost the whole image.
- **A landscape iPhone** (about 2.2:1) loses about **19% at the top and 19% at the bottom**.

Keep everything that matters between **22% and 78% of the height**. The top and bottom bands must be calm sky, wall or ground that can be lost.

---

## Part 1: Hungry Monster — folder `assets/images/monster/`

### 1a. Background — `monster-room.jpg` (2048 × 1536)

**Scene:** a cosy, sunny picnic meadow at the edge of a little cottage garden. Soft grass, a few round bushes, gentle hills and pastel sky.

**Layout:**
- **Left half (x 8%–46%):** open, calm ground where the monster stands. Keep that area free of objects.
- **Right half (x 55%–95%):** a low, wide, empty picnic blanket or soft round table top, at roughly 50%–75% of the height. The cookies are placed on it by the game.
- **Upper middle:** keep it open and quiet. The game puts a speech bubble there.

### 1b. The monster — five poses, four colours

**Canvas:** each pose is **1024 × 1024 RGBA**.

**Character:** the monster from `mode_11.png`:
- a round, chubby body with a lighter belly;
- two short soft yellow horns;
- big shiny eyes and pink cheeks;
- short rounded arms and two little feet;
- in the open poses, a wide plum mouth with two small square white top teeth and a pink tongue.

**Anchors (identical in all five poses, so swapping poses never makes it jump):**
- The monster is centred horizontally and fills about 90% of the canvas height.
- The bottom of its feet sits at **y = 96%**.
- **The centre of the mouth is at exactly x = 50%, y = 56%** in every pose. The game drops cookies at that point.
- Body outline, size and position stay the same in every pose. Only the face, mouth and arms change.

**The five poses**, in the base mint-green colour (`#7ED6A4` body, `#4FAE7D` outline):

| File | Pose |
|---|---|
| `monster-green-idle.png` | Friendly smile, mouth gently open (about 40% of the full open width), arms relaxed. |
| `monster-green-open.png` | **Hungry:** mouth WIDE open (about 36% of the canvas width), tongue visible, excited eyes, arms a little raised. |
| `monster-green-chomp.png` | Mouth closed on a bite, cheeks puffed out, eyes squeezed happy (^ ^). |
| `monster-green-no.png` | Gentle "no thanks": mouth closed in a small wavy line, eyes looking to the side, one hand raised palm-out. It's polite, never angry. |
| `monster-green-party.png` | Overjoyed: eyes as happy arcs, huge open smile, both arms up in the air. |

**The other three colours.** The game changes colour each level. Make three more sets of all five poses:
- names: `monster-blue-*.png`, `monster-purple-*.png`, `monster-pink-*.png`;
- target body / outline colours:
  - blue `#7FB8FF` / `#4E8BDB`
  - purple `#C59BFF` / `#9567DB`
  - pink `#FF9FC0` / `#DB6E95`

**How to make them:** recolour the green set with a script. Hue-shift only the body, belly, arm and foot colours. Keep the eyes, horns, teeth, tongue, mouth and cheeks exactly as they are. Don't regenerate the poses: every colour must match its green pose pixel for pixel, apart from the hue.

That makes 20 monster PNGs in total.

### 1c. Cookie — `cookie.png` (512 × 512 RGBA)

**Look:** a big round golden chocolate-chip cookie, slightly tilted, glossy and soft.

**Centre:** an **empty cream circle about 62% of the cookie's width**, left completely blank. The game draws a letter or a small picture on it.

**Fit:** the cookie fills the canvas with about a 3% margin.

### 1d. Contact sheet

Save `docs/MONSTER_ART_CONTACT_SHEET.jpg`. It shows:
- the background;
- all 5 green poses in a row, with a red dot marking (50%, 56%) on each;
- one pose in each of the 4 colours;
- the cookie;
- a mock-up at 844 × 390: the background cropped as a phone would crop it, with a 300 px monster on the left and three 120 px cookies on the right.

---

## Part 2: Alphabet Train — folder `assets/images/train/`

### 2a. Background — `train-country.jpg` (2048 × 1536)

**Scene:** sunny rolling countryside. Pastel hills, a few round trees, a tiny farmhouse far away, soft clouds and a warm sun in the upper right.

**No track in the background.** The game draws the track itself, using the tile in 2c.

**Layout:**
- **Band at 45%–65% of the height:** the horizon. Keep it simple and low-contrast across the whole width. That band sits behind the train.
- **Band at 70%–85%:** plain grass. The letter blocks sit there.

### 2b. Train pieces (side view, facing RIGHT; the train drives to the right)

All pieces share one wheel style: dark wheels with grey hubs, like the badge.

**Engine — `train-engine.png` (1280 × 1088 RGBA)**
- **Look:** the chunky toy steam engine from `mode_12.png`. A red cab at the back (left side), a blue boiler at the front (right side) with a small yellow headlight, and a dark chimney.
- **No driver**, so the cab window is empty and shows sky blue.
- **No smoke**; the smoke is a separate sprite.
- **Fit:**
  - it fills the full width with a 2% margin;
  - the bottom of the wheels touches **y = 97%**;
  - the top of the chimney is at least 3% below the top edge.

**Cars — six colours, `train-car-<colour>.png` (1024 × 1024 RGBA each)**
- **Colours:**
  - `red` `#FF6B7F`
  - `blue` `#4FA8FF`
  - `orange` `#FFB13D`
  - `green` `#3FCB8E`
  - `purple` `#A07CFF`
  - `coral` `#FF8A4C`
- **Look:** a rounded toy wagon. The bottom of the wheels touches **y = 97%**, using the same wheel size as the engine.
- **Window:** on its side, a big **cream rounded-square window**, completely blank. The game writes the letter in it.
  - Window centre: **x = 50%, y = 42%**.
  - Window size: **60% of the canvas width × 50% of the canvas height**.
- **Fit:** the car body spans x 4%–96%. A small coupling hook sticks out on each side at **y = 70%**.

**Smoke puff — `train-smoke.png` (256 × 256 RGBA)**
- One soft, round, white cartoon smoke cloud.

### 2c. Track — `train-track.png` (1024 × 160 RGBA)

**Look:** a side-view strip of two brown rails on wooden sleepers, with a little gravel.

**Tiling:** it must **tile seamlessly left to right**, because the game repeats it across the screen.

**Rail height:** the top of the rail, where the wheels sit, is at **y = 25%** of the strip.

### 2d. Letter block — `train-block.png` (512 × 512 RGBA)

**Look:** a glossy rounded toy block in natural light wood, seen from the front with a slight 3D bevel.

**Face:** the front face is plain and blank. The game draws a coloured letter on it.

**Fit:** the block fills the canvas with a 4% margin.

### 2e. Contact sheet

Save `docs/TRAIN_ART_CONTACT_SHEET.jpg`. It shows:
- the background;
- the engine;
- all six cars;
- the smoke, track and block;
- a mock-up at 844 × 390: the phone crop of the background, with the track tiled across at 56% of the height, four 110 px cars and the engine coupled on it, and three 90 px blocks underneath.

Draw a red outline on each car's window box (centre 50%/42%, 60% × 50%), so the window position can be checked.

---

## Checks before you finish

1. **Sizes:** every file is exactly the size listed.
2. **Transparency:** every sprite is RGBA and its four corner pixels have alpha 0.
3. **Anchors:**
   - All 20 monster poses have their mouth centre at (50%, 56%) and their feet at 96%.
   - The engine and all cars have their wheel bottoms at 97%.
4. **No letters** anywhere in the artwork. The cookie centre, car windows and block face are blank.
5. **Phone crop:** in the 844 × 390 mock-ups, nothing important is cut off by the crop.
6. **Report:** reply with the list of files you made and anything you couldn't match.
