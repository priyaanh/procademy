// The calculator: exact fractions, decimals, percent of, powers, trig, roots and clear messages, the order of
// operations step by step and every form of an answer; then the calculator page pressed key by key as a learner
// would (answers as decimals or fractions, Ans, history, modes, sto→, y= and graph, trace, zero, intersect, minimum,
// the table, the window, error screens, the computer's keyboard) and what it keeps on this device.
// The graph screen draws on a canvas, which jsdom has not got: these checks read where the trace and the solvers land
// (worked out from the window, not from pixels), so a canvas that draws nothing stands in for the real one.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { blankCanvases, go, main, page, text, user, hook } from '../helpers/index.ts';

const S = STORE;
const KEPT = 'procademy.calc.v1';
const C = (e: string, o?: Parameters<typeof CALCULATOR.calc>[1]) => CALCULATOR.calc(e, o);
/** the answer's text ('= 7/12'); a mistake has none */
const ans = (e: string, o?: Parameters<typeof CALCULATOR.calc>[1]) => C(e, o).answer?.text;

blankCanvases();
beforeAll(() => {
  S.reset();
  localStorage.removeItem(KEPT);
});
afterAll(() => {
  localStorage.removeItem(KEPT);
  S.reset();
});

describe('working it out', () => {
  test('calc: fractions stay exact, and a typed fraction stays together (2/3 ÷ 4/9 = 3/2)', () => {
    expect(ans('1/3 + 1/4')).toBe('= 7/12');
    expect(ans('2/3 ÷ 4/9')).toBe('= 3/2');
    expect(ans('1/2 + 2/3 × 3/4')).toBe('= 1');
  });

  test('calc: decimals, percent of, negative powers, x for times, commas in big numbers', () => {
    expect(ans('0.1 + 0.2')).toBe('= 0.3');
    expect(ans('15% of 80')).toBe('= 12');
    expect(ans('2^-3')).toBe('= 1/8');
    expect(ans('3x4')).toBe('= 12');
    expect(ans('1,000 × 3')).toBe('= 3,000');
  });

  test('calc: trig in degrees and radians, roots, and a decimal that is really a whole number', () => {
    expect(ans('sin(30)')).toBe('= 1/2');
    expect(ans('sin(π ÷ 2)', { deg: false })).toBe('= 1');
    expect(ans('√2 × √2')).toBe('= 2');
    expect(ans('√12')).toMatch(/^≈ 3\.4641/);
    expect(ans('√(9/4)')).toBe('= 3/2');
  });

  test('calc: clear messages for mistakes, and a missing ) is closed for you', () => {
    expect(C('1/0').error).toMatch(/divide by zero/);
    expect(C('3 +').error).toMatch(/missing/);
    expect(C('hello').error).toMatch(/doesn’t recognize/);
    expect(C('tan(90)').error).toMatch(/isn’t defined/);
    expect(ans('(2 + 3')).toBe('= 5');
  });

  test('calc: the order of operations one level at a time, with how each fraction step was done', () => {
    const s29 = C('2 + 3 × (4 − 1)²');
    expect(s29.answer?.text).toBe('= 29');
    expect(s29.steps).toHaveLength(5);
    expect(C('1/3 + 1/4').steps![1]!.notes.join(' ')).toMatch(/Common denominator 12: 4\/12 \+ 3\/12 = 7\/12/);
    expect(C('2/3 ÷ 4/9').steps![1]!.notes.join(' ')).toMatch(/reciprocal, 9\/4/);
  });

  test('calc: an answer as a fraction, a mixed number, a decimal with the repeating digits marked, and a percent', () => {
    const f7 = C('1/7').answer!.forms;
    expect(f7.map((f) => f[0]).join()).toBe('Fraction,Decimal,Percent');
    expect(C('5/3').answer!.forms.some((f) => f[0] === 'Mixed number' && /1 <span class="frac">/.test(f[1]))).toBe(
      true,
    );
    expect(f7[1]![1]).toMatch(/<span class="cx-rep"[^>]*>142857<\/span>/);
  });

  test.each([
    ['normalpdf(0)', 0.3989422804014327],
    ['normalcdf(-1E99,36,35,2)', 0.6914624612740131],
    ['normalcdf(8,9)', 6.21983198586583e-16],
    ['invNorm(.975)', 1.959963984540054],
    ['tpdf(0,1)', 1 / Math.PI],
    ['tcdf(-1,1,1)', 0.5],
    ['invT(.975,10)', 2.228138851986],
    ['χ²pdf(2,2)', 1 / (2 * Math.E)],
    ['chi2cdf(0,2,2)', 1 - 1 / Math.E],
    ['Fpdf(1,2,2)', 0.25],
    ['Fcdf(0,1,2,2)', 0.5],
    ['binompdf(6,.2,2)', 0.24576],
    ['binomcdf(6,.2,2)', 0.90112],
    ['invBinom(.9,6,.2)', 2],
    ['poissonpdf(3,2)', 4.5 * Math.exp(-3)],
    ['poissoncdf(3,2)', 8.5 * Math.exp(-3)],
    ['geometpdf(.2,3)', 0.128],
    ['geometcdf(.2,3)', 0.488],
  ])('calc: %s matches the distribution value', (entry, expected) => {
    const result = C(entry);
    expect(result.error).toBeUndefined();
    const value = result.value!;
    const numeric = value.q ? Number(value.n) / Number(value.d) : value.v;
    expect(numeric / expected).toBeCloseTo(1, 10);
  });

  test('calc: menu functions compose, keep comma-separated arguments and work on a graph', () => {
    expect(C('normalcdf(1,999)').value).toMatchObject({ v: expect.closeTo(0.158655253931457, 12) });
    expect(C('normalpdf(0,0,0)').error).toMatch(/outside the supported range/);
    expect(C('tcdf(1,2)').error).toMatch(/takes 3 arguments/);
    expect(C('invT(.5,)').error).toMatch(/after the comma/);
    const normal = CALCULATOR.compile(CALCULATOR.parse('2normalpdf(X)', { vars: true })!, {});
    expect(normal(0)).toBeCloseTo(2 / Math.sqrt(2 * Math.PI), 12);
    expect(normal(2)).toBeCloseTo(normal(-2), 12);
    expect(C('logBASE(8,2)+cosh(0)').value).toMatchObject({ n: 4n, d: 1n });
  });

  test('calc: differentiation, integration, bounds and summation use the specified variable', () => {
    expect(C('nDeriv(A²,A,3)', { vars: { A: { q: true, n: 10n, d: 1n } } }).value).toMatchObject({
      v: expect.closeTo(6, 10),
    });
    expect(C('fnInt(X²,X,3,0)').value).toMatchObject({ v: expect.closeTo(-9, 10) });
    expect(C('fMin((X-2)²,X,-3,5)').value).toMatchObject({ v: expect.closeTo(2, 6) });
    expect(C('fMax(-(X+2)²,X,-3,5)').value).toMatchObject({ v: expect.closeTo(-2, 6) });
    expect(C('Σ(X²,X,1,4)').value).toMatchObject({ v: 30 });
    expect(C('fnInt(X²,2,0,3)').error).toMatch(/Choose a variable/);
  });

  test('calc: stored list operations use one-based positions and exact values', () => {
    const context = { list: () => [1n, 2n, 5n, 6n].map((n) => ({ q: true as const, n, d: 1n })) };
    expect(ans('L1(3)', context)).toBe('= 5');
    expect(ans('mean(L1)', context)).toBe('= 7/2');
    expect(ans('median(L1)', context)).toBe('= 7/2');
    expect(ans('sum(L1,2,3)', context)).toBe('= 7');
    expect(ans('prod(L1,1,2)', context)).toBe('= 2');
    expect(ans('variance(L1)', context)).toBe('= 17/3');
    expect(C('L1(5)', context).error).toMatch(/no item 5/);
  });

  test('calc: matrix commands compose, check dimensions and reject singular inverses', () => {
    const matrices: Record<string, number[][]> = {
      '[A]': [
        [1, 2],
        [3, 4],
      ],
      '[B]': [
        [1, 2],
        [2, 4],
      ],
      '[C]': [[7], [8]],
    };
    const context = { matrix: (name: string) => matrices[name] };
    expect(C('det([A]ᵀ*[A])', context).value).toMatchObject({ v: expect.closeTo(4, 10) });
    expect(C('det([A]⁻¹)', context).value).toMatchObject({ v: expect.closeTo(-0.5, 10) });
    expect(C('[A](2,1)', context).value).toMatchObject({ v: 3 });
    expect(C('det([B]⁻¹)', context).error).toMatch(/singular/);
    expect(C('det([C])', context).error).toMatch(/square matrix/);
  });
});

