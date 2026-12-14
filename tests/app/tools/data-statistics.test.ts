// Data and statistics: quartiles as the lessons find them, the example's summary and dot plot, the box plot,
// stem-and-leaf and histogram tabs, two sets compared (with a link that keeps them), outliers, and words that aren't
// numbers.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers.ts';
import { hook } from './hands-on-hooks.ts';

const S = STORE;
type Summary = ReturnType<typeof DATA.stats> & { n: number; name: string; outliers: number[] };
type Data = { sets: Summary[]; binWidth: number; bins: number };
const data = () => hook<Data>('data');
const pane = (name: string) => main().querySelector<HTMLElement>(`[data-pane="${name}"]`)!;
const example = () => page().getByRole('combobox', { name: 'Example' });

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

test('data: leaving the page straight after typing leaves nothing running that breaks', async () => {
  await go('#/data');
  await user.type(page().getByRole('textbox', { name: 'The first set of numbers' }), ' 7');
  // gone before the page's 200 ms wait after the last key is up: an error thrown when that wait ends fails the run
  // (Vitest reports it as an unhandled error)
  await go('#/settings');
  await tick(400);
  expect(location.hash).toBe('#/settings');
});
