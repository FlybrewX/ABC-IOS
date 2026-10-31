export const BINGO_CELEBRATIONS = [
  { id: 'good-job', text: 'Good job!' },
  { id: 'well-done', text: 'Well done!' },
  { id: 'you-did-it', text: 'You did it!' },
  { id: 'great-listening', text: 'Great listening!' },
  { id: 'thats-right', text: "That's right!" },
  { id: 'nice-work', text: 'Nice work!' },
  { id: 'perfect-match', text: 'Perfect match!' },
  { id: 'hooray', text: 'Hooray!' },
  { id: 'you-found-it', text: 'You found it!' },
] as const;

export type BingoCelebration = typeof BINGO_CELEBRATIONS[number];
export type BingoCelebrationId = BingoCelebration['id'];

export const chooseBingoCelebration = (
  previous: BingoCelebrationId | null,
  random: () => number = Math.random,
): BingoCelebration => {
  const choices = BINGO_CELEBRATIONS.filter(phrase => phrase.id !== previous);
  return choices[Math.floor(random() * choices.length)];
};
