# iPhone Mobile Audit

Audit target:
- Compact iPhone sizes, especially landscape around `844x390`
- Secondary check for narrow portrait around `390x844`

What was wrong:
- `World Map` used a large absolute-position layout with horizontal-only scrolling, so some lesson bubbles were hard to reach on phones.
- `Picture Match` stacked the image, prompt, drop zone, and letters too tall for compact landscape.
- `Clean Letter` used a tablet-like side panel and board balance that pushed progress details below the bottom edge.
- `Letter Peekaboo` had a crowded header and oversized hero/door layout in compact landscape.
- `Letter Tracing` fit the canvas, but the top rail and instructions were too tall for compact phone landscape.

What was changed:
- Added shared compact-device helpers in `src/utils/device.ts`.
- `ModeMapScreen` now switches phones to a compact grid layout while keeping the floating world map layout for larger screens.
- The later [home and map fit update](phone-home-map.md) keeps the home controls
  together in landscape and shows all eight map modes without scrolling in
  landscape or portrait.
- `ImageModeScreen` now uses compact-landscape sizing for the image, drop zone, prompt, badges, and letter row.
- `CleanLetterScreen` now uses a compact side panel, smaller board sizing, and a vertical scroll fallback for compact landscape.
- `LetterPeekabooScreen` now shrinks the header, hero card, prompt row, and doors for compact landscape, with scroll fallback.
- `LetterTracingScreen` now reduces header density, instruction sizing, and canvas size in compact landscape.

Verification:
- Targeted TypeScript check passed for the touched files.
- Expo web export completed successfully after the responsive changes.

Recommended follow-up:
- Recheck the updated screens on a real iPhone simulator/device for touch feel, drag behavior, and safe-area spacing.
- If full-project `tsc` is needed, exclude generated folders like `dist-audit/` from TypeScript input first.
