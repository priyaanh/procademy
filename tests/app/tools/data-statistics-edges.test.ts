// Data and statistics at its edges: two columns pasted into either box, a blank or a word that leaves out only its own
// pair, decimals that are all the same, the line's numbers written so the working adds up (years as x), r and R² that
// only show 1 for a perfect fit, no "−0" or rounding dust, axis labels and tooltips as typed, the default prediction
// inside the data, numbers with thousands separators, histograms that never drop values, a number too long to hold,
// small values without e-notation, the stem-and-leaf key, and the worked steps' wording.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, hook, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

type Fitted = { n: number; slope: number; intercept: number; r: number | null; r2: number | null } | null;
type Data = { sets: { n: number; mean: number }[]; fit?: Fitted };
const data = () => hook<Data>('data');
const box = (name: string) => page().getByRole('textbox', { name });
const predictBox = () => page().getByRole('spinbutton', { name: /^Predict/ });
const said = () => text(main().querySelector('#dt-py'));
const pane = (name: string) => main().querySelector<HTMLElement>(`[data-ppane="${name}"], [data-pane="${name}"]`)!;
const labels = (el: Element) => [...el.querySelectorAll('text.ch-tick')].map((t) => t.textContent);
/** the labels along the x-axis only (those on the y-axis are anchored at their end) */
const xLabels = (el: Element) =>
  [...el.querySelectorAll('text.ch-tick[text-anchor="middle"]')].map((t) => t.textContent);
/** the page draws 200 ms after the last key */
const drawn = () => tick(260);
async function pairsOf(x: string, y: string) {
  // no x asked for yet, so Predict starts from the page's own choice
  const asked = page().queryByRole('spinbutton', { name: /^Predict/ });
  if (asked) await typeInto(asked, '');
  await typeInto(box('The x values'), x);
  await typeInto(box('The y values'), y);
  await drawn();
}
async function oneSet(v: string) {
  await typeInto(box('The first set of numbers'), v);
  await drawn();
}
/** the summary table's cell for one row (Mean, Mode…) */
const summary = (row: string) =>
  text(
    [...main().querySelectorAll('.dt-sum tbody tr')].find((r) => r.firstElementChild?.textContent === row)!
      .lastElementChild,
  );

beforeAll(() => STORE.reset());

describe('pairs: pasting two columns', () => {
  beforeAll(async () => {
    await go('#/data');
  });

  test('data: pairs: two columns pasted after choosing Pairs (the y box has the cursor) fill both boxes', async () => {
    await user.click(page().getByRole('radio', { name: 'Pairs (x, y)' }));
    expect(box('The y values')).toHaveFocus();
    await user.paste('Hours\tScore\n1\t50\n2\t60\n3\t75\n4\t80\n');
    expect(box('The x values')).toHaveValue('1 2 3 4');
    expect(box('The y values')).toHaveValue('50 60 75 80');
    expect(page().getByRole('textbox', { name: 'Name of x' })).toHaveValue('Hours');
    expect(page().getByRole('textbox', { name: 'Name of y' })).toHaveValue('Score');
    expect(text(main())).toMatch(/ŷ = 10\.5x \+ 40/);
  });

  test('data: pairs: a pasted row with a blank cell is left out whole, so the other rows stay matched', async () => {
    await user.click(box('The x values'));
    await user.paste('Hours\tScore\n1\t50\n2\t\n3\t70\n4\t80\n');
    expect(box('The x values')).toHaveValue('1 3 4');
    expect(box('The y values')).toHaveValue('50 70 80');
    expect(text(main())).toMatch(/ŷ = 10x \+ 40/); // not 15x + 36.67, from (2, 70) and (3, 80)
    expect(text(document.body)).toMatch(/One row was left out, without a number in both columns\./);
    expect(DATA.columns('Hours\tScore\n1\t50\n2\tNA\n3\t70\n4\t80\n5\t90', true)).toEqual([
      { name: 'Hours', text: '1 3 4 5', left: 1 },
      { name: 'Score', text: '50 70 80 90', left: 1 },
    ]);
  });
});

