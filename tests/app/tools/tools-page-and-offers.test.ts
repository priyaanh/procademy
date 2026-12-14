// The Tools page lists every tool once (besides the ones it suggests again), and skills and CPM lessons offer the
// number explorer and the data tool where they fit, and not where they don't.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { go, main } from '../helpers/index.ts';
import { offers, offersAny, toolCard } from '../helpers/tools.ts';

const S = STORE;

beforeAll(() => S.reset());
afterAll(() => S.reset());

test('tools: every tool on one page', async () => {
  await go('#/tools');
  expect(main().querySelectorAll('.tool:not(.again)')).toHaveLength(33);
  for (const href of [
    '#/puzzles',
    '#/typing',
    '#/geometry',
    '#/measure',
    '#/unlimited',
    '#/calc',
    '#/numbers',
    '#/data',
  ])
    expect(toolCard(href), href).toBeInTheDocument();
});

test('tools: the GCF and LCM skill offers the number explorer', async () => {
  await go('#/skill/g6.gcf-lcm');
  expect(offers('#/numbers/12-18')).toBe(true);
});

test('tools: the box plot skill offers the data tool', async () => {
  await go('#/skill/g6.spread');
  expect(offers('#/data')).toBe(true);
});

test('tools: CPM 8.1.2 (comparing distributions) offers the data tool', async () => {
  await go('#/cpm/cc2/8.1.2');
  expect(offers('#/data')).toBe(true);
});

test('tools: factoring polynomials and the normal distribution don’t get the wrong tool', async () => {
  await go('#/skill/int2.gcf-factoring');
  expect(offersAny('#/numbers')).toBe(false);
  await go('#/skill/int3.normal-distribution');
  expect(main().querySelector('.hero')).toBeInTheDocument();
  expect(offers('#/data')).toBe(false);
});
