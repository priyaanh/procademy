// The geometry lab: bisecting a segment with compass and straightedge, the ruler, erasing points (a lesson's own,
// and one the compass was set from), and transformations with their rules.
import { describe, expect, test } from 'vitest';
import { go } from '../helpers.ts';
import { hook } from './labs-hooks.ts';

interface Lab {
  step: number;
  pts: { name: string; x: number; y: number; on: boolean }[];
  objs: string[];
  meas: string[];
  compass: number | null;
}
interface Moves {
  rule: string;
  after: number[][];
}
const lab = () => hook<Lab>('__geo');
const tool = (t: string) => hook<(t: string) => void>('__geoTool')(t);
const tap = (x: number, y: number) => hook<(x: number, y: number) => void>('__geoTap')(x, y);

describe('construct', () => {
  test('geometry: bisecting a segment with compass and straightedge, each step checked, crossings snapped exactly', async () => {
    await go('#/geometry/construct');
    const h = Math.sqrt(27);
    tool('circ');
    tap(-3, -1);
    tap(3, -1);
    tap(3, -1);
    tap(-3, -1);
    tool('point');
    tap(0.1, -1 + h);
    tap(-0.1, -1 - h);
    tool('line');
    tap(0, -1 + h);
    tap(0, -1 - h);
    expect(lab().step).toBe(4);
    expect(document.querySelector('#main .gl-side .feedback.good')).toBeInTheDocument();
    expect(lab().pts.filter((p) => p.on)).toHaveLength(2);
  });

  test('geometry: the ruler measures 6', () => {
    tool('len');
    tap(-3, -1);
    tap(3, -1);
    expect(lab().meas.some((t) => /= 6$/.test(t))).toBe(true);
  });

  test('geometry: erasing a lesson point keeps the lab working, the lesson waiting, and a new point takes the free name', async () => {
    await go('#/');
    await go('#/geometry/construct');
    expect(() => {
      tool('erase');
      tap(-3, -1);
      tool('point');
      tap(1, 2);
    }).not.toThrow();
    expect(lab().step).toBe(0);
    expect(
      lab()
        .pts.map((p) => p.name)
        .join(),
    ).toBe('B,A');
    expect(Math.abs(lab().pts[1]!.x - 1)).toBeLessThan(0.01);
    expect(Math.abs(lab().pts[1]!.y - 2)).toBeLessThan(0.01);
  });
});

test('geometry: erasing a point the compass was set from closes the compass', async () => {
  await go('#/');
  await go('#/geometry/sketch');
  tool('point');
  tap(-6, 5);
  tap(-3, 5);
  tap(5, -4);
  tool('compass');
  tap(-6, 5);
  tap(-3, 5);
  const openTo = lab().compass;
  tool('erase');
  tap(-6, 5);
  tool('compass');
  tap(5, -4);
  expect(openTo).toBe(3);
  expect(lab().compass).toBeNull();
  expect(lab().objs).not.toContain('circ');
});

describe('transformations', () => {
  const set = (o: Record<string, unknown>) => hook<(o: Record<string, unknown>) => void>('__geoSet')(o);
  const moves = () => hook<Moves>('__geo');

  test('geometry: a reflection across the y-axis, with its rule', async () => {
    await go('#/geometry/transform');
    set({ kind: 'reflect', line: 'y' });
    expect(moves().rule).toBe('(x, y) → (−x, y)');
    expect(moves().after).toEqual([
      [-1, 1],
      [-4, 1],
      [-1, 3],
    ]);
  });

  test('geometry: a 90° turn takes (4, 1) to (−1, 4)', () => {
    set({ kind: 'rotate', deg: 90 });
    expect(moves().after[1]).toEqual([-1, 4]);
  });
});
