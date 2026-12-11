# Task: Background art for Color Closet (ABC Touch & Move)

You are working in the ABC Touch & Move repo (Expo / React Native, landscape kids' learning app for ages 2–5).
Your job is ONLY to create image files. Do not edit any code.

Color Closet is the dress-up game: a cartoon boy or girl stands on the left of the screen, and the child drags
clothes of the right color onto them. Today the character stands in a flat pale-blue box with a tiny window and a
grey floor, and the rest of the page is plain cream. Make it feel like a bright, cozy kids' dressing room.

Open these first so the new art matches:
- `assets/images/characters/dress-up-boy-base.png` and `dress-up-girl-base-v2.png` (the characters that stand in the room)
- `assets/images/stickers/sticker-tshirt.png`, `sticker-crown.png` (the app's 3D cartoon rendering style)
- `assets/images/background.png` (the app's main rainbow background, for palette)

## 1. `assets/images/dressup/closet-room.png`: the room behind the character

- 1536 × 1536 PNG, fully opaque (no transparency).
- A cheerful kids' dressing room, seen straight on: pastel wall (soft mint, lilac or peach) with a gentle
  pattern; on the left, a window with sky and little curtains; on the right, an open wardrobe or clothes rail
  with a few colorful hangers; a round mirror or bunting is welcome.
- The floor is a wooden floor with a big round soft rug, covering roughly the bottom 35% of the image. The rug's
  center is directly below the middle of the image, because the character stands there.
- **Keep the middle clear.** The central area (about 40% of the width, from 15% to 85% of the height) must be plain
  wall and rug only: no furniture, toys or details there, because the character covers it.
- The app crops this image differently per device, sometimes to a tall portrait (about 3 : 4), sometimes
  to a wide landscape (about 6 : 5). Put the window and the wardrobe within the middle 75% of the width so they
  survive the tall crop, and keep nothing important in the top or bottom 10%.
- Soft and slightly less saturated than the character, so the child and the clothes stand out. No people,
  animals, text, letters, logos or watermark.

## 2. `assets/images/dressup/closet-wallpaper.png`: the page background

- 2048 × 1536 PNG, fully opaque.
- A very soft, low-contrast pastel wallpaper that fills the whole screen behind the game: a warm cream base with
  a faint pattern of tiny hangers, stars, buttons and little hearts, or a gentle stripe.
- It sits behind dark headline text and white clothing cards, so it must stay quiet: light, low contrast, no
  large shapes, no text. It should tile or look fine when cropped from any side.

## When you're done

- Confirm both files have the exact sizes above and are fully opaque.
- Save a `<name>.prompt.md` for each (tool used, references, final prompt) in `docs/art-prompts/dressup/`,
  **not** in `assets/` (everything in `assets/` ships inside the app).
- Make sure the files can be read by the user's normal Windows account:
  `icacls "assets\images\dressup\*" /reset`.
- Save a preview `docs/COLOR_CLOSET_BACKGROUND_PREVIEW.jpg` showing the room cropped to 3 : 4 and to 6 : 5 with
  `dress-up-boy-base.png` placed in the center, so the clear area can be checked.
- Do not commit.
