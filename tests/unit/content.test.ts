// Every course and skill under the content rules (tests/lib/checks.mts): structure, determinism, variety, answers
// that check as right, choices without giveaways, and each skill's own verify(), over SEEDS seeds (default 300).
import { describe, expect, test } from 'vitest';
import checks from '../lib/checks.mts';

const SEEDS = Number(process.env.SEEDS || 300);
const A = checks.core();
const broken = checks.load(checks.listed('courses'));

test('every course file the app lists loads', () => {
  expect(checks.listed('courses').length).toBeGreaterThan(20);
  expect(broken.map(([f, e]: [string, Error]) => `${f}: ${e.message}`)).toEqual([]);
});

test('the registry: every skill in a unit, every unit with two skills, every course described', () => {
  expect(checks.registryProblems(A)).toEqual([]);
});

for (const course of A.courses) {
  describe(course.title, () => {
    for (const id of A.courseSkills(course).filter((x: string) => A.skills[x])) {
      test(id, () => {
        const r = checks.skillProblems(A, id, false, SEEDS);
        expect(r.problems).toEqual([]);
        expect(r.checks).toBe(SEEDS);
      });
      if (A.hasChallenge(id)) {
        test(`${id} (challenge questions)`, () => {
          const r = checks.skillProblems(A, id, true, SEEDS);
          expect(r.problems).toEqual([]);
          expect(r.checks).toBe(SEEDS);
        });
      }
    }
  });
}

test('the rules catch a skill whose answer is wrong', () => {
  const id = 'zz.test-only-broken';
  A.skill({
    id,
    title: 'Broken on purpose',
    learn: '<p>' + 'A skill made only to prove the checks fail when they should. '.repeat(3) + '</p>',
    make: (rng: { int(a: number, b: number): number }) => {
      const a = rng.int(1, 9);
      return { prompt: `What is ${a} + 1?`, type: 'number', answer: a, hints: ['Add one.'] };
    },
    verify: (q: { prompt: string; answer: number }) => Number(/(\d+)/.exec(q.prompt)![1]) + 1 === q.answer,
  });
  try {
    const r = checks.skillProblems(A, id, false, 20);
    expect(r.problems.some((p: string) => /verify\(\) says false/.test(p))).toBe(true);
  } finally {
    delete A.skills[id];
  }
});
