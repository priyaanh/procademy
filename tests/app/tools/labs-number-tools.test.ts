// The number and shape tools: the fraction lab, integer and algebra tiles, data columns, nets that fold, receipts
// and coins, the ratio table, money, place value, the multiplication table, the plotting and protractor games, time,
// and conversions kept at the top.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';
import { hook } from './labs-hooks.ts';

const V = VIEWS;

beforeAll(() => localStorage.removeItem('procademy.toolprefs.v1'));
afterAll(() => localStorage.removeItem('procademy.toolprefs.v1'));

describe('fractions, integers, tiles, data, shapes', () => {
  test('fraction lab: three fractions in order on a common denominator', () => {
    type Hook = { chain?: string; cmp?: string };
    const hookOf = (ins: string[]) => (FRACTIONS.solve('compare', ins) as unknown as { hook: Hook }).hook;
    expect(hookOf(['5/8', '3/5', '2/3']).chain).toBe('3/5 < 5/8 < 2/3');
    expect(hookOf(['1/2', '2/4', '3/6']).chain).toBe('1/2 = 2/4 = 3/6');
    expect(hookOf(['5/8', '3/5', '']).cmp).toBe('>');
  });

  test('integer tiles: multiplying shows the pattern that makes a negative times a negative positive', async () => {
    await go('#/integers/mul/-3_2');
    const pattern = main().querySelector<HTMLElement>('.it-pat')!;
    const on = pattern.querySelector('tr.on');
    expect(on).toBeInTheDocument();
    expect(text(on)).toMatch(/−3 × 2/);
    expect(text(pattern.closest('.card'))).toMatch(/goes up by 3/);
  });

  test('algebra tiles: factoring finds the rectangle’s sides, or says there is none', () => {
    expect(TILES.quad('x^2 + 5x + 6')).toEqual({ a: 1, b: 5, c: 6 });
    const f = TILES.factorings(1, 5, 6);
    expect(f).toHaveLength(1);
    expect(f[0]!.q * f[0]!.s).toBe(6);
    expect(TILES.factorings(1, 1, 1)).toHaveLength(0);
    expect(TILES.factorings(2, 7, 3)).toHaveLength(1);
    expect((TILES.quad('x^3') as { error?: string }).error).toBeTruthy();
  });

  test('algebra tiles: the factoring mode checks a rectangle of tiles', async () => {
    await go('#/tiles/factor');
    await user.click(page().getByRole('button', { name: '2 and 3' }));
    expect(hook<{ right: boolean }>('__factor').right).toBeTruthy();
    expect(text(main())).toMatch(/\(x \+ 2\)\(x \+ 3\)/);
  });

  test('data: columns pasted from a spreadsheet, and bar widths for the histogram slider', () => {
    expect(DATA.columns('Name\tA\tB\nx\t1\t4\ny\t2\t5\nz\t3\t6')).toEqual([
      { name: 'A', text: '1 2 3' },
      { name: 'B', text: '4 5 6' },
    ]);
    expect(DATA.columns('4 8 15')).toBeNull();
    expect(DATA.widths(40).join()).toBe('2,5,10,20');
  });

  test('shapes: each net folds up exactly into its solid (8, 6 and 5 corners)', () => {
    type Fold = Parameters<typeof SHAPES.folded>[0];
    const uniq = (f: Fold) =>
      new Set(SHAPES.folded(f, 1).flatMap((x) => x.pts.map((q) => q.map((v) => Math.round(v * 1e6) / 1e6).join(','))))
        .size;
    // solved with no unit, as the old suite did (the unit only changes the words)
    const solve = SHAPES.solve as (kind: string, vals: number[], unit?: string) => unknown;
    const fold = (kind: string, dims: number[]) => (solve(kind, dims) as { fold: Fold }).fold;
    expect(uniq(fold('box', [5, 3, 4]))).toBe(8);
    expect(uniq(fold('triprism', [6, 4, 10, 0]))).toBe(6);
    expect(uniq(fold('pyramid', [6, 4]))).toBe(5);
  });
});

