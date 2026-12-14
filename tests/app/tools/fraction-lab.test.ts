// The fraction lab: adding and subtracting with a common denominator, multiplying (a generic rectangle for mixed
// numbers), dividing into groups, comparing, simplest form, reading what is typed; the page (bars, an area model,
// groups along a bar, both bars for simplify, a zero denominator); where it is offered; and search finding tools.
import { waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user, hook } from '../helpers/index.ts';
import { offers, offersAny, toolCard } from '../helpers/tools.ts';

const S = STORE;
type Hook = Record<string, string | number | undefined>;
/** worked out (the tests ask only for ones that work) */
const solved = (op: string, ins: string[]) =>
  FRACTIONS.solve(op, ins) as Exclude<ReturnType<typeof FRACTIONS.solve>, { error: string }>;
const fv = (op: string, a: string, b?: string) => solved(op, b === undefined ? [a] : [a, b]).hook as Hook;
/** what was read from a typed number, or what is wrong with it */
const read = (s: string) => FRACTIONS.parse(s) as { text?: string; error?: string };

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('working it out', () => {
  test('fractions: adding and subtracting with a common denominator, mixed numbers, and a negative answer', () => {
    expect(fv('add', '3/4', '5/6').answer).toBe('19/12');
    expect(fv('add', '3/4', '5/6').mixed).toBe('1 7/12');
    expect(fv('add', '3/4', '5/6').lcd).toBe(12);
    expect(fv('sub', '2 1/3', '3/4').mixed).toBe('1 7/12');
    expect(fv('sub', '2/3', '3/4').answer).toBe('−1/12');
  });

  test('fractions: multiplying, with a generic rectangle for mixed numbers', () => {
    expect(fv('mul', '2/3', '3/4').answer).toBe('1/2');
    expect(fv('mul', '2 1/2', '1 1/3').mixed).toBe('3 1/3');
    expect(fv('mul', '3', '2/5').answer).toBe('6/5');
    expect(
      solved('mul', ['2 1/2', '1 1/3']).work!.some((w) => w[0] === 'With a generic rectangle' && w[1].length === 6),
    ).toBe(true);
  });

  test('fractions: dividing counts whole groups and the part of a group left over; dividing by 0 is explained', () => {
    expect(fv('div', '2 1/2', '3/4').mixed).toBe('3 1/3');
    expect(fv('div', '2 1/2', '3/4').groups).toBe(3);
    expect(fv('div', '2 1/2', '3/4').rest).toBe('1/3');
    expect(fv('div', '1/4', '1/2').answer).toBe('1/2');
    expect(FRACTIONS.solve('div', ['3', '0']).error).toMatch(/can’t divide by 0/);
  });

  test('fractions: comparing, by how much, and equivalent fractions', () => {
    expect(fv('compare', '5/8', '3/5').cmp).toBe('>');
    expect(fv('compare', '5/8', '3/5').diff).toBe('1/40');
    expect(fv('compare', '2/4', '1/2').cmp).toBe('=');
    expect(fv('compare', '1/3', '2/5').cmp).toBe('<');
  });

  test('fractions: simplest form with the GCF, decimals turned into fractions, and repeating decimals marked', () => {
    expect(fv('simplify', '18/24').answer).toBe('3/4');
    expect(fv('simplify', '18/24').gcf).toBe(6);
    expect(fv('simplify', '0.75').answer).toBe('3/4');
    const third = solved('simplify', ['1/3']).res!;
    expect(third[1]![1]).toMatch(/<span class="cx-rep"[^>]*>3<\/span>/);
    expect(third[2]![1].replace(/<[^>]+>/g, ' ')).toMatch(/33.*1.*3.*%/);
  });

  test('fractions: reads ½, spaces and “and”, and says what is wrong with the rest', () => {
    expect(read('1½').text).toBe('1 1/2');
    expect(read(' 3 / 4 ').text).toBe('3/4');
    expect(read('2 and 1/3').text).toBe('2 1/3');
    expect(read('1/0').error).toBe('zero');
    expect(read('-1/2').error).toBe('negative');
    expect(read('cat').error).toBe('bad');
  });
});

