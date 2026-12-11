# ChatGPT prompts: every icon still missing in ABC Touch & Move

The games are drawn, but many small pictures are still phone emoji. Most of them show up **right after a win**: the reward cards, the pet that grows, the animal parade and the win banner. Emoji look different on every phone and don't match the app's glossy 3D style. These prompts replace all of them.

**30 images in total.** Make them in ChatGPT with image generation.

## How to use this

1. **Open one new ChatGPT chat** and keep using it for every image, so the style stays consistent.
2. **Attach the two style references** at the start:
   - `assets/images/ui/mode_10.png` (the Alphabet Bingo badge, for the 3D style)
   - `assets/images/stickers/sticker-bingo.png` (the sticker finish)
3. **Paste the Style block** below once, as your first message.
4. **Paste each numbered prompt**, one per message. If an image comes out with text, letters or a background, say "Again, with no text and a transparent background."
5. **Download each image as PNG** and rename it to the **file name** shown in bold, for example `pet-0-egg.png`.
6. **Put all the files in one folder**, for example `Desktop/new-art/`, and tell Claude where it is. Claude resizes them, checks the transparency, and wires them into the app.

The square size from ChatGPT (1024 × 1024) is fine. Claude shrinks the images to the right size.

---

## Style block (paste first)

> I'm making artwork for a calm, friendly alphabet game for children aged 2–5. Every image I ask for must match the attached references:
> - **Rendering:** glossy, softly sculpted 3D cartoon (like a plush or vinyl toy), rounded shapes, saturated jewel colours, soft studio light and broad shiny highlights.
> - **Framing:** one big subject, centred, filling about 80% of the square, with empty space all round. Nothing touches or is cut off by the edges.
> - **Background:** fully transparent. No floor, scenery, frame, panel or checkerboard.
> - **No text of any kind:** no letters, numbers, words, logos or watermark, unless I ask for a specific letter.
> - Cute and friendly, never scary. It must read clearly when shown as small as 60 pixels.
>
> Reply only with the image. I'll send one request per message.

---

## Part A: what kids see after a win

### Stickers (3)

These match the 12 stickers already in the app. Use the same thick white die-cut border as the attached `sticker-bingo.png`.

**1. `sticker-cookie.png`**
> A die-cut sticker matching the attached Bingo sticker: one round golden chocolate-chip cookie with a small bite taken out of it. Thick, even, pure white die-cut border following the cookie's outline, and a very soft short lavender-grey shadow just outside the white line. Transparent background, no text.

**2. `sticker-cards.png`**
> A die-cut sticker matching the attached Bingo sticker: two white playing cards fanned slightly. One card shows a single bold red capital letter A; the other shows a shiny red apple. One violet card back with a white star peeks out behind them. Thick, even, pure white die-cut border and a very soft short lavender-grey shadow. Transparent background. The only text allowed is that one letter A.

**3. `sticker-train.png`**
> A die-cut sticker matching the attached Bingo sticker: a chunky glossy toy steam engine in side view, facing right. Red cab, blue boiler, small yellow headlight, dark chimney with one round white puff of smoke, dark wheels with grey hubs, and no driver. Thick, even, pure white die-cut border and a very soft short lavender-grey shadow. Transparent background, no text.

### The pet that grows (6)

**What these are:** the child's pet starts as an egg and grows as they win games. It appears on Home, in the sticker book, in the parent report and on the "Your pet grew!" card.

**Keep it one character.** All six stages must clearly be **the same bird growing up**:
- big shiny dark eyes with a white sparkle;
- pink rosy cheeks;
- a small rounded orange beak;
- soft fluffy feathers.

**How to make them:** make them in order. For prompts 5–9, add "Use the previous image as the reference for the character's face."

No white sticker border on these: they are characters.

**4. `pet-0-egg.png`**
> A single cute speckled egg, cream with soft pastel-blue spots, standing upright with a tiny zigzag crack near the top and two tiny sparkles beside it. It looks like something lovely is about to hatch. Transparent background, no text.

**5. `pet-1-hatchling.png`**
> A tiny fluffy pale-yellow baby chick just hatching: its round body pokes out of the bottom half of a cream speckled eggshell, with a little piece of shell on its head like a hat. Big shiny eyes, rosy cheeks, small orange beak, happy expression. Transparent background, no text.

**6. `pet-2-chick.png`**
> The same chick, now out of the shell: a small round fluffy yellow chick standing on two little orange feet, tiny wings, big shiny eyes, rosy cheeks, cheerful open-beak smile. Transparent background, no text.

**7. `pet-3-little-bird.png`**
> The same bird, a bit older: a round bright-yellow little bird with sky-blue wing tips, both wings spread as if about to fly, big shiny eyes, rosy cheeks, small orange beak, delighted face. Transparent background, no text.

**8. `pet-4-parrot.png`**
> The same bird, grown into a cheerful parrot: green body, red head crest, blue and yellow wing feathers, a bigger curved orange beak, the same big shiny eyes and rosy cheeks, one wing raised in a wave. Transparent background, no text.

**9. `pet-5-peacock.png`**
> The same bird, fully grown into a proud, friendly peacock: royal-blue body and a big fanned tail of glossy teal and gold feathers with eye spots, a small crest on its head, the same big shiny eyes, rosy cheeks and small orange beak, a beaming smile. The whole tail fits inside the image. Transparent background, no text.

### Reward cards and win banner (3)

