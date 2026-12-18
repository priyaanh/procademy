// Scalar probability distributions used by the calculator's DISTR menu and graphing screen.
const EPS = 4e-15;
const TINY = 1e-300;
const LIMIT = 10_000;
const clamp = (p: number) => Math.max(0, Math.min(1, p));
const positive = (n: number) => n > 0 && Number.isFinite(n);
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const probability = (p: number) => p >= 0 && p <= 1;

// Lanczos approximation for log Γ. All callers use positive arguments.
const LANCZOS = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
  -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];
function logGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const z = x - 1;
  const sum = LANCZOS.reduce((total, coefficient, i) => total + coefficient / (z + i + 1), 0.9999999999998099);
  const shift = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(shift) - shift + Math.log(sum);
}

// Modified Lentz's method. The series and fraction each compute the smaller tail directly.
function fraction(term: (i: number) => [numerator: number, denominator: number], first: number): number {
  const nonzero = (x: number) => (Math.abs(x) < TINY ? (x < 0 ? -TINY : TINY) : x);
  let result = nonzero(first),
    c = result,
    d = 0;
  for (let i = 1; i <= LIMIT; i++) {
    const [a, b] = term(i);
    d = 1 / nonzero(b + a * d);
    c = nonzero(b + a / c);
    const ratio = c * d;
    result *= ratio;
    if (Math.abs(ratio - 1) < EPS) return result;
  }
  return NaN;
}

function gammaTail(shape: number, x: number, upper: boolean): number {
  if (x <= 0) return upper ? 1 : 0;
  if (!Number.isFinite(x) || x > 2 * shape + 750) return upper ? 0 : 1;
  const scale = Math.exp(shape * Math.log(x) - x - logGamma(shape));
  if (x >= shape + 1) {
    const q = clamp(scale / fraction((i) => [i * (shape - i), x - shape + 1 + 2 * i], x - shape + 1));
    return upper ? q : 1 - q;
  }
  let term = 1 / shape,
    sum = term;
  for (let i = 1; i <= LIMIT; i++) {
    term *= x / (shape + i);
    sum += term;
    if (term <= sum * EPS) {
      const p = clamp(scale * sum);
      return upper ? 1 - p : p;
    }
  }
  return NaN;
}

function betaTail(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x > (a + 1) / (a + b + 2) ? 1 - betaSmall(b, a, 1 - x) : betaSmall(a, b, x);
}

function betaSmall(a: number, b: number, x: number): number {
  const scale = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  const divisor = fraction((i) => {
    const k = Math.floor(i / 2),
      sum = a + 2 * k;
    return [i % 2 ? -((a + k) * (a + b + k) * x) / (sum * (sum + 1)) : (k * (b - k) * x) / ((sum - 1) * sum), 1];
  }, 1);
  return clamp(scale / (a * divisor));
}