describe('pairs', () => {
  beforeAll(async () => {
    await go('#/data');
    if (page().getByRole('radio', { name: 'Pairs (x, y)' }).getAttribute('aria-checked') !== 'true')
      await user.click(page().getByRole('radio', { name: 'Pairs (x, y)' }));
    await typeInto(page().getByRole('textbox', { name: 'Name of x' }), 'x');
    await typeInto(page().getByRole('textbox', { name: 'Name of y' }), 'y');
  });

  test('data: pairs: a word in the y values leaves out its own pair, not the last x', async () => {
    await pairsOf('1 2 3 4 5', '10 NA 30 40 50');
    expect(text(main())).toMatch(/“NA” isn’t a number, so its pair was left out\./);
    expect(text(main())).not.toMatch(/paired in order/);
    expect(data().fit!.n).toBe(4);
    expect(text(main())).toMatch(/ŷ = 10x \+ 0/); // (1, 10), (3, 30), (4, 40), (5, 50): not 13x, from (2, 30)…
  });

  test('data: pairs: every x the same, as decimals, gives no line and says why', async () => {
    await pairsOf('0.1 0.1 0.1', '61.5 47.8 81.8');
    expect(data().fit).toBeNull();
    expect(text(main())).toMatch(/Every x value is the same, so no line can go through the points/);
  });

  test('data: pairs: every y the same, as decimals, gives a flat line and no correlation', async () => {
    await pairsOf('1 2 4', '0.1 0.1 0.1');
    expect(data().fit!.r).toBeNull();
    expect(text(main())).toMatch(/Every y value is the same, so the line is flat and there is no correlation/);
    expect(text(main())).not.toMatch(/r = 0:/);
  });

  test('data: pairs: with years as x, the equation and a prediction worked from it as written come out as shown', async () => {
    await pairsOf('2001 2002 2003 2004 2005 2006', '10 12 15 15 18 21');
    // slope 36.5 ÷ 17.5 = 2.0857142…: written as 2.09, the line would put 2004 at 24.80, not 16.21
    expect(text(main())).toMatch(/ŷ = 2\.085714x − 4163\.56/);
    await typeInto(predictBox(), '2004');
    expect(said()).toBe('ŷ = 2.085714(2004) − 4163.56 ≈ 16.21.');
    const [m, x, b, y] = said()
      .match(/\d+(\.\d+)?/g)!
      .map(Number) as [number, number, number, number];
    expect(Math.round((m * x - b) * 100) / 100).toBe(y);
  });

  test('data: pairs: years read 2001, not 2,001, in the table, on the axis, in tooltips and in Predict', async () => {
    await pairsOf('2001 2002 2003 2004 2005 2006', '10 12 15 15 18 21');
    const row = main().querySelector('.dt-res tbody tr')!;
    expect([...row.children].map((c) => c.textContent)).toEqual(['2001', '10', '9.95', '0.05']);
    expect(labels(pane('scatter'))).toContain('2001');
    expect(pane('scatter').querySelector('circle title')!.textContent).toBe('(2001, 10)');
    expect(said()).toMatch(/\(2004\)/);
  });

  test('data: pairs: r and R² show 1 only for a perfect fit', async () => {
    await pairsOf('1 2 3 4 5', '2.0 4.1 5.9 8.0 10.1');
    // r = 20.1 ÷ √(10 × 40.428) ≈ 0.99967, R² ≈ 0.99934
    expect(text(main())).toMatch(/r = 0\.9997: a strong positive association/);
    expect(text(main())).toMatch(/R² = 0\.999: the line accounts for more than 99% of the variation/);
  });

  test('data: pairs: points exactly on a line with decimals: no “−0” in the equation or Predict', async () => {
    await pairsOf('1 2 3 4 5', '0.1 0.2 0.3 0.4 0.5');
    expect(text(main())).toMatch(/ŷ = 0\.1x \+ 0 /);
    expect(said()).toBe('ŷ = 0.1(3) + 0 ≈ 0.3.');
    expect(text(main())).not.toMatch(/−\s?0(?![\d.])/);
  });

  test('data: pairs: points exactly on a line with decimals: every residual in the table is 0.00', async () => {
    await pairsOf('1 2 3 4 5', '0.1 0.2 0.3 0.4 0.5');
    const residuals = [...main().querySelectorAll('.dt-res tbody tr')].map((r) => r.lastElementChild!.textContent);
    expect(residuals).toEqual(['0.00', '0.00', '0.00', '0.00', '0.00']);
  });

  test('data: pairs: the residual plot of a perfect fit with decimals has a readable axis, not “−0 −0 −0”', async () => {
    await pairsOf('0.1 0.2 0.3 0.4', '0.3 0.6 0.9 1.2');
    const ticks = labels(pane('resid'));
    expect(ticks).not.toContain('−0');
    expect(ticks.slice(0, 5)).toEqual(['−1', '−0.5', '0', '0.5', '1']);
  });

  test('data: pairs: small decimals keep their digits on the axes and in the tooltips', async () => {
    await pairsOf('0.0011 0.0013 0.0015 0.0017 0.0019', '0.0021 0.0025 0.0031 0.0033 0.0039');
    const ticks = xLabels(pane('scatter'));
    expect(ticks).toContain('0.0012');
    expect(new Set(ticks).size).toBe(ticks.length);
    expect(pane('scatter').querySelector('circle title')!.textContent).toBe('(0.0011, 0.0021)');
  });

  test('data: pairs: r = 0.17 is a weak association, as Integrated 1’s correlation questions call it', async () => {
    await pairsOf('1 2 3 4 5 6 7 8 9 10', '7 3 3 4 7 8 6 7 2 7');
    expect(text(main())).toMatch(/r = 0\.17: a weak positive association/);
  });

  test('data: pairs: Predict starts inside the data, and shows the x as it was typed', async () => {
    await pairsOf('0.002 0.004 0.006', '1 2 3');
    expect(predictBox()).toHaveValue(0.004);
    expect(said()).toBe('ŷ = 500(0.004) + 0 ≈ 2.');
    await pairsOf('1 2 3 4 5 6 7 8', '3 5 4 6 8 7 9 10');
    await typeInto(predictBox(), '8.004');
    expect(said()).toMatch(/\(8\.004\)/);
    expect(said()).toMatch(/8\.004 is outside the data \(from 1 to 8\)/);
  });

  test('data: pairs: a long equation can break before its + or −, rather than widen a phone’s page', async () => {
    await pairsOf('1 2 3', '37400068 29200000 26300000');
    const eq = main().querySelector('.dt-eq')!;
    expect(eq.getAttribute('style')).not.toMatch(/white-space:\s*nowrap/);
    const parts = [...eq.querySelectorAll('span')];
    expect(parts.map((s) => s.textContent)).toEqual(['ŷ = −5,550,034x', '+ 42,066,757.33']);
    parts.forEach((s) => expect(s.getAttribute('style')).toMatch(/white-space:\s*nowrap/));
  });

  test('data: pairs: a number too long to hold is left out, with no NaN', async () => {
    await pairsOf('1 2 3', `4 5 ${'9'.repeat(320)}`);
    expect(text(main())).toMatch(/isn’t a number, so its pair was left out/);
    expect(text(main())).not.toMatch(/NaN|Infinity/);
    expect(data().fit!.n).toBe(2);
  });
});

