// Data and statistics: quartiles as the lessons find them, the example's summary and dot plot, the box plot,
// stem-and-leaf and histogram tabs, two sets compared (with a link that keeps them), outliers, and words that aren't
// numbers.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, typeInto, user, hook } from '../helpers/index.ts';

const S = STORE;
type Summary = ReturnType<typeof DATA.stats> & { n: number; name: string; outliers: number[] };
type Data = { sets: Summary[]; binWidth: number; bins: number };
const data = () => hook<Data>('data');
const pane = (name: string) => main().querySelector<HTMLElement>(`[data-pane="${name}"]`)!;
const example = () => page().getByRole('combobox', { name: 'Example' });
const byIdIn = (id: string) => main().querySelector<HTMLElement>(`#${id}`)!;

beforeAll(() => S.reset());
afterAll(() => S.reset());

test('data: quartiles leave the middle value out, as the lessons do; two modes', () => {
  const st7 = DATA.stats([4, 9, 7, 12, 5, 8, 15]);
  expect(st7.median).toBe(8);
  expect(st7.q1).toBe(5);
  expect(st7.q3).toBe(12);
  expect(st7.iqr).toBe(7);
  expect(DATA.stats([1, 2, 3, 4, 5, 6]).q1).toBe(2);
  expect(DATA.stats([1, 2, 2, 3, 3]).modes.join()).toBe('2,3');
});

describe('one set', () => {
  test('data: the example’s summary, and a dot for every value', async () => {
    await go('#/data');
    const dd = data().sets[0]!;
    expect(dd.n).toBe(12);
    expect(dd.median).toBe(30);
    expect(dd.q1).toBe(22.5);
    expect(dd.q3).toBe(37.5);
    expect(dd.modes.join()).toBe('30');
    expect(dd.outliers).toHaveLength(0);
    expect(
      page()
        .getByRole('img', { name: /^Dot plot/ })
        .querySelectorAll('circle'),
    ).toHaveLength(12);
  });

  test('data: summing up 10 or more numbers earns Data detective', () => {
    expect(S.get().badges.data).toBeTruthy();
  });

  test('data: the box plot tab', async () => {
    await user.click(page().getByRole('tab', { name: 'Box plot' }));
    expect(page().getByRole('tab', { name: 'Box plot' })).toHaveAttribute('aria-selected', 'true');
    expect(pane('box')).not.toHaveAttribute('hidden');
    expect(pane('dot')).toHaveAttribute('hidden');
    expect(pane('box').querySelector('.dt-box')).toBeInTheDocument();
  });

  test('data: a stem-and-leaf plot with a key', () => {
    expect(main().querySelectorAll('.dt-stem tbody tr')).toHaveLength(6);
    expect(text(pane('stem'))).toMatch(/3 \| 0 means 30/);
  });

  test('data: change the histogram’s bar width', async () => {
    await user.click(page().getByRole('tab', { name: 'Histogram' }));
    await typeInto(within(pane('hist')).getByRole('spinbutton', { name: 'Bar width' }), '5');
    await user.tab(); // a number box says it changed when you leave it
    expect(data().binWidth).toBe(5);
    expect(data().bins).toBe(11);
  });
});

