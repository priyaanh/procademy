// The daily puzzles played through: every Target, Cages grid and cross-number checked by code, then Target's hints
// and a win, Cages from the keyboard and the keypad, the cross-number filled in, the daily three, and Factor grab
// for two.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { hook } from '../tools/labs-hooks.ts';
import { puzzler, puzzlesPutAway } from './puzzler.ts';

const P = PUZZLES,
  S = STORE;
let t0 = '';

beforeAll(() => {
  puzzler();
  t0 = S.today();
});
afterAll(puzzlesPutAway);

test('puzzles: every Target has a way, every Cages grid exactly one answer, every cross-number clue works out to its entry, and a day’s puzzle is the same for everyone', () => {
  const bad: string[] = [];
  for (let st = 1; st <= 5; st++)
    for (let d = 1; d <= 12; d++) {
      const seed = '2026-10-' + String(d).padStart(2, '0');
      const tg = P.makeTarget(seed, st);
      if (
        !P.wayFrom(
          tg.nums.map((n) => P.Q(n)),
          tg.target,
          tg.T,
        ) ||
        tg.nums.includes(tg.target)
      )
        bad.push(`Target ${seed} step ${st}`);
      const cg = P.makeCages(seed, st);
      if (!cg || P.cageSolve(cg.n, cg.cages, 2).count !== 1) bad.push(`Cages ${seed} step ${st}`);
      if (!P.checkCross(P.makeCross(seed, st, P.season(seed)))) bad.push(`Cross-number ${seed} step ${st}`);
    }
  expect(bad).toEqual([]);
  expect(JSON.stringify(P.makeCages('2026-11-01', 3))).toBe(JSON.stringify(P.makeCages('2026-11-01', 3)));
  expect(P.makeThree('2026-11-01', 3)).toHaveLength(3);
});

describe('Target: hints in steps, then solved by combining two numbers at a time', () => {
  interface Target {
    nums: number[];
    target: number;
    step: number;
    paid: number;
    won: boolean;
    stars: number;
  }
  const target = () => hook<Target>('__target');
  const status = () => text(document.getElementById('pz-status'));

  test('target: the first hint is a nudge about the last step, and free', async () => {
    await go('#/puzzles/target');
    await user.click(page().getByRole('button', { name: 'Show a hint' }));
    expect(target().paid).toBe(0);
    expect(status()).toMatch(/last step/);
  });

  test('target: the second tells the last step, for a star', async () => {
    await user.click(page().getByRole('button', { name: 'Show a hint' }));
    expect(target().paid).toBe(1);
    expect(status()).toMatch(/One way finishes with/);
  });

  test('target: reaching the target wins, with its stars kept for the day and how it works', async () => {
    const tgt = target(),
      way = P.wayFrom(
        tgt.nums.map((n) => P.Q(n)),
        tgt.target,
        P.TARGET_STEPS[tgt.step]!,
      )!;
    const OPS: Record<string, string> = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' };
    const numbers = () => within(page().getByRole('group', { name: 'Numbers' }));
    for (const s of way.steps) {
      const [, a, op, b] = s.match(/^(\S+) (\S) (\S+) = /)!;
      const first = numbers().getAllByRole('button', { name: a })[0]!;
      if (first.getAttribute('aria-pressed') !== 'true') await user.click(first);
      await user.click(
        within(page().getByRole('group', { name: 'Operations' })).getByRole('button', { name: OPS[op!] }),
      );
      const second = numbers()
        .getAllByRole('button', { name: b })
        .find((t) => t.getAttribute('aria-pressed') !== 'true')!;
      await user.click(second);
    }
    expect(target().won).toBe(true);
    expect(target().stars).toBe(2);
    expect(P.doneOn(t0).target).toBe(2);
    expect(main().querySelector('.lp-explain')).toBeInTheDocument();
    expect(status()).toMatch(/As one expression/);
  });
});

describe('Cages: a free nudge, then the grid filled from the keyboard and the keypad', () => {
  interface Cages {
    n: number;
    sol: number[];
    vals: number[];
    cur: number;
    paid: number;
    won: boolean;
    stars: number;
  }
  const cages = () => hook<Cages>('__cages');
  /** a cell of the grid by its row and column, as a screen reader names it */
  const cell = (i: number) => {
    const n = cages().n,
      grid = within(page().getByRole('group', { name: /^The grid/ }));
    return grid.getByRole('button', { name: new RegExp(`^Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}:`) });
  };

  test('cages: the first hint points to a cage and what it can hold, for free', async () => {
    await go('#/puzzles/cages');
    await user.click(page().getByRole('button', { name: 'Show a hint' }));
    expect(cages().paid).toBe(0);
    expect(text(document.getElementById('pz-status'))).toMatch(/cage|corner/);
  });

  test('cages: a number key fills the selected cell', async () => {
    const sol = cages().sol;
    await user.click(cell(0));
    await user.keyboard(String(sol[0]));
    expect(cages().vals[0]).toBe(sol[0]);
    expect(cell(0)).toHaveFocus();
  });

  test('cages: the arrow keys move between cells', async () => {
    await user.keyboard('{ArrowRight}');
    expect(cages().cur).toBe(1);
  });

  test('cages: a full, right grid wins, and the explanation shows what each cage could hold', async () => {
    // the board is drawn afresh after each move, so the keypad is found again each time
    const pad = () => within(page().getByRole('group', { name: 'Numbers' }));
    for (const [i, v] of cages().sol.entries()) {
      if (!i) continue;
      await user.click(cell(i));
      await user.click(pad().getByRole('button', { name: String(v) }));
    }
    expect(cages().won).toBe(true);
    expect(cages().stars).toBe(3);
    expect(text(main().querySelector('.lp-explain'))).toMatch(/can only be/);
    expect(P.doneOn(t0).cages).toBe(3);
  });
});

