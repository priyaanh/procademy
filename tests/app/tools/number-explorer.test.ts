// The number explorer: prime factorization, a factor tree (and another that ends in the same primes), factor pairs and
// divisibility rules, primes, and the GCF and LCM of two or three numbers with a Venn diagram.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { hook } from './hands-on-hooks.ts';

const S = STORE;
type Numbers = {
  prime?: boolean;
  factorization?: string;
  leaves?: number[];
  gcf?: number;
  lcm?: number;
  error?: boolean;
};
const numbers = () => hook<Numbers>('numbers');
const sorted = (l: number[] = []) =>
  l
    .slice()
    .sort((a, b) => a - b)
    .join();
const tree = () => page().queryByRole('img', { name: /^A factor tree for/ });

beforeAll(() => S.reset());
afterAll(() => S.reset());

test('numbers: prime factorization, primes, and reading a list', () => {
  expect(NUMBERS.factorize(360)).toEqual([
    [2, 3],
    [3, 2],
    [5, 1],
  ]);
  expect(NUMBERS.isPrime(97)).toBe(true);
  expect(NUMBERS.isPrime(1)).toBe(false);
  expect(NUMBERS.read('12, 18').join()).toBe('12,18');
  expect(NUMBERS.read('1,000').join()).toBe('1000');
});

describe('one number', () => {
  let tree1 = '';

  test('numbers: 84 = 2² × 3 × 7, a factor tree, 6 factor pairs, and divisible by 2, 3, 4 and 6', async () => {
    await go('#/numbers/84');
    const nu = numbers();
    expect(nu.prime).toBe(false);
    expect(nu.factorization).toBe('2^2 × 3 × 7');
    expect(sorted(nu.leaves)).toBe('2,2,3,7');
    expect(tree()).toBeInTheDocument();
    const rules = main().querySelector<HTMLElement>('.nm-rules')!;
    const divisible = within(rules)
      .getAllByRole('listitem')
      .filter((li) => /^\W*Divisible by/.test(text(li)));
    expect(divisible).toHaveLength(4);
    expect(main().querySelectorAll('.nm-pair')).toHaveLength(6);
    tree1 = tree()!.outerHTML;
  });

  test('numbers: another tree starts differently but ends in the same primes', async () => {
    await user.click(page().getByRole('button', { name: 'Show another tree' }));
    expect(tree()!.outerHTML).not.toBe(tree1);
    expect(sorted(numbers().leaves)).toBe('2,2,3,7');
  });

  test('numbers: a factor tree earns Factor finder', () => {
    expect(S.get().badges.numbers).toBeTruthy();
  });

  test('numbers: 97 is prime', async () => {
    await go('#/numbers/97');
    expect(numbers().prime).toBe(true);
    expect(tree()).not.toBeInTheDocument();
    expect(text(main())).toMatch(/97 is prime/);
  });
});

describe('two or three numbers', () => {
  test('numbers: GCF 6 and LCM 36 of 12 and 18, with a Venn diagram, listing, and what they are for', async () => {
    await go('#/numbers/12-18');
    expect(numbers().gcf).toBe(6);
    expect(numbers().lcm).toBe(36);
    expect(page().getByRole('img', { name: /^A Venn diagram/ })).toBeInTheDocument();
    expect(text(main())).toMatch(/12\/18 = 2\/3/);
    expect(text(main())).toMatch(/12 \+ 18 = 6\(2 \+ 3\)/);
    expect(main().querySelector('.nm-chip.best')).toBeInTheDocument();
  });

  test('numbers: GCF and LCM of three numbers', async () => {
    await go('#/numbers/24-36-60');
    expect(numbers().gcf).toBe(12);
    expect(numbers().lcm).toBe(360);
    expect(page().queryByRole('img', { name: /^A Venn diagram/ })).not.toBeInTheDocument();
  });

  test('numbers: 0 is outside what it explores, and it says so', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Numbers' }), '0');
    await user.click(page().getByRole('button', { name: 'Explore' }));
    expect(numbers().error).toBeTruthy();
    expect(text(main())).toMatch(/whole numbers from 1/);
  });
});
