// Badges' bars toward each one, a welcome back after a break, and the week's summary once the weekly goal is met.
import { beforeAll, expect, test } from 'vitest';
import { go, main, page } from '../helpers/index.ts';

const S = STORE;
let t0 = '';

beforeAll(() => {
  t0 = S.today();
  S.reset();
  S.setProfile({ welcomed: true, seenNews: 'n12', name: 'Pia', grade: 7, enrolled: ['math-7'], weekGoal: 2 });
  // the last practice was nine days ago
  S.get().days[S.dayShift(t0, -9)] = { q: 30, right: 25, pts: 300 };
  S.save();
});

test('welcome back: after a break, Home offers a boost for the first answer', async () => {
  await go('#/');
  expect(page().getByRole('button', { name: /^Daily goal:/ })).toHaveTextContent(/Welcome back/);
  expect(BADGES.backToday()).toBeTruthy();
});

test('welcome back: the first answer earns the bonus points, once', () => {
  const pts0 = S.get().points;
  S.countAnswer(true);
  BADGES.check();
  expect(S.get().points).toBe(pts0 + BADGES.BOOST);
  expect(S.get().profile.backBoost).toBe(t0);
  expect(BADGES.backToday()).toBeFalsy();
});

test('week: meeting the weekly goal brings the week’s summary', () => {
  S.setProfile({ weekGoal: 1 });
  BADGES.check();
  expect(S.get().profile.weekMet).toBe(BADGES.week().mon);
  expect(BADGES.weekSummary()).toMatch(/Weekly goal met/);
});

test('badges: a bar shows how far along each badge is, the closest first', async () => {
  await go('#/progress');
  expect(main().querySelector('.badge:not(.got) .bdg-bar')).toBeInTheDocument();
  expect(BADGES.progress('q100')!.now).toBe(31);
  const near = BADGES.nearest(3);
  expect(near).toHaveLength(3);
  expect(near[0]!.prog.pct).toBeGreaterThanOrEqual(near[2]!.prog.pct);
});
