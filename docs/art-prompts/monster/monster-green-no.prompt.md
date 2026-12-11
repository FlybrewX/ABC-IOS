# No thanks monster · green

The base artwork was created with the built-in imagegen tool using `assets/images/ui/mode_11.png`, `assets/images/ui/mode_12.png`, `assets/images/background.png`, `assets/images/dressup/closet-room.jpg`.
The generated fixed body and pose art were registered to x=512, y=573 for the mouth and y=983 for the feet. Local mouth assembly keeps the eyes and cheeks from stretching; the horns, feet and lower body use the common base.
Final file is `assets/images/monster/monster-green-no.png`, 1024 × 1024, RGBA PNG.

## Final imagegen prompts

### Hungry monster base generation

Use case: stylized-concept.
Asset type: production-ready Hungry Monster or Alphabet Train illustration for ABC Touch & Move.
Input images: reference 1 is the Hungry Monster World Map badge and its exact monster/cookie design; reference 2 is the Alphabet Train World Map badge and its exact train design. References 3 and 4 show the app's polished quietly colored painted environments. Use only the reference relevant to the requested subject. Do not reproduce the boy mascot, any letters, typography, logos, confetti or medallions.
Subject: one single full-body front-facing Hungry Monster, perfectly straight on and horizontally centered. Match the species and face seen at left of reference 1: one extremely round plump mint blob with no neck, distinctly supple darker mint perimeter, light mint belly, two short smooth luminous butter-yellow horn nubs above its head, a pair of friendly huge white eyeballs with dark plum pupils and catchlights, pink cheeks, two little round green arms (a little raised outward, visible but close to round body), and EXACTLY two short soft round little feet beneath the body, clearly separated and both on the same horizontal line. Mint body base #7ED6A4, dark edge #4FAE7D, light mint belly #D2F5E1, horns #FFE08A. Show it excited, hungry and joyful. Dark plum #5A1E3A mouth open wide, matching the badge: exactly two small square white top teeth and pink tongue, no other teeth. The face must be entirely front-on and symmetrical for swapping animation frames. Anchor: the observed geometric center of the dark plum opening is exactly x=50%, y=56% of the square, no offset, wide opening through x=32% to x=68%, angularly rounded. Align eyes above it, never show nose. Feet sole line y=96%, horn tops around y=6%. Leave transparency and narrow breathing room on both sides. Keep body perfectly vertical. No cookie or crumbs. Soft simple 3D presence and generous blank mint surfaces, with one gentle studio highlight. Style: polished soft and glossy 3D cartoon, rounded toy forms with a slightly left-biased soft bounce light. Transparent PNG cutout, genuine alpha beyond the object, crisp antialiased silhouette. No backdrop, cast shadow, vignette, sticker border, aura, checkerboard graphic, words, letters, numerals, logos or watermark. One standalone game sprite.

### Pose generation

Use case: precise-object-edit.
Input images: image 1 is the exact edit target; images 2–5 are the required project references in order (mode_11.png, mode_12.png, background.png, closet-room.jpg). They guide series style only.
Create ONE new animation pose of the EXACT same 3D mint Hungry Monster. If an original area does not need to change, leave it completely unchanged. Preserve the source canvas and framing, body position/size and outline, identically positioned yellow horns, original head/top of body, light mint belly, two feet and their bottom y-coordinate, the true clear alpha and friendly lighting. The face is perfectly front-on. No medallion, bg or other object. Change only the mouth, pupils and the arm on the viewer's right. Make the mouth a small closed slightly wavy friendly line, no visible teeth or tongue, centered exactly at existing mouth center x=50%, y≈56%. The same big white eyes look politely toward the viewer's left with both pupils shifted a little sideways. Raise only its right hand (viewer right) upright, soft palm facing viewer at shoulder height, without fingers/claws, as a gentle no-thank-you. Keep friendly mood, never tense, never angry.
No text, labels, number, words, UI, shadow, other characters or stuff outside the object; genuine transparent square source.

### Mint backing for mouth registration

Use case: precise-object-edit.
Image 1 is the mint Hungry Monster rendered sprite, the exact edit target. Images 2–5 are project style references (mode_11.png, mode_12.png, background.png, closet-room.jpg). In image 1 erase ONLY the monster's open mouth, teeth and tongue, painting that exact area over with perfectly smooth uninterrupted mint-green skin, continuous with the natural lighting and shading immediately around it. This is a blank layer onto which individually drawn mouths will be placed later. Retain the head geometry, the green body and its shading, eyes, both pink round cheeks, cream mint belly (do not enlarge it), eyebrows, horns, arms, feet, transparent alpha, framing and base silhouette pixel-for-pixel wherever possible. No other changes and no new facial features. One alpha-transparent PNG.
