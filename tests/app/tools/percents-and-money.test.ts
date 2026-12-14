// Percents and money: the part, the percent and the whole, markups, sales with tax, a bill split three ways, percent
// change (and why going back is a different percent), simple and compound interest, the in-your-head way; the page
// (a sale on a percent ruler, typing a tax, the interest chart read from the keyboard); and where it is offered.
import { waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user, hook } from '../helpers/index.ts';
import { offers } from '../helpers/tools.ts';

const S = STORE;
type Hook = Record<string, number | undefined>;
/** worked out (the tests ask only for ones that work) */
const solved = (k: string, v: number[]) =>
  PERCENT.solve(k, v) as Exclude<ReturnType<typeof PERCENT.solve>, { error: string }>;
/** why it can't be worked out */
const errorOf = (k: string, v: number[]) => (PERCENT.solve(k, v) as { error?: string }).error;
const pv = (k: string, v: number[]) => solved(k, v).hook as Hook;

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('working it out', () => {
  test('percent: the part, the percent, the whole, and a markup', () => {
    expect(pv('of', [15, 80]).answer).toBe(12);
    expect(pv('what', [12, 80]).answer).toBe(15);
    expect(pv('whole', [12, 15]).answer).toBe(80);
    expect(pv('markup', [40, 35]).price).toBe(54);
  });

  test('percent: a sale with tax, and a bill with a tip, tax and a three-way split', () => {
    expect(pv('sale', [60, 25, 8]).sale).toBe(45);
    expect(Math.abs(pv('sale', [60, 25, 8]).total! - 48.6)).toBeLessThan(1e-9);
    const bill = solved('bill', [48.5, 18, 8, 3]).res!;
    expect(bill[2]![1]).toBe('$20.37');
    expect(bill[1]![1]).toBe('$61.11');
  });

  test('percent: percent change, and why going back is a different percent', () => {
    expect(pv('change', [50, 65]).percent).toBe(30);
    expect(Math.abs(pv('change', [65, 50]).percent! + 23.0769)).toBeLessThan(1e-3);
    expect(solved('change', [50, 65]).notes![1]).toMatch(/23\.08%/);
  });

  test('percent: simple and compound interest, and clear messages', () => {
    expect(pv('interest', [1000, 5, 10]).interest).toBe(500);
    expect(PERCENT.cash(pv('interest', [1000, 5, 10]).compound!)).toBe('$1,628.89');
    expect(errorOf('whole', [12, 0])).toMatch(/more than 0/);
    expect(errorOf('bill', [10, 10, 0, 1.5])).toMatch(/whole number/);
  });

  test('percent: the in-your-head way builds a percent from 10% and 1%', () => {
    expect(solved('of', [18, 48.5]).work![2]![1].join(' ')).toContain('18% = 10% + 8 × 1%');
  });
});

describe('the page', () => {
  type Percent = { mode: string; sale?: number; total?: number };
  const percent = () => hook<Percent>('percent');

  test('percent page: a link opens a sale, drawn on a percent ruler', async () => {
    await go('#/percent/sale/80_20_0');
    expect(percent().sale).toBe(64);
    expect(main().querySelector('.pc-ruler')).toBeInTheDocument();
    expect(text(main())).toMatch(/\$64\.00/);
  });

  test('percent page: typing a tax (with a % sign) adds it, and the link follows', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Sales tax' }), '10%');
    await waitFor(() => expect(Math.abs(percent().total! - 70.4)).toBeLessThan(1e-9));
    expect(location.hash).toBe('#/percent/sale/80_20_10');
    expect(S.get().flags.money).toBeTruthy();
  });

  test('percent page: the interest chart reads out each year from the keyboard, and has a table', async () => {
    await user.click(page().getByRole('button', { name: 'Interest' }));
    const chart = page().getByRole('img', { name: /^Simple interest grows in a straight line/ });
    chart.focus();
    await user.keyboard('{ArrowLeft}');
    const tip = main().querySelector<HTMLElement>('.pc-tip')!;
    expect(percent().mode).toBe('interest');
    expect(tip).not.toHaveAttribute('hidden');
    expect(text(tip)).toMatch(/After 9 years/);
    expect(text(tip)).toMatch(/\$1,551\.33/);
    expect(main().querySelectorAll('.pc-table tbody tr')).toHaveLength(11);
  });
});

test('tools: percent change and simple interest offer the percent tool; adding negatives offers Leap', async () => {
  await go('#/skill/math7.percent-change');
  expect(offers('#/percent/change')).toBe(true);
  await go('#/cpm/cc2/7.1.8');
  expect(offers('#/percent/interest')).toBe(true);
  await go('#/skill/math7.add-negatives');
  expect(offers('#/leap')).toBe(true);
});
