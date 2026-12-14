/* What the puzzle tests share: a learner who plays the daily puzzles (Pia, 7th grade), starting with none of the
   puzzles' saved progress, and the puzzles' own state where a board is drawn as pictures (main.__target…). */
const S = STORE;

/** the puzzles' and games' own saved progress, beside the learner's */
export const PUZZLE_KEYS = [
  'procademy.puzzles.v1',
  'procademy.leap.v1',
  'procademy.balance.v1',
  'procademy.sprints.v1',
];

/** Pia, a 7th grader who has been here before, with no puzzle played yet */
export function puzzler(): void {
  for (const k of PUZZLE_KEYS) localStorage.removeItem(k);
  S.reset();
  S.setProfile({ welcomed: true, seenNews: 'n12', name: 'Pia', grade: 7, enrolled: ['math-7'] });
}

/** put every puzzle setting back as it was (the difficulty, the saved games) */
export function puzzlesPutAway(): void {
  PUZZLES.setDiff('normal');
  for (const k of PUZZLE_KEYS) localStorage.removeItem(k);
}
