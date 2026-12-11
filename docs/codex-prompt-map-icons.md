# Codex task: World Map icons for the three new games

The World Map in ABC Touch & Move has 11 round game badges. Three new games were added. Two of them, **Hungry Monster** and **Alphabet Train**, show emoji (👾 🚂) because they have no drawn icon yet. **Memory Cards** borrows `mode_5.png`, an old letter-tile picture that doesn't really show a memory game. Please draw three new badges that match the existing family exactly.

## Deliverables

| Game | File to create | Must show |
|---|---|---|
| Hungry Monster | `assets/images/ui/mode_11.png` | the boy feeding a letter cookie to a friendly green monster |
| Alphabet Train | `assets/images/ui/mode_12.png` | the boy riding or waving from a little letter train |
| Memory Cards | `assets/images/ui/mode_13.png` | the boy flipping a pair of matching cards (letter + picture) |

- 1254 × 1254 PNG, RGBA, the same as `mode_9.png` and `mode_10.png`.
- The round badge fills about 96% of the canvas. Everything outside the circle must be **truly transparent** (alpha 0). Don't use a white or checkerboard background.
- Save each final prompt next to the others, following the `mode_10.prompt.md` format:
  - `docs/art-prompts/ui/mode_11.prompt.md`
  - `docs/art-prompts/ui/mode_12.prompt.md`
  - `docs/art-prompts/ui/mode_13.prompt.md`

  Don't put prompt notes in `assets/`, because everything in `assets/` ships inside the app.
- Don't edit any code. Claude will wire the icons into `src/screens/ModeMapScreen.tsx`.
- Don't overwrite or delete any existing `mode_*.png`.

## Style references (attach these to every generation)

- `assets/images/ui/mode_10.png` (Alphabet Bingo) is the main reference for style and for the boy.
- `assets/images/ui/mode_2.png` and `assets/images/ui/mode_9.png` are secondary references.

Copy all of these exactly from the references:
- **The boy:** spiky chestnut hair swept to the side, big warm amber eyes, peach skin, rosy cheeks, a wide open-mouth smile, a red shirt and blue overalls.
- **The rendering:** glossy 3D cartoon with saturated jewel colors.
- **The badge:** a blue-purple circular medallion with a golden sunburst behind the main object, small stars, confetti streamers, and a thin glossy rainbow rim.

The badges are shown at about 86 px on a phone, so keep each one to the boy's large face plus **one** large, simple activity object.

## Shared rules (all three)

- One icon per file and one boy only. No extra people.
- No title or words. The only letters allowed are the ones named below.
- No numbers, logos or watermark.
- The rim must be complete and nothing may be cropped at the edges.
- Letters must be thick and rounded, and readable at small size.

---

## 1. Hungry Monster — `mode_11.png`

**What the game is:** a round green monster asks for a letter. The child drags the matching cookie into its mouth, and it chomps happily.

**The monster has to look like the in-game monster** (`src/components/Monster.tsx`), so a child recognises it:
- **Body:** a round, chubby blob in mint green (`#7ED6A4`) with a darker green outline (`#4FAE7D`), a lighter mint belly, and two short rounded arms.
- **Horns:** two short, soft, rounded yellow horns (`#FFE08A`).
- **Eyes:** two big white eyes with dark pupils and a white shine dot.
- **Cheeks:** pink.
- **Mouth:** wide open and dark plum (`#5A1E3A`), with two small square white top teeth and a pink tongue.
- **Personality:** cute and friendly, never scary. No sharp teeth and no claws.

**Composition:**
- The monster is on the **left half**, mouth wide open and eyes delighted.
- The boy is on the **right half**, laughing, holding out a big round golden cookie with chocolate chips toward the monster's mouth.
- The cookie has a cream center showing a bold purple capital **A**.
- Add one or two cookie crumbs flying near the mouth.

**Prompt starter:**
> Use case: stylized-concept. One finished square PNG game-mode icon for the ABC Touch & Move World Map. Create a NEW Hungry Monster badge in exactly the same icon family as the supplied references (mode_10.png is the main style and mascot reference). On the left, a cute, chubby, round mint-green monster with a darker green outline, a lighter belly, two short soft yellow horns, big white googly eyes, pink cheeks and a wide-open dark plum mouth with two small square white teeth and a pink tongue. It is friendly and excited, never scary. On the right, the SAME delighted cartoon boy (spiky chestnut hair, amber eyes, red shirt, blue overalls) holds out a large round golden chocolate-chip cookie with a cream center showing a bold purple capital A, about to feed it into the monster's mouth. A few crumbs fly. Blue-purple circular medallion, golden sunburst behind the cookie, small stars and confetti, thin glossy rainbow rim. 1254×1254, the badge fills about 96%, transparent outside the circle. No words, no numbers, no extra characters.

