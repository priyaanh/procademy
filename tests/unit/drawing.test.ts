// The scratch pad's lines and the popup's moving and resizing, worked out with no page (src/practice/drawing-strokes.ts,
// src/ui/floating.ts). Drawing with a real pointer: tests/e2e/scenarios/practice/drawing-page.e2e.ts.
import { describe, expect, test } from 'vitest';
import { extent, INKS, inkColor, lineWidth } from '../../src/practice/drawing-strokes.ts';
import { inRoom, pulled } from '../../src/ui/floating.ts';

const room = { w: 1200, h: 800, minW: 440, minH: 470 };
const box = { x: 200, y: 100, w: 700, h: 600 };

describe('lines', () => {
  test('ink is dark on light paper and light on dark; a color picked by hand stays as it is', () => {
    expect(inkColor('ink', false)).not.toBe(inkColor('ink', true));
    expect(inkColor('#12ab9f', true)).toBe('#12ab9f');
    expect(new Set(INKS.map((i) => i.light)).size).toBe(INKS.length);
  });
  test('a pen pressed harder draws bolder, and a quick line is finer', () => {
    expect(lineWidth(6, 0, 1)).toBeGreaterThan(lineWidth(6, 0, 0.2));
    expect(lineWidth(6, 5, null)).toBeLessThan(lineWidth(6, 0, null));
  });
  test('the drawing’s edges count the ink, not where the eraser went', () => {
    expect(
      extent([
        { c: 'ink', p: [10, 20, 40, 100, 50, 40] },
        { c: 'ink', e: 1, p: [900, 900, 480] },
      ]),
    ).toEqual({ right: 102, bottom: 52 });
  });
});

describe('a popup that floats', () => {
  test('each side moves alone, and the side across from it stays', () => {
    expect(pulled(box, 'e', 50, 99, room)).toEqual({ ...box, w: 750 });
    expect(pulled(box, 's', 99, 40, room)).toEqual({ ...box, h: 640 });
    expect(pulled(box, 'w', -50, 99, room)).toEqual({ ...box, x: 150, w: 750 });
    expect(pulled(box, 'n', 99, 30, room)).toEqual({ ...box, y: 130, h: 570 });
  });
  test('a corner moves both of its sides', () => {
    expect(pulled(box, 'nw', -20, -10, room)).toEqual({ x: 180, y: 90, w: 720, h: 610 });
    expect(pulled(box, 'se', 20, 10, room)).toEqual({ ...box, w: 720, h: 610 });
  });
  test('it stops at its smallest size and at the screen’s edges', () => {
    expect(pulled(box, 'w', 900, 0, room)).toEqual({ ...box, x: 460, w: 440 });
    expect(pulled(box, 'nw', -900, -900, room)).toEqual({ x: 8, y: 8, w: 892, h: 692 });
    expect(pulled(box, 'se', 900, 900, room)).toEqual({ ...box, w: 992, h: 692 });
  });
  test('on a smaller screen it is brought back onto it', () => {
    const b = inRoom({ x: 900, y: 700, w: 1100, h: 780 }, { ...room, w: 800, h: 600 });
    expect(b).toEqual({ x: 8, y: 8, w: 784, h: 584 });
  });
});
