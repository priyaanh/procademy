// Integer tiles: adding, subtracting (zero pairs to take from), multiplying and dividing with + and − tiles, numbers
// too big for tiles and decimals; the page (step by step with Next, the keyboard and the list of steps, typing a
// number, flipping a sign, switching operations, dividing by 0); and the free mat with its challenges.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { hook } from './hands-on-hooks.ts';

const S = STORE;
type Solved = Exclude<ReturnType<typeof INTEGERS.solve>, { error: string }>;
/** worked out (a mistake is still read through error, which both kinds of result have) */
const iv = (op: string, a: number, b: number) => INTEGERS.solve(op, [a, b]) as Solved;
const last = (r: Solved) => r.steps![r.steps!.length - 1]!;

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('working it out', () => {
  test('integers: 5 + (−3) puts the tiles on, circles 3 zero pairs, takes them off and leaves 2', () => {
    const add = iv('add', 5, -3);
    expect(add.answer).toBe(2);
    expect(add.steps).toHaveLength(5);
    expect(add.steps![2]!.tiles.filter((t) => t.mark === 'pair')).toHaveLength(6);
    expect(last(add).pos).toBe(2);
    expect(last(add).neg).toBeFalsy();
    expect(last(add).say).toMatch(/= <b>2<\/b>/);
  });

  test('integers: 3 − (−5) adds 5 zero pairs so there are − tiles to take away, and is the same as 3 + 5', () => {
    const sub = iv('sub', 3, -5);
    expect(sub.answer).toBe(8);
    expect(sub.steps![1]!.pos).toBe(8);
    expect(sub.steps![1]!.neg).toBe(5);
    expect(sub.steps![1]!.value).toBe(3);
    expect(sub.steps![1]!.say).toMatch(/Add 5 zero pairs/);
    expect(last(sub).pos).toBe(8);
    expect(sub.same).toBe('3 + 5');
  });

  test('integers: −3 × 2 takes 3 groups of 2 away from zero pairs; 3 × (−4) puts 3 groups on', () => {
    const mul = iv('mul', -3, 2);
    expect(mul.answer).toBe(-6);
    expect(mul.steps!.map((s) => s.value).join()).toBe('0,0,0,-6');
    expect(mul.steps![2]!.tiles.filter((t) => t.mark === 'take')).toHaveLength(6);
    expect(iv('mul', 3, -4).steps![0]!.neg).toBe(12);
  });

  test('integers: division as groups, a quotient that isn’t whole, and dividing by 0', () => {
    const dv = iv('div', -8, 2);
    expect(dv.answer).toBe(-4);
    expect(last(dv).value).toBe(-8);
    expect(iv('div', -12, -3).answer).toBe(4);
    expect(iv('div', 7, -2).answer).toBe(-3.5);
    expect(iv('div', 7, -2).steps).toBeNull();
    expect(iv('div', 7, -2).note).toMatch(/whole number/);
    expect(iv('div', 5, 0).error).toMatch(/divide by 0/);
  });

  test('integers: numbers too big for tiles still get the answer and the rule; decimals get a clear message', () => {
    const big = iv('add', 250, -1000);
    expect(big.answer).toBe(-750);
    expect(big.steps).toBeNull();
    expect(big.note).toMatch(/too many tiles/);
    expect(big.rule[0]).toMatch(/Different signs/);
    expect(iv('add', 1.5, 2).error).toMatch(/whole numbers/);
  });
});

