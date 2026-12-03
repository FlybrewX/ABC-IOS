export type GateChallenge = { question: string; answer: number };

// Questions a preschooler cannot answer by guessing: two-digit sums and differences,
// or a times table. Answers are always 9..100, never a guessable single digit.
export const makeGateChallenge = (random: () => number = Math.random): GateChallenge => {
  const pick = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const kind = Math.floor(random() * 3);
  if (kind === 0) {
    const a = pick(10, 29);
    const b = pick(10, 29);
    return { question: `${a} + ${b}`, answer: a + b };
  }
  if (kind === 1) {
    const a = pick(30, 59);
    const b = pick(5, 19);
    return { question: `${a} − ${b}`, answer: a - b };
  }
  const a = pick(3, 10);
  const b = pick(3, 10);
  return { question: `${a} × ${b}`, answer: a * b };
};

export const isGateAnswerCorrect = (challenge: GateChallenge, entry: string) =>
  /^\d{1,3}$/.test(entry) && parseInt(entry, 10) === challenge.answer;