---

## 2. Alphabet Train — `mode_12.png`

**What the game is:** a train of letter cars has missing letters. The child puts the right letter block into each gap, and the train drives off.

**The train has to look like the in-game train** (`src/screens/AlphabetTrainScreen.tsx`):
- **Engine:** a chunky toy steam engine with a red cab, a blue boiler with a small yellow headlight, a dark chimney puffing round white smoke clouds, and dark wheels with grey hubs.
- **Letter cars:** two rounded, colorful toy cars.
  - The first is coral red with a cream window showing **A**.
  - The second is sky blue with a cream window showing **B**.
- **Track:** a short brown rail track curving along the bottom of the badge.

**Composition:**
- The boy leans out of the engine cab, waving with one hand and laughing.
- The train comes toward the viewer at a slight three-quarter angle, so the engine and both letter cars are visible.
- The two letters are the main readable symbols, alongside his face.
- The train fills the lower and middle part of the badge, and the boy's face sits high in the upper right.

**Prompt starter:**
> Use case: stylized-concept. One finished square PNG game-mode icon for the ABC Touch & Move World Map. Create a NEW Alphabet Train badge in exactly the same icon family as the supplied references (mode_10.png is the main style and mascot reference). A chunky glossy toy steam engine (red cab, blue boiler with a small yellow headlight, dark chimney puffing round white smoke clouds, dark wheels with grey hubs) pulls two rounded toy cars on a short curved brown rail track: a coral-red car with a cream window showing a bold capital A, and a sky-blue car with a cream window showing a bold capital B. The train comes toward the viewer at a slight three-quarter angle. The SAME delighted cartoon boy (spiky chestnut hair, amber eyes, red shirt, blue overalls) leans out of the engine cab waving and laughing, his face large in the upper right. Blue-purple circular medallion, golden sunburst behind the train, small stars and confetti, thin glossy rainbow rim. 1254×1254, the badge fills about 96%, transparent outside the circle. No words, no numbers, no extra characters.

---

## 3. Memory Cards — `mode_13.png`

**What the game is:** the child flips cards to find matching pairs: a letter card and its picture card (A with an apple).

**Cards must look like the in-game cards** (`src/screens/MemoryCardsScreen.tsx`):
- **Card back:** violet (`#8E7CFF`) with a darker violet edge, a white dashed inner border, and a white star in the middle.
- **Card front:** white with a soft grey-blue edge.

**Composition:**
- The boy is on the right, with a delighted "found it!" face.
- On the left, two face-up cards are tilted slightly toward each other with a small sparkle or glow between them:
  - one shows a bold red capital **A**;
  - the other shows a shiny red apple.
- One or two violet card backs with the white star peek out behind them, so it reads as a card-flipping game.
- The boy is just flipping the apple card over with one hand.

**Prompt starter:**
> Use case: stylized-concept. One finished square PNG game-mode icon for the ABC Touch & Move World Map. Create a NEW Memory Cards badge in exactly the same icon family as the supplied references (mode_10.png is the main style and mascot reference). On the left, two large, rounded, white playing cards with soft grey-blue edges, tilted slightly toward each other with a sparkle of light between them: one shows a bold red capital A, the other shows a shiny red apple. Behind them, one or two violet card backs with a white dashed inner border and a white star peek out. The SAME delighted cartoon boy (spiky chestnut hair, amber eyes, red shirt, blue overalls) is on the right, mid-flip of the apple card, with a joyful "found it!" expression. Blue-purple circular medallion, golden sunburst behind the cards, small stars and confetti, thin glossy rainbow rim. 1254×1254, the badge fills about 96%, transparent outside the circle. No words, no numbers, no extra characters.

---

## Checks before you finish

1. **Transparency:** each PNG is RGBA, and its four corner pixels have alpha 0.
2. **Size:** each file is 1254 × 1254.
3. **Small-size view:** look at each icon scaled down to about 86 px.
   - The boy's face and the main object must still read clearly.
   - The letters A and B, and the monster's mouth, must be recognisable.
4. **Contact sheet:** put `mode_10.png` next to the three new icons and check they look like one family (same boy, rim, lighting and saturation). Save it as `docs/MAP_ICONS_CONTACT_SHEET.jpg`.
5. **Report:** reply with the file paths you created and anything you couldn't match.