describe('the page', () => {
  type Integers = { op: string; a: number; b: number; step: number; value: number; answer: number };
  const integers = () => hook<Integers>('integers');
  const mat = () => main().querySelector<HTMLElement>('#it-mat')!;
  /** the tiles on the mat (not the ones on their way off) */
  const tilesOnMat = () => mat().querySelectorAll('.it-tile:not(.leave)').length;
  const said = () => text(main().querySelector('#it-say'));
  const sum = () => text(main().querySelector('#it-eq'));
  const nextButton = () => page().getByRole('button', { name: 'Next →' });

  test('integers page: a link opens a subtraction with 3 tiles on the mat and a number line', async () => {
    await go('#/integers/sub/3_-5');
    expect(integers().op).toBe('sub');
    expect(integers().step).toBe(0);
    expect(tilesOnMat()).toBe(3);
    expect(page().getByRole('img', { name: /^On a number line/ })).toBeInTheDocument();
    expect(sum()).toMatch(/3 − \(−5\) = \?/);
  });

  test('integers page: Next adds 5 zero pairs, circled', async () => {
    await user.click(nextButton());
    expect(integers().step).toBe(1);
    expect(tilesOnMat()).toBe(13);
    expect(mat().querySelectorAll('.it-pair')).toHaveLength(5);
    expect(said()).toMatch(/zero pair/);
  });

  test('integers page: the keyboard steps to the end, where the mat is worth 8', async () => {
    within(mat()).getByRole('img').focus();
    await user.keyboard('{End}');
    expect(integers().step).toBe(3);
    expect(integers().value).toBe(8);
    expect(sum()).toMatch(/= 8/);
    expect(nextButton()).toBeDisabled();
    expect(S.get().flags.integers).toBeTruthy();
  });

  test('integers page: typing a new number starts the steps again and updates the link', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Second number' }), '−2');
    await waitFor(() => expect(integers().answer).toBe(5));
    expect(integers().step).toBe(0);
    expect(location.hash).toBe('#/integers/sub/3_-2');
  });

  test('integers page: ± flips a sign, and switching to multiply keeps the numbers', async () => {
    await user.click(page().getByRole('button', { name: 'Change the sign of the first number' }));
    await user.click(page().getByRole('button', { name: 'Multiply' }));
    expect(integers().op).toBe('mul');
    expect(integers().a).toBe(-3);
    expect(integers().b).toBe(-2);
    expect(integers().answer).toBe(6);
    expect(location.hash).toBe('#/integers/mul/-3_-2');
  });

  test('integers page: a step in the list jumps the mat to it (3 groups of −2 marked to take away)', async () => {
    const steps = main().querySelector<HTMLElement>('.it-steps')!;
    await user.click(within(steps).getAllByRole('button')[2]!);
    expect(integers().step).toBe(2);
    expect(mat().querySelectorAll('.it-grp.take')).toHaveLength(3);
  });

  test('integers page: dividing by 0 explains itself', async () => {
    await go('#/integers/div/5_0');
    expect(said()).toMatch(/divide by 0/);
    expect(mat()).toHaveAttribute('hidden');
  });
});

describe('the free mat', () => {
  type Build = {
    pos: number;
    neg: number;
    value: number;
    goal: { total: number; value: number };
    solved: number;
    done: boolean;
  };
  const build = () => hook<Build>('integers');
  const act = (name: string) => user.click(page().getByRole('button', { name }));

  test('integers build: tiles and zero pairs go on the mat, and it shows what they’re worth', async () => {
    await go('#/integers/build');
    await act('Add a + tile');
    await act('Add a + tile');
    await act('Add a − tile');
    await act('Add a zero pair');
    expect(build().value).toBe(1);
    expect(build().pos).toBe(3);
    expect(build().neg).toBe(2);
    expect(main().querySelectorAll('#it-mat .it-pair')).toHaveLength(2);
    expect(text(main().querySelector('#it-val'))).toMatch(/Value: 1/);
  });

  test('integers build: taking off a tile that isn’t there says to add a zero pair first', async () => {
    await act('Clear the mat');
    await act('Remove a − tile');
    expect(build().neg).toBe(0);
    expect(text(main().querySelector('#it-msg'))).toMatch(/zero pair first/);
  });

  test('integers build: making the number with exactly the right number of tiles solves the challenge', async () => {
    const gl = build().goal;
    for (let i = 0; i < (gl.total + gl.value) / 2; i++) await act('Add a + tile');
    for (let i = 0; i < (gl.total - gl.value) / 2; i++) await act('Add a − tile');
    expect(build().done).toBe(true);
    expect(build().solved).toBe(1);
    expect(text(main())).toMatch(/Correct:/);
  });

  test('integers build: a new challenge clears the mat', async () => {
    await act('New challenge');
    await waitFor(() => {
      expect(location.hash).toBe('#/integers/build/2');
      expect(build().done).toBe(false);
    });
    expect(build().pos).toBe(0);
  });
});
