# Phone home and World Map layouts

Open the app in landscape, then tap **World Map**. Both phone screens fit all
their content without scrolling, including a 568×320 viewport.

The home screen puts the title and animated mascot beside the World Map button
and sing-along. Music and parent settings remain visible at the top. The layout
uses the current window and safe-area dimensions, and the lyric text and mascot
resize to the available height. Music off hides the sing-along as before. The
existing portrait and large-screen home layouts remain available.

The phone World Map shows all eight existing activities in a 4×2 grid in
landscape or 2×4 in portrait. Every card is a touch target with its existing
icon and mode name. Cards and icons fit the measured space beneath the compact
header, accounting for notches and the home indicator. The phone map does not
contain a scroll view. Larger screens retain the floating map and descriptions.
Existing game routes, purchase/access rules, and the parent gate are preserved.
Alphabet Bingo remains on the World Map.

Changed files:

- `src/screens/HomeScreen.tsx`: live dimensions, landscape composition, fixed
  controls, stable decoration positions, and animation cleanup.
- `src/screens/ModeMapScreen.tsx`: fitted phone header and game grid.
- `src/utils/worldMapLayout.ts`: card and icon sizing from the measured space.
- `tests/worldMapLayout.test.cjs`: fit, safe-area, portrait, and added-mode checks.

Run `npm run typecheck`, `npm test`, and the existing Expo web/iOS export
commands. On Windows PowerShell, use `npm.cmd` and `npx.cmd` if scripts are
disabled. No dependencies were added.

Browser checks verified the home screen with music enabled and every map card
inside the viewport at 568×320, 667×375, 740×360, 844×390, 896×414, and 956×440.
The portrait map also fits at 390×844 and 320×568. Checks included rotation,
animated mascot bounds, music off/on, touch targets, absence of scrolling,
Bingo/Color Closet entry, return navigation, and the existing desktop map.
All 71 tests, TypeScript, and web/iOS Hermes exports passed. A physical iPhone
was not available in this workspace.

Previews: [small landscape home](home-phone-small-landscape.png),
[landscape home](home-phone-landscape.png),
[small landscape map](world-map-phone-small-landscape.png),
[landscape map](world-map-phone-landscape.png), and
[portrait map](world-map-phone-portrait.png).
