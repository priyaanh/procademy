// Drawings (DRAW): expressions read safely, graphs drawn from a request with their key points, graph blocks in an
// answer (a key, tables, code, charts, "Drawing…" while it arrives), zooming, hiding a line, number lines, box plots
// and fraction models. (Pointing at the graph needs real layout: tests/e2e/scenarios/drawings/graph-pointing.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, describe, expect, test } from 'vitest';
import { text, user } from '../helpers/index.ts';

const D = DRAW;
/** an expression read as a function of x, worked out at x */
const valueAt = (expr: string, x: number) => (D.compile(expr) as unknown as (x: number) => number)(x);
const root = document.getElementById('root')!;
const draw = (answer: string) => {
  root.innerHTML = TUTOR.render(answer);
  return root;
};

afterAll(() => {
  root.innerHTML = '';
});

test('draw: expressions read with implied multiplication, powers and |x|', () => {
  expect(valueAt('2x + 1', 3)).toBe(7);
  expect(valueAt('-x^2', 3)).toBe(-9);
  expect(valueAt('2(x+1)(x-1)', 2)).toBe(6);
  expect(valueAt('|x - 3|', 1)).toBe(2);
});

test('draw: anything that is not math is refused, never run', () => {
  for (const e of ['2x+', 'alert(1)', 'x)', 'constructor', 'window.close()']) expect(() => D.compile(e), e).toThrow();
});

test('draw: a request to graph is drawn from the question itself', () => {
  expect(D.fromRequest('graph y = 2x + 1 and y = -x + 4')).toBe('```graph\ny = 2x + 1\ny = -x + 4\n```');
  expect(D.fromRequest('what is slope?')).toBeNull();
});

test('draw: key points are found: where lines meet, and the intercepts', () => {
  const g2 = D.parseGraph('y = 2x + 1\ny = -x + 4'),
    kp = D.keyPoints(g2, D.defaultView(g2));
  expect(kp.some((k) => /intersection/.test(k.name) && k.x === 1 && k.y === 3)).toBe(true);
  expect(kp.some((k) => /y-intercept/.test(k.name) && k.x === 0 && k.y === 1)).toBe(true);
});

test('draw: a graph block becomes a graph with a key; tables and other code show as such', () => {
  const r = draw(
    'Here:\n```graph\ny = 2x + 1\ny = -x + 4\n```\n| x | y |\n|---|---|\n| 0 | 1 |\n```python\nprint(1)\n```',
  );
  expect(r.querySelector('figure.viz-graph svg path')).toBeInTheDocument();
  expect(r.querySelectorAll('.viz-key')).toHaveLength(2);
  expect(r.querySelector('.md-table table td')).toBeInTheDocument();
  expect(text(r.querySelector('pre.code'))).toMatch(/print/);
});

test('draw: a chart written in a graph block, with units, is still drawn as a chart', () => {
  const r = draw('```graph\nbar\nSpider: 8 legs\nDog: 4 legs\nBird: 2 legs\n```');
  expect(r.querySelector('.viz-chart svg rect')).toBeInTheDocument();
  expect(r.querySelector('pre')).not.toBeInTheDocument();
});

test('draw: a block still arriving shows "Drawing…", not raw lines', () => {
  const r = draw('Drawing:\n```graph\ny = 2x');
  expect(r.querySelector('.viz-wait')).toBeInTheDocument();
  expect(text(r)).not.toMatch(/y = 2x/);
});

describe('a graph of two lines', () => {
  const fig = () => root.querySelector<HTMLElement>('figure.viz')!;
  const view = () => D._reg.get(fig().dataset.viz!)!.view!;
  const width = () => view().x1 - view().x0;
  let w0 = 0;

  test('draw: + zooms in', async () => {
    draw('```graph\ny = 2x + 1\ny = -x + 4\n```');
    w0 = width();
    await user.click(within(fig()).getByRole('button', { name: 'Zoom in' }));
    expect(Math.abs(width() - w0 * 0.6)).toBeLessThan(1e-9);
  });

  test('draw: Reset goes back to the first view', async () => {
    await user.click(within(fig()).getByRole('button', { name: 'Reset view' }));
    expect(Math.abs(width() - w0)).toBeLessThan(1e-9);
  });

  test('draw: a line can be hidden from its key', async () => {
    const paths0 = fig().querySelectorAll('svg path').length;
    const key = () => fig().querySelector<HTMLElement>('[data-vz="toggle"]')!;
    await user.click(key());
    expect(key()).toHaveAttribute('aria-pressed', 'false');
    expect(fig().querySelectorAll('svg path').length).toBeLessThan(paths0);
    await user.click(key());
  });
});

test('draw: number lines, box plots (with the quartiles the lessons use) and fraction models', () => {
  const r = draw(
    '```numberline\n-1 <= x < 4\njump 2 to -3 "-5"\n```\n```chart\nbox\nvalues: 4, 9, 7, 12, 5, 8, 15\n```\n```fraction\n3/4\n```',
  );
  expect(r.querySelector('.viz-numberline svg')).toBeInTheDocument();
  expect(r.querySelector('.viz-chart svg')).toBeInTheDocument();
  expect(text(r.querySelector('.viz-note'))).toMatch(/Q1 5 · median 8 · Q3 12/);
  expect(r.querySelector('.viz-fraction svg')).toBeInTheDocument();
});
