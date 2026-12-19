// Every day: a welcome for someone new (any age), today's plan on Home, and streak savers that keep a streak going.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const S = STORE;
type Session = ReturnType<typeof ENGINE.start>;
/** the set the page is running (views.js keeps it on the element as __session, for the tests) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session;

/** Home again, drawn afresh (Settings first, as the old suite did) */
const home = async () => {
  await go('#/settings');
  return go('#/');
};
const welcome = () => page().queryByRole('region', { name: /^Welcome/ });
/** today's plan: a section named by its heading ('Today', or 'You’ve finished today’s plan') */
const todayCard = () => main().querySelector<HTMLElement>('.today-card');
const todayItems = () => [...main().querySelectorAll<HTMLElement>('.today-list li')];
const week = () => page().getByRole('list', { name: 'The last 7 days' });
/** a day's practice, some days ago (a negative number) */
const dayQ = (k: number, q: number) => {
  S.get().days[S.dayShift(S.today(), k)] = { q, right: q, pts: 0 };
};

describe('a welcome for someone new', () => {
  beforeAll(() => S.reset());

  test('every day: someone new is welcomed: Kindergarten to 12th grade, or an adult', async () => {
    await home();
    expect(welcome()).not.toBeInTheDocument();
    expect(todayCard()).toHaveTextContent(/Choose a course/);
    await user.click(page().getByRole('button', { name: 'Set up Procademy' }));
    expect(welcome()).toBeInTheDocument();
    expect(todayCard()).not.toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Start practicing now' })).toBeDisabled();
    expect(within(page().getByRole('radiogroup', { name: 'Who is learning?' })).getAllByRole('radio')).toHaveLength(15);
  });

  test('every day: two choices, and the first practice starts with the right course saved', async () => {
    await user.click(page().getByRole('radio', { name: '7th grade' }));
    await user.click(page().getByRole('button', { name: /^Serious: 30 questions a day/ }));
    await user.click(page().getByRole('button', { name: 'Start practicing now' }));
    await waitFor(() => expect(location.hash).toBe('#/daily'));
    const p = S.get().profile;
    expect(p.grade).toBe(7);
    expect(p.goal).toBe(30);
    expect(p.enrolled.join()).toBe('math-7');
    expect(p.welcomed).toBeTruthy();
    await waitFor(() => expect(session()).toBeTruthy());
  });

  test('every day: Home then shows today’s plan: practice and the puzzle of the day, the goal ring below, with the last 7 days', async () => {
    await home();
    expect(welcome()).not.toBeInTheDocument();
    const today = page().getByRole('region', { name: 'Today' });
    expect(todayItems()).toHaveLength(3);
    expect(today).toHaveTextContent(/Puzzle of the day/);
    expect(today).toHaveTextContent(/Problem of the day/);
    expect(page().getByRole('button', { name: /^Daily goal:/ })).toBeInTheDocument();
    expect(within(week()).getAllByRole('listitem')).toHaveLength(7);
  });

  test('every day: an adult learner gets an adult course, and the tutor explains for an adult', async () => {
    S.reset();
    await home();
    await user.click(page().getByRole('button', { name: 'Set up Procademy' }));
    await user.click(page().getByRole('radio', { name: 'Adult: algebra' }));
    await user.click(page().getByRole('button', { name: 'Start practicing now' }));
    await waitFor(() => expect(location.hash).toBe('#/daily'));
    const p = S.get().profile;
    expect(p.adult).toBe(true);
    expect(p.grade).toBeNull();
    expect(p.enrolled.join()).toBe('algebra-1');
    // a new chat, with only what contextFor reads
    const chat = { about: 'general', level: 'auto', style: 'steps', messages: [] };
    expect(TUTORPAGE.contextFor(chat as unknown as Parameters<typeof TUTORPAGE.contextFor>[0]).level).toMatch(
      /^An adult learner\b/,
    );
  });

  test('every day: the welcome can be skipped; with no course saved, the plan says to choose one', async () => {
    S.reset();
    await home();
    await user.click(page().getByRole('button', { name: 'Set up Procademy' }));
    await user.click(page().getByRole('button', { name: 'Look around first' }));
    await waitFor(() => expect(welcome()).not.toBeInTheDocument());
    expect(todayCard()).toBeInTheDocument();
    expect(todayCard()).toHaveTextContent(/Choose a course/);
  });

  test('every day: a younger learner’s challenge is a round of addition facts', async () => {
    S.setProfile({ grade: 1, enrolled: ['math-1'] });
    await home();
    expect(todayCard()).toHaveTextContent(/Facts round/);
    expect(within(todayCard()!).getByRole('link', { name: 'Play' })).toHaveAttribute('href', '#/sprint/add');
    expect(SPRINT.DECKS[0]!.id).toBe('add');
  });
});