describe('two sets', () => {
  let link = '';

  test('data: two sets compared (centre, spread, MADs apart), a back-to-back stem-and-leaf, and a link that keeps them', async () => {
    await user.selectOptions(example(), '1');
    expect(data().sets).toHaveLength(2);
    expect(text(main())).toMatch(/MADs/);
    expect(main().querySelector('.dt-stem.two')).toBeInTheDocument();
    expect(location.hash).toMatch(/^#\/data\/./);
    link = location.hash;
  });

  test('data: the link opens the same two sets', async () => {
    await go(link);
    expect(data().sets).toHaveLength(2);
    expect(data().sets[1]!.name).toBe('Class B');
  });

  test('data: an outlier is found by the 1.5 × IQR rule and drawn on its own', async () => {
    await user.selectOptions(example(), '3');
    expect(data().sets).toHaveLength(1);
    expect(data().sets[0]!.outliers.join()).toBe('450');
    expect(main().querySelector('.dt-outlier')).toBeInTheDocument();
  });

  test('data: something that isn’t a number is left out, and it says so', async () => {
    await typeInto(page().getByRole('textbox', { name: 'The first set of numbers' }), '3, 5, x, 7');
    // what is on screen (the summary is drawn a moment after typing stops)
    await waitFor(() => expect(text(main())).toMatch(/“x” isn’t a number/));
    expect(data().sets[0]!.n).toBe(3);
  });
});

describe('pairs', () => {
  type Fitted = Data & {
    fit: { n: number; slope: number; intercept: number; r: number | null; r2: number | null } | null;
  };
  const fitted = () => hook<Fitted>('data').fit;
  let link = '';

  test('data: pairs: the example gets the least squares line, r and R², and a dot for every pair', async () => {
    await go('#/data');
    await user.selectOptions(example(), '4');
    expect(page().getByRole('radio', { name: 'Pairs (x, y)' })).toHaveAttribute('aria-checked', 'true');
    const f = fitted()!;
    expect(f.n).toBe(10);
    expect(f.slope).toBeCloseTo(230.2 / 47.6, 10);
    expect(f.r!).toBeGreaterThan(0.98);
    expect(text(main())).toMatch(/ŷ = 4\.836x \+ 50\.59/); // the slope to 3 places: x goes up to 8
    expect(text(main())).toMatch(/r = 0\.99: a strong positive association/);
    expect(text(main())).toMatch(/about 98% of the variation in Test score/);
    const plot = page().getByRole('img', { name: /^Scatter plot of Test score against Hours studied: 10 points/ });
    expect(plot.querySelectorAll('.dt-pt')).toHaveLength(10);
    expect(plot.querySelector('.dt-fit')).toBeInTheDocument();
    link = location.hash;
  });

  test('data: pairs: the residual plot has a dot for each residual, around the line at 0', async () => {
    await user.click(page().getByRole('tab', { name: 'Residual plot' }));
    expect(page().getByRole('tab', { name: 'Residual plot' })).toHaveAttribute('aria-selected', 'true');
    expect(main().querySelector('[data-ppane="scatter"]')).toHaveAttribute('hidden');
    const plot = page().getByRole('img', {
      name: /^Residual plot: the residual of each of 10 points against Hours studied/,
    });
    expect(plot.querySelectorAll('.dt-pt')).toHaveLength(10);
    expect(plot.querySelector('.dt-zero')).toBeInTheDocument();
  });

  test('data: pairs: the table gives each pair its prediction and residual', async () => {
    await user.click(page().getByRole('tab', { name: 'Table' }));
    const rows = main().querySelectorAll('.dt-res tbody tr');
    expect(rows).toHaveLength(10);
    // the first pair, (1, 55): ŷ = 230.2/47.6 · 1 + (70.9 − 230.2/47.6 · 4.2) ≈ 55.42, so the residual is ≈ −0.42
    expect([...rows[0]!.children].map((c) => c.textContent)).toEqual(['1', '55', '55.42', '−0.42']);
    await user.click(page().getByRole('tab', { name: 'Scatter plot' }));
  });

  test('data: pairs: Predict works ŷ out for an x, near the middle of the data to start', async () => {
    const box = page().getByRole('spinbutton', { name: /^Predict Test score for Hours studied/ });
    expect(box).toHaveValue(4);
    expect(text(byIdIn('dt-py'))).toBe('ŷ = 4.836(4) + 50.59 ≈ 69.93.');
    await typeInto(box, '6');
    expect(text(byIdIn('dt-py'))).toBe('ŷ = 4.836(6) + 50.59 ≈ 79.61.');
    expect(page().getByRole('spinbutton', { name: /^Predict/ })).toBe(box); // the same box: nothing else was drawn
  });

  test('data: pairs: a prediction outside the data says it may not hold', async () => {
    await typeInto(page().getByRole('spinbutton', { name: /^Predict/ }), '12');
    expect(text(byIdIn('dt-py'))).toMatch(
      /≈ 108\.62\. 12 is outside the data \(from 1 to 8\), so this prediction may not hold\./,
    );
  });

  test('data: pairs: How the line is found works it out from the sums', () => {
    const how = text(main().querySelector('.dt-how'));
    expect(how).toMatch(/x̄ = 42 ÷ 10 = 4\.2 and ȳ = 709 ÷ 10 = 70\.9/);
    expect(how).toMatch(/m = Σ\(x − x̄\)\(y − ȳ\) ÷ Σ\(x − x̄\)² = 230\.2 ÷ 47\.6 ≈ 4\.836/);
    expect(how).toMatch(/b = ȳ − m·x̄ = 70\.9 − 4\.836 × 4\.2 ≈ 50\.59/);
    expect(how).toMatch(/ŷ = a \+ bx/);
  });

  test('data: pairs: the boxes are named for x and y', () => {
    expect(page().getByRole('textbox', { name: 'The x values' })).toHaveValue('1 2 2 3 4 4 5 6 7 8');
    expect(page().getByRole('textbox', { name: 'The y values' })).toBeInTheDocument();
    expect(page().getByRole('textbox', { name: 'Name of y' })).toHaveValue('Test score');
  });

  test('data: pairs: the link opens the same pairs', async () => {
    await go('#/settings');
    await go(link);
    expect(page().getByRole('radio', { name: 'Pairs (x, y)' })).toHaveAttribute('aria-checked', 'true');
    expect(fitted()!.n).toBe(10);
  });

  test('data: pairs: lists of different lengths are paired in order, and it says so', async () => {
    await typeInto(page().getByRole('textbox', { name: 'The y values' }), '55 62 57 66 70 72 74 81 83');
    await waitFor(() => expect(fitted()!.n).toBe(9));
    expect(text(main())).toMatch(
      /Hours studied has 10 numbers and Test score has 9\. They are paired in order, so the last number of Hours studied is left out\./,
    );
  });

  test('data: pairs: every x the same gives no line, and says why', async () => {
    await typeInto(page().getByRole('textbox', { name: 'The x values' }), '3 3 3');
    await typeInto(page().getByRole('textbox', { name: 'The y values' }), '1 2 3');
    await waitFor(() => expect(fitted()).toBeNull());
    expect(text(main())).toMatch(/Every x value is the same, so no line can go through the points/);
  });

  test('data: one set again: the second box goes, and the summary is back', async () => {
    await user.click(page().getByRole('radio', { name: 'One set' }));
    expect(main().querySelector('#dt-bbox')).not.toBeVisible();
    expect(page().getByRole('textbox', { name: 'The first set of numbers' })).toHaveValue('3 3 3');
    expect(data().sets).toHaveLength(1);
  });

  test('data: two sets: the second box opens, ready to fill', async () => {
    await user.click(page().getByRole('radio', { name: 'Two sets' }));
    expect(page().getByRole('textbox', { name: 'The second set of numbers' })).toBeVisible();
  });
});

test('data: leaving the page straight after typing leaves nothing running that breaks', async () => {
  await go('#/data');
  await user.type(page().getByRole('textbox', { name: 'The first set of numbers' }), ' 7');
  // gone before the page's 200 ms wait after the last key is up: an error thrown when that wait ends fails the run
  // (Vitest reports it as an unhandled error)
  await go('#/settings');
  await tick(400);
  expect(location.hash).toBe('#/settings');
});