describe('one set', () => {
  beforeAll(async () => {
    await go('#/data');
    await user.click(page().getByRole('radio', { name: 'One set' }));
  });

  test('data: numbers with thousands separators are read whole; a decimal comma is pointed out', async () => {
    await oneSet('1,200 1,500 2,000');
    expect(data().sets[0]!.n).toBe(3);
    expect(data().sets[0]!.mean).toBeCloseTo(4700 / 3, 9);
    await oneSet('10,000, 20,000, 30,000');
    expect(data().sets[0]!.n).toBe(3);
    await oneSet('3,5 4,2 5,1');
    expect(text(main())).toMatch(/“3,5”, “4,2”, “5,1” were each read as two numbers.*use a point, as in 3\.5/);
    await oneSet('1,2,3'); // no spaces: commas between numbers, as always
    expect(data().sets[0]!.n).toBe(3);
  });

  test('data: bars too narrow to draw are widened, so the histogram still counts every value', async () => {
    await oneSet('0 10 20 100 250 500 750 1000');
    await user.click(page().getByRole('tab', { name: 'Histogram' }));
    await typeInto(within(pane('hist')).getByRole('spinbutton', { name: 'Bar width' }), '5');
    await user.tab();
    const plot = page().getByRole('img', { name: /^Histogram of/ });
    const counted = plot
      .getAttribute('aria-label')!
      .split('; ')
      .reduce((a, s) => a + Number(s.split(': ').pop()), 0);
    expect(counted).toBe(8);
    expect(text(pane('hist'))).toMatch(/Bars 5 wide would be too many to draw, so each bar is 20 wide\./);
    await user.click(page().getByRole('tab', { name: 'Dot plot' }));
  });

  test('data: a number too long to hold is left out, and the page carries on', async () => {
    expect(DATA.widths(Number.POSITIVE_INFINITY)).toEqual([]);
    await oneSet(`5 6 ${'9'.repeat(320)}`);
    await waitFor(() => expect(data().sets[0]!.n).toBe(2));
    expect(text(main())).toMatch(/“9{20}…” isn’t a number, so it was left out\./);
  });

  test('data: a small mean keeps its digits (≈ −0.0033, not ≈ −0), and tiny numbers have no e-notation', async () => {
    await oneSet('0.01 -0.02 0');
    expect(summary('Mean')).toBe('≈ −0.0033');
    expect(text(main())).not.toMatch(/−0(?![\d.])/);
    await oneSet('0.00000015 0.00000025');
    expect(summary('Mean')).toBe('0.0000002');
    expect(summary('Minimum')).toBe('0.00000015');
    expect(text(main())).not.toMatch(/\de[−-]?\d/);
  });

  test('data: small decimals keep their digits on the dot plot’s axis', async () => {
    await oneSet('0.0012 0.0015 0.0018 0.0021');
    const ticks = labels(page().getByRole('img', { name: /^Dot plot/ }));
    expect(ticks).toContain('0.0012');
    expect(new Set(ticks).size).toBe(ticks.length);
  });

  test('data: the stem-and-leaf key for one-digit numbers says 3, not 03', async () => {
    await oneSet('1 2 3 4 5');
    expect(text(pane('stem'))).toMatch(/Key: 0 \| 3 means 3\./);
  });

  test('data: the worked steps: one mode is “3 times”, a rounded answer is “≈” (not “= ≈”), a negative in brackets', async () => {
    await oneSet('20 35 15 40 25 30 45 10 30 60 25 30');
    const how = text(main().querySelector('.dt-how'));
    expect(how).toMatch(/Mode: 30 \(3 times\)\./);
    expect(how).toMatch(/365 ÷ 12 ≈ 30\.42/);
    expect(how).not.toMatch(/= ≈/);
    await oneSet('0.01 -0.02 0');
    expect(text(main().querySelector('.dt-how'))).toMatch(/Range = largest − smallest = 0\.01 − \(−0\.02\) = 0\.03/);
  });
});
