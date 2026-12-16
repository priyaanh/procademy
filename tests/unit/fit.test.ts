/* The least squares line (src/tools/fit.ts): the slope and intercept, r and R², each point's prediction and
   residual, the cases with no line, and the words for a correlation's strength. */
import { describe, expect, test } from 'vitest';
import { bestFit, strength } from '../../src/tools/fit.ts';

/** hours studied and test scores, the Data tool's example */
const HOURS = [1, 2, 2, 3, 4, 4, 5, 6, 7, 8],
  SCORES = [55, 62, 57, 66, 70, 72, 74, 81, 83, 89];

describe('bestFit', () => {
  test('points on a line give that line, r = 1 and no residuals', () => {
    const f = bestFit([0, 1, 2, 3], [1, 3, 5, 7])!;
    expect(f.slope).toBeCloseTo(2, 12);
    expect(f.intercept).toBeCloseTo(1, 12);
    expect(f.r).toBeCloseTo(1, 12);
    expect(f.r2).toBeCloseTo(1, 12);
    expect(f.residuals.every((v) => Math.abs(v) < 1e-12)).toBe(true);
    expect(f.ssr).toBeCloseTo(0, 12);
  });

  test('a falling line gives a negative slope and r = −1', () => {
    const f = bestFit([1, 2, 3, 4], [10, 7, 4, 1])!;
    expect(f.slope).toBeCloseTo(-3, 12);
    expect(f.intercept).toBeCloseTo(13, 12);
    expect(f.r).toBeCloseTo(-1, 12);
  });

  test('the example: worked by hand from the sums', () => {
    const f = bestFit(HOURS, SCORES)!;
    // x̄ = 42 ÷ 10 = 4.2 and ȳ = 709 ÷ 10 = 70.9; Σ(x − x̄)(y − ȳ) = Σxy − n·x̄·ȳ = 3208 − 2977.8 = 230.2, and Σ(x − x̄)² = Σx² − n·x̄² = 224 − 176.4 = 47.6
    expect(f.n).toBe(10);
    expect(f.meanX).toBeCloseTo(4.2, 12);
    expect(f.meanY).toBeCloseTo(70.9, 12);
    expect(f.slope).toBeCloseTo(230.2 / 47.6, 12);
    expect(f.intercept).toBeCloseTo(70.9 - (230.2 / 47.6) * 4.2, 12);
    expect(f.r!).toBeGreaterThan(0.98);
    expect(f.r2).toBeCloseTo(f.r! * f.r!, 12);
  });

  test('the line goes through (x̄, ȳ), and the residuals add up to zero', () => {
    const f = bestFit(HOURS, SCORES)!;
    expect(f.slope * f.meanX + f.intercept).toBeCloseTo(f.meanY, 10);
    expect(f.residuals.reduce((a, v) => a + v, 0)).toBeCloseTo(0, 10);
  });

  test('each residual is actual − predicted, in the order given', () => {
    const f = bestFit(HOURS, SCORES)!;
    f.residuals.forEach((res, k) => {
      expect(f.predicted[k]).toBeCloseTo(f.slope * HOURS[k]! + f.intercept, 12);
      expect(res).toBeCloseTo(SCORES[k]! - f.predicted[k]!, 12);
    });
  });

  test('the slope is r · s_y ÷ s_x, as the Statistics lesson works it', () => {
    const f = bestFit(HOURS, SCORES)!;
    expect(f.slope).toBeCloseTo((f.r! * f.sy) / f.sx, 10);
  });

  test('no other line has a smaller sum of squared residuals', () => {
    const f = bestFit(HOURS, SCORES)!;
    const ssr = (m: number, b: number) => HOURS.reduce((a, x, k) => a + (SCORES[k]! - (m * x + b)) ** 2, 0);
    expect(ssr(f.slope, f.intercept)).toBeCloseTo(f.ssr, 9);
    for (const [dm, db] of [
      [0.1, 0],
      [-0.1, 0],
      [0, 0.5],
      [0, -0.5],
      [0.2, -1],
    ])
      expect(ssr(f.slope + dm!, f.intercept + db!)).toBeGreaterThan(f.ssr);
  });

  test('large numbers far from zero still fit exactly', () => {
    const xs = [1e6, 1e6 + 1, 1e6 + 2, 1e6 + 3],
      f = bestFit(
        xs,
        xs.map((x) => 0.5 * x + 3),
      )!;
    expect(f.slope).toBeCloseTo(0.5, 9);
    expect(f.r).toBeCloseTo(1, 9);
  });

  test('a longer list’s extra numbers are left out', () => {
    expect(bestFit([1, 2, 3, 4], [2, 4, 6])!.n).toBe(3);
  });

  test('no line: fewer than two pairs, or every x the same', () => {
    expect(bestFit([], [])).toBeNull();
    expect(bestFit([3], [5])).toBeNull();
    expect(bestFit([2, 2, 2], [1, 5, 9])).toBeNull();
  });

  test('every x the same with decimals (0.1 + 0.1 + 0.1 isn’t exactly 0.3): still no line', () => {
    expect(bestFit([0.1, 0.1, 0.1], [61.5, 47.8, 81.8])).toBeNull();
    expect(bestFit([1.1, 1.1, 1.1, 1.1], [1, 2, 3, 5])).toBeNull();
  });

  test('every y the same with decimals: a flat line exactly, no correlation, no residuals', () => {
    const f = bestFit([1, 2, 4], [0.1, 0.1, 0.1])!;
    expect(f.slope).toBe(0);
    expect(f.intercept).toBe(0.1);
    expect(f.r).toBeNull();
    expect(f.r2).toBeNull();
    expect(f.sy).toBe(0);
    expect(f.residuals).toEqual([0, 0, 0]);
  });

  test('points exactly on a line with decimals: the residuals and the intercept are exactly 0, not rounding dust', () => {
    const f = bestFit([1, 2, 3, 4, 5], [0.1, 0.2, 0.3, 0.4, 0.5])!;
    expect(f.intercept).toBe(0);
    expect(f.residuals).toEqual([0, 0, 0, 0, 0]);
    expect(f.ssr).toBe(0);
    expect(bestFit([0.1, 0.2, 0.3, 0.4], [0.3, 0.6, 0.9, 1.2])!.residuals).toEqual([0, 0, 0, 0]);
  });

  test('every y the same: a flat line, with no correlation to work out', () => {
    const f = bestFit([1, 2, 3], [4, 4, 4])!;
    expect(f.slope).toBe(0);
    expect(f.intercept).toBe(4);
    expect(f.r).toBeNull();
    expect(f.r2).toBeNull();
  });
});

describe('strength', () => {
  test('strong from 0.8, moderate from 0.5, weak from 0.15 (as Integrated 1’s correlation questions), else none, whatever the sign', () => {
    expect([0.97, -0.8, 0.79, -0.5, 0.49, 0.15, -0.149, 0].map(strength)).toEqual([
      'strong',
      'strong',
      'moderate',
      'moderate',
      'weak',
      'weak',
      'none',
      'none',
    ]);
  });
});
