// The graphing calculator's own page: a line drawn as it opens, letters as sliders, a line it cannot read and what
// to try, forgiving input, starters, the keypad, shared links, graphs from the tutor, and fractions sent to the tutor
// as readable text.
import { fireEvent, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

const Dw = DRAW,
  S = STORE,
  V = VIEWS;
/** the boxes for each line, in order */
const inputs = () => [...main().querySelectorAll<HTMLInputElement>('.calc-in')];
const line = (n: number) => page().getByRole('textbox', { name: `Line ${n}` });
/** the first graph drawn on the page: what y equals at x */
const yAt = (x: number) => {
  const fig = main().querySelector<HTMLElement>('#calc-graph .viz')!;
  const st = Dw._reg.get(fig.dataset.viz!) as unknown as { spec: { items: { f(x: number): number }[] } };
  return st.spec.items[0]!.f(x);
};
/** the starter buttons above the lines */
const starter = (name: string) =>
  within(page().getByRole('group', { name: 'Start with' })).getByRole('button', { name });
/** press keys on the math keypad, by their names */
async function tap(...keys: string[]) {
  const pad = within(screen.getByRole('group', { name: 'Math keypad' }));
  for (const k of keys) await user.click(pad.getByRole('button', { name: k }));
}

beforeAll(async () => {
  S.reset();
  localStorage.removeItem('procademy.graph.v1');
  await go('#/graph');
});
afterAll(() => localStorage.removeItem('procademy.graph.v1'));

describe('lines and sliders', () => {
  test('calculator: it has its own page', () => {
    const nav = document.querySelector('[data-nav="graph"]');
    if (nav) expect(nav).toHaveClass('active');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent('Graphing calculator');
  });

  test('calculator: it opens with a line drawn and a box for the next', () => {
    expect(main().querySelector('#calc-graph .viz-graph svg path')).toBeInTheDocument();
    expect(main().querySelectorAll('.calc-row').length).toBeGreaterThanOrEqual(2);
  });

  test('calculator: m = 2 and b = 1 become sliders, and y = m x + b is drawn with them', async () => {
    await typeInto(line(1), 'y = m x + b');
    await typeInto(await page().findByRole('textbox', { name: 'Line 2' }), 'm = 2');
    await typeInto(await page().findByRole('textbox', { name: 'Line 3' }), 'b = 1');
    await expect.poll(() => main().querySelectorAll('.calc-slider input').length).toBe(2);
    await expect.poll(() => yAt(1)).toBe(3);
  });

  test('calculator: dragging a slider changes the line and the graph at once', async () => {
    // a range input is dragged, which userEvent can't do: the input event a drag sends
    fireEvent.input(page().getByRole('slider', { name: 'm' }), { target: { value: '-3' } });
    expect(inputs()[1]).toHaveValue('m = -3');
    await expect.poll(() => yAt(1)).toBe(-2);
  });

  test('calculator: a line it cannot read says what to try for that line', async () => {
    await typeInto(await page().findByRole('textbox', { name: 'Line 4' }), 'y = qq +');
    await expect.poll(() => text(main().querySelector('.calc-row.is-error .calc-err'))).toMatch(/ends with “\+”/);
  });

  test('calculator: letters with no value yet get sliders at a tap', async () => {
    await typeInto(line(4), 'y = p x + q');
    await user.click(await page().findByRole('button', { name: 'Add sliders for p and q' }));
    await expect.poll(() => inputs().map((x) => x.value)).toEqual(expect.arrayContaining(['p = 1', 'q = 1']));
    expect(main().querySelector('.calc-row.is-error')).not.toBeInTheDocument();
  });

  test('calculator: forgiving input (2x + 1 alone, x², √x, f(x) =), and hints for what it can’t read', () => {
    const forgiven = ['2x+1', 'x²−4', 'f(x) = 3x − 2', 'y=√x', 'y = sqrt(x)', '(x+1)(x−2)', 'y ≥ |x|', 'Y = 2X + 1'];
    expect(Dw.lineStatus(forgiven)).toEqual(forgiven.map(() => 'ok'));
    expect(CALC.hint('y = (x + 1', []).text).toMatch(/Close the parenthesis/);
    expect(CALC.hint('= 2x', []).text).toMatch(/Put y in front/);
  });
});

describe('starters and the keypad', () => {
  test('calculator: a starter loads with one tap, with its sliders', async () => {
    await user.click(page().getByRole('button', { name: 'Clear' }));
    await user.click(starter('A parabola'));
    const want = CALC.STARTERS[1]![2].split('\n');
    await expect
      .poll(() =>
        inputs()
          .slice(0, want.length)
          .map((x) => x.value),
      )
      .toEqual(want);
    expect(main().querySelectorAll('.calc-slider')).toHaveLength(3);
  });

  test('calculator: a second starter is added to the graph', async () => {
    await user.click(starter('Two lines meeting'));
    await expect.poll(() => main().querySelectorAll('.calc-row.is-ok').length).toBe(3);
    expect(main().querySelectorAll('.calc-slider')).toHaveLength(3);
  });

  test('calculator: the keypad types at the cursor, and the line is drawn', async () => {
    inputs().at(-1)!.focus();
    await tap('2', 'x', 'plus', '1');
    expect(screen.getByRole('group', { name: 'Math keypad' })).toBeInTheDocument();
    await expect
      .poll(() =>
        inputs()
          .find((x) => x.value === '2x + 1')
          ?.closest('.calc-row')
          ?.classList.contains('is-ok'),
      )
      .toBe(true);
  });

  test('calculator: keypad keys like √ put the cursor inside their parentheses', async () => {
    inputs().at(-1)!.focus();
    await tap('y', 'equals', 'square root', 'x', 'move right', 'plus', 'x', 'squared');
    await expect.poll(() => inputs().map((x) => x.value)).toContain('y = √(x) + x²');
  });
});

describe('links, the tutor', () => {
  test('calculator: a shared link opens its graph', async () => {
    await user.click(page().getByRole('button', { name: 'Clear' }));
    await go('#/graph/' + Dw.encode('x^2 + y^2 = 25\npoint (3, 4)'));
    expect(inputs()[0]).toHaveValue('x^2 + y^2 = 25');
    expect(location.hash).toBe('#/graph');
  });

  test('calculator: every graph the tutor draws can be opened in it', () => {
    const root = document.getElementById('root')!;
    root.innerHTML = TUTOR.render('```graph\ny = 2x\n```');
    expect(root.querySelector('a.viz-btn[href^="#/graph/"]')).toBeInTheDocument();
    root.innerHTML = '';
  });

  test('tutor: questions reach it as readable text (fractions used to arrive as "23")', () => {
    expect(V._h.plain(`Add ${M.frac(2, 3)} and ${M.mixed(5, 4)}.`)).toBe('Add 2/3 and 1 1/4.');
  });
});

test('graphing: leaving the page straight after typing leaves nothing running that breaks', async () => {
  await go('#/graph');
  await typeInto(line(1), 'y = 2x + 3');
  // gone before the graph's 120 ms wait after the last key is up: an error thrown when that wait ends fails the run
  // (Vitest reports it as an unhandled error)
  await go('#/settings');
  await tick(400);
  expect(location.hash).toBe('#/settings');
});
