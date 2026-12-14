// The graphing engine and page: named functions and their values, pieces, polar and parametric curves, degrees,
// overlapping inequalities, graphs in words, tables pasted as points; then on the page a value beside its line, Play
// on a slider, the grid and angles, the graph in words and traced with the arrow keys, and a graph sent to a note.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, page, text, tick, typeInto, user } from '../helpers.ts';
import { hook } from './labs-hooks.ts';

const Dw = DRAW,
  V = VIEWS;

describe('the graphing engine', () => {
  test('graphing: f(x) can be named and evaluated, exactly where it is a fraction', () => {
    expect(Dw.values(['f(x) = x^2 - 1', 'f(3)', 'g(x) = f(x) + 1', 'g(1/2)', 'y = 2'])).toEqual([
      null,
      '= 8',
      null,
      '= 1/4',
      null,
    ]);
    expect(Dw.lineStatus(['f(x) = x^2', 'f(4)']).join()).toBe('ok,value');
  });

  test('graphing: a function in pieces, with an “otherwise” piece', () => {
    const pwg = Dw.parseGraph('y = {x < 0: -x, 0 <= x < 2: x^2, 1}').items[0] as unknown as {
      pieces: unknown[];
      f(x: number): number;
    };
    expect(pwg.pieces).toHaveLength(3);
    expect(pwg.f(-3)).toBe(3);
    expect(pwg.f(0)).toBe(0);
    expect(pwg.f(1.5)).toBe(2.25);
    expect(pwg.f(2)).toBe(1);
    expect(pwg.f(7)).toBe(1);
  });

  test('graphing: polar and parametric curves', () => {
    const cv2 = Dw.parseGraph('r = 2 sin(3θ)\n(3cos t, 2sin t)').items as unknown as {
      type: string;
      pts: number[][];
    }[];
    expect(cv2).toHaveLength(2);
    for (const it of cv2) expect(it.type).toBe('curve');
    expect(cv2[1]!.pts.some((q) => Math.abs(q[0]! - 3) < 1e-9 && Math.abs(q[1]!) < 1e-9)).toBe(true);
  });

  test('graphing: trig in degrees is exact at the special angles, and opens from −360 to 360', () => {
    type Fn = { f(x: number): number };
    const dg = Dw.parseGraph('degrees\ny = sin(x)').items[0] as unknown as Fn,
      rg = Dw.parseGraph('y = sin(x)').items[0] as unknown as Fn;
    expect(dg.f(90)).toBe(1);
    expect(Math.abs(dg.f(180))).toBe(0); // sin 180° is exactly 0 (the engine gives −0)
    expect(dg.f(30)).toBe(0.5);
    expect(Math.abs(rg.f(Math.PI / 2) - 1)).toBeLessThan(1e-12);
    expect(Dw.defaultView(Dw.parseGraph('degrees\ny = sin(x)')).x1).toBe(360);
  });

  test('graphing: where two inequalities are both true is found (and only then)', () => {
    expect(Dw.overlaps('y < 2x - 1\ny >= -x - 3')).toBeTruthy();
    expect(Dw.overlaps('y > x + 30\ny < x')).toBeFalsy();
    expect(Dw.overlaps('y < 2x')).toBeFalsy();
  });

  test('graphing: each graph is described in words, saying “about” when a number is rounded', () => {
    const wd = Dw.words('y = 2x + 1\ny = x^2 - 4');
    expect(wd).toMatch(/y = 2x \+ 1 is a line with slope 2/);
    expect(wd).toMatch(/crosses the y-axis at \(0, 1\)/);
    expect(wd).toMatch(/minimum at \(0, −4\)/);
    expect(wd).toMatch(/meet at \(about −1\.449/);
  });

  test('graphing: a table pasted from a spreadsheet becomes points, with its headers as axis names', () => {
    expect(CALC.pointsFromTable('Hours\tCost\n1\t3.50\n2\t5\n3\t$7.25')).toEqual({
      pts: [
        [1, 3.5],
        [2, 5],
        [3, 7.25],
      ],
      xl: 'Hours',
      yl: 'Cost',
    });
    expect(CALC.pointsFromTable('hello\nthere')).toBeNull();
  });
});

describe('the graphing page', () => {
  interface GraphState {
    playing(): number | null;
    lines(): string[];
  }
  const graph = () => hook<GraphState>('__calc');
  const line = (n: number) => page().getByRole('textbox', { name: `Line ${n}` });
  const figure = () => document.querySelector<HTMLElement>('#calc-graph .viz')!;

  beforeAll(async () => {
    localStorage.removeItem('procademy.graph.v1');
    localStorage.removeItem('procademy.toolprefs.v1');
    await go('#/graph');
  });
  afterAll(() => {
    localStorage.removeItem('procademy.graph.v1');
    localStorage.removeItem('procademy.toolprefs.v1');
  });

  test('graphing page: f(3) shows its value beside the line', async () => {
    await typeInto(line(1), 'f(x) = x^2 - 1');
    await typeInto(line(2), 'f(3)');
    await expect.poll(() => text(document.querySelector('#main .calc-row.is-value .calc-val'))).toBe('= 8');
  });

  test('graphing page: Play moves a slider by itself, and stops', async () => {
    await typeInto(await page().findByRole('textbox', { name: 'Line 3' }), 'a = 2');
    await typeInto(await page().findByRole('textbox', { name: 'Line 4' }), 'y = a x');
    const play = await page().findByRole('button', { name: 'Play a' });
    await user.click(play);
    await expect.poll(() => graph().playing() ?? 0, { timeout: 3000 }).toBeGreaterThan(2);
    await user.click(page().getByRole('button', { name: 'Play a' }));
    await expect.poll(() => graph().playing()).toBeNull();
    expect(line(3)).not.toHaveValue('a = 2');
  });

  test('graphing page: the grid can be lighter or denser, and angles can be in degrees', async () => {
    await user.click(page().getByRole('tab', { name: 'Grid and angles' }));
    await user.click(within(page().getByRole('radiogroup', { name: 'Grid' })).getByRole('radio', { name: 'Dense' }));
    await user.click(page().getByRole('tab', { name: 'Grid and angles' }));
    await user.click(
      within(page().getByRole('radiogroup', { name: 'Angles' })).getByRole('radio', { name: 'Degrees' }),
    );
    expect(V.tools.pref!('graph').grid).toBe('dense');
    expect(graph().lines()).toContain('degrees');
    expect((Dw._reg.get(figure().dataset.viz!) as unknown as { grid: string }).grid).toBe('dense');
  });

  test('graphing page: the graph can take the focus, and is described in words', () => {
    const fig = figure();
    expect(within(fig).getByRole('application', { name: /^Graph\./ })).toHaveAttribute('tabindex', '0');
    expect(fig.querySelector('.viz-desc')!.textContent).toMatch(/A graph showing x from/);
  });

  test('graphing page: the arrow keys trace a curve and read out the point', async () => {
    // the graph is drawn again 120 ms after the last key typed (Play above can finish sooner): trace the graph the page
    // settles on, not one about to be replaced
    await tick(150);
    const fig = figure();
    within(fig)
      .getByRole('application', { name: /^Graph\./ })
      .focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(fig.querySelector('.viz-say')!.textContent).toMatch(/\(/);
    expect(fig.querySelector('.vz-hover circle')).toBeInTheDocument();
  });

  test('graphing page: a graph can go into a note on a lesson', async () => {
    await user.click(page().getByRole('button', { name: 'Add to my notes' }));
    const form = document.querySelector('#calc-note-form select'),
      none = /Notes go with a lesson/.test(text(document.getElementById('calc-send-box')));
    expect(Boolean(form) || none).toBe(true);
  });
});
