// The labels in the tools' drawings stay inside the picture and clear of each other: a percent ruler's end amounts,
// a fraction number line's first mark, a triangle's height beside the right edge, a leap line's numbers, a tilted
// balance's peg numbers, a transformation's point names and the probability bars' outcomes. jsdom has no layout, so a
// label's width is estimated from its letters, as the drawings themselves do (the glossary's pictures are measured in
// the browser: tests/e2e/scenarios/layout/glossary-pictures.e2e.ts).
import { beforeAll, describe, expect, test } from 'vitest';
import { edgeLabel } from '../../../src/tools/edge-label.ts';
import { go, main } from '../helpers/index.ts';

beforeAll(() => STORE.reset());

/** each line of a label (a text, or each of its tspans) with its left and right ends, its letters each `px` wide */
function extents(t: SVGTextElement, px: number) {
  const parts = t.querySelectorAll('tspan').length ? [...t.querySelectorAll('tspan')] : [t];
  return parts.map((p) => {
    const x = Number(p.getAttribute('x') ?? t.getAttribute('x')),
      w = (p.textContent ?? '').length * px,
      anchor = t.getAttribute('text-anchor') || 'start';
    const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    return { text: p.textContent ?? '', left, right: left + w };
  });
}
const viewWidth = (svg: SVGSVGElement) => Number(svg.getAttribute('viewBox')!.split(' ')[2]);
const viewHeight = (svg: SVGSVGElement) => Number(svg.getAttribute('viewBox')!.split(' ')[3]);
/** the labels (by class) of the drawing, each line's ends, that run past the picture's left or right edge */
function outside(svg: SVGSVGElement, sel: string, px: number) {
  const w = viewWidth(svg);
  return [...svg.querySelectorAll<SVGTextElement>(sel)]
    .flatMap((t) => extents(t, px))
    .filter((e) => e.left < 0 || e.right > w)
    .map((e) => e.text);
}

describe('a label at the edge of a drawing', () => {
  test('edgeLabel: centered where it fits, else ending at the right edge or starting at the left one', () => {
    expect(edgeLabel(100, 'abcd', 8, 360)).toBe('x="100.0" text-anchor="middle"');
    expect(edgeLabel(340, 'abcdef', 8, 360)).toBe('x="358" text-anchor="end"');
    expect(edgeLabel(10, 'abcdef', 8, 360)).toBe('x="2" text-anchor="start"');
  });
});

describe('labels in the tools’ drawings', () => {
  test('percent ruler: the amounts at both ends of a long ruler stay inside it ($1,000,000.00)', async () => {
    await go('#/percent/interest/250000_7.5_40');
    const svg = main().querySelector<SVGSVGElement>('#pc-fig svg.pc-ruler')!;
    expect(svg.textContent).toContain('$1,000,000.00');
    expect(outside(svg, 'text.pc-amt', 7.4)).toEqual([]);
    expect(outside(svg, 'text.pc-pct', 8.2)).toEqual([]);
  });

  test('fraction number line: a mark at 0 keeps its whole label (1/1000)', async () => {
    await go('#/fractions/div/1-1000_1000');
    const svg = main().querySelector<SVGSVGElement>('#fr-fig svg.fr-svg')!;
    expect(svg.textContent).toContain('1/1000');
    expect(outside(svg, 'text.fr-lab', 7.8)).toEqual([]);
  });

  test('triangle: the height beside a top past the base’s end is inside the picture, clear of its dashed line', async () => {
    await go('#/shapes/tri/9_4_140_ft');
    const svg = main().querySelector<SVGSVGElement>('#sh-fig svg.sh-svg')!;
    const h = [...svg.querySelectorAll<SVGTextElement>('text.sh-lab')].find((t) => t.textContent === 'h = 4 ft')!;
    const [line] = extents(h, 7.8);
    expect(line!.right).toBeLessThanOrEqual(viewWidth(svg));
    const dash = svg.querySelector('line.sh-dash')!;
    expect(line!.left).toBeGreaterThan(Number(dash.getAttribute('x1')));
  });

  test('leap: the numbers under the line never run into each other', async () => {
    await go('#/leap/day/2026-10-14');
    const svg = main().querySelector<SVGSVGElement>('#lp-line svg, svg#lp-line')!;
    const row = [...svg.querySelectorAll<SVGTextElement>('text.lp-num')]
      .filter((t) => t.getAttribute('y') === svg.querySelector('text.lp-num')!.getAttribute('y'))
      .flatMap((t) => extents(t, 7.5))
      .sort((a, b) => a.left - b.left);
    expect(row.length).toBeGreaterThan(3);
    const touching = row.slice(1).filter((e, k) => e.left < row[k]!.right + 1);
    expect(touching.map((e) => e.text)).toEqual([]);
  });

  test('balance: tilted all the way (12°), the numbers under the beam are still inside the picture', async () => {
    await go('#/balance/daily');
    const svg = main().querySelector<SVGSVGElement>('#bl-scene svg.bl-svg')!;
    const lowest = Math.max(
      ...[...svg.querySelectorAll<SVGTextElement>('text.bl-num')].flatMap((t) => {
        const dx = Number(t.getAttribute('x')) - 200,
          dy = Number(t.getAttribute('y')) + 3 - 137; // the bottom of the number, from the beam's pivot
        return [12, -12].map((deg) => {
          const r = (deg * Math.PI) / 180;
          return 137 + dx * Math.sin(r) + dy * Math.cos(r);
        });
      }),
    );
    expect(lowest).toBeLessThanOrEqual(viewHeight(svg));
  });

  test('transformations: an image point on a point of the shape has its own name, not printed over the other', async () => {
    await go('#/geometry/transform');
    const names = [...main().querySelectorAll<SVGTextElement>('svg.gl-svg text.gl-name')].map(
      (t) => `${t.getAttribute('x')},${t.getAttribute('y')}`,
    );
    expect(names.length).toBe(6);
    expect(new Set(names).size).toBe(names.length);
  });

  test('probability: two draws name each bar in full, each different ("Red" over "then Blue")', async () => {
    await go('#/chance/draw2');
    const bars = [...main().querySelectorAll<SVGTextElement>('#ch-results svg.ch-bars text.ch-tick')].filter((t) =>
      t.querySelector('tspan'),
    );
    const names = bars.map((t) => [...t.querySelectorAll('tspan')].map((s) => s.textContent).join(' '));
    expect(names).toContain('Red then Blue');
    expect(names.some((n) => n.includes('…'))).toBe(false);
    expect(new Set(names).size).toBe(names.length);
    // and the lines of neighbors stay apart
    const lines = bars.map((t) => extents(t, 6.2));
    for (let k = 1; k < lines.length; k++)
      for (const [a, b] of lines[k]!.map((l, j) => [lines[k - 1]![j]!, l] as const))
        expect(b.left).toBeGreaterThan(a.right);
  });
});
