// Leap, the number-line puzzle: every level has a way through and is the same for everyone; hints that cost stars
// after the first; undo; winning with the stars saved and the next level opened; landing in a hole; the puzzle of
// the day.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';
import { hook } from './hands-on-hooks.ts';

const S = STORE;
type Leap = {
  level: number | string;
  mistakes: number;
  used: number;
  pos: unknown;
  start: unknown;
  solution: number[];
  won: boolean;
  stars: number;
};
const leap = () => hook<Leap>('leap');
const cards = () => within(page().getByRole('group', { name: 'Cards' })).getAllByRole('button');
/** a card by its place in the row (0 is the first, read out as Card 1) */
const card = (i: number) =>
  within(page().getByRole('group', { name: 'Cards' })).getByRole('button', { name: new RegExp(`^Card ${i + 1}:`) });
const hinted = () =>
  within(page().getByRole('group', { name: 'Cards' })).queryAllByRole('button', { name: /, the hint$/ });
const status = () => text(main().querySelector('#lp-status'));
const saved = () => JSON.parse(localStorage.getItem(LEAP.KEY)!);

beforeAll(() => {
  S.reset();
  localStorage.removeItem(LEAP.KEY);
});
afterAll(() => {
  localStorage.removeItem(LEAP.KEY);
  S.reset();
});

test('leap: every level has a way through, is the same for everyone, and writes the moves with the brackets they need', () => {
  for (let l = 1; l <= 30; l++) {
    const pz = LEAP.make(l)!;
    expect(pz, `level ${l}`).toBeTruthy();
    expect(
      LEAP.finish(
        pz,
        pz.start,
        pz.cards.map((_, i) => i),
      ),
      `level ${l}`,
    ).toBeTruthy();
    for (const h of pz.holes) {
      expect(h.join(), `level ${l}`).not.toBe(pz.target.join());
      expect(h.join(), `level ${l}`).not.toBe(pz.start.join());
    }
  }
  const labels = () =>
    LEAP.make(7)!
      .cards.map((c) => LEAP.label(c))
      .join();
  expect(labels()).toBe(labels());
  expect(
    LEAP.expression(
      [3, 1],
      [
        { op: '+', v: [4, 1] },
        { op: '×', v: [2, 1] },
        { op: '−', v: [5, 1] },
      ],
    ),
  ).toBe('(3 + 4) × 2 − 5');
});

describe('playing a level', () => {
  const hint = () => user.click(page().getByRole('button', { name: 'Show a hint' }));

  test('leap: it starts at level 1 with three cards and a frog', async () => {
    await go('#/leap');
    expect(leap().level).toBe(1);
    expect(cards()).toHaveLength(3);
    expect(main().querySelector('.lp-line svg .lp-frog')).toBeInTheDocument();
  });

  test('leap: the first hint is a nudge, not an answer, and free', async () => {
    await hint();
    expect(hinted()).toHaveLength(0);
    expect(leap().mistakes).toBe(0);
    expect(status()).toMatch(/Work backward|Look before you jump/);
  });

  test('leap: the second names the last card (and costs a star)', async () => {
    await hint();
    expect(hinted()).toHaveLength(0);
    expect(leap().mistakes).toBe(1);
    expect(status()).toMatch(/One way through ends with/);
  });

  test('leap: the third lights up the next card (and costs another)', async () => {
    await hint();
    expect(hinted()).toHaveLength(1);
    expect(leap().mistakes).toBe(2);
  });

  test('leap: undo takes a jump back', async () => {
    await user.click(hinted()[0]!);
    await waitFor(() => expect(leap().used).toBe(1));
    await user.click(page().getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(leap().used).toBe(0));
    expect(leap().pos).toEqual(leap().start);
  });

  test('leap: playing the cards in a working order wins, with the stars saved and level 2 opened', async () => {
    for (const i of leap().solution) await user.click(card(i));
    await waitFor(() => expect(leap().won).toBe(true));
    expect(leap().stars).toBe(2);
    expect(main().querySelector('.lp-win')).toBeInTheDocument();
    expect(saved().level).toBe(2);
    expect(saved().stars['1']).toBe(2);
  });

  test('leap: the next level, solved cleanly, gets three stars', async () => {
    await user.click(page().getByRole('button', { name: /^Level 2/ }));
    await waitFor(() => expect(leap().level).toBe(2));
    for (const i of leap().solution) await user.click(card(i));
    await waitFor(() => expect(leap().won).toBe(true));
    expect(leap().level).toBe(2);
    expect(leap().stars).toBe(3);
    expect(location.hash).toBe('#/leap/2');
  });
});

describe('holes and the daily puzzle', () => {
  test('leap: landing in a hole is a splash', async () => {
    // a level with a card that lands in a hole straight from the start
    let lv = 0,
      ci = -1;
    for (let l = 1; l <= 30 && ci < 0; l++) {
      const pz = LEAP.make(l)!;
      pz.cards.forEach((c, i) => {
        if (ci < 0 && pz.holes.some((h) => h.join() === LEAP.apply(pz.start, c).join())) {
          lv = l;
          ci = i;
        }
      });
    }
    expect(ci).toBeGreaterThanOrEqual(0);
    localStorage.setItem(LEAP.KEY, JSON.stringify({ level: 30, stars: {}, daily: {} }));
    await go('#/leap/' + lv);
    await user.click(card(ci));
    expect(leap().mistakes).toBe(1);
    expect(status()).toMatch(/landed in the hole/);
  });

  test('leap: after a splash the frog climbs back out', async () => {
    await waitFor(() => expect(leap().used).toBe(0), { timeout: 3000 });
    expect(leap().pos).toEqual(leap().start);
  });

  test('leap: there is a puzzle of the day', async () => {
    await go('#/leap/daily');
    expect(leap().level).toBe('daily');
    expect(cards()).toHaveLength(5);
    expect(text(main())).toMatch(/Today’s puzzle/);
  });
});
