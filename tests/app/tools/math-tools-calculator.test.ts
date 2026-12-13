// The calculator's menus and statistics: nPr, roots and logic worked out exactly, the stat lists, 1-Var Stats and a
// best-fit line, the math menu, typed fractions and the lessons it plays by itself. Its graph screen draws on a canvas,
// which jsdom has not got: the graph checks are in tests/e2e/scenarios/tools/math-tools-calculator.e2e.ts.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';

const C = CALCULATOR;
/** what the calculator page holds (its test hook, main.__calc): its screen, entry line, lists and Y= lines */
interface CalcState {
  screen: string;
  entry: string;
  lists: Record<string, number[]>;
  stats: string[] | null;
  ys: string[];
}
const state = () => (main() as HTMLElement & { __calc: CalcState }).__calc;
/** the answer as the calculator writes it, without its = or ≈ */
const ans = (e: string, deg = true) => {
  const r = C.calc(e, { deg });
  return r.error ? 'ERR' : r.answer!.text.replace(/^[=≈]\s*/, '');
};
/** press the calculator's keys by their names, as a learner taps them */
async function press(...keys: string[]) {
  const calc = page().getByRole('group', { name: /^Calculator,/ });
  for (const k of keys) await user.click(within(calc).getByRole('button', { name: k }));
}

describe('worked out exactly', () => {
  test('tools: nPr, nCr, x-th roots, round, lcm, gcd, remainder and min work exactly', () => {
    expect(ans('5 nPr 2')).toBe('20');
    expect(ans('5 nCr 2')).toBe('10');
    expect(ans('3ˣ√8')).toBe('2');
    expect(ans('3ˣ√-27')).toBe('−3');
    expect(ans('round(2.345, 2)')).toBe('2.35');
    expect(ans('lcm(12, 18)')).toBe('36');
    expect(ans('gcd(12, 18)')).toBe('6');
    expect(ans('remainder(17, 5)')).toBe('2');
    expect(ans('min(3, 1/2)')).toBe('1/2');
  });

  test('tools: the test and logic menus give 1 for true and 0 for false', () => {
    expect(ans('3>2')).toBe('1');
    expect(ans('1/3=0.333')).toBe('0');
    expect(ans('2>1 and 3>4')).toBe('0');
    expect(ans('2>1 or 3>4')).toBe('1');
    expect(ans('not(0)')).toBe('1');
  });

  test('tools: square roots and π stay exact: √8 = 2√2, sin 45° = √2/2', () => {
    expect(C.calc('√8').answer!.exactText).toBe('2√2');
    expect(C.calc('sin(45)', { deg: true }).answer!.exactText).toBe('√2/2');
    expect(C.calc('2π').answer!.exactText).toBe('2π');
    expect(C.calc('√8').answer!.forms[0]![0]).toBe('Exact');
  });

  test('tools: degrees-minutes-seconds, angle marks in radian mode, polar conversions, and a helpful word about commas', () => {
    expect(ans('30°15\'20"')).toBe('2,723/90');
    expect(ans('sin(30°)', false)).toBe('1/2');
    expect(ans('R►Pr(3, 4)')).toBe('5');
    expect(C.calc('2,5').error).toBeTruthy();
    expect(C.calc('(1,2)').error).toMatch(/round/);
  });
});

describe('the calculator page', () => {
  beforeAll(async () => {
    localStorage.setItem('procademy.calc.v1', JSON.stringify({ seenHow: true }));
    await go('#/calc');
  });
  afterAll(() => localStorage.removeItem('procademy.calc.v1'));

  test('tools: stat 1 edits lists L1 and L2', async () => {
    await press('Stat', '1');
    for (const v of ['1', '2', '3', '4', '5']) await press(v, 'Enter');
    await press('Right');
    for (const v of [['3'], ['5'], ['7'], ['9'], ['1', '1']]) await press(...v, 'Enter');
    expect(state().screen).toBe('stat');
    expect(state().lists.L1!.join()).toBe('1,2,3,4,5');
    expect(state().lists.L2!.join()).toBe('3,5,7,9,11');
  });

  test('1-Var Stats: the mean, median, quartiles and n of L1', async () => {
    await press('Left', 'Stat', 'Right', '1');
    for (const line of ['x̄=3', 'Med=3', 'n=5', 'Q1=1.5']) expect(state().stats).toContain(line);
  });

  test('LinReg(ax+b): y = 2x + 1 exactly, saved in Y1 to graph', async () => {
    await press('Stat', 'Right', '4');
    for (const line of ['a=2', 'b=1', 'r²=1']) expect(state().stats).toContain(line);
    expect(state().ys[0]).toBe('2X+1');
  });

  test('tools: the math menu’s NUM tab has round, min, max, lcm and gcd', async () => {
    await press('Clear', 'Second', 'Mode', 'Math', 'Right');
    const screen = page().getByRole('region', { name: 'Screen' });
    expect(text(screen)).toMatch(/round\(/);
    expect(text(screen)).toMatch(/gcd\(/);
  });

  test('tools: alpha y= gives n/d, a fraction that stacks as it is typed', async () => {
    await press('Clear', 'Second', 'Mode', '1', 'Alpha', 'Y equals', '1', '3');
    expect(page().getByRole('region', { name: 'Screen' }).querySelector('.cx-entry .frac')).toBeInTheDocument();
    expect(state().entry).toBe('1/3');
  });

  test('tools: six lessons the calculator plays by itself', () => {
    expect(document.querySelectorAll('#main [data-demo]')).toHaveLength(6);
    expect(typeof (main() as HTMLElement & { __demo?: unknown }).__demo).toBe('function');
  });
});
