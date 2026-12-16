// Data and statistics at its edges: two columns pasted into either box, a blank or a word that leaves out only its own
// pair, decimals that are all the same, a weak correlation as Integrated 1's correlation questions call it, numbers
// with thousands separators, histograms that never drop values, and a number too long to hold.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, hook, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

type Fitted = { n: number; slope: number; intercept: number; r: number | null; r2: number | null } | null;
type Data = { sets: { n: number; mean: number }[]; fit?: Fitted };
const data = () => hook<Data>('data');
const box = (name: string) => page().getByRole('textbox', { name });
const pane = (name: string) => main().querySelector<HTMLElement>(`[data-ppane="${name}"], [data-pane="${name}"]`)!;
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

  test('data: pairs: r = 0.17 is a weak association, as Integrated 1’s correlation questions call it', async () => {
    await pairsOf('1 2 3 4 5 6 7 8 9 10', '7 3 3 4 7 8 6 7 2 7');
    expect(text(main())).toMatch(/r = 0\.17: a weak positive association/);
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
});
