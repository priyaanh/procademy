/* The least squares regression line through pairs of numbers (the Data tool's Pairs, src/tools/data.ts): the line
   ŷ = mx + b that makes the sum of the squared residuals as small as possible, as Integrated 1 and Statistics teach
   it, with the correlation r, R², and each point's prediction and residual (actual − predicted).

   The slope is Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)², worked from the distances to the means so long lists of large numbers
   stay exact enough, and the line goes through (x̄, ȳ), so b = ȳ − m·x̄. The same slope is r · s_y ÷ s_x, the form
   the Statistics lesson uses (s: the sample standard deviation, dividing by n − 1). */

export interface Fit {
  /** how many pairs */
  n: number;
  meanX: number;
  meanY: number;
  /** the sample standard deviations of x and y (dividing by n − 1) */
  sx: number;
  sy: number;
  /** ŷ = slope·x + intercept */
  slope: number;
  intercept: number;
  /** the correlation, from −1 to 1; null when every y is the same (the line is flat and nothing varies to explain) */
  r: number | null;
  /** r², the share of the variation in y the line accounts for; null with r */
  r2: number | null;
  /** each point's predicted y and its residual (actual − predicted), in the order given */
  predicted: number[];
  residuals: number[];
  /** the sum of the squared residuals: the least squares line has the smallest of any line */
  ssr: number;
}

/** the least squares line through the pairs (xs[k], ys[k]); a longer list's extra numbers are left out. null with
    fewer than two pairs, or when every x is the same (a vertical line has no slope) */
export function bestFit(xs: readonly number[], ys: readonly number[]): Fit | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  const x = xs.slice(0, n),
    y = ys.slice(0, n);
  const meanX = x.reduce((a, v) => a + v, 0) / n,
    meanY = y.reduce((a, v) => a + v, 0) / n;
  let sxx = 0,
    syy = 0,
    sxy = 0;
  for (let k = 0; k < n; k++) {
    const dx = x[k]! - meanX,
      dy = y[k]! - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx,
    intercept = meanY - slope * meanX;
  const predicted = x.map((v) => slope * v + intercept),
    residuals = y.map((v, k) => v - predicted[k]!);
  const r = syy === 0 ? null : Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  return {
    n,
    meanX,
    meanY,
    sx: Math.sqrt(sxx / (n - 1)),
    sy: Math.sqrt(syy / (n - 1)),
    slope,
    intercept,
    r,
    r2: r === null ? null : r * r,
    predicted,
    residuals,
    ssr: residuals.reduce((a, v) => a + v * v, 0),
  };
}

export type Strength = 'strong' | 'moderate' | 'weak' | 'none';

/** how strong a straight-line association r shows, by its size (the lessons call 0.8 and up strong, and 0.15 to 0.35
    weak): strong from 0.8, moderate from 0.5, weak from 0.2, and below that no straight-line pattern */
export function strength(r: number): Strength {
  const a = Math.abs(r);
  return a >= 0.8 ? 'strong' : a >= 0.5 ? 'moderate' : a >= 0.2 ? 'weak' : 'none';
}
