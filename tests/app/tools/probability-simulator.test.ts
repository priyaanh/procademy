// The probability simulator: coins, number cubes, a spinner you can change, a bag of marbles; the table, the bars and
// the settling line; predicting before a run; and the skills and CPM lessons that offer it and the algebra tiles.
// Runs use a seeded random source, so the counts are the same every time.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user, hook } from '../helpers/index.ts';
import { offers, offersAny } from '../helpers/tools.ts';

const S = STORE;
type Chance = {
  key: string;
  n: number;
  counts: number[];
  rows: [string, number][];
  predicted: { guess: number; got: number } | null;
};
const chance = () => hook<Chance>('chance');
const run = (times: string) => user.click(page().getByRole('button', { name: times }));
const table = () => main().querySelector<HTMLElement>('.ch-table')!;
const sections = () => main().querySelectorAll('.ch-spinner path');

const oldRand = CHANCE.rand;
beforeAll(() => {
  S.reset();
  CHANCE.rand = RNG.make('chance-test').next;
});
afterAll(() => {
  CHANCE.rand = oldRand;
  S.reset();
});

describe('a coin', () => {
  test('chance: 1,000 coin flips come out near half heads', async () => {
    await go('#/chance/coin');
    await run('1,000 times');
    const st = chance();
    expect(st.key).toBe('coin');
    expect(st.n).toBe(1000);
    expect(st.counts[0]! + st.counts[1]!).toBe(1000);
    expect(st.counts[0]).toBeGreaterThan(430);
    expect(st.counts[0]).toBeLessThan(570);
  });

  test('chance: a table of experimental and theoretical probability, a bar chart, and the settling line', () => {
    expect(table().querySelectorAll('tbody tr')).toHaveLength(2);
    expect(text(table())).toMatch(/1\/2 ≈ 50%/);
    expect(
      page()
        .getByRole('img', { name: /^Bars: experimental probability/ })
        .querySelector('rect'),
    ).toBeTruthy();
    expect(
      page()
        .getByRole('img', { name: /^The experimental probability of/ })
        .querySelector('polyline'),
    ).toBeTruthy();
  });

  test('chance: 1,000 trials earns Thousand trials', () => {
    expect(S.get().badges.chance).toBeTruthy();
  });
});

describe('two number cubes', () => {
  test('chance: two number cubes — a sum of 7 (1/6) comes up far more than 2 or 12', async () => {
    await go('#/chance/dice');
    await run('1,000 times');
    const st = chance();
    expect(st.rows).toHaveLength(11);
    expect(st.counts[5]).toBeGreaterThan(st.counts[0]!);
    expect(st.counts[5]).toBeGreaterThan(st.counts[10]!);
    expect(text(table())).toMatch(/1\/6/);
  });
});

describe('a spinner', () => {
  test('chance: changing the spinner’s sections changes the theory, and starts over (and “Red” is red)', async () => {
    await go('#/chance/spinner');
    const first = main().querySelector<HTMLInputElement>('.ch-count[data-row="0"]')!;
    expect(first).toHaveAccessibleName(/^parts for /);
    await typeInto(first, '6');
    await user.tab(); // a number box says it changed when you leave it
    const st = chance();
    expect(st.rows[0]![1]).toBe(6);
    expect(st.n).toBe(0);
    expect(text(table())).toMatch(/3\/4 ≈ 75%/);
    expect(sections()).toHaveLength(3);
    expect(sections()[0]!.getAttribute('style')).toMatch(/vz2/);
  });

  test('chance: add a section', async () => {
    await user.click(page().getByRole('button', { name: 'Add a section' }));
    expect(chance().rows).toHaveLength(4);
    expect(sections()).toHaveLength(4);
  });

  test('chance: remove a section', async () => {
    const last = chance().rows[3]![0];
    await user.click(page().getByRole('button', { name: `Remove ${last}` }));
    expect(chance().rows).toHaveLength(3);
  });

  test('chance: one spin shows where the needle landed', async () => {
    await run('Once');
    expect(chance().n).toBe(1);
    expect(text(main().querySelector('#ch-stage'))).toMatch(/Trial 1:/);
    expect(main().querySelector('.ch-needle')).toBeInTheDocument();
  });

  test('chance: predict, then run 100 and compare with the theory', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'Outcome' }), '1');
    await typeInto(page().getByRole('textbox', { name: 'Your prediction' }), '12');
    await user.click(page().getByRole('button', { name: 'Run 100 trials' }));
    const st = chance();
    expect(st.n).toBe(101);
    expect(st.predicted?.guess).toBe(12);
    expect(text(main())).toMatch(/You predicted 12/);
    expect(text(main())).toMatch(/100 × 1\/8/);
  });
});

describe('a bag of marbles', () => {
  test('chance: a bag of marbles; 3 red and 1 blue gives red about 3/4 of the time', async () => {
    await go('#/chance/bag');
    let r3 = 0;
    for (let k = 0; k < 4000; k++)
      if (
        CHANCE.trial(
          'bag',
          [
            ['R', 3],
            ['B', 1],
          ],
          CHANCE.rand,
        ).i === 0
      )
        r3++;
    expect(page().getByRole('img', { name: /^A bag of 10 marbles/ })).toBeInTheDocument();
    expect(main().querySelectorAll('.ch-marble')).toHaveLength(10);
    expect(r3).toBeGreaterThan(2850);
    expect(r3).toBeLessThan(3150);
  });
});

describe('where the tools are offered', () => {
  test('tools: a probability skill offers the simulator', async () => {
    await go('#/skill/math7.experimental-probability');
    expect(offersAny('#/chance')).toBe(true);
  });

  test('tools: an equation skill offers algebra tiles', async () => {
    await go('#/skill/math7.two-step-equations');
    expect(offers('#/tiles')).toBe(true);
  });

  test('tools: CPM 6.1.1 (comparing expressions) offers the comparison mat', async () => {
    await go('#/cpm/cc2/6.1.1');
    expect(offers('#/tiles/compare')).toBe(true);
  });

  test('tools: CPM 6.2.1 (solving equations) offers the equation mat', async () => {
    await go('#/cpm/cc2/6.2.1');
    expect(offers('#/tiles')).toBe(true);
  });

  test('tools: CPM 5.2.4 (probability tables) offers two number cubes', async () => {
    await go('#/cpm/cc2/5.2.4');
    expect(offers('#/chance/dice')).toBe(true);
  });
});