describe('a finished plan', () => {
  const LEAP = 'procademy.leap.v1';
  let leap0: string | null = null,
    bal0: string | null = null;
  beforeAll(() => {
    leap0 = localStorage.getItem(LEAP);
    bal0 = localStorage.getItem(BALANCE.KEY);
    S.setProfile({ grade: 7, enrolled: ['math-7'], goal: 20 });
    S.get().days[S.today()] = { q: 25, right: 20, pts: 0, daily: 1 };
    localStorage.setItem(LEAP, JSON.stringify({ level: 1, stars: {}, daily: { [S.today()]: 2 } }));
    // the puzzle of the day takes turns: either one counts
    localStorage.setItem(BALANCE.KEY, JSON.stringify({ level: 1, stars: {}, daily: { [S.today()]: 3 } }));
    S.setProfile({ pod: S.today() });
  });
  afterAll(() => {
    if (bal0 == null) localStorage.removeItem(BALANCE.KEY);
    else localStorage.setItem(BALANCE.KEY, bal0);
    if (leap0 == null) localStorage.removeItem(LEAP);
    else localStorage.setItem(LEAP, leap0);
  });

  test('every day: when all three are done (with the goal), Home says so', async () => {
    await home();
    expect(todayCard()).toHaveClass('all-done');
    expect(page().getByRole('region', { name: 'You’ve finished today’s plan' })).toBeInTheDocument();
    expect(todayItems().filter((li) => li.classList.contains('done'))).toHaveLength(3);
  });
});

describe('streak savers: 7 days in a row earns one; a missed day is then kept by it', () => {
  test('every day: practicing 7 days in a row earns a streak saver', () => {
    S.reset();
    for (let k = -8; k <= -1; k++) dayQ(k, 5);
    expect(S.keepStreak().earned).toBe(1);
    expect(S.get().savers.n).toBe(1);
  });

  test('every day: a missed day is kept by a saver, so the streak goes on', () => {
    S.reset();
    for (let k = -9; k <= -2; k++) dayQ(k, 5);
    S.get().savers.n = 1;
    S.get().savers.mark = 7;
    const kept = S.keepStreak();
    expect(kept.used).toHaveLength(1);
    expect(S.streak().days).toBe(8);
    expect(S.get().savers.n).toBe(0);
  });

  test('every day: the week shows the day the saver kept', async () => {
    S.setProfile({ welcomed: true, grade: 7, enrolled: ['math-7'] });
    await home();
    expect(
      within(week())
        .getByRole('button', { name: /kept by a streak saver$/ })
        .closest('li'),
    ).toHaveClass('kept');
    expect(todayCard()).toHaveTextContent(/8-day streak/);
  });

  test('every day: two missed days with one saver end the streak', () => {
    S.reset();
    for (let k = -9; k <= -3; k++) dayQ(k, 5);
    S.get().savers.n = 1;
    expect(S.keepStreak().used).toHaveLength(0);
    expect(S.streak().days).toBe(0);
  });

  test('every day: addition facts are sums up to 20', () => {
    const fact = SPRINT.DECKS.find((d) => d.id === 'add')!.make();
    expect(fact.q).toMatch(/^\d+ \+ \d+$/);
    expect(fact.a).toBeLessThanOrEqual(20);
  });
});
