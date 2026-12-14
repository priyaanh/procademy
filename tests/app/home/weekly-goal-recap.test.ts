// A weekly goal in today's plan, last week in review when a new week starts, the goal changed in Settings; and
// challenging a friend, which lives on Progress rather than Home.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, returningLearner, user } from '../helpers/index.ts';

const S = STORE;
const t0 = S.today(),
  mon = S.dayShift(t0, -((new Date(t0 + 'T12:00').getDay() + 6) % 7));

/** Home's line about the days practiced this week */
const weekGoal = () => main().querySelector('.week-goal');
/** the week-in-review card on Home */
const recap = () => page().queryByRole('region', { name: 'Your week in review' });
/** Progress's challenge card */
const challengeCard = () => main().querySelector<HTMLElement>('.vs-home');

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ grade: 7, enrolled: ['math-7'] });
  localStorage.removeItem('procademy.vs.v1');
  localStorage.removeItem('procademy.family.v1');
  // five days last week, and today so far this week
  for (const k of [-7, -6, -5, -4, -2]) S.get().days[S.dayShift(mon, k)] = { q: 10, right: 8, pts: 0 };
  S.get().days[t0] = { q: 4, right: 4, pts: 0 };
});

describe('the weekly goal and the week in review', () => {
  test('week: today’s plan shows the days practiced this week toward the weekly goal', async () => {
    await go('#/');
    expect(weekGoal()).toHaveTextContent(/This week: 1 of 5 days/);
  });

  test('week: a new week starts with last week in review', () => {
    expect(recap()).toBeInTheDocument();
    expect(recap()).toHaveTextContent(/5\s*of 7 days/);
    expect(recap()).toHaveTextContent(/50\s*questions/);
    expect(recap()).toHaveTextContent(/reached your goal of 5 days/);
  });

  test('week: Got it puts the review away until next week', async () => {
    await user.click(within(recap()!).getByRole('button', { name: 'Got it' }));
    await go('#/');
    expect(recap()).not.toBeInTheDocument();
    expect(S.get().profile.recapSeen).toBe(mon);
  });

  test('week: the weekly goal can be changed in Settings', async () => {
    await go('#/settings');
    const days = page().getByRole('radiogroup', { name: 'Days a week', hidden: true });
    await user.click(within(days).getByRole('radio', { name: '3', hidden: true }));
    await go('#/');
    expect(S.get().profile.weekGoal).toBe(3);
    expect(weekGoal()).toHaveTextContent(/of 3 days/);
  });

  test('home: no challenge card or tools row (they’re on Progress and Tools)', () => {
    expect(challengeCard()).toBeNull();
    expect(main().querySelector('.tools .tool')).toBeNull();
  });
});

describe('challenge a friend', () => {
  test('challenges: Progress offers to challenge a friend once a learner has practiced', async () => {
    await go('#/progress');
    expect(challengeCard()).toBeInTheDocument();
    expect(within(challengeCard()!).getByRole('link', { name: /^Play / })).toHaveAttribute('href', '#/sprint/times');
    expect(within(challengeCard()!).queryByRole('list')).not.toBeInTheDocument();
  });

  test('challenges: Progress shows the latest challenges and who is ahead, next to My notes and Family and class', async () => {
    CHALLENGE.remember({ dir: 'got', who: 'Sam', what: 'Speed sprint', mine: '31', theirs: '27', result: 'win' });
    await go('#/progress');
    expect(within(challengeCard()!).getByRole('list')).toHaveTextContent(/You 31, Sam 27: you’re ahead/);
    const hrefs = page()
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('#/notes');
    expect(hrefs).toContain('#/family');
  });
});