const normalTail = (z: number) => gammaTail(0.5, (z * z) / 2, true) / 2;
const tTail = (x: number, df: number) => betaTail(df / 2, 0.5, df / (df + x * x)) / 2;
function symmetricRange(lo: number, hi: number, tail: (x: number) => number) {
  if (lo > hi) return NaN;
  if (lo >= 0) return clamp(tail(lo) - tail(hi));
  if (hi <= 0) return clamp(tail(-hi) - tail(-lo));
  return clamp(1 - tail(hi) - tail(-lo));
}
function quantile(p: number, tail: (x: number) => number) {
  if (p <= 0 || p >= 1) return NaN;
  if (p === 0.5) return 0;
  const target = Math.min(p, 1 - p);
  let lo = 0,
    hi = 1;
  while (tail(hi) > target && hi < 1e150) hi *= 2;
  for (let i = 0; i < 130; i++) {
    const mid = (lo + hi) / 2;
    if (tail(mid) > target) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * (p < 0.5 ? -1 : 1);
}

const binomial = (n: number, p: number, k: number, cumulative: boolean) => {
  if (!count(n) || !count(k) || !probability(p)) return NaN;
  if (k > n) return +cumulative;
  if (p === 0 || p === 1) return +(cumulative ? k >= n * p : k === n * p);
  if (cumulative) return k === n ? 1 : betaTail(n - k, k + 1, 1 - p);
  return clamp(
    Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p)),
  );
};
const poisson = (mean: number, k: number, cumulative: boolean) => {
  if (!(mean >= 0) || !count(k)) return NaN;
  if (mean === 0) return +(cumulative || k === 0);
  return cumulative ? gammaTail(k + 1, mean, true) : clamp(Math.exp(k * Math.log(mean) - mean - logGamma(k + 1)));
};
const geometric = (p: number, k: number, cumulative: boolean) => {
  if (!probability(p) || p === 0 || !count(k)) return NaN;
  if (k === 0) return 0;
  return cumulative ? -Math.expm1(k * Math.log1p(-p)) : p * (1 - p) ** (k - 1);
};
function inverseBinomial(area: number, n: number, p: number): number {
  if (!count(n) || !probability(p) || !probability(area)) return NaN;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const cdf = binomial(n, p, mid, true);
    if (!Number.isFinite(cdf)) return NaN;
    if (cdf < area) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const chiRange = (lo: number, hi: number, df: number) => {
  if (lo > hi || !positive(df) || !count(df)) return NaN;
  return clamp(
    lo >= df
      ? gammaTail(df / 2, lo / 2, true) - gammaTail(df / 2, hi / 2, true)
      : gammaTail(df / 2, hi / 2, false) - gammaTail(df / 2, lo / 2, false),
  );
};
const fTail = (x: number, a: number, b: number, upper: boolean) => {
  if (x <= 0) return +upper;
  const ratio = (a / b) * x;
  return upper ? betaTail(b / 2, a / 2, 1 / (1 + ratio)) : betaTail(a / 2, b / 2, 1 / (1 + 1 / ratio));
};
const fRange = (lo: number, hi: number, a: number, b: number) => {
  if (lo > hi || !positive(a) || !positive(b) || !count(a) || !count(b)) return NaN;
  return clamp(
    lo >= 1 ? fTail(lo, a, b, true) - fTail(hi, a, b, true) : fTail(hi, a, b, false) - fTail(lo, a, b, false),
  );
};

export interface ScalarFunction {
  name: string;
  args: readonly number[];
  run: (...args: number[]) => number;
}

export const DISTRIBUTIONS: readonly ScalarFunction[] = [
  {
    name: 'normalpdf',
    args: [1, 3],
    run: (x, mean = 0, sd = 1) =>
      positive(sd) ? Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI)) : NaN,
  },
  {
    name: 'normalcdf',
    args: [2, 4],
    run: (lo, hi, mean = 0, sd = 1) =>
      positive(sd) ? symmetricRange((lo - mean) / sd, (hi - mean) / sd, normalTail) : NaN,
  },
  {
    name: 'invNorm',
    args: [1, 3],
    run: (p, mean = 0, sd = 1) => (positive(sd) ? mean + sd * quantile(p, normalTail) : NaN),
  },
  { name: 'invT', args: [2], run: (p, df) => (positive(df) ? quantile(p, (x) => tTail(x, df)) : NaN) },
  {
    name: 'tpdf',
    args: [2],
    run: (x, df) =>
      positive(df)
        ? Math.exp(
            logGamma((df + 1) / 2) -
              logGamma(df / 2) -
              Math.log(df * Math.PI) / 2 -
              ((df + 1) / 2) * Math.log1p((x * x) / df),
          )
        : NaN,
  },
  { name: 'tcdf', args: [3], run: (lo, hi, df) => (positive(df) ? symmetricRange(lo, hi, (x) => tTail(x, df)) : NaN) },
  {
    name: 'χ²pdf',
    args: [2],
    run: (x, df) => {
      if (!positive(df) || !count(df) || x < 0) return NaN;
      if (x === 0) return df === 2 ? 0.5 : df > 2 ? 0 : Infinity;
      const a = df / 2;
      return Math.exp((a - 1) * Math.log(x / 2) - x / 2 - logGamma(a)) / 2;
    },
  },
  { name: 'χ²cdf', args: [3], run: chiRange },
  {
    name: 'Fpdf',
    args: [3],
    run: (x, a, b) => {
      if (!positive(a) || !positive(b) || !count(a) || !count(b) || x < 0) return NaN;
      if (x === 0) return a === 2 ? 1 : a > 2 ? 0 : Infinity;
      const alpha = a / 2,
        beta = b / 2;
      return Math.exp(
        logGamma(alpha + beta) -
          logGamma(alpha) -
          logGamma(beta) +
          alpha * Math.log(a / b) +
          (alpha - 1) * Math.log(x) -
          (alpha + beta) * Math.log1p((a / b) * x),
      );
    },
  },
  { name: 'Fcdf', args: [4], run: fRange },
  { name: 'binompdf', args: [3], run: (n, p, k) => binomial(n, p, k, false) },
  { name: 'binomcdf', args: [3], run: (n, p, k) => binomial(n, p, k, true) },
  { name: 'poissonpdf', args: [2], run: (mean, k) => poisson(mean, k, false) },
  { name: 'poissoncdf', args: [2], run: (mean, k) => poisson(mean, k, true) },
  { name: 'geometpdf', args: [2], run: (p, k) => geometric(p, k, false) },
  { name: 'geometcdf', args: [2], run: (p, k) => geometric(p, k, true) },
  { name: 'invBinom', args: [3], run: inverseBinomial },
];