**10. `reward-daily-goal.png`**
> "Daily goal done" reward: a shiny golden trophy cup with three glossy gold stars rising out of it in a small arc, with little sparkles around it. Transparent background, no text, no numbers.

**11. `win-stars.png`**
> A row of three big glossy golden stars in a gentle arc, the middle star larger and higher, with a few tiny sparkles. Wide composition: the three stars span the full width of the image. Transparent background, no text.

**12. `win-trophy.png`**
> A big celebration trophy: a shiny gold cup with two handles on a short rounded stand, with a small rainbow arching behind it and a few sparkles. Transparent background, no text, no numbers.

### The surprise animal parade (8)

**What these are:** on some wins, a line of animals hops across the screen from left to right. Every animal must:
- be in **side view, walking or hopping, facing RIGHT**;
- be full body;
- have the same cute toy style, with big shiny eyes and rosy cheeks.

They are shown small, so keep each one simple and chunky.

**13. `parade-lion.png`**
> A cute chubby cartoon lion cub in side view, walking and facing right, with a fluffy golden-orange mane, big shiny eyes, rosy cheeks and a happy smile. Full body. Transparent background, no text.

**14. `parade-elephant.png`**
> A cute chubby baby elephant in side view, walking and facing right, soft blue-grey, with big round ears, its trunk curled up happily, big shiny eyes and rosy cheeks. Full body. Transparent background, no text.

**15. `parade-giraffe.png`**
> A cute baby giraffe in side view, walking and facing right, with yellow and soft-brown patches, short rounded horns, big shiny eyes and rosy cheeks. A short, chubby neck, so it fits a square image. Full body. Transparent background, no text.

**16. `parade-panda.png`**
> A cute chubby panda cub in side view, walking and facing right, black and white, with big shiny eyes in black eye patches, rosy cheeks and a happy smile. Full body. Transparent background, no text.

**17. `parade-frog.png`**
> A cute round green frog in side view, mid-hop and facing right, with big shiny eyes on top of its head, rosy cheeks, a wide happy smile and a pale-green belly. Full body. Transparent background, no text.

**18. `parade-fox.png`**
> A cute chubby fox cub in side view, trotting and facing right, orange with a white chest and a fluffy white-tipped tail, big shiny eyes and rosy cheeks. Full body. Transparent background, no text.

**19. `parade-penguin.png`**
> A cute round penguin in side view, waddling and facing right, dark navy back, white belly, small orange beak and feet, flippers slightly out, big shiny eyes and rosy cheeks. Full body. Transparent background, no text.

**20. `parade-turtle.png`**
> A cute turtle in side view, walking and facing right, with a rounded glossy green shell with lighter hexagon patches, a friendly smiling head with big shiny eyes and rosy cheeks, and four stubby legs. Full body. Transparent background, no text.

---

## Part B: icons around the games

### The guide hand (1)

This is the most-seen icon in the app: it shows children how to play in all 11 games.

**21. `guide-hand.png`**
> A friendly cartoon child's hand pointing with its index finger straight UP, the other fingers curled, thumb tucked in. Soft peach skin, a short sleeve cuff in sky blue at the bottom, a glossy 3D toy look with a gentle outline. **The tip of the index finger is at the top centre of the image**, and the hand and cuff fill the lower part. Transparent background, no text.

### Daily goal and streak (3)

**22. `goal-star-on.png`**
> One plump glossy golden star with a shiny highlight and a soft orange edge. Transparent background, no text.

**23. `goal-star-off.png`**
> One plump star, the same shape as a golden star but empty: soft pale grey-lavender, matte, slightly see-through, with a gentle outline. Transparent background, no text.

**24. `streak-flame.png`**
> One cute rounded cartoon flame in warm orange and yellow, glossy, with a tiny happy face (two dot eyes and a small smile). Transparent background, no text, no numbers.

### Home screen buttons (4)

These sit on small round white buttons, so draw **only the symbol**, with no button behind it. Use one shared look: chunky, rounded, glossy, in the app's purple `#6A57DB` with soft highlights.

**25. `icon-music-on.png`**
> A chunky glossy purple musical-note pair (two beamed eighth notes) with two small curved sound waves beside it. Rounded, toy-like. Transparent background, no text.

**26. `icon-music-off.png`**
> The same chunky glossy purple musical-note pair, greyed to a soft lavender-grey, with a rounded diagonal slash across it. Transparent background, no text.

**27. `icon-progress.png`**
> A chunky glossy rounded bar chart: three rising rounded bars in teal, yellow and coral on a short base line, with a tiny gold star above the tallest bar. Transparent background, no text, no numbers.

**28. `icon-settings.png`**
> A chunky glossy rounded purple gear (cog) with soft, rounded teeth and a round hole in the middle. Transparent background, no text.

### Small extras (2)

**29. `icon-sound.png`**
> A chunky glossy purple speaker with two curved sound waves, rounded and toy-like. It is used as the "hear it again" button in games. Transparent background, no text.

**30. `bubble-miss-puff.png`**
> One small, soft, round cartoon puff of white-blue air, like a bubble that just floated away, with two tiny motion lines. Transparent background, no text.

---

## Checklist

When all 30 files are in the folder:
- [ ] Each one has a transparent background (open it: no white or checkered square).
- [ ] No text, letters or numbers in any image, except the single **A** on `sticker-cards.png`.
- [ ] The six pet stages look like **one** bird growing up.
- [ ] The eight parade animals all face **right**.
- [ ] The guide hand's fingertip is at the **top**.

Then tell Claude: "the new art is in `<folder>`".