describe('the cross-number', () => {
  interface Cross {
    entries: { cells: number[]; value: number }[];
    digits: (number | null)[];
    won: boolean;
  }
  const cross = () => hook<Cross>('__cross');

  test('cross-number: every entry reads off the grid’s digits, with a clue for each', async () => {
    await go('#/puzzles/cross');
    const cxs = cross();
    expect(cxs.entries.length).toBeGreaterThanOrEqual(4);
    for (const e of cxs.entries) expect(e.cells.map((i) => cxs.digits[i]).join('')).toBe(String(e.value));
    expect(main().querySelectorAll('.cn-clue')).toHaveLength(cxs.entries.length);
  });

  test('cross-number: filling every digit wins, and every clue is worked out', async () => {
    const pad = () => within(page().getByRole('group', { name: 'Digits' }));
    for (const [i, d] of cross().digits.entries()) {
      if (d == null) continue;
      await user.click(main().querySelector<HTMLElement>(`.cn-cell[data-i="${i}"]`)!);
      await user.click(pad().getByRole('button', { name: String(d) }));
    }
    expect(cross().won).toBe(true);
    expect(text(main().querySelector('.lp-explain'))).toMatch(/Across:/);
    expect(P.doneOn(t0).cross).toBe(3);
  });
});

test('daily three: three quick questions, each explained, with the score kept for the day', async () => {
  await go('#/puzzles/three');
  const three = hook<{ items: { kind: string; a: number | string }[]; score: number | null }>('__three');
  for (const [k, it] of three.items.entries()) {
    const box = within(main().querySelector<HTMLElement>(`.th-item[data-k="${k}"]`)!);
    if (it.kind === 'compare') await user.click(box.getAllByRole('button')[Number(it.a)]!);
    else {
      await typeInto(box.getByRole('textbox', { name: 'Your answer' }), String(it.a).replace('-', '−'));
      await user.click(box.getByRole('button', { name: 'Check' }));
    }
  }
  expect(hook<{ score: number }>('__three').score).toBe(3);
  expect(P.load().three[t0]).toBe(3);
  expect(text(document.getElementById('th-sum'))).toMatch(/All three right/);
  expect(main().querySelectorAll('.th-res b')).toHaveLength(3);
});

describe('Factor grab, for two', () => {
  const duel = () => hook<{ score: number[]; turn: number; over: boolean }>('__duel');
  const number = (n: number) => main().querySelector<HTMLButtonElement>(`.fg-n[data-n="${n}"]`)!;

  test('factor grab: a number needs a factor on the board to be taken', async () => {
    await go('#/puzzles/duel');
    await typeInto(page().getByRole('textbox', { name: 'First player' }), 'Ana');
    await typeInto(page().getByRole('textbox', { name: 'Second player' }), 'Ben');
    await user.selectOptions(page().getByRole('combobox', { name: 'Numbers on the board' }), '20');
    await user.click(page().getByRole('button', { name: 'Start the game' }));
    expect(page().getByRole('button', { name: '1, no factor left on the board' })).toBeDisabled();
    expect(page().getByRole('button', { name: '12' })).toBeEnabled();
    expect(number(1)).toBeDisabled();
  });

  test('factor grab: taking 12 scores 12, and the other player gets 1, 2, 3, 4 and 6', async () => {
    await user.click(page().getByRole('button', { name: '12' }));
    expect(duel().score[0]).toBe(12);
    expect(duel().score[1]).toBe(16);
    expect(duel().turn).toBe(1);
    expect(text(document.getElementById('fg-status'))).toMatch(/Ben’s turn/);
  });

  test('factor grab: the game ends when no number has a factor left, and says who won', async () => {
    for (let g = 0; g < 40 && !duel().over; g++) {
      const b = main().querySelector<HTMLElement>('.fg-n:not([disabled])');
      if (!b) break;
      await user.click(b);
    }
    expect(duel().over).toBe(true);
    expect(text(document.getElementById('fg-status'))).toMatch(/wins|tie/);
    expect(P.load().duel!.games).toBe(1);
  });
});