describe('the calculator page', () => {
  type Calc = {
    screen: string;
    entry: string;
    input: string;
    error: string | null;
    text: string | null;
    shown: string | null;
    forms: string[];
    steps: number;
    deg: boolean;
    note: string;
    am: string;
    trace: { x: number; y: number; fi: number } | null;
    res: string | null;
    table: (number | string)[][] | null;
    ys: string[];
    win: { xmin: number };
  };
  const calc = () => hook<Calc>('calc');
  /** the calculator's keys, by the names a screen reader reads (the digits are their own names) */
  const NAMES: Record<string, string> = {
    yeq: 'Y equals',
    window: 'Window',
    zoom: 'Zoom',
    trace: 'Trace',
    graph: 'Graph',
    '2nd': 'Second',
    mode: 'Mode',
    alpha: 'Alpha',
    xt: 'X, T, theta, n',
    math: 'Math',
    prgm: 'Program',
    clear: 'Clear',
    sin: 'Sine',
    pow: 'Power',
    sq: 'Squared',
    rp: 'Close parenthesis',
    div: 'Divide',
    mul: 'Times',
    sub: 'Minus',
    sto: 'Store',
    add: 'Plus',
    dot: 'Decimal point',
    neg: 'Negative',
    enter: 'Enter',
    up: 'Up',
    down: 'Down',
    left: 'Left',
    right: 'Right',
  };
  const calculator = () => page().getByRole('group', { name: /^Calculator,/ });
  /** press the calculator's keys in order, as a learner taps them */
  async function press(keys: string[]) {
    for (const k of keys) await user.click(within(calculator()).getByRole('button', { name: NAMES[k] ?? k }));
  }
  const answersOnScreen = () => [...main().querySelectorAll('.cx-a')];

  test('calc page: answers come out as decimals: 1 ÷ 3 + 1 ÷ 4 is 0.5833333333', async () => {
    await go('#/calc');
    await press(['1', 'div', '3', 'add', '1', 'div', '4', 'enter']);
    expect(calc().shown).toBe('0.5833333333');
    expect(calc().am).toBe('dec');
    expect(main().querySelector('.cx-a .frac')).toBeNull();
  });

  test('calc page: Fraction shows it as 7/12 on the screen, with every form and the steps beside it', async () => {
    await user.click(
      within(page().getByRole('radiogroup', { name: 'Answers as' })).getByRole('radio', { name: 'Fraction' }),
    );
    expect(calc().shown).toBe('7/12');
    expect(calc().text).toBe('= 7/12');
    expect(main().querySelector('.cx-a .frac')).toBeInTheDocument();
    expect(text(main().querySelector('#cx-steps'))).toMatch(/Common denominator 12/);
    expect(calc().forms.join()).toBe('Fraction,Decimal,Percent');
  });

  test('calc page: an operator straight after an answer carries on from it (Ans), and the history stays on the screen', async () => {
    await press(['mul', '6', 'enter']);
    expect(calc().input).toBe('Ans×6');
    expect(calc().shown).toBe('7/2');
    expect(main().querySelectorAll('.cx-q')).toHaveLength(2);
  });

  test('calc page: the arrows go back up the history, and enter reuses a line', async () => {
    await press(['up', 'up', 'enter']);
    expect(calc().entry).toBe('Ans×6');
  });

  test('calc page: a whole-number answer offers the number explorer', async () => {
    await press(['clear', '8', '4', 'enter']);
    expect(
      page()
        .getAllByRole('link')
        .some((a) => a.getAttribute('href') === '#/numbers/84'),
    ).toBe(true);
  });

  test('calc page: mode switches to radians, 2nd mode (quit) goes home, and sin(π ÷ 6) is 1/2', async () => {
    await press([
      'mode',
      'down',
      'down',
      'left',
      'enter',
      '2nd',
      'mode',
      'sin',
      '2nd',
      'pow',
      'div',
      '6',
      'rp',
      'enter',
    ]);
    expect(calc().deg).toBe(false);
    expect(calc().shown).toBe('1/2');
    expect(calc().steps).toBeGreaterThanOrEqual(2);
    expect(calc().screen).toBe('home');
  });

  test('calc page: sto→ keeps 5 in A (A² is 25), and math 1 (►Frac) shows 0.75 as 3/4', async () => {
    await press(['mode', 'down', 'down', 'right', 'enter', '2nd', 'mode']);
    await press([
      '5',
      'sto',
      'alpha',
      'math',
      'enter',
      'alpha',
      'math',
      'sq',
      'enter',
      '0',
      'dot',
      '7',
      '5',
      'math',
      '1',
      'enter',
    ]);
    expect(calc().deg).toBe(true);
    expect(calc().shown).toBe('3/4');
    expect(answersOnScreen().some((a) => text(a) === '25')).toBe(true);
  });

  test('calc page: y= takes functions of X, and graph draws them', async () => {
    await press(['yeq', 'clear', 'xt', 'sq', 'sub', '4', 'down', 'clear', '2', 'xt', 'add', '1', 'graph']);
    expect(calc().screen).toBe('graph');
    expect(main().querySelector('.cx-plot')).not.toHaveAttribute('hidden');
    expect(calc().ys.slice(0, 2).join()).toBe('X²−4,2X+1');
  });

  test('calc page: trace starts in the middle and moves along the graph', async () => {
    await press(['zoom', '6', 'trace']);
    const tr0 = calc().trace;
    await press(['right']);
    expect(tr0).toBeTruthy();
    expect(tr0!.x).toBe(0);
    expect(tr0!.y).toBe(-4);
    expect(Math.abs(calc().trace!.x - 20 / 264)).toBeLessThan(1e-9);
    expect(text(main().querySelector('.cx-gbot'))).toMatch(/X=/);
  });

  test('calc page: in trace, ▼ goes to the next function', async () => {
    await press(['down']);
    expect(calc().trace!.fi).toBe(1);
  });

  test('calc page: 2nd trace, zero, finds X = −2 between the bounds', async () => {
    await press(['up', '2nd', 'trace', '2', 'neg', '5', 'enter', '0', 'enter', 'neg', '1', 'enter']);
    expect(calc().res).toBe('Zero');
    expect(calc().trace!.x).toBe(-2);
  });

  test('calc page: intersect finds where the two graphs meet', async () => {
    await press(['2nd', 'trace', '5', 'enter', 'enter', 'enter']);
    expect(calc().res).toBe('Intersection');
    expect(Math.abs(calc().trace!.x - (1 - Math.sqrt(6)))).toBeLessThan(1e-6);
  });

  test('calc page: minimum finds the vertex (0, −4)', async () => {
    await press(['2nd', 'trace', '3', 'neg', '3', 'enter', '3', 'enter', '1', 'enter']);
    expect(calc().res).toBe('Minimum');
    expect(calc().trace!.x).toBe(0);
    expect(calc().trace!.y).toBe(-4);
  });

  test('calc page: 2nd graph shows a table of values', async () => {
    await press(['2nd', 'graph']);
    expect(calc().screen).toBe('table');
    expect(calc().table![2]!.join()).toBe('2,0,5');
  });

  test('calc page: the window can be changed', async () => {
    await press(['window', 'neg', '5', 'enter']);
    expect(calc().win.xmin).toBe(-5);
  });

  test('calc page: zoom 6 is the standard window, and a key with nothing behind it says so', async () => {
    await press(['zoom', '6', 'prgm']);
    expect(calc().win.xmin).toBe(-10);
    expect(calc().note).toMatch(/PRGM isn’t on this calculator/);
  });

  test('calc page: a mistake shows an error screen', async () => {
    await press(['2nd', 'mode', 'clear', '3', 'add', 'enter']);
    expect(calc().screen).toBe('error');
    expect(calc().error).toMatch(/missing/);
  });

  test('calc page: Goto goes back to fix it', async () => {
    await press(['2']);
    expect(calc().screen).toBe('home');
    expect(calc().entry).toBe('3+');
  });

  test('calc page: the computer’s keyboard types too (x is ×)', async () => {
    calculator().focus();
    await user.keyboard('{Escape}2x3{Enter}');
    expect(calc().shown).toBe('6');
  });

  test('calc page: the functions, history and modes are kept on this device', () => {
    const kept = JSON.parse(localStorage.getItem(KEPT)!);
    expect(kept.ys[0]).toBe('X²−4');
    expect(kept.hist[0].e).toBe('2×3');
    expect(kept.deg).toBe(true);
  });
});
