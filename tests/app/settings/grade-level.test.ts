// The grade sets the level of things: the puzzle of the day, and the first course saved when Settings is given a
// grade.
import { describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const S = STORE;
/** Settings' grade list (its section starts closed, so found as the old suite changed it) */
const gradeList = () => page().getByRole('combobox', { name: /^Grade/, hidden: true });

describe('the puzzle of the day', () => {
  test('grade: a 4th grader’s puzzle of the day is a gentler one', async () => {
    S.reset();
    S.setProfile({ grade: 7, welcomed: true });
    S.setProfile({ grade: 4 });
    await go('#/leap/daily');
    expect(LEAP.dailyLevel()).toBe(4);
    expect((main() as HTMLElement & { __leap?: { cards: unknown[] } }).__leap?.cards).toHaveLength(3);
    expect(BALANCE.dailyLevel()).toBe(6);
  });

  test('grade: an 8th grader’s is harder, with fractions', () => {
    S.setProfile({ grade: 8 });
    expect(LEAP.dailyLevel()).toBe(18);
    expect(BALANCE.dailyLevel()).toBe(18);
  });

  test('grade: with no grade, the usual level', () => {
    S.setProfile({ grade: null });
    expect(LEAP.dailyLevel()).toBe(12);
  });
});

describe('the grade in Settings', () => {
  test('grade: choosing it in Settings saves that grade’s course when none is saved', async () => {
    S.reset();
    S.setProfile({ welcomed: true });
    await go('#/settings');
    await user.selectOptions(gradeList(), '5');
    expect(S.get().profile.grade).toBe(5);
    expect(S.get().profile.enrolled).toEqual(['math-5']);
  });

  test('grade: an adult learner, and the saved course stays', async () => {
    await user.selectOptions(gradeList(), 'adult');
    expect(S.get().profile.adult).toBe(true);
    expect(S.get().profile.grade).toBeNull();
    expect(S.get().profile.enrolled).toEqual(['math-5']);
  });
});
