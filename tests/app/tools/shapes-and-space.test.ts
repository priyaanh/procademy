// Shapes and space: areas, circles in terms of π, prisms, pyramids, cylinders, cones and spheres, the triangle
// builder and angle pairs; the page (a link opens a shape, typing works it out again, the circle's diameter, the
// triangle's sliding corner, sides that can't meet); and the skills and CPM lessons that offer it.
import { fireEvent, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user, hook } from '../helpers/index.ts';
import { offers, offersAny } from '../helpers/tools.ts';

const S = STORE;
const sv = (k: string, v: number[], u?: string) => SHAPES.solve(k, v, u as string);
type Hook = Record<string, number | string | boolean | number[] | undefined>;
const hookOf = (k: string, v: number[]) => sv(k, v).hook as Hook;

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('working it out', () => {
  test('shapes: areas of a rectangle, a triangle (wherever its top is), a trapezoid and a frame', () => {
    expect(hookOf('rect', [8, 5]).area).toBe(40);
    expect(hookOf('rect', [8, 5]).perimeter).toBe(26);
    expect(hookOf('tri', [10, 6, 50]).area).toBe(30);
    expect(hookOf('tri', [10, 6, 0]).area).toBe(30);
    expect(hookOf('trap', [6, 10, 4]).area).toBe(32);
    expect(hookOf('frame', [12, 9, 8, 5]).area).toBe(68);
  });

  test('shapes: a circle in terms of π, and rounded with π and with 3.14', () => {
    const c5 = sv('circle', [5]).res!;
    expect(c5[0]![1]).toMatch(/^25π/);
    expect(c5[1]![1]).toMatch(/^10π/);
    expect(sv('circle', [2.5]).res![0]![1]).toMatch(/^6\.25π/);
    expect(c5[0]![2]).toMatch(/78\.54/);
    expect(c5[0]![2]).toMatch(/78\.5\b/);
  });

  test('shapes: volume and surface area of prisms and a pyramid', () => {
    expect(hookOf('box', [5, 3, 4]).volume).toBe(60);
    expect(hookOf('box', [5, 3, 4]).surface).toBe(94);
    expect(hookOf('triprism', [6, 4, 10, 1]).volume).toBe(120);
    expect(hookOf('pyramid', [6, 4]).volume).toBe(48);
    expect(hookOf('pyramid', [6, 4]).surface).toBe(96);
  });

  test('shapes: cylinders, cones and spheres exactly (32/3 π stays a fraction)', () => {
    expect(sv('cyl', [3, 8]).res![0]![1]).toMatch(/^72π/);
    expect(sv('cyl', [3, 8]).res![1]![1]).toMatch(/^66π/);
    expect(sv('cone', [3, 4]).res![1]![1]).toMatch(/^24π/);
    expect(sv('sphere', [3]).res![0]![1]).toMatch(/^36π/);
    expect(sv('sphere', [2]).res![0]![1]).toMatch(
      /<span class="frac"><span class="num">32<\/span><span class="den">3<\/span><\/span>π/,
    );
  });

  test('shapes: the triangle builder sorts triangles by sides and angles, and 3, 4, 8 (or 3, 4, 7) can’t be one', () => {
    const t345 = hookOf('sides', [3, 4, 5]),
      t567 = hookOf('sides', [5, 6, 7]);
    expect(t345.triangle).toBeTruthy();
    expect(t345.byAngles).toBe('right');
    expect(Math.abs((t345.angles as number[])[2]! - 90)).toBeLessThan(1e-9);
    expect(t567.byAngles).toBe('acute');
    expect(t567.bySides).toBe('scalene');
    expect(hookOf('sides', [2, 2, 2]).bySides).toBe('equilateral');
    expect(hookOf('sides', [3, 4, 8]).triangle).toBe(false);
    expect(hookOf('sides', [3, 4, 7]).triangle).toBe(false);
  });

  test('shapes: angle pairs, and clear messages for numbers that don’t work', () => {
    expect(hookOf('angle', [50]).complement).toBe(40);
    expect(hookOf('angle', [50]).supplement).toBe(130);
    expect(hookOf('angle', [120]).type).toBe('obtuse');
    expect(hookOf('angle', [90]).type).toBe('right');
    expect(sv('angle', [400]).error).toMatch(/between 0° and 360°/);
    expect(sv('frame', [5, 5, 6, 2]).error).toMatch(/smaller/);
    expect(sv('rect', [0, 3]).error).toMatch(/greater than 0/);
  });
});

describe('the page', () => {
  type Shapes = { kind: string; volume?: number; area?: number; perimeter?: number; unit?: string; triangle?: boolean };
  const shapes = () => hook<Shapes>('shapes');
  const kind = (name: string) => user.click(page().getByRole('button', { name }));

  test('shapes page: a link opens a prism in centimetres, drawn with hidden edges, with its net and a table of faces', async () => {
    await go('#/shapes/box/5_3_4_cm');
    expect(shapes().kind).toBe('box');
    expect(shapes().volume).toBe(60);
    expect(shapes().unit).toBe('cm');
    expect(main().querySelectorAll('.sh-net')).toHaveLength(6);
    expect(text(main())).toMatch(/60 cm³/);
    expect(main().querySelectorAll('.sh-faces tbody tr')).toHaveLength(3);
    expect(main().querySelector('.sh-hid')).toBeInTheDocument();
  });

  test('shapes page: typing a new length works it out again and updates the link (and the badge flag)', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Length' }), '10');
    await waitFor(() => expect(shapes().volume).toBe(120));
    expect(location.hash).toBe('#/shapes/box/10_3_4_cm');
    expect(S.get().flags?.shapes).toBeTruthy();
  });

  test('shapes page: switch to a circle and type the diameter; the radius follows', async () => {
    await kind('Circle');
    await typeInto(page().getByRole('textbox', { name: 'Diameter' }), '10');
    await waitFor(() => expect(Math.abs(shapes().area! - 25 * Math.PI)).toBeLessThan(1e-9));
    expect(shapes().kind).toBe('circle');
    expect(page().getByRole('textbox', { name: 'Radius' })).toHaveValue('5');
  });

  test('shapes page: sliding the top corner keeps the area and changes the perimeter', async () => {
    await kind('Triangle');
    const p0 = shapes().perimeter!;
    // a slider is dragged, not typed: set where it stops, as dragging would
    fireEvent.input(page().getByRole('slider', { name: 'Slide the top corner' }), { target: { value: '0' } });
    await waitFor(() => expect(shapes().perimeter).toBeGreaterThan(p0));
    expect(shapes().area).toBe(30);
    expect(text(main())).toMatch(/right triangle/);
  });

  test('shapes page: three sides that can’t meet are drawn with the gap', async () => {
    await go('#/shapes/sides/3_4_8');
    expect(shapes().triangle).toBe(false);
    expect(text(main().querySelector('#sh-fig'))).toMatch(/gap/);
  });
});

test('tools: circles and CPM 9.2.4 offer the right shape; factoring cubes doesn’t', async () => {
  await go('#/skill/math7.circles');
  expect(offers('#/shapes/circle')).toBe(true);
  await go('#/cpm/cc2/9.2.4');
  expect(offers('#/shapes/triprism')).toBe(true);
  await go('#/skill/alg2.factor-cubes');
  expect(main().querySelector('.hero')).toBeInTheDocument();
  expect(offersAny('#/shapes')).toBe(false);
});
