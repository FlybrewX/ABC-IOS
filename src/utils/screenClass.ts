// Pure screen-size rules (no react-native imports) so they can be unit tested.

/** iPads and other large screens: any side over 1000 pt, or a short side of 720 pt or more. */
export const isTabletSized = (w: number, h: number) =>
  Math.max(w, h) > 1000 || Math.min(w, h) >= 720;

/**
 * A phone held sideways. Every landscape iPhone counts, from the 568 pt SE (1st gen)
 * to the 956 pt Pro Max; before, phones narrower than 700 pt (SE, 8) got the roomy
 * layout and content fell off the bottom.
 */
export const isCompactLandscapeSize = (w: number, h: number) =>
  w > h && !isTabletSized(w, h) && Math.min(w, h) <= 480;