describe('percents and money, ratios, numbers, geometry games, time', () => {
  test('percent: a receipt adds up in whole cents; the fewest coins for 87¢', () => {
    const rc = PERCENT.receipt('Burger 12.50\nFries $4.25\nLemonade 2.99\nthank you');
    expect(rc.cents).toBe(1974);
    expect(rc.items).toHaveLength(3);
    expect(rc.bad).toHaveLength(1);
    expect(PERCENT.fewest(87).join()).toBe('quarter,quarter,quarter,dime,penny,penny');
  });

  test('ratio table: a missing value found exactly, with the unit rate', async () => {
    await go('#/ratios');
    await user.type(page().getByRole('textbox', { name: 'A number of Cups of flour, to find its partner' }), '5');
    await user.tab();
    const ratios = hook<{ found: string; unit: string }>('__ratios');
    expect(ratios.found).toBe('7.5');
    expect(ratios.unit).toBe('1.5');
    expect(PERCENT.fShow(PERCENT.fRead('7/3')!)).toBe('2 1/3');
  });

  test('money: coins on the counter add up', async () => {
    await go('#/money');
    for (const coin of ['Add a quarter, 25¢', 'Add a dime, 10¢', 'Add a dime, 10¢', 'Add a penny, 1¢'])
      await user.click(page().getByRole('button', { name: coin }));
    expect(hook<{ total: number }>('__money').total).toBe(46);
    expect(text(document.getElementById('mn-total'))).toMatch(/46¢/);
  });

  test('place value: numbers in words', () => {
    expect(NUMBERS.words(1234)).toBe('one thousand two hundred thirty-four');
    expect(NUMBERS.words(90017)).toBe('ninety thousand seventeen');
  });

  test('place value blocks: trading a hundred for ten tens keeps the value', async () => {
    interface Blocks {
      t: number;
      h: number;
      value: number;
      standard: boolean;
    }
    await go('#/numbers/blocks/1234');
    await user.click(page().getByRole('button', { name: 'Break 1 hundred into 10 tens' }));
    const traded = hook<Blocks>('__blocks').t === 13 && hook<Blocks>('__blocks').value === 1234;
    await user.click(page().getByRole('button', { name: /^Trade 10 tens for 1 hundred/ }));
    expect(traded).toBe(true);
    expect(hook<Blocks>('__blocks').t).toBe(3);
    expect(hook<Blocks>('__blocks').h).toBe(2);
    expect(hook<Blocks>('__blocks').standard).toBeTruthy();
  });

  test('multiplication table: a fact, its family, and every place the same answer appears', async () => {
    await go('#/numbers/table');
    await user.click(page().getByRole('button', { name: '6 times 4 is 24' }));
    await user.click(page().getByRole('radio', { name: 'The same answer' }));
    expect(hook<{ lit: number }>('__times').lit).toBe(6);
    expect(text(document.getElementById('tt-side'))).toMatch(/4 × 6 = 24/);
  });

  test('geometry: the plotting game checks a point', async () => {
    await go('#/geometry/plot');
    const q = hook<{ q: { x: number; y: number } }>('__geo').q;
    hook<(a: { x: number; y: number }) => void>('__geoAnswer')({ x: q.x, y: q.y });
    expect(hook<{ right: number }>('__geo').right).toBe(1);
    expect(main().querySelector('.feedback.good')).toBeInTheDocument();
  });

  test('geometry: the protractor game spots reading the other scale', async () => {
    await go('#/geometry/angles');
    const ag = hook<{ deg: number }>('__geo').deg;
    hook<(v: number) => void>('__geoAnswer')(180 - ag);
    // a right angle reads the same on both scales; any other is caught
    if (ag !== 90) {
      expect(hook<{ right: number }>('__geo').right).toBe(0);
      expect(text(main().querySelector('.feedback'))).toMatch(/other scale/);
    }
  });

  test('time: in words, and the time between two times past midnight', () => {
    expect(MEASURE.timeWords(15, 45).past).toBe('quarter to four');
    expect(MEASURE.timeWords(9, 5).digital).toBe('nine oh five');
    expect(MEASURE.between(22 * 60 + 30, 75).words).toBe('2 hours and 45 minutes');
  });

  test('units: a conversion can be kept at the top', async () => {
    await go('#/measure/units');
    await user.click(page().getByRole('button', { name: 'Keep at the top' }));
    expect(main().querySelector('[data-fav="0"]')).toBeInTheDocument();
    expect(V.tools.pref!('measure').favs).toHaveLength(1);
  });
});
