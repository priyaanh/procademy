/* Home's "Pick up where you left off" (src/screens/home-pick-up.ts): a skill already learned gives its place to the
   next skill to learn. */
import { describe, expect, test } from 'vitest';
import { type PickUpWorld, pickUpSkills } from '../../src/screens/home-pick-up.ts';

type Course = { id: string; skills: string[] };
const algebra: Course = { id: 'algebra', skills: ['a1', 'a2', 'a3', 'a4'] };
const geometry: Course = { id: 'geometry', skills: ['g1', 'g2'] };
const grade: Course = { id: 'grade', skills: ['k1', 'k2'] };

function world(levels: Record<string, number>): PickUpWorld<Course> {
  return {
    skillsOf: (course) => course.skills,
    courseOf: (id) => [algebra, geometry, grade].find((c) => c.skills.includes(id)) ?? null,
    levelOf: (id) => levels[id] ?? 0,
  };
}

describe('pickUpSkills', () => {
  test('skills still being learned stay, in the order they were practiced', () => {
    expect(pickUpSkills(['a2', 'g1'], [], world({ a2: 1, g1: 2 }))).toEqual([{ id: 'a2' }, { id: 'g1' }]);
  });

  test('a Proficient or Mastered skill gives its place to the next skill in its course', () => {
    expect(pickUpSkills(['a1'], [], world({ a1: 3 }))).toEqual([{ id: 'a2', after: 'a1' }]);
    expect(pickUpSkills(['a1'], [], world({ a1: 4, a2: 4 }))).toEqual([{ id: 'a3', after: 'a1' }]);
  });

  test('the next skill wraps round to skills earlier in the course that are still open', () => {
    expect(pickUpSkills(['a4'], [], world({ a4: 3, a1: 1 }))).toEqual([{ id: 'a1', after: 'a4' }]);
  });

  test('a skill already on the list is not offered twice', () => {
    expect(pickUpSkills(['a1', 'a2'], [], world({ a1: 3, a2: 1 }))).toEqual([{ id: 'a3', after: 'a1' }, { id: 'a2' }]);
    expect(pickUpSkills(['a1', 'a2'], [], world({ a1: 3, a2: 3 }))).toEqual([
      { id: 'a3', after: 'a1' },
      { id: 'a4', after: 'a2' },
    ]);
  });

  test('when its own course is done, the next skill comes from a saved course, then the grade’s course', () => {
    const doneAlgebra = { a1: 4, a2: 3, a3: 3, a4: 4 };
    expect(pickUpSkills(['a2'], [geometry, grade], world(doneAlgebra))).toEqual([{ id: 'g1', after: 'a2' }]);
    expect(pickUpSkills(['a2'], [geometry, grade], world({ ...doneAlgebra, g1: 3, g2: 4 }))).toEqual([
      { id: 'k1', after: 'a2' },
    ]);
  });

  test('a learned skill with nothing left to learn anywhere is left out', () => {
    expect(pickUpSkills(['g1'], [], world({ g1: 3, g2: 3 }))).toEqual([]);
  });

  test('at most three, from the three practiced last', () => {
    expect(pickUpSkills(['a1', 'a2', 'a3', 'a4'], [], world({}))).toHaveLength(3);
  });
});
