const CORRECT_ANSWER_HOLD_MS = 3000;

/** Enjoy the outfit for at least three seconds and let the spoken praise finish. */
export const startDressUpCelebration = (
  playPraise: (onFinished: () => void) => void,
  onReady: () => void,
): (() => void) => {
  let active = true;
  let holdFinished = false;
  let praiseFinished = false;
  let advanced = false;
  const advanceIfReady = () => {
    if (!active || advanced || !holdFinished || !praiseFinished) return;
    advanced = true;
    onReady();
  };
  const timer = setTimeout(() => { holdFinished = true; advanceIfReady(); }, CORRECT_ANSWER_HOLD_MS);
  playPraise(() => { praiseFinished = true; advanceIfReady(); });
  return () => { active = false; clearTimeout(timer); };
};
