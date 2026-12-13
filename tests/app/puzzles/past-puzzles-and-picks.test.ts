// Past puzzles and a past day's puzzle; the difficulty, one choice for every daily puzzle; and the grade picking the
// puzzles, on Home and in Tools.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';
import { hook } from '../tools/labs-hooks.ts';
import { puzzler, puzzlesPutAway } from './puzzler.ts';

const P = PUZZLES,
  S = STORE;
let t0 = '';

beforeAll(() => {
  puzzler();
  t0 = S.today();
  // today's Target (two stars), Cages and cross-number (three) and the daily three (all right) are done
  P.solved('target', t0, 2);
  P.solved('cages', t0, 3);
  P.solved('cross', t0, 3);
  const saved = P.load();
  saved.three[t0] = 3;
  localStorage.setItem(P.KEY, JSON.stringify(saved));
});
afterAll(puzzlesPutAway);

describe('past puzzles, and a past day’s puzzle', () => {
  const days = () => main().querySelectorAll<HTMLElement>('.pz-day');

  test('past puzzles: two weeks of days, every kind of puzzle on each, and today’s solved ones marked', async () => {
    await go('#/puzzles/archive');
    expect(days()).toHaveLength(14);
    const today = main().querySelector<HTMLElement>('.pz-day.today')!;
    expect(today).toBeInTheDocument();
    expect(within(today).getAllByLabelText(/^(solved|done), /)).toHaveLength(4);
    expect(main().querySelector(`a[href="#/leap/day/${S.dayShift(t0, -1)}"]`)).toHaveTextContent('Leap');
    expect(main().querySelector(`a[href="#/puzzles/cages/${S.dayShift(t0, -3)}"]`)).toHaveTextContent('Cages');
  });

  test('past puzzles: two more weeks on request', async () => {
    await user.click(page().getByRole('button', { name: 'Show two more weeks' }));
    expect(days()).toHaveLength(28);
  });

  test('past puzzles: an old Leap puzzle of the day opens by its date', async () => {
    await go('#/leap/day/' + S.dayShift(t0, -2));
    expect(hook<{ date: string }>('__leap').date).toBe(S.dayShift(t0, -2));
    expect(text(document.getElementById('lp-title'))).toMatch(/Puzzle for/);
  });
});

describe('the difficulty: one choice for every daily puzzle', () => {
  test('difficulty: Harder makes a bigger grid, and is remembered', async () => {
    await go('#/puzzles/cages');
    const n0 = hook<{ n: number }>('__cages').n;
    const difficulty = () => within(page().getByRole('group', { name: 'Difficulty' }));
    await user.click(difficulty().getByRole('button', { name: 'Harder' }));
    expect(P.diff()).toBe('harder');
    expect(hook<{ n: number }>('__cages').n).toBe(n0 + 1);
    expect(difficulty().getByRole('button', { name: 'Harder' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('difficulty: the daily Leap and Balance follow it too', () => {
    S.setProfile({ grade: 4 });
    expect(LEAP.dailyLevel()).toBe(9);
    expect(LEAP.dailyLevel('easier')).toBe(1);
    expect(BALANCE.dailyLevel()).toBe(12);
    expect(LEAP.dailySeed('2026-11-01', 'harder')).not.toBe(LEAP.dailySeed('2026-11-01', 'normal'));
    P.setDiff('normal');
  });
});

describe('the grade picks the puzzles: on Home and in Tools', () => {
  /** the Tools page's Practice and play group, its tools in order */
  const playOrder = () => {
    const h = page().getByRole('heading', { name: /Practice and play/ });
    return [...h.parentElement!.nextElementSibling!.querySelectorAll('a.tool')].map((a) => a.getAttribute('href'));
  };

  test('grade: a young learner’s puzzles start gently, without the cross-number', () => {
    S.setProfile({ grade: 1 });
    expect(P.forGrade()[0]).toBe('target');
    expect(P.forGrade()).not.toContain('cross');
  });

  test('tools: for a young learner, Practice and play leads with the facts sprint', async () => {
    await go('#/tools');
    expect(playOrder()[1]).toBe('#/sprint');
    expect(playOrder()).toContain('#/puzzles');
  });

  test('grade: high school starts with the grids', () => {
    S.setProfile({ grade: 10 });
    expect(P.forGrade()[0]).toBe('cages');
  });

  test('tools: the Puzzles card names the one picked for the grade today', async () => {
    S.setProfile({ grade: 7 });
    await go('#/tools');
    expect(playOrder().slice(0, 4).join()).toBe('#/unlimited,#/puzzles,#/leap,#/balance');
    const card = main().querySelector('a.tool[href="#/puzzles"]')!.closest('.tool-card');
    expect(text(card)).toMatch(/For 7th grade today/);
  });

  test('home: the puzzle of the day suits the grade, and any daily puzzle solved today counts', async () => {
    await go('#/');
    const pick = P.todayPick();
    const item = [...main().querySelectorAll<HTMLElement>('.today-list li')].find((li) =>
      /Puzzle of the day/.test(text(li)),
    )!;
    expect(item).toBeTruthy();
    expect(item).toHaveClass('done');
    expect(text(item)).toContain(`Today’s ${pick.name} puzzle`);
    expect(item.querySelector(`a[href="${pick.href}"]`)).toBeInTheDocument();
    expect(P.forGrade()).toContain(pick.kind);
  });
});