describe('the page', () => {
  type Fractions = { op: string; a: string; answer: string; groups?: number; gcf?: number; error?: unknown };
  const fractions = () => hook<Fractions>('fractions');
  const first = () => page().getByRole('textbox', { name: 'First number' });
  const second = () => page().getByRole('textbox', { name: 'Second number' });

  test('fraction page: a link opens a sum of a mixed number and a fraction, drawn as bars', async () => {
    await go('#/fractions/add/1-1-2_3-4');
    expect(fractions().op).toBe('add');
    expect(fractions().answer).toBe('9/4');
    expect(main().querySelectorAll('.fr-svg .fr-whole').length).toBeGreaterThanOrEqual(4);
    expect(text(main().querySelector('.sh-res'))).toMatch(/2.*1.*4/);
    expect(first()).toHaveValue('1 1/2');
  });

  test('fraction page: typing a new fraction works it out again and updates the link (and the badge flag)', async () => {
    await typeInto(second(), '2/3');
    await waitFor(() => expect(fractions().answer).toBe('13/6'));
    expect(location.hash).toBe('#/fractions/add/1-1-2_2-3');
    expect(S.get().flags.fractions).toBeTruthy();
  });

  test('fraction page: switching to multiply keeps the numbers and draws a generic rectangle', async () => {
    await user.click(page().getByRole('button', { name: 'Multiply' }));
    expect(fractions().op).toBe('mul');
    expect(fractions().answer).toBe('1');
    expect(main().querySelector('.fr-reg')).toBeInTheDocument();
    expect(location.hash).toBe('#/fractions/mul/1-1-2_2-3');
  });

  test('fraction page: swap', async () => {
    await user.click(page().getByRole('button', { name: 'Swap the numbers' }));
    expect(first()).toHaveValue('2/3');
    expect(fractions().a).toBe('2/3');
  });

  test('fraction page: a zero denominator gets a clear message', async () => {
    await typeInto(second(), '3/0');
    await waitFor(() => expect(text(main().querySelector('#fr-out'))).toMatch(/0 on the bottom/));
    expect(second()).toHaveAttribute('aria-invalid', 'true');
    expect(main().querySelector('#fr-fig svg')).toBeNull();
  });

  test('fraction page: an area model for 2/3 × 3/4 with 6 of 12 parts in both', async () => {
    await go('#/fractions/mul/2-3_3-4');
    expect(main().querySelectorAll('.fr-cell')).toHaveLength(12);
    expect(main().querySelectorAll('.fr-cell.ab')).toHaveLength(6);
  });

  test('fraction page: dividing marks each group along the bar', async () => {
    await go('#/fractions/div/2-1-2_3-4');
    expect(fractions().groups).toBe(3);
    expect(main().querySelectorAll('.fr-brace')).toHaveLength(4);
    expect(main().querySelector('#fr-fig')).toHaveTextContent(/of a group/);
  });

  test('fraction page: simplify uses one box and shows both bars ending in the same place', async () => {
    await go('#/fractions/simplify/18-24');
    expect(fractions().answer).toBe('3/4');
    expect(main().querySelector('#fr-fb')).toHaveAttribute('hidden');
    expect(main().querySelector('.fr-guide')).toBeInTheDocument();
  });

  test('fraction page: Try another gives a fraction that simplifies', async () => {
    await user.click(page().getByRole('button', { name: 'Another problem' }));
    expect(fractions().error).toBeFalsy();
    expect(fractions().op).toBe('simplify');
    expect(fractions().gcf).toBeGreaterThan(1);
  });
});

test('tools: multiplying fractions and CPM 1.2.6 open the fraction lab; Fraction Busters equations don’t', async () => {
  await go('#/skill/g5.multiply-fractions');
  expect(offers('#/fractions/mul')).toBe(true);
  await go('#/cpm/cc2/1.2.6');
  expect(offers('#/fractions/add')).toBe(true);
  await go('#/skill/math7.fraction-busters');
  expect(main().querySelector('.hero')).toBeInTheDocument();
  expect(offersAny('#/fractions')).toBe(false);
});

test('search: finds tools by what they do', async () => {
  await go('#/search/fraction');
  expect(toolCard('#/fractions')).toBeInTheDocument();
  await go('#/search/box%20plot');
  expect(toolCard('#/data')).toBeInTheDocument();
  expect(toolCard('#/fractions')).toBeNull();
});
