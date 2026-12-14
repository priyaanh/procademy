// Balance, a seesaw puzzle: every level can be solved and is the same for everyone; a weight card goes on a peg,
// a finish that isn't level says which side is heavier, and a level beam wins stars and opens the next level.
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

type Board = { cards: number[]; solution: { p: number; w: number }[]; won: boolean };
/** what the puzzle on screen holds (the page keeps it on its element) */
const board = () => (main() as HTMLElement & { __balance?: Board }).__balance!;
const status = () => main().querySelector('#bl-status');
/** the weight cards still to place */
const card = () => within(page().getByRole('group', { name: 'Weight cards' })).getByRole('button');
const pegs = () => page().queryAllByRole('button', { name: /^Peg \d+ on the (left|right)/ });
const peg = (p: number) =>
  page().getByRole('button', { name: new RegExp(`^Peg ${Math.abs(p)} on the ${p < 0 ? 'left' : 'right'}:`) });

beforeAll(() => localStorage.removeItem(BALANCE.KEY));

test('balance: every level has a solution, starts off balance, and is the same for everyone', () => {
  for (const n of [1, 5, 12, 25, 40]) {
    const pz = BALANCE.make(n),
      used = new Set<number>(),
      at = new Map<number, number>();
    for (const x of pz.solution) {
      const i = pz.cards.findIndex((w, k) => w === x.w && !used.has(k));
      used.add(i);
      at.set(x.p, i);
    }
    expect(BALANCE.sums(pz, at).net, `level ${n} solved`).toBe(0);
    expect(BALANCE.sums(pz, new Map()).net, `level ${n} at the start`).not.toBe(0);
    for (const x of pz.solution)
      expect(
        pz.fixed.some((f) => f.p === x.p),
        `level ${n}: a free peg`,
      ).toBe(false);
  }
  expect(JSON.stringify(BALANCE.make(7))).toBe(JSON.stringify(BALANCE.make(7)));
});

test('balance: pegs wait until a weight card is chosen', async () => {
  await go('#/balance/1');
  expect(board().cards).toHaveLength(1);
  expect(card()).toBeInTheDocument();
  const empty = pegs().filter((b) => b.dataset.peg);
  expect(empty.length).toBeGreaterThan(0);
  for (const b of empty) expect(b).toBeDisabled();
});

test('balance: all cards placed but not level says which side is heavier, and by how much', async () => {
  const right = board().solution[0]!.p;
  await user.click(card());
  // an empty peg on the other side from the answer
  const wrong = pegs().find((b) => {
    const p = Number(b.dataset.peg);
    return b.dataset.peg && !(b as HTMLButtonElement).disabled && p !== right && p * right < 0;
  })!;
  await user.click(wrong);
  expect(status()).toHaveTextContent(/heavier by/);
  expect(board().won).toBe(false);
});

test('balance: a level beam wins, with stars, and opens the next level', async () => {
  const right = board().solution[0]!.p;
  await user.click(page().getByRole('button', { name: /Select to take it off/ }));
  await user.click(card());
  await user.click(peg(right));
  expect(board().won).toBe(true);
  expect(status()).toHaveTextContent(/Balanced/);
  expect(status()).toHaveTextContent(/2 of 3 stars/);
  expect(JSON.parse(localStorage.getItem(BALANCE.KEY)!).level).toBe(2);
});

test('balance: it is listed with the tools', async () => {
  await go('#/tools');
  expect(
    page()
      .getAllByRole('link')
      .some((a) => a.getAttribute('href') === '#/balance'),
  ).toBe(true);
});
