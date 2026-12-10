// Every skill's verify() can tell a wrong answer from a right one (tests/lib/checks.mts, verifyStrength): handed each
// wrong choice, or a number off by more than its tolerance, it must not say true. The content test proves verify()
// accepts the real answers; this proves it can fail, so it would catch a mistake in make(). WRONG_SEEDS seeds a skill
// (default 40).
import { describe, expect, test } from 'vitest';
import checks from '../lib/checks.mts';

const SEEDS = Number(process.env.WRONG_SEEDS || 40);
const A = checks.core();
checks.load(checks.listed('courses'));

for (const course of A.courses) {
  describe(course.title, () => {
    for (const id of A.courseSkills(course).filter((x: string) => A.skills[x]?.verify)) {
      test(`${id} rejects wrong answers`, () => {
        expect(checks.verifyStrength(A, id, false, SEEDS).problems).toEqual([]);
      });
      if (A.hasChallenge(id)) {
        test(`${id} rejects wrong answers (challenge questions)`, () => {
          expect(checks.verifyStrength(A, id, true, SEEDS).problems).toEqual([]);
        });
      }
    }
  });
}

test('the rule catches a verify() that never fails', () => {
  const id = 'zz.test-only-lenient';
  A.skill({
    id,
    title: 'Lenient on purpose',
    make: (rng: { int(a: number, b: number): number }) => {
      const a = rng.int(1, 9);
      return { prompt: `What is ${a} + 1?`, type: 'number', answer: a + 1, hints: ['Add one.'] };
    },
    verify: () => true,
  });
  try {
    const r = checks.verifyStrength(A, id, false, 5);
    expect(r.tried).toBe(15);
    expect(r.problems.length).toBeGreaterThan(0);
  } finally {
    delete A.skills[id];
  }
});
