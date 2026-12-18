/* The calculator (#/calc): laid out like the graphing calculator students use in class (y= window zoom trace graph
   along the top, 2nd and alpha, the arrow pad, and every key's second function and letter printed above it), and
   it keeps fractions exact, so 1/3 + 1/4 is 7/12 and not 0.58333…
   - The home screen works as in class: the entry line, Enter puts the answer on the right, the arrows go back up
     the history to reuse a line, 2nd enter brings back the last entry, Ans, sto→ into the letters A to Z and θ,
     mode (degrees or radians, float or fixed decimals, fractions or decimals), and the math menu (►Frac, ►Dec…).
   - y= takes up to six functions of X; graph draws them, with window, zoom (ZBox, ZStandard, ZDecimal, ZTrig…),
     format, trace, the table (2nd graph) and 2nd trace's value, zero, minimum, maximum, intersect, dy/dx and the
     integral, found numerically on this device.
   - Beside it, the last answer is shown four ways (a fraction, a mixed number, a decimal with its repeating digits
     under a bar, and a percent), and "Step by step" works it in the order of operations, a level at a time,
     saying how each fraction sum, product or quotient was found.
   Exact numbers are BigInt fractions {q:true, n, d}; square roots of non-squares, trig, logs and π make
   decimals {q:false, v}. A decimal within a hair of a simple fraction (sin 30° → 0.49999999999999994) is
   taken as that fraction. The expression is parsed here, never run as code; graphs use a compiled copy of it in
   ordinary decimals. The history, functions, window and modes are kept on this device (procademy.calc.v1, one per
   learner). */

import { DISTRIBUTIONS, type ScalarFunction } from './calculator-distributions.ts';
import {
  MatrixError,
  augment,
  determinant,
  echelon,
  identity,
  isMatrix,
  makeMatrix,
  matrixArithmetic,
  matrixPower,
  matrixRow,
  matrixSize,
  transpose,
  type Matrix,
} from './calculator-matrix.ts';

const V = window.VIEWS,
  H = V._h,
  esc = H.esc;
const KEY = 'procademy.calc.v1';
const LIMIT = 600; // digits: an exact number longer than this becomes a decimal

type Exact = { q: true; n: bigint; d: bigint };
type Dec = { q: false; v: number };
export type CalcValue = Exact | Dec;
export interface CalcCtx {
  deg?: boolean;
  ans?: CalcValue | null;
  vars?: Record<string, CalcValue>;
  list?: (name: ListName) => CalcValue[];
  matrix?: (name: string) => Matrix | undefined;
  dec?: boolean;
}
interface Tok {
  t: string;
  s: string;
  d?: string;
  m?: string;
  sec?: string;
}
interface NumNode {
  k: 'num';
  val: CalcValue;
  src: string;
  hidden?: boolean;
  a?: undefined;
  b?: undefined;
}
interface ConstNode {
  k: 'const';
  name: string;
}
interface ValNode {
  k: 'val';
  val: CalcValue;
  a?: undefined;
  b?: undefined;
}
type LeafNode = NumNode | ConstNode | ValNode;
interface OneNode<K extends string> {
  k: K;
  a: CNode;
  b?: undefined;
  dp: number;
}
interface AngleNode<K extends string> {
  k: K;
  a: CNode;
  b?: undefined;
  mark: string;
  dp: number;
}
interface FnNode {
  k: 'fn';
  name: string;
  a: CNode;
  b?: undefined;
  dp: number;
}
interface Fn2Node {
  k: 'fn2';
  name: string;
  a: CNode;
  b: CNode;
  dp: number;
}
interface CallNode {
  k: 'call';
  name: string;
  args: CNode[];
  a?: undefined;
  b?: undefined;
  dp: number;
}
interface BinNode {
  k: 'bin';
  op: string;
  a: CNode;
  b: CNode;
  dp: number;
}
type InnerNode =
  | OneNode<'neg'>
  | OneNode<'pct'>
  | OneNode<'fact'>
  | OneNode<'paren'>
  | AngleNode<'deg'>
  | AngleNode<'rad'>
  | FnNode
  | Fn2Node
  | CallNode
  | BinNode;
export type CNode = LeafNode | InnerNode;
interface OutPart {
  s: string;
  p: number;
  neg?: boolean;
}
export interface StepLine {
  html: string;
  notes: string[];
  approx: boolean;
}
export interface CalcAnswer {
  text: string;
  html: string;
  forms: [string, string][];
  exact: boolean;
  exactText?: string | null;
  int?: boolean;
  value: CalcValue;
}
export interface CalcResult {
  tree?: CNode;
  value?: CalcValue;
  answer?: CalcAnswer;
  steps?: StepLine[];
  echo?: string;
  plain?: string;
  error?: string;
}
interface RunResult extends CalcResult {
  how?: string | null;
  to?: string | null;
  src?: string;
  typedDec?: boolean;
}
type Win = { xmin: number; xmax: number; xscl: number; ymin: number; ymax: number; yscl: number };
type Tbl = { start: number; step: number };
type ListName = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';
interface SavedNum {
  n?: string;
  d?: string;
  v?: number;
}
interface HistLine {
  e: string;
  r: string;
}
interface CalcState {
  deg: boolean;
  hist: HistLine[];
  shown: number;
  ys: string[];
  on: boolean[];
  win: Win;
  tbl: Tbl;
  sci: boolean;
  fix: number | null;
  am: string;
  amV: number;
  model: string;
  grid: string;
  axes: boolean;
  labels: boolean;
  lists: Record<ListName, string[]>;
  matrices?: Record<string, Matrix>;
  plot: boolean;
  plotType: string;
  vars?: Record<string, SavedNum>;
  ans?: SavedNum;
  large?: boolean;
  seenHow?: boolean;
  openGraph?: boolean;
  [key: string]: unknown;
}
interface Ed {
  s: string;
  p: number;
  fresh?: boolean;
}
interface GraphFn {
  i: number;
  f: (x: number) => number;
}
type MenuItem = [number, string, () => void];
type MenuTab = [string, MenuItem[]];
type OptChoice = [string, unknown];
interface OptRow {
  key: string;
  label?: string;
  opts: OptChoice[];
}
interface Flow {
  kind: string;
  step: number;
  prompt: string;
  c1?: { x: number; y: number };
  f1?: number;
  f2?: number;
  L?: number;
  R?: number;
}
type Undo =
  | { scr: 'home'; s: string; p: number }
  | { scr: 'home'; shown: number; s?: undefined }
  | { scr: 'yeq'; i: number; s: string };
interface Demo {
  label: string;
  steps: [string, string?][];
  evo?: [string, string?][];
}
interface CalcRoot extends HTMLElement {
  __calc?: unknown;
  __demo?: (name: string) => Promise<void>;
}
type Row3 = [CalcValue, CalcValue, CalcValue];
type Mat3 = [Row3, Row3, Row3];

class CalcError extends Error {}
const fail: (m: string) => never = (m) => {
  throw new CalcError(m);
};

// ---- numbers
const babs = (x: bigint) => (x < 0n ? -x : x);
const bgcd = (a: bigint, b: bigint) => {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
const digits = (x: bigint) => babs(x).toString().length;
function toNum(n: bigint, d: bigint): number {
  const ln = digits(n),
    ld = digits(d);
  if (ln < 300 && ld < 300) return Number(n) / Number(d);
  const sn = Math.max(0, ln - 20),
    sd = Math.max(0, ld - 20);
  return (Number(n / 10n ** BigInt(sn)) / Number(d / 10n ** BigInt(sd))) * 10 ** (sn - sd);
}
function F(v: number): Dec {
  if (Number.isNaN(v)) fail('That isn’t a real number.');
  if (!Number.isFinite(v)) fail('That number is too large for this calculator.');
  return { q: false, v: v === 0 ? 0 : v };
}
function Q(n: bigint, d?: bigint): CalcValue {
  if (d === undefined) d = 1n;
  if (d === 0n) fail('You can’t divide by zero.');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = bgcd(n, d) || 1n;
  n /= g;
  d /= g;
  if (digits(n) > LIMIT || digits(d) > LIMIT) return F(toNum(n, d));
  return { q: true, n, d };
}
const num = (x: CalcValue): number => (x.q ? toNum(x.n, x.d) : x.v);
const isInt = (x: CalcValue): x is Exact & { d: 1n } => x.q && x.d === 1n;
/** a decimal that is a simple fraction to 11 places becomes that fraction (sin 30° → 1/2, √2 × √2 → 2) */
function snap(x: CalcValue): CalcValue {
  if (x.q) return x;
  const v = x.v,
    a = Math.abs(v);
  if (a < 1e-12) return Q(0n);
  if (a > 1e9) return x;
  let h0 = 0,
    h1 = 1,
    k0 = 1,
    k1 = 0,
    y = a;
  for (let i = 0; i < 24; i++) {
    const w = Math.floor(y);
    [h0, h1] = [h1, w * h1 + h0];
    [k0, k1] = [k1, w * k1 + k0];
    if (k1 > 1000) break;
    if (Math.abs(h1 / k1 - a) <= 1e-11 * Math.max(1, a)) return Q(BigInt(v < 0 ? -h1 : h1), BigInt(k1));
    const f = y - w;
    if (f < 1e-12) break;
    y = 1 / f;
  }
  return x;
}

const add = (a: CalcValue, b: CalcValue): CalcValue =>
  a.q && b.q ? Q(a.n * b.d + b.n * a.d, a.d * b.d) : F(num(a) + num(b));
const sub = (a: CalcValue, b: CalcValue): CalcValue =>
  a.q && b.q ? Q(a.n * b.d - b.n * a.d, a.d * b.d) : F(num(a) - num(b));
const mul = (a: CalcValue, b: CalcValue): CalcValue => (a.q && b.q ? Q(a.n * b.n, a.d * b.d) : F(num(a) * num(b)));
function div(a: CalcValue, b: CalcValue): CalcValue {
  if (num(b) === 0) fail('You can’t divide by zero.');
  return a.q && b.q ? Q(a.n * b.d, a.d * b.n) : F(num(a) / num(b));
}
/** the whole-number k-th root of x ≥ 0, or null when x is not a perfect k-th power */
function iroot(x: bigint, k: number): bigint | null {
  if (x < 2n) return x;
  const K = BigInt(k);
  let r = 1n << BigInt(Math.ceil(x.toString(2).length / k));
  for (;;) {
    const nr = ((K - 1n) * r + x / r ** (K - 1n)) / K;
    if (nr >= r) break;
    r = nr;
  }
  return r ** K === x ? r : null;
}
function pow(a: CalcValue, b: CalcValue): CalcValue {
  if (isInt(b)) {
    const k = b.n,
      kk = babs(k);
    if (a.q) {
      if (a.n === 0n && k < 0n) fail('You can’t divide by zero.');
      if (k === 0n) return Q(1n);
      if (kk <= 5000n && (digits(a.n) + digits(a.d)) * Number(kk) <= 2 * LIMIT) {
        const p = Q(a.n ** kk, a.d ** kk);
        return k < 0n ? div(Q(1n), p) : p;
      }
    }
    return F(Math.pow(num(a), num(b)));
  }
  if (b.q && a.q && a.n >= 0n && b.d <= 12n) {
    // a root that comes out exactly: 9^(1/2), 8^(2/3)
    const rn = iroot(a.n, Number(b.d)),
      rd = iroot(a.d, Number(b.d));
    if (rn !== null && rd !== null) return pow(Q(rn, rd), Q(b.n));
  }
  const x = num(a),
    y = num(b);
  if (x < 0 && b.q && b.d % 2n === 1n) return F((b.n % 2n === 0n ? 1 : -1) * Math.pow(-x, y)); // odd roots of negatives are real
  if (x < 0) fail('An even root of a negative number isn’t a real number.');
  return F(Math.pow(x, y));
}
function fact(a: CalcValue): CalcValue {
  if (!isInt(a) || a.n < 0n) fail('Factorial (!) is for whole numbers: 0, 1, 2, 3, …');
  if (a.n > 250n) fail('That factorial is too large for this calculator.');
  let r = 1n;
  for (let i = 2n; i <= a.n; i++) r *= i;
  return Q(r);
}
const NAMES: Record<string, string> = {
  not: 'not',
  sqrt: '√',
  cbrt: '∛',
  abs: '|x|',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  asin: 'sin⁻¹',
  acos: 'cos⁻¹',
  atan: 'tan⁻¹',
  log: 'log',
  ln: 'ln',
  ipart: 'iPart',
  fpart: 'fPart',
  int: 'int',
};
function fn(name: string, a: CalcValue, deg?: boolean): CalcValue {
  if (name === 'not') return Q(num(a) === 0 ? 1n : 0n);
  if (name === 'sqrt') {
    if (num(a) < 0) fail('The square root of a negative number isn’t a real number.');
    return pow(a, Q(1n, 2n));
  }
  if (name === 'cbrt') return pow(a, Q(1n, 3n));
  if (name === 'abs') return a.q ? Q(babs(a.n), a.d) : F(Math.abs(a.v));
  if (name === 'ipart' || name === 'fpart' || name === 'int') {
    // the whole-number part (toward 0), what is left, and the floor
    let w: bigint | CalcValue;
    if (a.q) {
      w = a.n / a.d;
      if (name === 'int' && a.n < 0n && a.n % a.d !== 0n) w -= 1n;
      w = Q(w);
    } else w = F(name === 'int' ? Math.floor(a.v) : Math.trunc(a.v));
    return name === 'fpart' ? sub(a, w) : w;
  }
  const x = num(a);
  if (name === 'log' || name === 'ln') {
    if (x <= 0) fail(`${name} only takes numbers greater than 0.`);
    if (name === 'log' && a.q) {
      // log of 1000 or 1/100 is exactly 3 or −2
      const p = a.n === 1n ? a.d : a.d === 1n ? a.n : 0n,
        s = p.toString();
      if (p > 0n && /^10*$/.test(s)) return Q(BigInt((a.n === 1n ? -1 : 1) * (s.length - 1)));
    }
    return F(name === 'log' ? Math.log10(x) : Math.log(x));
  }
  if (name[0] === 'a') {
    if (name !== 'atan' && Math.abs(x) > 1) fail(`${NAMES[name]} only takes numbers from −1 to 1.`);
    const r = Math[name as 'asin' | 'acos' | 'atan'](x);
    return F(deg ? (r * 180) / Math.PI : r);
  }
  if (name === 'tan' && deg && Math.abs((((x % 180) + 180) % 180) - 90) < 1e-9)
    fail('tan 90° isn’t defined: the line would be vertical.');
  return F(Math[name as 'sin' | 'cos' | 'tan'](deg ? (x * Math.PI) / 180 : x));
}

// ---- reading an expression
const FNS: Record<string, string> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  asin: 'asin',
  acos: 'acos',
  atan: 'atan',
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  sqrt: 'sqrt',
  root: 'sqrt',
  cbrt: 'cbrt',
  abs: 'abs',
  log: 'log',
  ln: 'ln',
  ipart: 'ipart',
  fpart: 'fpart',
  int: 'int',
  not: 'not',
};
/** functions of two numbers, written name(a, b): the math menu's NUM and PROB items, and the angle menu's conversions */
const FN2: Record<string, string> = {
  round: 'round',
  min: 'min',
  max: 'max',
  lcm: 'lcm',
  gcd: 'gcd',
  remainder: 'remainder',
  randint: 'randint',
};
const NAMES2: Record<string, string> = {
  round: 'round',
  min: 'min',
  max: 'max',
  lcm: 'lcm',
  gcd: 'gcd',
  remainder: 'remainder',
  randint: 'randInt',
  rpr: 'R►Pr',
  rptheta: 'R►Pθ',
  prx: 'P►Rx',
  pry: 'P►Ry',
};
const POLAR: Record<string, string> = { 'R►Pr': 'rpr', 'R►Pθ': 'rptheta', 'P►Rx': 'prx', 'P►Ry': 'pry' };
const EXTRA_SCALARS: readonly ScalarFunction[] = [
  { name: 'sinh', args: [1], run: Math.sinh },
  { name: 'cosh', args: [1], run: Math.cosh },
  { name: 'tanh', args: [1], run: Math.tanh },
  { name: 'sinh⁻¹', args: [1], run: Math.asinh },
  { name: 'cosh⁻¹', args: [1], run: Math.acosh },
  { name: 'tanh⁻¹', args: [1], run: Math.atanh },
  {
    name: 'logBASE',
    args: [2],
    run: (x, base) => (x > 0 && base > 0 && base !== 1 ? Math.log(x) / Math.log(base) : NaN),
  },
];
const SCALARS = new Map([...DISTRIBUTIONS, ...EXTRA_SCALARS].map((fn) => [fn.name.toLowerCase(), fn]));
for (const [name, display] of Object.entries({
  chi2pdf: 'χ²pdf',
  chi2cdf: 'χ²cdf',
  asinh: 'sinh⁻¹',
  acosh: 'cosh⁻¹',
  atanh: 'tanh⁻¹',
}))
  SCALARS.set(name, SCALARS.get(display)!);
const CALCULUS = new Map<string, readonly number[]>([
  ['nDeriv', [3, 4]],
  ['fnInt', [4, 5]],
  ['fMin', [4, 5]],
  ['fMax', [4, 5]],
  ['Σ', [4]],
]);
const LIST_MATH = new Map<string, readonly number[]>([
  ['min', [1]],
  ['max', [1]],
  ['mean', [1]],
  ['median', [1]],
  ['sum', [1, 3]],
  ['prod', [1, 3]],
  ['stdDev', [1]],
  ['variance', [1]],
  ['dim', [1]],
]);
const LIST_NAMES: ListName[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];
const LIST_LIMIT = 999;
const isListName = (name: string): name is ListName => /^L[1-6]$/.test(name);
const MATRIX_NAMES = Array.from('ABCDEFGHIJ', (letter) => `[${letter}]`);
const MATRIX_CALLS = new Map<string, readonly number[]>([
  ['det', [1]],
  ['transpose', [1]],
  ['Fill', [2]],
  ['identity', [1]],
  ['randM', [2]],
  ['augment', [2]],
  ['Matr►list', [2, 3, 4, 5, 6, 7]],
  ['List►matr', [2, 3, 4, 5, 6, 7]],
  ['cumSum', [1]],
  ['ref', [1]],
  ['rref', [1]],
  ['rowSwap', [3]],
  ['row+', [3]],
  ['*row', [3]],
  ['*row+', [4]],
]);
const CALL_NAMES = new Map(
  [...CALCULUS.keys(), ...LIST_MATH.keys(), ...LIST_NAMES, ...MATRIX_CALLS.keys()].map((name) => [
    name.toLowerCase(),
    name,
  ]),
);
CALL_NAMES.set('summation', 'Σ');
CALL_NAMES.set('list', 'list');
const ordinaryCalls = [...SCALARS.keys(), ...CALL_NAMES.keys()]
  .filter((name) => name !== 'min' && name !== 'max')
  .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const CALLS = new RegExp(`^(${ordinaryCalls.join('|')}|(?:min|max)(?=\\s*\\(\\s*L[1-6]))\\s*\\(`, 'i');
const FRACTION = /^(\d{1,3}(?:,\d{3})+|\d+)\s*\/\s*(\d{1,3}(?:,\d{3})+|\d+)(?![\d.])/;
const CALL_FRACTION = /^(\d+)\s*\/\s*(\d+)(?![\d.])/;
const NUMBER = /^(?:(?:(\d{1,3}(?:,\d{3})+|\d+)(\.\d*)?|\.\d+)(?:ᴇ-?\d+)?|ᴇ-?\d+)/;
const CALL_NUMBER = /^(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[ᴇEe][+-]?\d+)?|ᴇ-?\d+)/;
type DistributionField = [label: string, initial?: string, optional?: boolean];
const degreesOfFreedom: DistributionField = ['Degrees of freedom'];
const normalParameters: DistributionField[] = [
  ['Mean', '0'],
  ['Standard deviation', '1'],
];
const interval: DistributionField[] = [['Lower bound'], ['Upper bound']];
const binomialParameters: DistributionField[] = [['Trials'], ['Probability'], ['Successes', '', true]];
const fParameters: DistributionField[] = [['Numerator degrees of freedom'], ['Denominator degrees of freedom']];
const DIST_FIELDS: Record<string, DistributionField[]> = {
  normalpdf: [['x'], ...normalParameters],
  normalcdf: [...interval, ...normalParameters],
  invNorm: [['Area'], ...normalParameters],
  tpdf: [['x'], degreesOfFreedom],
  tcdf: [...interval, degreesOfFreedom],
  invT: [['Area'], degreesOfFreedom],
  'χ²pdf': [['x'], degreesOfFreedom],
  'χ²cdf': [...interval, degreesOfFreedom],
  Fpdf: [['x'], ...fParameters],
  Fcdf: [...interval, ...fParameters],
  binompdf: binomialParameters,
  binomcdf: binomialParameters,
  invBinom: [['Area'], ['Trials'], ['Probability']],
  poissonpdf: [['Mean'], ['Count']],
  poissoncdf: [['Mean'], ['Count']],
  geometpdf: [['Probability'], ['Trial']],
  geometcdf: [['Probability'], ['Trial']],
};
const RELS: Record<string, string> = { '=': '=', '≠': '≠', '>': '>', '<': '<', '≥': '≥', '≤': '≤' };
/** the words of a calculator line with letters in it (opts.vars), longest first; any other capital, θ, and x are letters
    that hold numbers, so 2Asin(X) is 2 × A × sin(X) */
const WORDS = [
  'remainder',
  'randInt',
  'arcsin',
  'arccos',
  'arctan',
  'iPart',
  'fPart',
  'round',
  'rand',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'root',
  'cbrt',
  'Ans',
  'ans',
  'abs',
  'log',
  'sin',
  'cos',
  'tan',
  'int',
  'min',
  'max',
  'lcm',
  'gcd',
  'and',
  'xor',
  'not',
  'ln',
  'pi',
  'of',
  'or',
  'e',
];
/** a word the tokenizer met: a function, a constant or a joining word */
function wordTok(w: string, out: Tok[]) {
  if (FN2[w]) out.push({ t: 'fn2', s: FN2[w] });
  else if (w === 'rand') out.push({ t: 'const', s: 'rand' });
  else if (w === 'and' || w === 'or' || w === 'xor') out.push({ t: 'op', s: w });
  else return false;
  return true;
}
/** tokens; a slash between two whole numbers is a fraction that stays together (2/3 ÷ 4/9 is ⅔ ÷ 4/9), while ÷ divides */
function tokenize(src: string, opts?: { vars?: boolean }): Tok[] {
  const vars = !!(opts && opts.vars);
  const s = String(src)
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/\*\*/g, '^')
    .replace(/▶/g, '►')
    .replace(/\[([A-J])\]/g, '⟦$1⟧')
    .replace(/[[{]/g, '(')
    .replace(/[\]}]/g, ')');
  const out: Tok[] = [];
  const calls: number[] = [];
  let depth = 0;
  let i = 0,
    m: RegExpExecArray | null;
  while (i < s.length) {
    const c = s[i]!,
      rest = s.slice(i);
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if ((m = /^⟦([A-J])⟧/.exec(rest))) {
      const name = `[${m[1]}]`;
      i += m[0].length;
      if (s[i] === '(') {
        out.push({ t: 'call', s: name }, { t: 'op', s: '(' });
        calls.push(++depth);
        i++;
      } else out.push({ t: 'const', s: name });
      continue;
    }
    if ((m = CALLS.exec(rest))) {
      const name = m[1]!.toLowerCase();
      out.push({ t: 'call', s: SCALARS.get(name)?.name ?? CALL_NAMES.get(name)! }, { t: 'op', s: '(' });
      calls.push(++depth);
      i += m[0].length;
      continue;
    }
    if ((vars || calls.length) && (m = /^L[1-6](?![a-zA-Z\d])/i.exec(rest))) {
      out.push({ t: 'const', s: m[0].toUpperCase() });
      i += m[0].length;
      continue;
    }
    if ((m = /^n(Pr|Cr)/.exec(rest))) {
      out.push({ t: 'op', s: 'n' + m[1] });
      i += 3;
      continue;
    }
    if ((m = /^(R►Pr|R►Pθ|P►Rx|P►Ry)(?=\()/.exec(rest))) {
      out.push({ t: 'fn2', s: POLAR[m[1]!]! });
      i += m[1]!.length;
      continue;
    }
    if (rest.startsWith('ˣ√')) {
      out.push({ t: 'op', s: 'xroot' });
      i += 2;
      continue;
    }
    if ((m = /^(\d+(?:\.\d+)?)°(?:\s*(\d+(?:\.\d+)?)['′](?:\s*(\d+(?:\.\d+)?)["″])?)?/.exec(rest))) {
      out.push({ t: 'dms', s: m[0], d: m[1], m: m[2] || '', sec: m[3] || '' });
      i += m[0].length;
      continue;
    }
    if ((m = /^(>=|<=|≥|≤|≠|=|>|<)/.exec(rest))) {
      out.push({ t: 'op', s: ({ '>=': '≥', '<=': '≤' } as Record<string, string>)[m[1]!] || m[1]! });
      i += m[1]!.length;
      continue;
    }
    if ((m = (calls.length ? CALL_FRACTION : FRACTION).exec(rest))) {
      out.push({ t: 'num', s: m[1] + '/' + m[2] });
      i += m[0].length;
      continue;
    }
    if ((m = (calls.length ? CALL_NUMBER : NUMBER).exec(rest))) {
      out.push({ t: 'num', s: m[0].replace(/[Ee]/g, 'ᴇ').replace('ᴇ+', 'ᴇ') });
      i += m[0].length;
      continue;
    }
    if (vars && (m = /^[a-zA-Z]+/.exec(rest))) {
      const word = m[0];
      i += word.length;
      for (let j = 0; j < word.length;) {
        const hit = WORDS.find((k) => word.startsWith(k, j));
        if (!hit) {
          if (!/[A-Zx]/.test(word[j]!))
            fail(
              `This calculator doesn’t recognize “${word}”. Use +, −, ×, ÷, ^, √, sin, cos, tan, log, ln or π, and capital letters for stored numbers.`,
            );
          out.push({ t: 'const', s: word[j]!.toUpperCase() });
          j++;
          continue;
        }
        j += hit.length;
        const w = hit.toLowerCase();
        if (wordTok(w, out)) continue;
        if (w === 'pi') out.push({ t: 'const', s: 'π' });
        else if (w === 'e' || w === 'ans') out.push({ t: 'const', s: w === 'e' ? 'e' : 'Ans' });
        else if (w === 'of') out.push({ t: 'op', s: 'of' });
        else if (j === word.length && /^(sin|cos|tan)$/.test(w) && s.startsWith('⁻¹', i)) {
          out.push({ t: 'fn', s: 'a' + w });
          i += 2;
        } else out.push({ t: 'fn', s: FNS[w]! });
      }
      continue;
    }
    if ((m = /^[a-zA-Z]+/.exec(rest))) {
      let w = m[0].toLowerCase();
      i += m[0].length;
      if (s.startsWith('⁻¹', i) && /^(sin|cos|tan)$/.test(w)) {
        w = 'a' + w;
        i += 2;
      }
      if (wordTok(w, out)) continue;
      if (FNS[w]) out.push({ t: 'fn', s: FNS[w]! });
      else if (w === 'pi') out.push({ t: 'const', s: 'π' });
      else if (w === 'e' || w === 'ans') out.push({ t: 'const', s: w === 'e' ? 'e' : 'Ans' });
      else if (w === 'of') out.push({ t: 'op', s: 'of' });
      else if (w === 'x') out.push({ t: 'op', s: '*' });
      else fail(`This calculator doesn’t recognize “${m[0]}”. Use +, −, ×, ÷, ^, √, %, sin, cos, tan, log, ln or π.`);
      continue;
    }
    if (s.startsWith('⁻¹', i)) {
      out.push({ t: 'sq', s: '-1' });
      i += 2;
      continue;
    } // x⁻¹, one over x
    i++;
    if (c === '(') depth++;
    if (c === ')') {
      if (calls[calls.length - 1] === depth) calls.pop();
      depth--;
    }
    if (vars && c === 'θ') out.push({ t: 'const', s: 'θ' });
    else if (c === 'ᵀ') out.push({ t: 'transpose', s: c });
    else if ('+-*/^()%!'.includes(c)) out.push({ t: 'op', s: c });
    else if (c === '÷') out.push({ t: 'op', s: '/' });
    else if (c === '√' || c === '∛') out.push({ t: 'fn', s: c === '√' ? 'sqrt' : 'cbrt' });
    else if (c === 'π') out.push({ t: 'const', s: 'π' });
    else if (c === '²' || c === '³') out.push({ t: 'sq', s: c === '²' ? '2' : '3' });
    else if (c === ',') out.push({ t: 'op', s: ',' });
    else if (c === '°' || c === 'ʳ' || c === "'" || c === '′')
      out.push({ t: 'op', s: c === '°' ? '°' : c === 'ʳ' ? 'ʳ' : "'" });
    else fail(`This calculator doesn’t recognize “${c}”.`);
  }
  return out;
}
function literal(s: string): CalcValue {
  if (s.includes('/')) {
    const [a, b] = s.replace(/,/g, '').split('/');
    return Q(BigInt(a!), BigInt(b!));
  }
  const [mant, ex = '0'] = s.replace(/,/g, '').replace(/−/g, '-').split('ᴇ'); // 2.5ᴇ3 is 2.5 × 10³
  if (Math.abs(Number(ex)) > 99) fail('The power of 10 after ᴇ can be at most 99.');
  const [w, f = ''] = (mant || '1').split('.'),
    k = BigInt(ex);
  const n = BigInt((w || '0') + f) * (k > 0n ? 10n ** k : 1n),
    d = 10n ** BigInt(f.length) * (k < 0n ? 10n ** -k : 1n);
  return Q(n, d);
}
/** the expression as a tree; every node knows how many brackets are around it (dp), for the steps */
function parse(src: string, opts?: { vars?: boolean }): CNode | null {
  const T = tokenize(src, opts);
  if (!T.length) return null;
  let p = 0,
    dp = 0;
  const peek = () => T[p],
    next = () => T[p++];
  const isOp = (tk: Tok | undefined, s: string) => tk && tk.t === 'op' && tk.s === s;
  const starts = (tk: Tok | undefined) =>
    tk && (tk.t === 'num' || tk.t === 'const' || tk.t === 'fn' || tk.t === 'call' || isOp(tk, '('));
  const shown = (s: string) => (({ '*': '×', '/': '÷', '-': '−' }) as Record<string, string>)[s] || s;
  function logic(): CNode {
    let a = rel();
    while (['and', 'or', 'xor'].includes((peek() || ({} as Tok)).s) && peek()!.t === 'op') {
      const o = next()!.s;
      a = { k: 'bin', op: o, a, b: rel(), dp };
    }
    return a;
  }
  function rel(): CNode {
    let a = expr();
    while (peek() && peek()!.t === 'op' && RELS[peek()!.s]) {
      const o = next()!.s;
      a = { k: 'bin', op: o, a, b: expr(), dp };
    }
    return a;
  }
  function expr(): CNode {
    let a = term();
    while (isOp(peek(), '+') || isOp(peek(), '-')) {
      const o = next()!.s;
      a = { k: 'bin', op: o === '-' ? '−' : '+', a, b: term(), dp };
    }
    return a;
  }
  function term(): CNode {
    let a = combo();
    for (;;) {
      const tk = peek();
      if (isOp(tk, '*') || isOp(tk, '/') || isOp(tk, 'of')) {
        next();
        a = { k: 'bin', op: tk!.s === '*' ? '×' : tk!.s === '/' ? '÷' : 'of', a, b: combo(), dp };
      } else if (starts(tk))
        a = { k: 'bin', op: '×', a, b: power(), dp }; // 2π, 3(4 + 1)
      else return a;
    }
  }
  /** n nPr r and n nCr r bind tighter than × and looser than a negative sign, as on the calculator */
  function combo(): CNode {
    let a = unary();
    while (isOp(peek(), 'nPr') || isOp(peek(), 'nCr')) {
      const o = next()!.s;
      a = { k: 'bin', op: o, a, b: unary(), dp };
    }
    return a;
  }
  function unary(): CNode {
    if (isOp(peek(), '-')) {
      next();
      return { k: 'neg', a: unary(), dp };
    }
    if (isOp(peek(), '+')) {
      next();
      return unary();
    }
    return power();
  }
  function power(): CNode {
    const a = postfix();
    if (isOp(peek(), '^')) {
      next();
      return { k: 'bin', op: '^', a, b: unary(), dp };
    }
    if (isOp(peek(), 'xroot')) {
      next();
      return { k: 'bin', op: 'ˣ√', a, b: unary(), dp };
    }
    return a;
  }
  function postfix(): CNode {
    let a = primary();
    for (;;) {
      const tk = peek();
      if (isOp(tk, '%')) {
        next();
        a = { k: 'pct', a, dp };
      } else if (isOp(tk, '!')) {
        next();
        a = { k: 'fact', a, dp };
      } else if (tk && tk.t === 'sq') {
        next();
        a = { k: 'bin', op: '^', a, b: { k: 'num', val: Q(BigInt(tk.s)), src: tk.s }, dp };
      } else if (tk?.t === 'transpose') {
        next();
        a = { k: 'call', name: 'transpose', args: [a], dp };
      } else if (isOp(tk, '°') || isOp(tk, 'ʳ') || isOp(tk, "'")) {
        next();
        const mark = tk!.s;
        if (mark === "'") a = { k: 'bin', op: '÷', a, b: { k: 'num', val: Q(60n), src: '60' }, dp };
        a = mark === 'ʳ' ? { k: 'rad', a, mark, dp } : { k: 'deg', a, mark, dp };
      } else return a;
    }
  }
  function close() {
    if (isOp(peek(), ')')) next();
    else if (isOp(peek(), ',')) fail('Commas only go between a function’s numbers, as in round(2.345, 2).');
    else if (peek()) fail('A “(” needs a “)”.');
  }
  function primary(): CNode {
    const tk = next();
    if (!tk) fail('Something is missing at the end.');
    if (tk.t === 'num') return { k: 'num', val: literal(tk.s), src: tk.s };
    if (tk.t === 'dms')
      return {
        k: 'deg',
        a: {
          k: 'num',
          val: add(
            add(literal(tk.d!), tk.m ? div(literal(tk.m), Q(60n)) : Q(0n)),
            tk.sec ? div(literal(tk.sec), Q(3600n)) : Q(0n),
          ),
          src: tk.s.replace(/°.*/, ''),
        },
        mark: tk.s.slice(tk.s.indexOf('°')),
        dp,
      };
    if (tk.t === 'const') return { k: 'const', name: tk.s };
    if (tk.t === 'call') {
      next(); // tokenizer already checked the opening parenthesis
      const allowed = /^(binompdf|binomcdf)$/.test(tk.s)
        ? [2, 3]
        : (SCALARS.get(tk.s.toLowerCase())?.args ??
          CALCULUS.get(tk.s) ??
          LIST_MATH.get(tk.s) ??
          MATRIX_CALLS.get(tk.s) ??
          (MATRIX_NAMES.includes(tk.s) ? [2] : [1]));
      const args: CNode[] = [];
      dp++;
      while (peek() && !isOp(peek(), ')')) {
        args.push(logic());
        if (!isOp(peek(), ',')) break;
        next();
        if (!peek() || isOp(peek(), ')')) fail(`Enter a value after the comma in ${tk.s}.`);
      }
      dp--;
      close();
      if (tk.s === 'list') {
        if (args.length > LIST_LIMIT) fail(`A list can hold up to ${LIST_LIMIT} values.`);
      } else if (!allowed.includes(args.length)) fail(`${tk.s} takes ${allowed.join(' or ')} arguments.`);
      if (CALCULUS.has(tk.s)) {
        const variable = args[1];
        if (variable?.k !== 'const' || !/^[A-Zθ]$/.test(variable.name))
          fail(`Choose a variable such as X as the second argument of ${tk.s}.`);
      }
      return { k: 'call', name: tk.s, args, dp };
    }
    if (tk.t === 'fn2') {
      const name = NAMES2[tk.s];
      if (!isOp(peek(), '(')) fail(`${name} needs its numbers in parentheses, as in ${name}(5, 2).`);
      next();
      dp++;
      const a = logic();
      let b: CNode | null = null;
      if (isOp(peek(), ',')) {
        next();
        b = logic();
      } else if (tk.s !== 'round')
        fail(
          `${name} needs two numbers, separated by a comma, as in ${name}(${tk.s === 'randint' ? '1, 6' : tk.s[0] === 'p' || (tk.s[0] === 'r' && tk.s !== 'remainder') ? '3, 4' : '12, 18'}).`,
        );
      dp--;
      close();
      return b
        ? { k: 'fn2', name: tk.s, a, b, dp }
        : { k: 'fn2', name: tk.s, a, b: { k: 'num', val: Q(9n), src: '9', hidden: true }, dp };
    }
    if (tk.t === 'fn') {
      let a: CNode;
      if (isOp(peek(), '(')) {
        next();
        dp++;
        a = logic();
        dp--;
        close();
      } else if (isOp(peek(), '-')) {
        next();
        dp++;
        a = { k: 'neg', a: postfix(), dp };
        dp--;
      } else if (starts(peek())) a = postfix();
      else fail(`${NAMES[tk.s]} needs a number after it.`);
      return { k: 'fn', name: tk.s, a, dp };
    }
    if (isOp(tk, '(')) {
      dp++;
      const a = logic();
      dp--;
      close();
      return { k: 'paren', a, dp };
    }
    if (tk.t === 'sq') fail('² needs a number before it.');
    if (isOp(tk, ','))
      fail(
        'Use a decimal point for decimals (2.5). Commas go in large numbers (1,000) or between a function’s numbers, as in round(2.345, 2).',
      );
    if (
      tk.t === 'op' &&
      (RELS[tk.s] || tk.s === 'nPr' || tk.s === 'nCr' || tk.s === 'xroot' || /^(and|or|xor)$/.test(tk.s))
    )
      fail(`Something is missing before “${tk.s === 'xroot' ? 'ˣ√' : tk.s}”.`);
    fail(
      isOp(tk, ')')
        ? 'There is a “)” without a matching “(” before it.'
        : `Something is missing before “${shown(tk.s)}”.`,
    );
  }
  const tree = logic();
  if (p < T.length)
    fail(
      isOp(T[p], ')')
        ? 'There is a “)” without a matching “(” before it.'
        : isOp(T[p], ',')
          ? 'Use a decimal point for decimals (2.5). Commas go in large numbers (1,000) or between a function’s numbers, as in round(2.345, 2).'
          : `The calculation can’t be read at “${shown(T[p]!.s)}”.`,
    );
  return tree;
}

// ---- working it out
const isLeaf = (nd: CNode): nd is LeafNode => nd.k === 'num' || nd.k === 'const' || nd.k === 'val';
function leaf(nd: LeafNode, ctx: CalcCtx): CalcValue {
  if (nd.k !== 'const') return nd.val;
  if (nd.name === 'π') return F(Math.PI);
  if (nd.name === 'rand') return F(Math.random());
  if (nd.name === 'e') return F(Math.E);
  if (isListName(nd.name)) return fail(`Use ${nd.name} with a list function or give its item number.`);
  if (MATRIX_NAMES.includes(nd.name)) return fail(`Enter ${nd.name} on the home screen to view the matrix.`);
  if (nd.name !== 'Ans') return (ctx.vars && ctx.vars[nd.name]) || Q(0n); // a letter: the number stored in it, or 0
  return ctx.ans || fail('There is no previous answer to use as Ans. Complete a calculation first.');
}
function apply(nd: Exclude<InnerNode, CallNode>, a: CalcValue, b: CalcValue | null, ctx: CalcCtx): CalcValue {
  let r: CalcValue;
  if (nd.k === 'paren') r = a;
  else if (nd.k === 'neg') r = mul(Q(-1n), a);
  else if (nd.k === 'pct') r = div(a, Q(100n));
  else if (nd.k === 'fact') r = fact(a);
  else if (nd.k === 'fn') r = fn(nd.name, a, ctx.deg);
  else if (nd.k === 'fn2') r = fn2(nd.name, a, b!, ctx.deg);
  else if (nd.k === 'deg')
    r = ctx.deg ? a : mul(a, F(Math.PI / 180)); // 30° in radian mode is π/6
  else if (nd.k === 'rad') r = ctx.deg ? mul(a, F(180 / Math.PI)) : a;
  else if (nd.op === 'nPr' || nd.op === 'nCr') r = choose(a, b!, nd.op === 'nCr');
  else if (nd.op === 'ˣ√') r = xroot(a, b!);
  else if (RELS[nd.op]) r = Q(compare(a, b!, nd.op) ? 1n : 0n);
  else if (nd.op === 'and' || nd.op === 'or' || nd.op === 'xor') {
    const x = num(a) !== 0,
      y = num(b!) !== 0;
    r = Q((nd.op === 'and' ? x && y : nd.op === 'or' ? x || y : x !== y) ? 1n : 0n);
  } else
    r =
      nd.op === '+'
        ? add(a, b!)
        : nd.op === '−'
          ? sub(a, b!)
          : nd.op === '÷'
            ? div(a, b!)
            : nd.op === '^'
              ? pow(a, b!)
              : mul(a, b!);
  return snap(r);
}
/** a < b and the rest, exactly when both are fractions */
function compare(a: CalcValue, b: CalcValue, op: string): boolean {
  const d = a.q && b.q ? a.n * b.d - b.n * a.d : num(a) - num(b),
    z = typeof d === 'bigint' ? 0n : 0,
    eq = typeof d === 'bigint' ? d === 0n : Math.abs(d) <= 1e-12 * Math.max(1, Math.abs(num(a)), Math.abs(num(b)));
  if (op === '=') return eq;
  if (op === '≠') return !eq;
  if (op === '>') return !eq && d > z;
  if (op === '<') return !eq && d < z;
  if (op === '≥') return eq || d > z;
  return eq || d < z;
}
const whole = (v: CalcValue, what: string): bigint => {
  if (!isInt(v)) fail(`${what} takes whole numbers.`);
  return v.n;
};
/** n nPr r (arrangements) and n nCr r (choices), exactly */
function choose(a: CalcValue, b: CalcValue, comb: boolean): CalcValue {
  const n = whole(a, comb ? 'nCr' : 'nPr'),
    r = whole(b, comb ? 'nCr' : 'nPr');
  if (n < 0n || r < 0n) fail(`${comb ? 'nCr' : 'nPr'} takes numbers 0 or more.`);
  if (r > n) return Q(0n);
  if (n > 5000n) fail('That number is too large for this calculator.');
  let p = 1n;
  for (let i = 0n; i < r; i++) p *= n - i;
  if (!comb) return Q(p);
  let f = 1n;
  for (let i = 2n; i <= r; i++) f *= i;
  return Q(p / f);
}
/** the k-th root of x: 3ˣ√8 is 2 */
function xroot(k: CalcValue, x: CalcValue): CalcValue {
  if (num(k) === 0) fail('The 0th root isn’t defined. Use 2 for a square root, 3 for a cube root.');
  if (isInt(k) && k.n % 2n === 0n && num(x) < 0) fail('An even root of a negative number isn’t a real number.');
  if (isInt(k) && k.n % 2n !== 0n && num(x) < 0) return mul(Q(-1n), pow(mul(Q(-1n), x), div(Q(1n), k)));
  return pow(x, div(Q(1n), k));
}
function fn2(name: string, a: CalcValue, b: CalcValue, deg?: boolean): CalcValue {
  if (name === 'round') {
    const k = isInt(b) ? Number(b.n) : NaN;
    if (!(k >= 0 && k <= 12)) fail('round(number, places) rounds to 0 to 12 decimal places.');
    if (a.q) {
      const p = 10n ** BigInt(k),
        t = a.n * p * 2n + (a.n < 0n ? -a.d : a.d),
        w = t / (2n * a.d);
      return Q(w, p);
    }
    return F(Number(a.v.toFixed(k)));
  }
  if (name === 'min' || name === 'max') return compare(a, b, '<') === (name === 'min') ? a : b;
  if (name === 'lcm' || name === 'gcd' || name === 'remainder') {
    const x = whole(a, name),
      y = whole(b, name);
    if (name === 'remainder') {
      if (y === 0n) fail('You can’t divide by zero.');
      if (x < 0n || y < 0n) fail('remainder takes whole numbers 0 or more.');
      return Q(x % y);
    }
    if (name === 'gcd') return Q(bgcd(x, y));
    return Q(x === 0n || y === 0n ? 0n : babs(x * y) / bgcd(x, y));
  }
  if (name === 'randint') {
    const lo = whole(a, 'randInt'),
      hi = whole(b, 'randInt'),
      // biome-ignore lint/complexity/useMathMinMax: BigInts, which Math.min and Math.max refuse
      l = lo < hi ? lo : hi,
      // biome-ignore lint/complexity/useMathMinMax: BigInts, as above
      h = lo < hi ? hi : lo;
    return Q(l + BigInt(Math.floor(Math.random() * (Number(h - l) + 1))));
  }
  const x = num(a),
    y = num(b),
    D = deg ? Math.PI / 180 : 1;
  if (name === 'rpr') return pow(add(mul(a, a), mul(b, b)), Q(1n, 2n));
  if (name === 'rptheta') {
    if (x === 0 && y === 0) return Q(0n);
    return F(Math.atan2(y, x) / D);
  }
  return F(name === 'prx' ? x * Math.cos(y * D) : x * Math.sin(y * D));
}
function evaluate(nd: CNode, ctx: CalcCtx): CalcValue {
  if (isLeaf(nd)) return leaf(nd, ctx);
  if (nd.k === 'call') {
    if (nd.name === 'det') return F(determinant(evaluateMatrix(nd.args[0]!, ctx)));
    if (MATRIX_NAMES.includes(nd.name)) {
      const matrix = namedMatrix(nd.name, ctx);
      const row = num(evaluate(nd.args[0]!, ctx));
      const col = num(evaluate(nd.args[1]!, ctx));
      if (!Number.isInteger(row) || !Number.isInteger(col) || matrix[row - 1]?.[col - 1] === undefined)
        fail('Choose a row and column within the matrix.');
      return F(matrix[row - 1]![col - 1]!);
    }
    if (MATRIX_CALLS.has(nd.name)) return fail('Enter this matrix expression on the home screen.');
    if (isListName(nd.name) || LIST_MATH.has(nd.name)) return listMath(nd, ctx);
    return F(call(nd, ctx));
  }
  return apply(nd, evaluate(nd.a, ctx), nd.b ? evaluate(nd.b, ctx) : null, ctx);
}

function namedMatrix(name: string, ctx: CalcCtx): Matrix {
  return ctx.matrix?.(name) ?? fail(`Set up matrix ${name} in the Matrix editor first.`);
}

function isMatrixExpression(nd: CNode): boolean {
  if (nd.k === 'const') return MATRIX_NAMES.includes(nd.name);
  if (nd.k === 'call') return nd.name !== 'det' && MATRIX_CALLS.has(nd.name);
  return !!((nd.a && isMatrixExpression(nd.a)) || (nd.b && isMatrixExpression(nd.b)));
}

function evaluateMatrix(nd: CNode, ctx: CalcCtx): Matrix {
  if (nd.k === 'const' && MATRIX_NAMES.includes(nd.name)) return namedMatrix(nd.name, ctx);
  const value = (n: CNode) => num(evaluate(n, ctx));
  const rows = (n: CNode) => evaluateMatrix(n, ctx);
  if (nd.k === 'paren') return rows(nd.a);
  if (nd.k === 'neg') return rows(nd.a).map((row) => row.map((x) => -x));
  if (nd.k === 'bin') {
    if (nd.op === '^') return matrixPower(rows(nd.a), value(nd.b));
    const a = isMatrixExpression(nd.a);
    const b = isMatrixExpression(nd.b);
    if (nd.op === '×' && a !== b) {
      const scalar = value(a ? nd.b : nd.a);
      return rows(a ? nd.a : nd.b).map((row) => row.map((x) => scalar * x));
    }
    if (['+', '−', '×'].includes(nd.op) && a && b) return matrixArithmetic(rows(nd.a), rows(nd.b), nd.op);
  }
  if (nd.k === 'call') {
    const [a, b, c, d] = nd.args as [CNode, CNode, CNode, CNode];
    switch (nd.name) {
      case 'identity':
        return identity(value(a));
      case 'randM':
        return makeMatrix(value(a), value(b), () => Math.floor(19 * Math.random()) - 9);
      case 'transpose':
        return transpose(rows(a));
      case 'augment':
        return augment(rows(a), rows(b));
      case 'ref':
        return echelon(rows(a), false);
      case 'rref':
        return echelon(rows(a), true);
      case 'cumSum': {
        const matrix = rows(a);
        const sums = Array<number>(matrix[0]!.length).fill(0);
        return matrix.map((row) => row.map((x, col) => (sums[col] = sums[col]! + x)));
      }
      case 'rowSwap':
      case 'row+':
        return matrixRow(rows(a), nd.name, value(b), value(c), 1);
      case '*row': {
        const row = value(c);
        return matrixRow(rows(b), nd.name, row, row, value(a));
      }
      case '*row+':
        return matrixRow(rows(b), nd.name, value(c), value(d), value(a));
      case 'Fill':
        fail('Use Fill on its own, with a value and the name of a stored matrix.');
    }
  }
  return fail('Use matrix names and compatible matrix operations.');
}

function listMath(nd: CallNode, ctx: CalcCtx): CalcValue {
  const [first, start, end] = nd.args;
  if (isListName(nd.name)) {
    const list = ctx.list?.(nd.name) ?? [];
    const index = Number(whole(evaluate(first!, ctx), 'A list item number'));
    return list[index - 1] ?? fail(`${nd.name} has no item ${index}.`);
  }
  if (first?.k !== 'const' || !isListName(first.name)) fail(`${nd.name} needs a list such as L1.`);
  let list = ctx.list?.(first.name) ?? [];
  if (nd.name === 'dim') return Q(BigInt(list.length));
  if (start && end) {
    const lo = Number(whole(evaluate(start, ctx), 'The first list item'));
    const hi = Number(whole(evaluate(end, ctx), 'The last list item'));
    if (lo < 1 || lo > hi || hi > list.length) fail(`Choose a range of items within ${first.name}.`);
    list = list.slice(lo - 1, hi);
  }
  const n = list.length;
  if (nd.name === 'prod') return list.reduce(mul, Q(1n));
  const sum = list.reduce(add, Q(0n));
  if (nd.name === 'sum') return sum;
  if (n === 0) fail(`${first.name} is empty. Enter values in the Stat editor first.`);
  if (nd.name === 'min' || nd.name === 'max' || nd.name === 'median') {
    const ordered = list.slice().sort((a, b) => num(a) - num(b));
    if (nd.name !== 'median') return ordered[nd.name === 'min' ? 0 : n - 1]!;
    const mid = n >> 1;
    return n % 2 ? ordered[mid]! : div(add(ordered[mid - 1]!, ordered[mid]!), Q(2n));
  }
  const mean = div(sum, Q(BigInt(n)));
  if (nd.name === 'mean') return mean;
  if (n < 2) fail(`${nd.name} needs at least two list values.`);
  const squares = list.reduce((total, value) => {
    const delta = sub(value, mean);
    return add(total, mul(delta, delta));
  }, Q(0n));
  const variance = div(squares, Q(BigInt(n - 1)));
  return nd.name === 'variance' ? variance : snap(pow(variance, Q(1n, 2n)));
}

function call(nd: CallNode, ctx: CalcCtx): number {
  if (nd.name === 'list') fail('Enter a list on the home screen to view or store it.');
  const scalar = SCALARS.get(nd.name.toLowerCase());
  if (scalar) {
    if (nd.args.length === 2 && /^(binompdf|binomcdf)$/.test(nd.name))
      fail(`Add a number of successes to ${nd.name} to get a single probability.`);
    const result = scalar.run(...nd.args.map((arg) => num(evaluate(arg, ctx))));
    if (Number.isNaN(result)) fail(`Check the values in ${nd.name}. They are outside the supported range.`);
    return result;
  }
  const [expression, variable, at, end, tolerance] = nd.args as [CNode, ConstNode, CNode, CNode?, CNode?];
  const valueAt = compile(expression, ctx, variable.name);
  const start = num(evaluate(at, ctx));
  if (nd.name === 'nDeriv') return derivative(valueAt, start, end ? num(evaluate(end, ctx)) : 0.001);
  const stop = num(evaluate(end!, ctx));
  if (nd.name === 'Σ') {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(stop) || stop < start || stop - start >= 10_000)
      fail('Use whole-number summation limits in order, with at most 10,000 terms.');
    let sum = 0;
    for (let index = start; index <= stop; index++) sum += valueAt(index);
    return sum;
  }
  const tol = tolerance ? num(evaluate(tolerance, ctx)) : 1e-7;
  if (!(tol > 0)) fail('The tolerance must be positive.');
  if (nd.name === 'fMin' || nd.name === 'fMax') {
    if (!(stop > start)) fail('The upper bound must be greater than the lower bound.');
    return (
      extreme(valueAt, start, stop, nd.name === 'fMin' ? 1 : -1, tol) ?? fail('No extreme was found in those bounds.')
    );
  }
  return integral(valueAt, start, stop, tol);
}

// ---- showing numbers and expressions (html: stacked fractions and superscripts; text: 7/12 and ^)
const group = (x: bigint) =>
  babs(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fracHtml = (a: string | number, b: string | number) =>
  `<span class="frac"><span class="num">${a}</span><span class="den">${b}</span></span>`;
function dec(v: number, sig: number, html: boolean): string {
  if (v === 0) return '0';
  const a = Math.abs(v),
    sign = v < 0 ? '−' : '';
  if (a >= 1e12 || a < 1e-6) {
    const [m, e] = a.toExponential(sig - 1).split('e');
    const mm = m!.replace(/\.?0+$/, '');
    return `${sign}${mm} × 10${html ? `<sup>${Number(e)}</sup>` : '^' + Number(e)}`;
  }
  const [w, f] = String(Number(a.toPrecision(sig))).split('.');
  return sign + w!.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
}
/** how many decimal places n/d has if its decimal ends (1/8 → 3), or −1 if it repeats */
function places(d: bigint): number {
  let k2 = 0,
    k5 = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    k2++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    k5++;
  }
  return d === 1n ? Math.max(k2, k5) : -1;
}
/** a value as {s, p}: p is how tightly it binds (6 a plain number, 4 a stacked fraction, 3 a negative).
    With asDec (the learner typed decimals), a fraction whose decimal ends is shown as that decimal. */
function valOut(v: CalcValue, html: boolean, asDec?: boolean | null): OutPart {
  if (!v.q) return { s: dec(v.v, 8, html), p: v.v < 0 ? 3 : 6, neg: v.v < 0 };
  const neg = v.n < 0n ? '−' : '';
  if (v.d === 1n) return { s: neg + group(v.n), p: neg ? 3 : 6, neg: !!neg };
  const k = asDec ? places(v.d) : -1;
  if (k >= 0 && k <= 12) return { s: decText(v.n, v.d), p: neg ? 3 : 6, neg: !!neg };
  return {
    s: neg + (html ? fracHtml(group(v.n), group(v.d)) : `${group(v.n)}/${group(v.d)}`),
    p: neg ? 3 : html ? 4 : 2,
    neg: !!neg,
  };
}
const BIN: Record<string, number> = {
  and: 0.2,
  or: 0.2,
  xor: 0.2,
  '=': 0.5,
  '≠': 0.5,
  '>': 0.5,
  '<': 0.5,
  '≥': 0.5,
  '≤': 0.5,
  '+': 1,
  '−': 1,
  '×': 2,
  '÷': 2,
  of: 2,
  nPr: 2.5,
  nCr: 2.5,
  '^': 4,
  'ˣ√': 4,
};
function out(nd: CNode, html: boolean, ctx?: CalcCtx | null): OutPart {
  const wrap = (o: OutPart, yes: boolean | undefined) => (yes ? `(${o.s})` : o.s);
  if (nd.k === 'num' && nd.src.includes('/')) {
    const [a, b] = nd.src.split('/');
    return html ? { s: fracHtml(esc(a), esc(b)), p: 4 } : { s: esc(nd.src), p: 2 };
  }
  if (nd.k === 'num') return { s: esc(nd.src), p: 6 };
  if (nd.k === 'const') return { s: nd.name, p: 6 };
  if (nd.k === 'val') return valOut(nd.val, html, ctx && ctx.dec);
  if (nd.k === 'call') return { s: `${nd.name}(${nd.args.map((arg) => out(arg, html, ctx).s).join(', ')})`, p: 6 };
  const a = out(nd.a, html, ctx);
  if (nd.k === 'paren') return { s: `(${a.s})`, p: 6 };
  if (nd.k === 'neg') return { s: '−' + wrap(a, a.p <= 3), p: 3, neg: true };
  if (nd.k === 'pct' || nd.k === 'fact') return { s: wrap(a, a.p < 6) + (nd.k === 'pct' ? '%' : '!'), p: 5 };
  if (nd.k === 'deg' || nd.k === 'rad') {
    if (nd.mark && nd.mark.length > 1)
      return { s: esc((nd.a as NumNode).src + nd.mark.replace(/'/g, '′').replace(/"/g, '″')), p: 6 }; // 30°15′20″
    if (nd.mark === "'") {
      const m = out((nd.a as BinNode).a, html, ctx);
      return { s: wrap(m, m.p < 6) + '′', p: 5 };
    }
    return { s: wrap(a, a.p < 6) + (nd.k === 'rad' ? 'ʳ' : '°'), p: 5 };
  }
  if (nd.k === 'fn2') {
    const b2 = out(nd.b, html, ctx);
    return { s: `${NAMES2[nd.name]}(${a.s}${(nd.b as NumNode).hidden ? '' : ', ' + b2.s})`, p: 6 };
  }
  if (nd.k === 'fn') {
    if (nd.name === 'abs') return { s: `|${a.s}|`, p: 6 };
    if (nd.name === 'sqrt' || nd.name === 'cbrt')
      return { s: NAMES[nd.name] + wrap(a, !(isLeaf(nd.a) && a.p === 6)), p: 6 };
    const deg = ctx && ctx.deg && /^(sin|cos|tan)$/.test(nd.name) && isLeaf(nd.a) ? '°' : '';
    return { s: `${NAMES[nd.name]}(${a.s}${deg})`, p: 6 };
  }
  const b = out(html && nd.op === '^' && nd.b.k === 'paren' ? nd.b.a : nd.b, html, ctx),
    P = BIN[nd.op]!; // a raised power needs no parentheses: e^(2x) is e²ˣ
  if (nd.op === '^') return { s: wrap(a, a.p <= 4) + (html ? `<sup>${b.s}</sup>` : '^' + wrap(b, b.p < 6)), p: 4 };
  if (nd.op === 'ˣ√')
    return { s: html ? `<sup>${a.s}</sup>√${wrap(b, b.p < 6)}` : `${wrap(a, a.p < 6)}ˣ√${wrap(b, b.p < 6)}`, p: 4 };
  return { s: `${wrap(a, a.p < P)} ${nd.op} ${wrap(b, b.p < P || (b.p === P && P === 2) || b.neg)}`, p: P };
}

// ---- step by step
const CLS: Record<string, number> = {
  paren: 6,
  fn: 5,
  fn2: 5,
  call: 5,
  deg: 5,
  rad: 5,
  fact: 5,
  pct: 5,
  '^': 4,
  'ˣ√': 4,
  neg: 3,
  nPr: 2.5,
  nCr: 2.5,
  '×': 2,
  '÷': 2,
  of: 2,
  '+': 1,
  '−': 1,
  '=': 0.5,
  '≠': 0.5,
  '>': 0.5,
  '<': 0.5,
  '≥': 0.5,
  '≤': 0.5,
  and: 0.2,
  or: 0.2,
  xor: 0.2,
};
const prio = (nd: InnerNode) => (nd.dp || 0) * 10 + CLS[nd.k === 'bin' ? nd.op : nd.k]!;
function ready(nd: CNode, list: InnerNode[]): InnerNode[] {
  if (isLeaf(nd)) return list;
  if (nd.k === 'call' && (CALCULUS.has(nd.name) || LIST_MATH.has(nd.name) || nd.name === 'det')) {
    list.push(nd);
    return list;
  }
  const kids = nd.k === 'call' ? nd.args : nd.b ? [nd.a, nd.b] : [nd.a];
  if (kids.every(isLeaf)) list.push(nd);
  else kids.forEach((k) => ready(k, list));
  return list;
}
function rebuild(nd: CNode, f: (nd: InnerNode) => CNode | null): CNode {
  if (isLeaf(nd)) return nd;
  const r = f(nd);
  if (r) return r;
  if (nd.k === 'call') return { ...nd, args: nd.args.map((arg) => rebuild(arg, f)) };
  const o = Object.assign({}, nd, { a: rebuild(nd.a, f) });
  if (nd.b) (o as BinNode).b = rebuild(nd.b, f);
  return o;
}
const ft = (v: CalcValue) => valOut(v, false).s;
const fp = (v: CalcValue) => (v.q && v.n < 0n ? `(${ft(v)})` : ft(v)); // a negative on the right of a sign: 3 × (−2)
const fr = (n: bigint, d: bigint) => (n < 0n ? '−' : '') + group(n) + '/' + group(d);
const lcm = (a: bigint, b: bigint) => (a / bgcd(a, b)) * b;
/** how a step with fractions was done, in words; sa and sb are the numbers as they were shown */
function note(nd: InnerNode, a: CalcValue, b: CalcValue, r: CalcValue, sa: string, sb: string): string {
  if (!a || !a.q || (b && !b.q) || !r.q) return '';
  if (nd.k === 'pct')
    return a.d === 1n
      ? `${sa}% means ${sa} out of 100: ${sa}/100${r.d !== 100n ? ` = ${ft(r)}` : ''}.`
      : `${sa}% = ${sa} ÷ 100 = ${ft(r)}.`;
  if (nd.k !== 'bin' || nd.op === '^' || (a.d === 1n && b.d === 1n && nd.op !== '÷' && nd.op !== 'of')) return '';
  if (nd.op === 'of') return `“of” means times: ${sa} × ${sb} = ${ft(r)}.`;
  if (nd.op === '+' || nd.op === '−') {
    if (a.d === b.d)
      return `Same denominator, so ${nd.op === '+' ? 'add' : 'subtract'} the numerators: ${ft(a)} ${nd.op} ${fp(b)} = ${ft(r)}.`;
    const L = lcm(a.d, b.d),
      x = a.n * (L / a.d),
      y = b.n * (L / b.d),
      t = nd.op === '+' ? x + y : x - y;
    return `Common denominator ${group(L)}: ${fr(x, L)} ${nd.op} ${y < 0n ? `(${fr(y, L)})` : fr(y, L)} = ${fr(t, L)}${(Q(t, L) as Exact).d !== L ? ` = ${ft(r)}` : ''}.`;
  }
  if (nd.op === '×')
    return `Multiply the numerators and the denominators: ${fr(a.n * b.n, a.d * b.d)}${a.d * b.d !== r.d ? ` = ${ft(r)}` : ''}.`;
  if (nd.op === '÷') {
    if (b.n === 0n) return '';
    if (a.d === 1n && b.d === 1n)
      return r.d === 1n
        ? ''
        : `${sa} ÷ ${sb} as a fraction is ${fr(a.n, b.n)}${r.d !== babs(b.n) ? ` = ${ft(r)}` : ''}.`;
    const rec = Q(b.d, b.n);
    return `Dividing by ${sb.includes('.') ? sb : fp(b)} is multiplying by its reciprocal, ${ft(rec)}: ${sa.includes('.') ? sa : ft(a)} × ${fp(rec)} = ${ft(r)}.`;
  }
  return '';
}
function steps(tree: CNode, ctx: CalcCtx): StepLine[] {
  let cur = tree,
    approx = false;
  const lines: StepLine[] = [{ html: out(cur, true, ctx).s, notes: [], approx }];
  for (let guard = 0; !isLeaf(cur) && guard < 40; guard++) {
    const list = ready(cur, []),
      top = Math.max(...list.map(prio)),
      notes: string[] = [];
    cur = rebuild(cur, (nd) => {
      if (!list.includes(nd) || prio(nd) !== top) return null;
      if (nd.k === 'call') {
        const val = evaluate(nd, ctx);
        if (!val.q) approx = true;
        return { k: 'val', val };
      }
      const a = leaf(nd.a as LeafNode, ctx),
        b = nd.b ? leaf(nd.b as LeafNode, ctx) : null,
        r = apply(nd, a, b, ctx);
      if (!r.q) approx = true;
      const t = note(nd, a, b!, r, out(nd.a, false, ctx).s, nd.b ? out(nd.b, false, ctx).s : '');
      if (t) notes.push(t);
      return { k: 'val', val: r };
    });
    cur = rebuild(cur, (nd) => (nd.k === 'paren' && isLeaf(nd.a) ? nd.a : null));
    const html = out(cur, true, ctx).s,
      last = lines[lines.length - 1]!;
    if (html !== last.html) lines.push({ html, notes, approx });
    else last.notes.push(...notes);
  }
  return lines;
}

// ---- an answer in every form
/** n/d as a decimal with the repeating part found: 7/12 → 0.58 and 3 repeating */
function decimalParts(
  n: bigint,
  d: bigint,
  max?: number,
): { neg: boolean; whole: bigint; fix: string; rep: string; cut?: boolean } {
  const neg = n < 0n;
  n = babs(n);
  const whole = n / d,
    seen = new Map<bigint, number>();
  let r = n % d,
    ds = '';
  while (r !== 0n && ds.length < (max || 60)) {
    if (seen.has(r)) {
      const i = seen.get(r);
      return { neg, whole, fix: ds.slice(0, i), rep: ds.slice(i) };
    }
    seen.set(r, ds.length);
    r *= 10n;
    ds += (r / d).toString();
    r %= d;
  }
  return { neg, whole, fix: ds, rep: '', cut: r !== 0n };
}
function decHtml(n: bigint, d: bigint) {
  const x = decimalParts(n, d);
  const w = (x.neg && (x.whole || x.fix || x.rep) ? '−' : '') + group(x.whole);
  if (!x.fix && !x.rep) return w;
  return `${w}.${x.fix}${x.rep ? `<span class="cx-rep" title="These digits repeat forever">${x.rep}</span>` : ''}${x.cut ? '…' : ''}`;
}
const decText = (n: bigint, d: bigint) => {
  const x = decimalParts(n, d, 12);
  return (
    (x.neg ? '−' : '') +
    group(x.whole) +
    (x.fix || x.rep ? '.' + x.fix + (x.rep ? x.rep + x.rep + '…' : '') : '') +
    (x.cut ? '…' : '')
  );
};
/** the answer: { text, html (the big line), forms: [[label, html]], exact, int }; asDec when decimals were typed */
/** p/q close to v (within a hair), with q at most maxD, or null */
function ratOf(v: number, maxD: number): [number, number] | null {
  let h0 = 0,
    h1 = 1,
    k0 = 1,
    k1 = 0,
    y = v;
  for (let i = 0; i < 30; i++) {
    const w = Math.floor(y);
    [h0, h1] = [h1, w * h1 + h0];
    [k0, k1] = [k1, w * k1 + k0];
    if (k1 > maxD || h1 > 1e9) return null;
    if (Math.abs(h1 / k1 - v) <= 1e-10 * Math.max(1, v)) return [h1, k1];
    const f = y - w;
    if (f < 1e-12) return null;
    y = 1 / f;
  }
  return null;
}
const igcd = (a: number, b: number) => {
  while (b) [a, b] = [b, a % b];
  return a;
};
/** a decimal that is exactly a square root or a multiple of π, written that way: 2.828… is 2√2, 0.7071… is √2/2,
    9.4247… is 3π. Returns { html, text } or null. */
function exactOf(x: number): { html: string; text: string } | null {
  if (!Number.isFinite(x) || x === 0 || Math.abs(x) > 1e7 || Math.abs(x) < 1e-7) return null;
  const sign = x < 0 ? '−' : '',
    a = Math.abs(x);
  const t = ratOf(a / Math.PI, 360);
  if (t && t[0] <= 100000) {
    const [n, d] = t,
      top = (n === 1 ? '' : n) + 'π';
    return { html: sign + (d === 1 ? top : fracHtml(top, d)), text: sign + top + (d === 1 ? '' : '/' + d) };
  }
  const r = ratOf(a * a, 1000);
  if (!r) return null;
  let N = r[0] * r[1],
    k = 1;
  if (N > 1e10) return null;
  for (let f = 2; f * f <= N; f++)
    while (N % (f * f) === 0) {
      N /= f * f;
      k *= f;
    }
  if (N === 1) return null;
  const g = igcd(k, r[1]),
    c = k / g,
    e = r[1] / g,
    top = (c === 1 ? '' : c) + '√' + N;
  return { html: sign + (e === 1 ? top : fracHtml(top, e)), text: sign + top + (e === 1 ? '' : '/' + e) };
}
/** asDec: true when decimals were typed (a decimal if it ends within 12 places), 'always' for a decimal every time */
function answer(v: CalcValue, asDec?: boolean | 'always'): CalcAnswer {
  if (!v.q) {
    const ex = exactOf(v.v);
    return {
      text: '≈ ' + dec(v.v, 10, false),
      html: ex ? `<span class="cx-eq">=</span> ${ex.html}` : `<span class="cx-eq">≈</span> ${dec(v.v, 10, true)}`,
      forms: ex
        ? [
            ['Exact', ex.html],
            ['Decimal', '≈ ' + dec(v.v, 10, true)],
          ]
        : [],
      exact: !!ex,
      exactText: ex ? ex.text : null,
      value: v,
    };
  }
  const forms: [string, string][] = [];
  if (v.d === 1n) {
    const big = digits(v.n) > 15;
    if (big) forms.push(['About', dec(toNum(v.n, 1n), 6, true)]);
    return {
      text: '= ' + (v.n < 0n ? '−' : '') + group(v.n),
      html: `<span class="cx-eq">=</span> <span class="${big ? 'cx-long' : ''}">${valOut(v, true).s}</span>`,
      forms,
      exact: true,
      int: true,
      value: v,
    };
  }
  const neg = v.n < 0n ? '−' : '',
    an = babs(v.n);
  forms.push(['Fraction', valOut(v, true).s]);
  if (an > v.d) forms.push(['Mixed number', `${neg}${group(an / v.d)} ${fracHtml(group(an % v.d), group(v.d))}`]);
  forms.push(['Decimal', decHtml(v.n, v.d)]);
  forms.push(['Percent', decHtml(v.n * 100n, v.d) + '%']);
  const k = asDec ? places(v.d) : -1;
  if (k >= 0 && k <= 12)
    return {
      text: '= ' + decText(v.n, v.d),
      html: `<span class="cx-eq">=</span> ${decText(v.n, v.d)}`,
      forms,
      exact: true,
      value: v,
    };
  if (asDec === 'always')
    return {
      text: '≈ ' + dec(toNum(v.n, v.d), 10, false),
      html: `<span class="cx-eq">=</span> ${decHtml(v.n, v.d)}`,
      forms,
      exact: true,
      value: v,
    }; // repeating digits under a bar; Copy gives 10 digits
  return {
    text: '= ' + ft(v),
    html: `<span class="cx-eq">=</span> ${valOut(v, true).s}`,
    forms,
    exact: true,
    value: v,
  };
}
/** work out an expression: { tree, value, answer, steps } or { error } (empty input gives {}) */
function calc(src: string, ctx?: CalcCtx): CalcResult {
  ctx = Object.assign({ deg: true, ans: null }, ctx, { dec: /\d\.\d|(^|[^\d])\.\d|ᴇ/.test(String(src)) });
  try {
    const tree = parse(src, { vars: !!ctx.vars || /(?:\b(?:nDeriv|fnInt|fMin|fMax|summation)|Σ)\s*\(/i.test(src) });
    if (!tree) return {};
    const value = evaluate(tree, ctx);
    let st: StepLine[] = [];
    try {
      st = steps(tree, ctx);
    } catch (e) {
      if (!(e instanceof CalcError)) throw e;
    }
    return {
      tree,
      value,
      answer: answer(value, ctx.dec),
      steps: st,
      echo: out(tree, true, ctx).s,
      plain: out(tree, false, ctx).s,
    };
  } catch (e) {
    if (e instanceof CalcError || e instanceof MatrixError) return { error: e.message };
    if (e instanceof RangeError) return { error: 'That number is too large for this calculator.' };
    throw e;
  }
}

// ---- graphing: a Y= line as a function of x, worked in ordinary decimals so a graph draws quickly
const hasVariable = (nd: CNode, name: string): boolean =>
  nd.k === 'const'
    ? nd.name === name
    : nd.k === 'call'
      ? nd.args.some((arg) => hasVariable(arg, name))
      : !!((nd.a && hasVariable(nd.a, name)) || (nd.b && hasVariable(nd.b, name)));
const FLOAT: Record<string, (v: number, D: number) => number> = {
  sqrt: (v) => (v < 0 ? NaN : Math.sqrt(v)),
  cbrt: Math.cbrt,
  abs: Math.abs,
  log: (v) => (v > 0 ? Math.log10(v) : NaN),
  ln: (v) => (v > 0 ? Math.log(v) : NaN),
  sin: (v, D) => Math.sin(v * D),
  cos: (v, D) => Math.cos(v * D),
  tan: (v, D) => Math.tan(v * D),
  asin: (v, D) => Math.asin(v) / D,
  acos: (v, D) => Math.acos(v) / D,
  atan: (v, D) => Math.atan(v) / D,
  ipart: Math.trunc,
  fpart: (v) => v - Math.trunc(v),
  int: Math.floor,
  not: (v) => (v === 0 ? 1 : 0),
};
const fact64 = (v: number) => {
  if (!(v >= 0) || v !== Math.floor(v) || v > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= v; i++) r *= i;
  return r;
};
const FLOAT2: Record<string, (a: number, b: number, D: number) => number> = {
  round: (a, b) => Number(a.toFixed(Math.max(0, Math.min(12, Math.round(b))))),
  min: Math.min,
  max: Math.max,
  lcm: (a, b) => {
    if (a !== Math.floor(a) || b !== Math.floor(b)) return NaN;
    let x = Math.abs(a),
      y = Math.abs(b);
    const p = x * y;
    while (y) [x, y] = [y, x % y];
    return x ? p / x : 0;
  },
  gcd: (a, b) => {
    if (a !== Math.floor(a) || b !== Math.floor(b)) return NaN;
    let x = Math.abs(a),
      y = Math.abs(b);
    while (y) [x, y] = [y, x % y];
    return x;
  },
  remainder: (a, b) => (b ? a % b : NaN),
  randint: (a, b) => Math.floor(Math.min(a, b) + Math.random() * (Math.abs(b - a) + 1)),
  rpr: (a, b) => Math.hypot(a, b),
  rptheta: (a, b, D) => Math.atan2(b, a) / D,
  prx: (a, b, D) => a * Math.cos(b * D),
  pry: (a, b, D) => a * Math.sin(b * D),
};
const REL64: Record<string, (a: number, b: number) => boolean> = {
  '=': (a, b) => a === b,
  '≠': (a, b) => a !== b,
  '>': (a, b) => a > b,
  '<': (a, b) => a < b,
  '≥': (a, b) => a >= b,
  '≤': (a, b) => a <= b,
};
function compile(nd: CNode, ctx: CalcCtx, independent = 'X'): (x: number) => number {
  const c = (n: CNode) => compile(n, ctx, independent),
    D = ctx.deg ? Math.PI / 180 : 1;
  if (nd.k === 'num' || nd.k === 'val') {
    const v = num(nd.val);
    return () => v;
  }
  if (nd.k === 'const') {
    if (nd.name === independent) return (x) => x;
    let v: number;
    try {
      v = num(leaf(nd, ctx));
    } catch {
      v = NaN;
    }
    return () => v;
  }
  if (nd.k === 'call') {
    const scalar = SCALARS.get(nd.name.toLowerCase());
    if (scalar) {
      const args = nd.args.map(c);
      return (x) => scalar.run(...args.map((arg) => arg(x)));
    }
    return (x) => {
      try {
        return num(evaluate(nd, { ...ctx, vars: { ...ctx.vars, [independent]: F(x) } }));
      } catch (e) {
        if (e instanceof CalcError || e instanceof MatrixError) return NaN;
        throw e;
      }
    };
  }
  if (nd.k === 'paren') return c(nd.a);
  const f = c(nd.a);
  if (nd.k === 'neg') return (x) => -f(x);
  if (nd.k === 'pct') return (x) => f(x) / 100;
  if (nd.k === 'fact') return (x) => fact64(f(x));
  if (nd.k === 'fn') {
    const g = FLOAT[nd.name]!;
    return (x) => g(f(x), D);
  }
  if (nd.k === 'deg') return ctx.deg ? f : (x) => (f(x) * Math.PI) / 180;
  if (nd.k === 'rad') return ctx.deg ? (x) => (f(x) * 180) / Math.PI : f;
  const g = c(nd.b);
  if (nd.k === 'fn2') {
    const h = FLOAT2[nd.name]!;
    return (x) => h(f(x), g(x), D);
  }
  if (REL64[nd.op]) {
    const r = REL64[nd.op]!;
    return (x) => (r(f(x), g(x)) ? 1 : 0);
  }
  if (nd.op === 'and') return (x) => (f(x) !== 0 && g(x) !== 0 ? 1 : 0);
  if (nd.op === 'or') return (x) => (f(x) !== 0 || g(x) !== 0 ? 1 : 0);
  if (nd.op === 'xor') return (x) => ((f(x) !== 0) !== (g(x) !== 0) ? 1 : 0);
  if (nd.op === 'nPr' || nd.op === 'nCr')
    return (x) => {
      const n = f(x),
        r = g(x);
      if (n !== Math.floor(n) || r !== Math.floor(r) || n < 0 || r < 0) return NaN;
      if (r > n) return 0;
      let p = 1;
      for (let i = 0; i < r; i++) p *= n - i;
      return nd.op === 'nCr' ? Math.round(p / fact64(r)) : p;
    };
  if (nd.op === 'ˣ√')
    return (x) => {
      const k = f(x),
        v = g(x);
      if (v < 0) return Math.round(k) === k && k % 2 ? -Math.pow(-v, 1 / k) : NaN;
      return Math.pow(v, 1 / k);
    };
  if (nd.op === '+') return (x) => f(x) + g(x);
  if (nd.op === '−') return (x) => f(x) - g(x);
  if (nd.op === '×' || nd.op === 'of') return (x) => f(x) * g(x);
  if (nd.op === '÷')
    return (x) => {
      const d = g(x);
      return d === 0 ? NaN : f(x) / d;
    };
  // a power: an odd root of a negative is real, so x^(1/3) and x^(2/3) draw on both sides
  let q: Exact | null = null;
  if (!hasVariable(nd.b, independent)) {
    try {
      const e = evaluate(nd.b, ctx);
      if (e.q && e.d !== 1n && e.d % 2n === 1n) q = e;
    } catch {
      q = null;
    }
  }
  return (x) => {
    const a = f(x),
      b = g(x);
    if (a < 0 && q) {
      const r = Math.pow(-a, b);
      return q.n % 2n === 0n ? r : -r;
    }
    return Math.pow(a, b);
  };
}
// ---- finding things on a graph, numerically
function derivative(f: (x: number) => number, x: number, h = 1e-5 * Math.max(1, Math.abs(x))) {
  if (!(h > 0) || x + h === x || x - h === x) return NaN;
  return (f(x + h) - f(x - h)) / (2 * h);
}

function integral(f: (x: number) => number, lo: number, hi: number, tolerance: number) {
  if (lo === hi) return 0;
  const area = (a: number, b: number, f0: number, fm: number, f1: number) => ((b - a) / 6) * (f0 + 4 * fm + f1);
  function refine(
    a: number,
    b: number,
    f0: number,
    fm: number,
    f1: number,
    s: number,
    tol: number,
    depth: number,
  ): number {
    const mid = (a + b) / 2;
    const leftMid = f((a + mid) / 2);
    const rightMid = f((mid + b) / 2);
    const left = area(a, mid, f0, leftMid, fm);
    const right = area(mid, b, fm, rightMid, f1);
    const change = left + right - s;
    if (!Number.isFinite(change)) return NaN;
    if (Math.abs(change) <= 15 * tol) return left + right + change / 15;
    if (depth === 0) return NaN;
    return (
      refine(a, mid, f0, leftMid, fm, left, tol / 2, depth - 1) +
      refine(mid, b, fm, rightMid, f1, right, tol / 2, depth - 1)
    );
  }
  // Seed several subintervals so a single set of equally spaced samples does not hide a full oscillation.
  const pieces = 8;
  let result = 0;
  let a = lo;
  let fa = f(a);
  for (let i = 1; i <= pieces; i++) {
    const b = i === pieces ? hi : lo + (i / pieces) * (hi - lo);
    const fm = f((a + b) / 2);
    const fb = f(b);
    result += refine(a, b, fa, fm, fb, area(a, b, fa, fm, fb), tolerance / pieces, 9);
    if (!Number.isFinite(result)) return NaN;
    a = b;
    fa = fb;
  }
  return result;
}

function bisect(f: (x: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2,
      fm = f(m);
    if (fm === 0) return m;
    if (fm < 0 === fa < 0) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return (a + b) / 2;
}
/** where g is smallest between a and b (golden section) */
function golden(g: (x: number) => number, a: number, b: number, tolerance = 0): number {
  const r = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 100 && b - a > tolerance; i++) {
    const c = b - r * (b - a),
      d = a + r * (b - a);
    if (g(c) < g(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}
/** the lowest point of f (sign 1) or the highest (sign −1) between a and b, or null */
function extreme(f: (x: number) => number, a: number, b: number, sign: number, tolerance?: number): number | null {
  const g = (x: number) => {
      const y = f(x) * sign;
      return Number.isFinite(y) ? y : Infinity;
    },
    N = 400;
  let best = -1,
    bv = Infinity;
  for (let i = 0; i <= N; i++) {
    const v = g(a + ((b - a) * i) / N);
    if (v < bv) {
      bv = v;
      best = i;
    }
  }
  if (best < 0) return null;
  return golden(g, a + ((b - a) * Math.max(0, best - 1)) / N, a + ((b - a) * Math.min(N, best + 1)) / N, tolerance);
}
/** the zero of f between a and b nearest the guess, or null; a sign change at an asymptote isn't a zero */
function zeroNear(f: (x: number) => number, a: number, b: number, guess: number): number | null {
  const N = 400,
    found: number[] = [];
  let x0 = a,
    y0 = f(a);
  for (let i = 1; i <= N; i++) {
    const x1 = a + ((b - a) * i) / N,
      y1 = f(x1);
    if (Number.isFinite(y0) && Number.isFinite(y1)) {
      if (y0 === 0) found.push(x0);
      else if (y1 !== 0 && y0 < 0 !== y1 < 0) {
        const r = bisect(f, x0, x1),
          fr = f(r);
        if (Number.isFinite(fr) && Math.abs(fr) <= 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1))) found.push(r);
      }
    }
    x0 = x1;
    y0 = y1;
  }
  if (y0 === 0) found.push(b);
  if (!found.length) {
    const m = extreme((x) => Math.abs(f(x)), a, b, 1);
    if (m !== null && Math.abs(f(m)) < 1e-7) found.push(m);
  } // a graph that only touches 0
  return found.length ? found.reduce((p, x) => (Math.abs(x - guess) < Math.abs(p - guess) ? x : p)) : null;
}
/** a number found by searching, without the last-digit noise: 1.9999999998 → 2 */
const clean = (x: number): number =>
  (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : Number(x.toPrecision(10))) || 0;

// ---- the page: laid out like the graphing calculator used in class
function load(): CalcState {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return (o && typeof o === 'object' ? o : {}) as CalcState;
  } catch {
    return {} as CalcState;
  }
}
function save(o: CalcState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* a private window: nothing is kept */
  }
}
const ansFrom = (a: SavedNum | null | undefined) =>
  a && typeof a === 'object'
    ? typeof a.v === 'number'
      ? F(a.v)
      : /^-?\d+$/.test(a.n!) && /^\d+$/.test(a.d!) && a.d !== '0'
        ? Q(BigInt(a.n!), BigInt(a.d!))
        : null
    : null;
const ansTo = (v: CalcValue): SavedNum => (v.q ? { n: v.n.toString(), d: v.d.toString() } : { v: v.v });

const NY = 6,
  ROWS = 8,
  STEPS = 264,
  HIST = 100; // Y= lines, table rows, trace steps across the screen, and lines of history kept (to search)
const COLORS = ['#1f5fd6', '#d4342c', '#1d1d1f', '#b8279f', '#1e8f3a', '#d06f00'];
const STD: Win = { xmin: -10, xmax: 10, xscl: 1, ymin: -10, ymax: 10, yscl: 1 };
const WIN: [keyof Win, string][] = [
  ['xmin', 'Xmin'],
  ['xmax', 'Xmax'],
  ['xscl', 'Xscl'],
  ['ymin', 'Ymin'],
  ['ymax', 'Ymax'],
  ['yscl', 'Yscl'],
];
const TBL: [keyof Tbl, string][] = [
  ['start', 'TblStart'],
  ['step', 'ΔTbl'],
];
/** small key pictures: the fraction template (an empty box over a box), the house on the Evo's on key */
const FRAC_IC =
  '<svg class="cx-ic" viewBox="0 0 10 16" width="8" height="13" aria-hidden="true"><rect x="1.6" y="1" width="6.8" height="5" rx=".6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M0.5 8h9" stroke="currentColor" stroke-width="1.4"/><rect x="1.6" y="10" width="6.8" height="5" rx=".6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
const HOME_IC =
  '<svg class="cx-ic" viewBox="0 0 16 14" width="15" height="13" aria-hidden="true"><path d="M2 7.2 8 2l6 5.2M4 6v6.5h8V6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
/** the keys, row by row: [id, label, 2nd label, alpha label, look]; 'pad' is the arrow pad. Two models, each as
    printed on its keypad: the TI-84 Plus CE, and the TI-84 Evo (Texas Instruments' list of changes: a fraction key
    where apps was, x^ left of sin with xRoot on 2nd, the arithmetic keys one row up, a ◄► key above enter that
    switches an answer between a fraction and a decimal, distr on alpha stat, matrix on 2nd vars, undo on 2nd clear) */
const KEYS_CE: ('pad' | string[])[] = [
  ['yeq', 'y=', 'statplot', 'f1', 'fn-row'],
  ['window', 'window', 'tblset', 'f2', 'fn-row'],
  ['zoom', 'zoom', 'format', 'f3', 'fn-row'],
  ['trace', 'trace', 'calc', 'f4', 'fn-row'],
  ['graph', 'graph', 'table', 'f5', 'fn-row'],
  ['2nd', '2nd', '', '', 'second'],
  ['mode', 'mode', 'quit', ''],
  ['del', 'del', 'ins', ''],
  'pad',
  ['alpha', 'alpha', 'A-lock', '', 'alpha'],
  ['xt', 'X,T,θ,<i>n</i>', 'link', FRAC_IC],
  ['stat', 'stat', 'list', ''],
  ['math', 'math', 'test', 'A'],
  ['apps', 'apps', 'angle', 'B'],
  ['prgm', 'prgm', 'draw', 'C'],
  ['vars', 'vars', 'distr', ''],
  ['clear', 'clear', '', ''],
  ['inv', 'x<sup>−1</sup>', 'matrix', 'D'],
  ['sin', 'sin', 'sin<sup>−1</sup>', 'E'],
  ['cos', 'cos', 'cos<sup>−1</sup>', 'F'],
  ['tan', 'tan', 'tan<sup>−1</sup>', 'G'],
  ['pow', '^', 'π', 'H'],
  ['sq', 'x<sup>2</sup>', '√', 'I'],
  ['comma', ',', 'EE', 'J'],
  ['lp', '(', '{', 'K'],
  ['rp', ')', '}', 'L'],
  ['div', '÷', 'e', 'M', 'op'],
  ['log', 'log', '10<sup>x</sup>', 'N'],
  ['7', '7', 'u', 'O', 'num'],
  ['8', '8', 'v', 'P', 'num'],
  ['9', '9', 'w', 'Q', 'num'],
  ['mul', '×', '[', 'R', 'op'],
  ['ln', 'ln', 'e<sup>x</sup>', 'S'],
  ['4', '4', 'L4', 'T', 'num'],
  ['5', '5', 'L5', 'U', 'num'],
  ['6', '6', 'L6', 'V', 'num'],
  ['sub', '−', ']', 'W', 'op'],
  ['sto', 'sto→', 'rcl', 'X'],
  ['1', '1', 'L1', 'Y', 'num'],
  ['2', '2', 'L2', 'Z', 'num'],
  ['3', '3', 'L3', 'θ', 'num'],
  ['add', '+', 'mem', '“', 'op'],
  ['on', 'on', 'off', ''],
  ['0', '0', 'catalog', '␣', 'num'],
  ['dot', '.', '<i>i</i>', ':', 'num'],
  ['neg', '(−)', 'ans', '?', 'num'],
  ['enter', 'enter', 'entry', 'solve', 'op'],
];
const KEYS_EVO: ('pad' | string[])[] = [
  ['yeq', 'y=', 'plot', 'f1', 'fn-row'],
  ['window', 'window', 'tblset', 'f2', 'fn-row'],
  ['zoom', 'zoom', 'format', 'f3', 'fn-row'],
  ['trace', 'trace', 'calc', 'f4', 'fn-row'],
  ['graph', 'graph', 'table', 'f5', 'fn-row'],
  ['2nd', '2nd', '', '', 'second'],
  ['mode', 'mode', 'quit', ''],
  ['del', 'del', '|◂▸▮', ''],
  'pad',
  ['alpha', 'alpha', 'A-lock', '', 'alpha'],
  ['xt', 'X,T,θ,<i>n</i>', 'link', ''],
  ['stat', 'stat', 'list', 'distr'],
  ['math', 'math', '=≤≠>', 'A'],
  ['nd', FRAC_IC, 'angle', 'B'],
  ['prgm', 'prgm', 'draw', 'C'],
  ['vars', 'vars', 'matrix', ''],
  ['clear', 'clear', '↶ clear', ''],
  ['pow', 'x<sup>□</sup>', '<sup>x</sup>√', 'D'],
  ['sin', 'sin', 'sin<sup>−1</sup>', 'E'],
  ['cos', 'cos', 'cos<sup>−1</sup>', 'F'],
  ['tan', 'tan', 'tan<sup>−1</sup>', 'G'],
  ['div', '÷', 'π', 'H', 'op'],
  ['sq', 'x<sup>2</sup>', '√', 'I'],
  ['comma', ',', 'EE', 'J'],
  ['lp', '(', '{', 'K'],
  ['rp', ')', '}', 'L'],
  ['mul', '×', 'e', 'M', 'op'],
  ['log', 'log', '10<sup>x</sup>', 'N'],
  ['7', '7', 'u', 'O', 'num'],
  ['8', '8', 'v', 'P', 'num'],
  ['9', '9', 'w', 'Q', 'num'],
  ['sub', '−', '[', 'R', 'op'],
  ['ln', 'ln', 'e<sup>x</sup>', 'S'],
  ['4', '4', 'L4', 'T', 'num'],
  ['5', '5', 'L5', 'U', 'num'],
  ['6', '6', 'L6', 'V', 'num'],
  ['add', '+', ']', 'W', 'op'],
  ['sto', 'sto→', 'recall', 'X'],
  ['1', '1', 'L1', 'Y', 'num'],
  ['2', '2', 'L2', 'Z', 'num'],
  ['3', '3', 'L3', 'θ', 'num'],
  ['fd', '◄►', 'mem', '“', 'op'],
  ['on', 'on' + HOME_IC, 'off', ''],
  ['0', '0', 'catalog', '␣', 'num'],
  ['dot', '.', '<i>i</i>', ':', 'num'],
  ['neg', '(−)', 'Ans', '?', 'num'],
  ['enter', 'enter', 'entry', '', 'op'],
];
const MODELS: Record<string, string> = { ce: 'TI-84 Plus CE', evo: 'TI-84 Evo' };
const ARIA: Record<string, string> = {
  yeq: 'Y equals',
  window: 'Window',
  zoom: 'Zoom',
  trace: 'Trace',
  graph: 'Graph',
  '2nd': 'Second',
  mode: 'Mode',
  del: 'Delete',
  alpha: 'Alpha',
  xt: 'X, T, theta, n',
  stat: 'Stat',
  math: 'Math',
  apps: 'Apps',
  prgm: 'Program',
  vars: 'Variables',
  clear: 'Clear',
  inv: 'Reciprocal',
  sin: 'Sine',
  cos: 'Cosine',
  tan: 'Tangent',
  pow: 'Power',
  sq: 'Squared',
  comma: 'Comma',
  lp: 'Open parenthesis',
  rp: 'Close parenthesis',
  div: 'Divide',
  log: 'Log',
  mul: 'Times',
  ln: 'Natural log',
  sub: 'Minus',
  sto: 'Store',
  add: 'Plus',
  on: 'On',
  dot: 'Decimal point',
  neg: 'Negative',
  enter: 'Enter',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  nd: 'Fraction',
  fd: 'Switch between a fraction and a decimal',
};
/** what a key types, and what it types after 2nd */
const INS: Record<string, string> = {
  0: '0',
  1: '1',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  dot: '.',
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
  pow: '^',
  sq: '²',
  inv: '⁻¹',
  lp: '(',
  rp: ')',
  comma: ',',
  neg: '-',
  sin: 'sin(',
  cos: 'cos(',
  tan: 'tan(',
  log: 'log(',
  ln: 'ln(',
  sto: '→',
  xt: 'X',
  asin: 'sin⁻¹(',
  acos: 'cos⁻¹(',
  atan: 'tan⁻¹(',
  pi: 'π',
  sqrt: '√(',
  ee: 'ᴇ',
  e: 'e',
  tenx: '10^(',
  ex: 'e^(',
  ans: 'Ans',
  nd: '/',
  lb: '{',
  rb: '}',
  xroot: 'ˣ√',
};
const SECOND: Record<string, string> = {
  yeq: 'statplot',
  window: 'tblset',
  zoom: 'format',
  trace: 'calc',
  graph: 'table',
  mode: 'quit',
  del: 'ins',
  xt: 'link',
  stat: 'list',
  math: 'test',
  apps: 'angle',
  prgm: 'draw',
  vars: 'distr',
  inv: 'matrix',
  sin: 'asin',
  cos: 'acos',
  tan: 'atan',
  pow: 'pi',
  sq: 'sqrt',
  comma: 'ee',
  lp: 'lb',
  rp: 'rb',
  div: 'e',
  log: 'tenx',
  mul: 'matrix',
  ln: 'ex',
  sub: 'matrix',
  sto: 'rcl',
  add: 'mem',
  on: 'off',
  0: 'catalog',
  dot: 'i',
  neg: 'ans',
  enter: 'entry',
  7: 'seq',
  8: 'seq',
  9: 'seq',
  1: 'L1',
  2: 'L2',
  3: 'L3',
  4: 'L4',
  5: 'L5',
  6: 'L6',
  left: 'bol',
  right: 'eol',
};
const ALPHA: Record<string, string> = {
  xt: 'nd',
  math: 'A',
  apps: 'B',
  prgm: 'C',
  inv: 'D',
  sin: 'E',
  cos: 'F',
  tan: 'G',
  pow: 'H',
  sq: 'I',
  comma: 'J',
  lp: 'K',
  rp: 'L',
  div: 'M',
  log: 'N',
  7: 'O',
  8: 'P',
  9: 'Q',
  mul: 'R',
  ln: 'S',
  4: 'T',
  5: 'U',
  6: 'V',
  sub: 'W',
  sto: 'X',
  1: 'Y',
  2: 'Z',
  3: 'θ',
  0: ' ',
  add: 'sym',
  dot: 'sym',
  neg: 'sym',
  enter: 'solve',
  yeq: 'frac',
  window: 'fkey',
  zoom: 'fkey',
  trace: 'fkey',
  graph: 'fkey',
};
/** the Evo's keys where they differ from the CE's */
const SECOND_EVO = Object.assign({}, SECOND, {
  pow: 'xroot',
  div: 'pi',
  mul: 'e',
  sub: 'matrix',
  add: 'matrix',
  fd: 'mem',
  nd: 'angle',
  vars: 'matrix',
  clear: 'undo',
  sto: 'rcl',
});
delete SECOND_EVO.apps;
delete SECOND_EVO.inv;
const ALPHA_EVO: Record<string, string> = {
  stat: 'distr',
  math: 'A',
  nd: 'B',
  prgm: 'C',
  pow: 'D',
  sin: 'E',
  cos: 'F',
  tan: 'G',
  div: 'H',
  sq: 'I',
  comma: 'J',
  lp: 'K',
  rp: 'L',
  mul: 'M',
  log: 'N',
  7: 'O',
  8: 'P',
  9: 'Q',
  sub: 'R',
  ln: 'S',
  4: 'T',
  5: 'U',
  6: 'V',
  add: 'W',
  sto: 'X',
  1: 'Y',
  2: 'Z',
  3: 'θ',
  0: ' ',
  fd: 'sym',
  dot: 'sym',
  neg: 'sym',
  yeq: 'frac',
  window: 'fkey',
  zoom: 'fkey',
  trace: 'fkey',
  graph: 'fkey',
};
const NOT_HERE = (n: string) => `${n} isn’t on this calculator.`;
/** keys with nothing behind them here: what the screen says instead */
const GONE: Record<string, string> = {
  apps: NOT_HERE('APPS'),
  prgm: NOT_HERE('PRGM'),
  link: NOT_HERE('LINK'),
  draw: NOT_HERE('DRAW'),
  mem: NOT_HERE('MEM'),
  rcl: NOT_HERE('RCL'),
  vars: 'For a variable, press alpha and a letter. Store a number in it with sto→, as in 5→A.',
  seq: 'Sequences aren’t on this calculator.',
  i: 'Complex numbers aren’t on this calculator.',
  on: 'This calculator is always on.',
  off: 'This calculator is always on.',
  ins: 'Typing always inserts at the cursor.',
  home: 'The apps screen isn’t on this calculator.',
  fkey: 'Shortcut menus aren’t on this calculator. Use math, zoom and 2nd trace.',
  solve: 'The equation solver isn’t on this calculator.',
  sym: 'That symbol isn’t used on this calculator.',
};
/** words that are one key press, so del, ← and → treat them as one (longest first) */
const TOKS = [
  ...[...SCALARS.values()].map((fn) => fn.name + '('),
  ...[...CALCULUS.keys()].map((name) => name + '('),
  ...[...LIST_MATH.keys()].map((name) => name + '('),
  ...[...MATRIX_CALLS.keys()].map((name) => name + '('),
  ...MATRIX_NAMES,
  ...LIST_NAMES,
  'remainder(',
  'randInt(',
  'sin⁻¹(',
  'cos⁻¹(',
  'tan⁻¹(',
  'iPart(',
  'fPart(',
  'round(',
  'R►Pr(',
  'R►Pθ(',
  'P►Rx(',
  'P►Ry(',
  ' nPr ',
  ' nCr ',
  ' and ',
  ' xor ',
  'sin(',
  'cos(',
  'tan(',
  'log(',
  'abs(',
  'int(',
  'min(',
  'max(',
  'lcm(',
  'gcd(',
  'not(',
  '10^(',
  '►Frac',
  '►DMS',
  ' or ',
  'rand',
  'ln(',
  '√(',
  '∛(',
  'e^(',
  'Ans',
  '►Dec',
  '⁻¹',
  'ˣ√',
];
const tokAt = (s: string, p: number) => {
  for (const t of TOKS) if (s.startsWith(t, p)) return t.length;
  return p < s.length ? 1 : 0;
};
const tokBefore = (s: string, p: number) => {
  for (const t of TOKS) if (p >= t.length && s.slice(p - t.length, p) === t) return t.length;
  return p > 0 ? 1 : 0;
};
const ARROW: Record<string, string> = {
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
};
/** the keypad of one model */
function keysHtml(model: string) {
  return (model === 'evo' ? KEYS_EVO : KEYS_CE)
    .map((k) =>
      k === 'pad'
        ? `<div class="cx-pad"><div class="cx-ring">${['up', 'left', 'right', 'down'].map((d) => `<button type="button" class="cx-arrow ${d}" data-k="${d}" aria-label="${ARIA[d]}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${ARROW[d]}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('')}</div></div>`
        : `<button type="button" class="cx-k ${k[4] || 'dark'}" data-k="${k[0]}" aria-label="${ARIA[k[0]!] || k[0]}"${k[0] === '2nd' || k[0] === 'alpha' ? ' aria-pressed="false"' : ''}>${k[2] || k[3] ? `<span class="cx-kt"><span class="s">${k[2]}</span><span class="a">${k[3]}</span></span>` : ''}<span class="m">${k[1]}</span></button>`,
    )
    .join('');
}
const BATTERY =
  '<svg viewBox="0 0 12 22" width="9" height="16" aria-hidden="true"><rect x="1" y="3" width="10" height="18" rx="1.5" fill="none" stroke="#9be07a" stroke-width="1.5"/><rect x="4" y="1" width="4" height="2" fill="#9be07a"/><rect x="3" y="6" width="6" height="13" fill="#7ccf55"/></svg>';

/** lessons the calculator plays itself: [key, why] pairs (a key with no why carries on the step before) */
const DEMOS: Record<string, Demo> = {
  fractions: {
    label: 'Add two fractions',
    steps: [
      ['quit', 'Start on the home screen.'],
      ['clear', 'Clear the line.'],
      ['1', 'Type 1, then alpha and X,T,θ,n for a fraction bar.'],
      ['alpha'],
      ['xt'],
      ['3', 'Type 3 under the bar: the fraction stacks.'],
      ['add', 'Then + and 1/4 the same way.'],
      ['1'],
      ['alpha'],
      ['xt'],
      ['4'],
      [
        'enter',
        'enter works it out: 0.5833333333 with Decimal chosen, or 7/12 with Fraction. The steps show beside the calculator.',
      ],
    ],
    evo: [
      ['quit', 'Start on the home screen.'],
      ['clear', 'Clear the line.'],
      ['1', 'Type 1, then the fraction key for a fraction bar.'],
      ['nd'],
      ['3', 'Type 3 under the bar: the fraction stacks.'],
      ['add', 'Then + and 1/4 the same way.'],
      ['1'],
      ['nd'],
      ['4'],
      ['enter', 'enter works it out, and the steps show beside the calculator.'],
      ['fd', '◄► switches the answer between a decimal and the fraction 7/12.'],
      ['fd'],
    ],
  },
  graph: {
    label: 'Graph a line',
    steps: [
      ['yeq', 'y= opens the equation list.'],
      ['y1'],
      ['clear', 'clear empties Y1.'],
      ['2', 'Type 2X + 1. The X,T,θ,n key types X.'],
      ['xt'],
      ['add'],
      ['1'],
      ['graph', 'graph draws it.'],
      ['trace', 'trace puts a cursor on the line.'],
      ['right', 'The arrows move along it, and the bottom shows X and Y.'],
      ['right'],
      ['right'],
    ],
  },
  meet: {
    label: 'Where two lines meet',
    steps: [
      ['yeq', 'Two equations: Y1 = 2X + 1 and Y2 = −X + 4.'],
      ['y1'],
      ['clear'],
      ['2'],
      ['xt'],
      ['add'],
      ['1'],
      ['down'],
      ['clear'],
      ['neg', '(−) types a negative sign.'],
      ['xt'],
      ['add'],
      ['4'],
      ['graph', 'graph draws both lines.'],
      ['2nd', '2nd then trace opens the calculate menu.'],
      ['trace'],
      ['5', '5 picks intersect.'],
      ['enter', 'enter picks the first line, enter again the second,'],
      ['enter'],
      ['enter', 'and enter once more finds where they cross: X = 1, Y = 3.'],
    ],
  },
  table: {
    label: 'A table of values',
    steps: [
      ['yeq', 'Y1 = 2X + 1 again.'],
      ['y1'],
      ['clear'],
      ['2'],
      ['xt'],
      ['add'],
      ['1'],
      ['2nd', '2nd then graph shows its table.'],
      ['graph'],
      ['down', 'The arrows scroll the table.'],
      ['down'],
      ['down'],
    ],
  },
  stats: {
    label: 'Mean and median',
    steps: [
      ['stat', 'stat opens the statistics menu.'],
      ['1', '1 opens the list editor.'],
      ['up', 'Up to the name L1, then clear empties the list.'],
      ['clear'],
      ['down', 'Type each number and press enter: 4, 8, 15, 16, 23.'],
      ['4'],
      ['enter'],
      ['8'],
      ['enter'],
      ['1'],
      ['5'],
      ['enter'],
      ['1'],
      ['6'],
      ['enter'],
      ['2'],
      ['3'],
      ['enter'],
      ['stat', 'stat again, then right to the CALC menu.'],
      ['right'],
      ['1', '1-Var Stats: x̄ is the mean, Med the median.'],
    ],
  },
  store: {
    label: 'Store a number',
    steps: [
      ['quit', 'Start on the home screen.'],
      ['clear'],
      ['5', 'Type 5, then sto→.'],
      ['sto'],
      ['alpha', 'alpha then math types the letter A.'],
      ['math'],
      ['enter', 'enter keeps 5 in A.'],
      ['alpha', 'Now A² uses it:'],
      ['math'],
      ['sq'],
      ['enter', 'A² is 25.'],
    ],
  },
};

function page(root: CalcRoot, start?: string | null) {
  const st = load();
  const okNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  st.deg = st.deg !== false;
  st.hist = Array.isArray(st.hist)
    ? st.hist.filter((h) => h && typeof h.e === 'string' && typeof h.r === 'string').slice(0, HIST)
    : [];
  st.shown = Number.isInteger(st.shown) ? Math.min(Math.max(0, st.shown), st.hist.length) : st.hist.length;
  st.ys = Array.isArray(st.ys) ? st.ys.slice(0, NY).map((y) => String(y).slice(0, 120)) : [];
  while (st.ys.length < NY) st.ys.push('');
  st.on = Array.isArray(st.on) && st.on.length === NY ? st.on.map(Boolean) : st.ys.map(() => true);
  st.win =
    st.win && WIN.every(([k]) => okNum(st.win[k])) && st.win.xmin < st.win.xmax && st.win.ymin < st.win.ymax
      ? st.win
      : Object.assign({}, STD);
  st.tbl = st.tbl && okNum(st.tbl.start) && okNum(st.tbl.step) && st.tbl.step ? st.tbl : { start: 0, step: 1 };
  st.sci = st.sci === true;
  st.fix = Number.isInteger(st.fix) && st.fix! >= 0 && st.fix! <= 9 ? st.fix : null;
  st.am = st.amV === 2 && ['auto', 'dec', 'frac'].includes(st.am) ? st.am : 'dec'; // answers come out as decimals unless Fraction is chosen
  st.amV = 2;
  st.model = MODELS[st.model] ? st.model : 'ce';
  st.grid = ['off', 'dot', 'line'].includes(st.grid) ? st.grid : 'off';
  st.axes = st.axes !== false;
  st.labels = st.labels === true;
  const LISTS = LIST_NAMES;
  const okList = (l: unknown) => Array.isArray(l) && l.every((x) => typeof x === 'string' && x.length < 40);
  st.lists = st.lists && typeof st.lists === 'object' ? st.lists : ({} as CalcState['lists']);
  LISTS.forEach((k) => {
    st.lists[k] = okList(st.lists[k]) ? st.lists[k].slice(0, LIST_LIMIT) : [];
  });
  const matrices: Record<string, Matrix> = {};
  for (const name of MATRIX_NAMES) {
    const saved = st.matrices?.[name];
    if (isMatrix(saved)) matrices[name] = saved;
  }
  st.matrices = matrices;
  st.plot = st.plot === true;
  st.plotType = st.plotType === 'line' ? 'line' : 'scatter';
  const vars: Record<string, CalcValue> = {};
  if (st.vars && typeof st.vars === 'object')
    Object.keys(st.vars).forEach((k) => {
      const v = /^[A-Zθ]$/.test(k) && ansFrom(st.vars![k]);
      if (v) vars[k] = v;
    });
  let ans = ansFrom(st.ans),
    mod = '',
    scr = 'home',
    note = '',
    justDone = false,
    wasDone = false,
    sel = -1,
    recall = -1,
    last: RunResult | null = null;
  const ent: Ed = { s: '', p: 0 };
  let yi = 0,
    yon = false,
    ye: Ed = { s: st.ys[0]!, p: st.ys[0]!.length }; // the Y= line being edited; yon: the cursor is on its = sign
  let fl = 0,
    fe: Ed | null = null; // the window or table setup field being edited
  let menu: {
      name: string;
      tabs: MenuTab[];
      tab: number;
      at: number;
      back: string;
      parent?: { tabs: MenuTab[]; at: number };
    } | null = null,
    opt: { which: string; rows: OptRow[]; r: number; c: number } | null = null,
    err: { msg: string; from: string; at: number } | null = null,
    undo: Undo | null = null; // undo: what the last clear took away (2nd clear on the Evo)
  const ED: { c: number; r: number; top: number; e: Ed | null } = { c: 0, r: 0, top: 0, e: null }; // the stat list editor: column, row (−1 is the list's name), first row shown, the number being typed
  let matrixEdit: { name: string; index: number; entry: Ed | null } | null = null;
  let dist: { name: string; fields: Ed[]; at: number } | null = null;
  let res: { title: string; lines: [string, string][]; at: number } | null = null; // a results screen: { title, lines: [[label, value]], at }
  const G: {
    tr: boolean;
    fi: number;
    x: number;
    free: { x: number; y: number } | null;
    flow: Flow | null;
    res: { label: string; shade?: [number, number, number] } | null;
    xe: Ed | null;
  } = { tr: false, fi: -1, x: 0, free: null, flow: null, res: null, xe: null };
  const T = { top: 0, r: 0, c: 0 };
  const fine = (window.matchMedia as typeof matchMedia | undefined) && matchMedia('(pointer: fine)').matches;
  const ctx = (): CalcCtx => ({ deg: st.deg, ans, vars, list: valsOf, matrix: (name) => matrices[name] });
  const persist = () => {
    st.vars = {};
    Object.keys(vars).forEach((k) => {
      st.vars![k] = ansTo(vars[k]!);
    });
    save(st);
  };

  root.innerHTML = `<div class="cx-page${st.large ? ' cx-large' : ''}">
      <div class="cx-head"><h1>Calculator</h1><p class="muted">Choose the model you use in class, and it works the same way. Answers come out as decimals; choose Fraction to see 1/3 + 1/4 as 7/12. Press the keys or type on your keyboard.</p>${V.tools && V.tools.how ? V.tools.how('calc') : ''}</div>
      <div class="cx-col">
      <div class="cx-model"><div class="seg" role="radiogroup" aria-label="Calculator model" id="cx-model">${Object.keys(
        MODELS,
      )
        .map(
          (k) =>
            `<button type="button" role="radio" aria-checked="${k === st.model}" data-model="${k}">${MODELS[k]}</button>`,
        )
        .join('')}</div></div>
      <div class="cx-bar" role="group" aria-label="Shortcuts">
        <div class="seg cx-form-seg" role="radiogroup" aria-label="Answers as" id="cx-am">${[
          ['dec', 'Decimal'],
          ['frac', 'Fraction'],
        ]
          .map(
            ([k, l]) => `<button type="button" role="radio" aria-checked="${k === st.am}" data-am="${k}">${l}</button>`,
          )
          .join('')}</div>
        <button type="button" class="btn sm" data-x="pct" title="Type 20, then % of, then 50: 20% of 50 is 10">% of</button>
        <button type="button" class="btn sm" data-x="large" aria-pressed="${st.large ? 'true' : 'false'}">Large keys</button>
      </div>
      <div class="cx-calc${st.model === 'evo' ? ' evo' : ''}" tabindex="0" role="group" aria-label="Calculator, ${MODELS[st.model]}" aria-describedby="cx-tips-list">
        <div class="cx-screen"><div class="cx-status"><span class="cx-st"></span><span class="cx-mod"></span>${BATTERY}</div><div class="cx-lcd" role="region" aria-label="Screen"></div><canvas class="cx-plot" hidden aria-label="The graph"></canvas><div class="cx-note" role="status" hidden></div></div>
        ${st.seenHow ? '' : `<div class="cx-how" id="cx-how" role="note" aria-label="How to use the calculator"><b>New here?</b><ul><li>Press the keys, or type on a keyboard. <b>enter</b> works it out.</li><li><b>y=</b> then <b>graph</b> draws a graph. <b>2nd</b> uses the blue labels.</li><li>The exact answer and every step show next to the calculator (below it on a phone).</li></ul><div class="cx-how-btns"><button type="button" class="btn sm" id="cx-how-try">Try an example</button><button type="button" class="btn sm primary" id="cx-how-ok">Got it</button></div></div>`}
        <div class="cx-big" id="cx-big" aria-live="polite"></div>
        <div class="cx-keys">${keysHtml(st.model)}</div>
      </div>
      </div>
      <div class="cx-side">
        <section class="card cx-tograph" id="cx-tograph" hidden><div class="row between" style="gap:10px;flex-wrap:wrap"><h2 style="margin:0">Your Y= graphs</h2><a class="btn sm" id="cx-tograph-btn" href="#/graph">Open in the graphing calculator</a></div><p class="small muted" id="cx-tograph-list" style="margin:8px 0 0"></p></section>
        <section class="card"><h2>Every form</h2><div id="cx-forms"></div></section>
        <section class="card"><h2>Step by step</h2><div id="cx-steps"></div></section>
        <section class="card cx-mem"><div class="tabs cx-mem-tabs" role="tablist" aria-label="History and stored numbers"><button type="button" role="tab" class="tab on" aria-selected="true" data-mem="hist">History</button><button type="button" role="tab" class="tab" aria-selected="false" data-mem="vars">Stored numbers</button></div><div id="cx-mem-body"></div></section>
        <section class="card cx-tips"><h2>How to</h2><ul class="small" id="cx-tips-list">
        </ul>
          <h3 class="cx-demo-h">Watch it work</h3>
          <p class="small muted" style="margin:0 0 8px">The calculator presses each key for you, one at a time, and says why. Press any key to stop. The graph lessons use Y1 and Y2, and the statistics lesson uses L1.</p>
          <div class="cx-demos">${Object.keys(DEMOS)
            .map((k) => `<button type="button" class="btn sm" data-demo="${k}">${DEMOS[k]!.label}</button>`)
            .join('')}</div>
          <ol class="cx-demo-steps small" id="cx-demo-steps" hidden></ol>
        </section>
      </div>
      <p class="visually-hidden" aria-live="polite" id="cx-live"></p>
    </div>`;
  const calcEl = root.querySelector<HTMLElement>('.cx-calc')!,
    lcd = root.querySelector<HTMLElement>('.cx-lcd')!,
    cv = root.querySelector<HTMLCanvasElement>('.cx-plot')!;
  /** the How to list, for the model chosen */
  function tips() {
    const evo = st.model === 'evo';
    root.querySelector('#cx-tips-list')!.innerHTML = `
          <li><b>Graph:</b> press <b>y=</b>, enter an equation such as <b>2X+1</b> (the <b>X,T,θ,<i>n</i></b> key types X), then press <b>graph</b>.</li>
          <li><b>trace</b> moves along a graph. <b>2nd</b> then <b>trace</b> finds zeros, minimums, maximums and where graphs meet.</li>
          <li><b>2nd</b> then <b>graph</b> shows a table of values. <b>zoom</b> then <b>6</b> resets the window.</li>
          ${
            evo
              ? '<li>The fraction key, under <b>angle</b>, types a fraction bar. <b>◄►</b>, above <b>enter</b>, switches the last answer between a fraction and a decimal.</li><li><b>2nd</b> then <b>clear</b> brings back what <b>clear</b> just took away.</li>'
              : '<li><b>alpha</b> then <b>X,T,θ,<i>n</i></b> types a fraction bar. <b>math</b> then <b>1</b> shows an answer as a fraction.</li>'
          }
          <li><b>Decimal</b> or <b>Fraction</b>, above the calculator, chooses how answers come out. <b>mode</b> switches between degrees and radians.</li>
          <li>On a keyboard: type as usual, <b>Enter</b> works it out, the arrows move, and <b>Esc</b> clears. <b>% of</b> works out a percent of a number: 20 % of 50 is 10.</li>
          <li>Practicing? Work it out here, then go back: the answer box offers your answer.</li>`;
  }
  tips();
  const live = (t: string) => {
    root.querySelector('#cx-live')!.textContent = t;
  };

  // ---- text being typed: the entry line, a Y= line, a window value or an X= to trace to
  const ins = (E: Ed, t: string) => {
    if (E.fresh) {
      E.s = '';
      E.p = 0;
      E.fresh = false;
    }
    E.s = E.s.slice(0, E.p) + t + E.s.slice(E.p);
    E.p += t.length;
  };
  const back = (E: Ed) => {
    E.fresh = false;
    const n = tokBefore(E.s, E.p);
    E.s = E.s.slice(0, E.p - n) + E.s.slice(E.p);
    E.p -= n;
  };
  const delAt = (E: Ed) => {
    E.fresh = false;
    if (E.p >= E.s.length) return back(E);
    const n = tokAt(E.s, E.p);
    E.s = E.s.slice(0, E.p) + E.s.slice(E.p + n);
  };
  const move = (E: Ed, d: number) => {
    E.fresh = false;
    E.p = d < 0 ? E.p - tokBefore(E.s, E.p) : E.p + tokAt(E.s, E.p);
  };
  /** typed text with each whole fraction (2/3, 15/4) stacked, as the classroom calculator shows it */
  const stack = (t: string) =>
    esc(t).replace(/(^|[^\d.])(\d+)\/(\d+)(?![\d.])/g, (_m, pre, a, b) => pre + fracHtml(a, b));
  function edHtml(E: Ed) {
    const n = tokAt(E.s, E.p),
      under = E.s.slice(E.p, E.p + n),
      kind = mod === '2nd' ? ' second' : mod ? ' alpha' : '';
    return `${stack(E.s.slice(0, E.p))}<span class="cx-cur${kind}${E.fresh ? ' fresh' : ''}">${under ? esc(under) : '&nbsp;'}</span>${stack(E.s.slice(E.p + n))}`;
  }

  // ---- numbers as the screen shows them
  function fmtNum(x: number, sig?: number): string {
    sig = sig || 10;
    if (!Number.isFinite(x)) return 'ERROR';
    if (Object.is(x, -0)) x = 0;
    let s: string;
    const a = Math.abs(x);
    if (st.sci) s = x.toExponential(st.fix === null ? sig - 1 : st.fix);
    else if (st.fix !== null && a < 1e10) s = x.toFixed(st.fix);
    else s = a !== 0 && (a >= 1e10 || a < 1e-3) ? x.toExponential(sig - 1) : String(Number(x.toPrecision(sig)));
    if (s.includes('e')) {
      let [m, e] = s.split('e');
      if (st.fix === null) m = m!.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
      s = m + 'ᴇ' + Number(e);
    }
    return s.replace(/-/g, '−');
  }
  /** an answer for the right side of the screen: a fraction while fractions are exact, else a decimal */
  /** degrees as D°M′S″: 30.2556 is 30°15′20″ */
  function dmsText(x: number) {
    const sign = x < 0 ? '−' : '',
      a = Math.abs(x),
      d = Math.floor(a + 1e-12),
      mm = (a - d) * 60,
      m = Math.floor(mm + 1e-9),
      sec = Number(((mm - m) * 60).toPrecision(8));
    return `${sign}${d}°${m}′${Math.abs(sec) < 1e-9 ? 0 : sec}″`;
  }
  function screenVal(v: CalcValue, typedDec?: boolean, how?: string | null): string {
    how = how || st.am;
    if (how === 'dms') return dmsText(num(v));
    if (!v.q) return fmtNum(v.v);
    const floatMode = !st.sci && st.fix === null;
    if (v.d === 1n)
      return floatMode && digits(v.n) <= 10 ? (v.n < 0n ? '−' : '') + babs(v.n).toString() : fmtNum(toNum(v.n, 1n));
    const k = places(v.d),
      asFrac = how === 'frac' || (how === 'auto' && !(typedDec && k >= 0 && k <= 12));
    if (floatMode && asFrac && digits(v.n) + digits(v.d) <= 16) return `${v.n < 0n ? '−' : ''}${babs(v.n)}/${v.d}`;
    return fmtNum(toNum(v.n, v.d));
  }
  const valHtml = (r: string) => {
    const m = /^(−?)(\d+)\/(\d+)$/.exec(r);
    return m ? m[1] + fracHtml(m[2]!, m[3]!) : esc(r);
  };
  const echoCache = new Map<string, string>();
  function echoOf(e: string): string {
    if (echoCache.has(e)) return echoCache.get(e)!;
    let html = esc(e);
    try {
      const m = /^(.*?)(→\s*[A-Zθ])?(►Frac|►Dec|►DMS)?$/.exec(e.trim())!,
        tree = parse(m[1]!, { vars: true });
      if (tree) html = out(tree, true, { deg: false }).s + esc((m[2] || '').replace(/\s/g, '') + (m[3] || ''));
    } catch {
      html = esc(e);
    }
    echoCache.set(e, html);
    return html;
  }

  // ---- the home screen: work out the entry line
  function run(text: string): RunResult {
    let src = text.trim(),
      how: string | null = null,
      to: string | null = null,
      m: RegExpExecArray | null;
    if ((m = /(►Frac|►Dec|►DMS)$/.exec(src))) {
      how = m[1] === '►Frac' ? 'frac' : m[1] === '►DMS' ? 'dms' : 'dec';
      src = src.slice(0, m.index).trim();
    }
    if ((m = /→\s*([A-Zθ])$/.exec(src))) {
      to = m[1]!;
      src = src.slice(0, m.index).trim();
    }
    if (/→/.test(src) || (!to && /→/.test(text)))
      return { error: 'Store a number in one letter, as in 5→A (alpha gives the letters).' };
    if (/►(Frac|Dec|DMS)/.test(src)) return { error: '►Frac, ►Dec and ►DMS go at the end of a calculation.' };
    const r = calc(src, ctx());
    if (r.error) return r;
    if (!r.answer) return { error: 'Something is missing before “→”.' };
    const form = how || st.am;
    if (form === 'dec') r.answer = answer(r.value!, 'always');
    else if (form === 'frac') r.answer = answer(r.value!, false);
    return Object.assign(r, { how, to, src, typedDec: /\d\.\d|(^|[^\d])\.\d|ᴇ/.test(src) });
  }
  function enterHome() {
    let text = ent.s;
    if (!text.trim()) {
      if (!st.hist.length) return;
      text = st.hist[0]!.e;
    } // enter on an empty line does the last one again
    if (enterList(text.trim()) || enterMatrix(text.trim())) return;
    const r = run(text);
    if (r.error) return fail2(r.error, 'home');
    const v = r.value!;
    if (r.to) vars[r.to] = v;
    ans = v;
    st.ans = ansTo(v);
    const shown = screenVal(v, r.typedDec, r.how);
    st.hist.unshift({ e: text.trim(), r: shown });
    st.hist = st.hist.slice(0, HIST);
    fresh = { text: forAnswerBox(v, shown), at: Date.now() };
    st.shown = Math.min(st.hist.length, st.shown + 1);
    ent.s = '';
    ent.p = 0;
    justDone = true;
    recall = -1;
    sel = -1;
    last = r;
    panels();
    persist();
    live(`${r.plain} = ${shown}`);
    H.tutorCtx({ notes: `The student is using the calculator. They worked out ${r.plain} ${r.answer!.text}.` });
  }
  function enterList(entry: string) {
    const [, source, destination] = /^(.*?)(?:→\s*(L[1-6]))?$/i.exec(entry)!;
    const expression = source!.trim();
    if (/→|►(?:Frac|Dec|DMS)/.test(expression)) return false;
    const literal = /^\{(.*)\}$/.exec(expression);
    if (
      !destination &&
      !literal &&
      !/^(?:L[1-6]$|(?:dim|binom(?:pdf|cdf)|poisson(?:pdf|cdf)|geomet(?:pdf|cdf))\s*\()/i.test(expression)
    )
      return false;
    try {
      const tree = parse(literal ? `list(${literal[1]})` : expression, { vars: true });
      if (!tree) fail('Enter a value before storing it in a list.');
      let values: CalcValue[];
      if (tree.k === 'const' && isListName(tree.name)) values = valsOf(tree.name);
      else if (tree.k === 'call' && tree.name === 'list') values = tree.args.map((arg) => evaluate(arg, ctx()));
      else if (tree.k === 'call' && tree.name === 'dim' && isMatrixExpression(tree.args[0]!)) {
        const matrix = evaluateMatrix(tree.args[0]!, ctx());
        values = [F(matrix.length), F(matrix[0]!.length)];
      } else if (tree.k === 'call' && /^(binom|poisson|geomet)(pdf|cdf)$/.test(tree.name)) {
        const fn = SCALARS.get(tree.name)!;
        const item = tree.args.at(-1);
        if (/^binom/.test(tree.name) && tree.args.length === 2) {
          const n = num(evaluate(tree.args[0]!, ctx()));
          const p = num(evaluate(item!, ctx()));
          if (!Number.isInteger(n) || n < 0 || n >= LIST_LIMIT)
            fail('Use 0 through 998 trials for a full binomial list.');
          values = Array.from({ length: n + 1 }, (_, k) => F(fn.run(n, p, k)));
        } else if (item?.k === 'const' && isListName(item.name)) {
          const fixed = tree.args.slice(0, -1).map((arg) => num(evaluate(arg, ctx())));
          values = valsOf(item.name).map((k) => F(fn.run(...fixed, num(k))));
        } else return false;
      } else if (destination) {
        fail('Enter a list to store it in L1 through L6.');
      } else return false;
      const to = destination?.toUpperCase();
      if (to && isListName(to)) {
        st.lists[to] = values.map(encodeListValue);
        persist();
      }
      ent.s = '';
      ent.p = 0;
      res = {
        title: to ? `Stored in ${to}` : 'List',
        lines: values.map((v, index) => [String(index + 1), screenVal(v)]),
        at: 0,
      };
      scr = 'res';
      live(`${res.title}, ${values.length} values.`);
      return true;
    } catch (e) {
      if (e instanceof CalcError || e instanceof MatrixError) fail2(e.message, 'home');
      else if (e instanceof RangeError) fail2('That number is too large for this calculator.', 'home');
      else throw e;
      return true;
    }
  }
  function enterMatrix(entry: string) {
    const [, source, target] = /^(.*?)(?:→\s*(\[[A-J]\]))?$/.exec(entry)!;
    const expression = source!.trim();
    if (/→|►(?:Frac|Dec|DMS)/.test(expression)) return false;
    if (!target && !/\[[A-J]\]|\b(?:identity|randM|Fill|Matr[►▶]list|List[►▶]matr)\s*\(/i.test(expression))
      return false;
    try {
      const tree = parse(expression, { vars: true });
      if (!tree) fail('Enter a matrix before storing it.');
      if (tree.k === 'call' && tree.name === 'Matr►list' && !target) return storeMatrixColumns(tree);
      let result: Matrix;
      let to = target;
      if (tree.k === 'call' && tree.name === 'Fill') {
        const [value, name] = tree.args;
        if (name?.k !== 'const' || !MATRIX_NAMES.includes(name.name) || to)
          fail('Use Fill(value, [A]) with one stored matrix name.');
        to = name.name;
        const matrix = namedMatrix(to, ctx());
        const cell = num(evaluate(value!, ctx()));
        result = makeMatrix(matrix.length, matrix[0]!.length, () => cell);
      } else if (tree.k === 'call' && tree.name === 'List►matr' && !target) {
        const name = tree.args.at(-1);
        if (name?.k !== 'const' || !MATRIX_NAMES.includes(name.name)) fail('The last argument must be a matrix name.');
        to = name.name;
        const columns = tree.args.slice(0, -1).map((arg) => valsOf(listNameOf(arg)));
        result = makeMatrix(Math.max(...columns.map((list) => list.length)), columns.length, (r, c) => {
          const value = columns[c]?.[r];
          return value ? num(value) : 0;
        });
      } else if (isMatrixExpression(tree)) result = evaluateMatrix(tree, ctx());
      else if (target) fail('Enter a matrix to store it in a matrix variable.');
      else return false;
      if (!isMatrix(result)) fail('The matrix result is out of range.');
      if (to) {
        matrices[to] = result;
        persist();
      }
      ent.s = '';
      ent.p = 0;
      res = {
        title: `${to || 'Matrix'} ${result.length} × ${result[0]!.length}`,
        lines: result.map((row, index) => [String(index + 1), `[${row.map((v) => fmtNum(v)).join(', ')}]`]),
        at: 0,
      };
      scr = 'res';
      live(res.title);
      return true;
    } catch (e) {
      if (e instanceof CalcError || e instanceof MatrixError) fail2(e.message, 'home');
      else if (e instanceof RangeError) fail2('The matrix result is out of range.', 'home');
      else throw e;
      return true;
    }
  }
  function listNameOf(nd: CNode): ListName {
    if (nd.k !== 'const' || !isListName(nd.name)) fail('Choose a list name from L1 to L6.');
    return nd.name;
  }
  function storeMatrixColumns(call: CallNode): true {
    const matrix = evaluateMatrix(call.args[0]!, ctx());
    const targets = call.args.slice(1);
    const selectColumn = targets.length === 2 && !(targets[0]?.k === 'const' && isListName(targets[0].name));
    const columns = selectColumn
      ? [num(evaluate(targets.shift()!, ctx())) - 1]
      : targets.slice(0, matrix[0]!.length).map((_, i) => i);
    const assignments = columns.map((col, i) => {
      if (!Number.isInteger(col) || col < 0 || col >= matrix[0]!.length) fail('Choose a column within the matrix.');
      return [listNameOf(targets[i]!), matrix.map((row) => encodeListValue(F(row[col]!)))] as const;
    });
    for (const [name, values] of assignments) st.lists[name] = values;
    persist();
    ent.s = '';
    ent.p = 0;
    res = {
      title: 'Matrix columns copied',
      at: 0,
      lines: assignments.map(([name, values]) => [name, `${values.length} values`]),
    };
    scr = 'res';
    live(res.title);
    return true;
  }
  function fail2(msg: string, from: string) {
    err = { msg, from, at: 0 };
    scr = 'error';
    live('Error. ' + msg);
  }

  // ---- the panels beside the calculator: the last answer in every form, and its steps
  /** the answer and each of its forms as plain text, for Copy */
  function copyTexts(a: CalcAnswer) {
    const out: { answer: string; [form: string]: string } = { answer: a.text.replace(/^[=≈]\s*/, '') },
      v = a.value;
    if (a.exactText) {
      out.Exact = a.exactText;
      out.Decimal = out.answer;
      out.answer = a.exactText;
    }
    if (v && v.q && v.d !== 1n) {
      const neg = v.n < 0n ? '−' : '',
        an = babs(v.n);
      out.Fraction = ft(v);
      if (an > v.d) out['Mixed number'] = `${neg}${an / v.d} ${an % v.d}/${v.d}`;
      out.Decimal = decText(v.n, v.d);
      out.Percent = decText(v.n * 100n, v.d) + '%';
    }
    return out;
  }
  /** a phone shows the last answer large, between the screen and the keys */
  function big() {
    const b = root.querySelector<HTMLElement>('#cx-big')!;
    if (!last || !last.answer) {
      b.innerHTML = '';
      b.hidden = true;
      return;
    }
    b.hidden = false;
    b.innerHTML = `<span class="cx-big-e">${last.echo}</span><span class="cx-big-v">${last.answer.html}</span><button type="button" class="cx-copy" data-copy="${esc(copyTexts(last.answer).answer)}" aria-label="Copy the answer">Copy</button>`;
  }
  function panels() {
    big();
    if (root.querySelector('#cx-mem-body')) memPanel();
    const fb = root.querySelector('#cx-forms')!,
      sb = root.querySelector('#cx-steps')!;
    if (!last || !last.answer) {
      fb.innerHTML =
        '<p class="muted small" style="margin:0">Work something out, such as <b>2/3 ÷ 4/9</b>, and its answer appears here as a fraction, a mixed number, a decimal and a percent.</p>';
      sb.innerHTML =
        '<p class="muted small" style="margin:0">Enter a calculation with more than one step, such as <b>2 + 3 × (4 − 1)²</b>, to see it worked in the order of operations: parentheses, then exponents, then × and ÷, then + and −.</p>';
      return;
    }
    const a = last.answer,
      n = a.int && (a.value as Exact).n,
      copies = copyTexts(a);
    fb.innerHTML = `<div class="cx-echo">${last.echo}${last.to ? esc('→' + last.to) : ''}</div><div class="cx-ans">${a.html}<button type="button" class="cx-copy" data-copy="${esc(copies.answer)}" aria-label="Copy the answer">Copy</button></div>
        ${a.forms.length ? `<div class="cx-forms">${a.forms.map(([l, h]) => `<div class="cx-form"><span class="tiny muted">${l}</span><span class="cx-fv">${h}</span>${copies[l] ? `<button type="button" class="cx-copy" data-copy="${esc(copies[l])}" aria-label="Copy the ${l.toLowerCase()}">Copy</button>` : ''}</div>`).join('')}</div>` : ''}
        ${n && n > 1n && n <= 1000000000000n ? `<a class="btn sm ghost cx-more" href="#/numbers/${n}">Factor ${group(n)}</a>` : ''}`;
    const ls = last.steps || [];
    sb.innerHTML =
      ls.length > 1
        ? `<ol class="cx-steps">${ls.map((l, i) => `<li>${i ? `<span class="cx-eq">${l.approx ? '≈' : '='}</span> ` : ''}<span class="cx-line">${l.html}</span>${l.notes && l.notes.length ? `<div class="small muted">${l.notes.map(esc).join(' ')}</div>` : ''}</li>`).join('')}</ol>`
        : '<p class="muted small" style="margin:0">This one is a single step. Enter a calculation with more than one step, such as <b>2 + 3 × (4 − 1)²</b>, to see it worked in the order of operations.</p>';
  }

  // ---- the functions in Y=
  /** the Y= lines that are on: [{ i, f }], or { bad: i, msg } for the first that can't be read */
  function funcs(): GraphFn[] | { bad: number; msg: string } {
    const list: GraphFn[] = [];
    for (let i = 0; i < NY; i++) {
      if (!st.on[i] || !st.ys[i]!.trim()) continue;
      try {
        const tree = parse(st.ys[i]!, { vars: true });
        if (tree) list.push({ i, f: compile(tree, ctx()) });
      } catch (e) {
        if (e instanceof CalcError) return { bad: i, msg: e.message };
        throw e;
      }
    }
    return list;
  }
  const lineOk = (s: string) => {
    if (!s.trim()) return true;
    try {
      parse(s, { vars: true });
      return true;
    } catch {
      return false;
    }
  };
  const fnOf = (i: number) => {
    const l = funcs();
    return Array.isArray(l) ? (l.find((o) => o.i === i) || ({} as Partial<GraphFn>)).f : null;
  };
  const dx = () => (st.win.xmax - st.win.xmin) / STEPS,
    dy = () => (st.win.ymax - st.win.ymin) / 164;

  // ---- moving between screens
  function leaveFields() {
    if (!fe || (scr !== 'window' && scr !== 'tblset')) return true;
    const key = (scr === 'window' ? WIN : TBL)[fl]![0],
      obj: Record<string, number> = scr === 'window' ? st.win : st.tbl;
    if (!fe.s.trim()) {
      fe = null;
      return true;
    }
    const r = calc(fe.s, ctx());
    if (r.error) {
      fail2(r.error, scr);
      return false;
    }
    const v = num(r.value!);
    if (scr === 'tblset' && key === 'step' && v === 0) {
      fail2('ΔTbl can’t be 0.', 'tblset');
      return false;
    }
    obj[key] = v;
    fe = null;
    persist();
    return true;
  }
  function field(i: number) {
    fl = i;
    const [key] = (scr === 'window' ? WIN : TBL)[i]!,
      v = ((scr === 'window' ? st.win : st.tbl) as Record<string, number>)[key];
    fe = { s: fmtNum(v!).replace(/−/g, '-'), p: 0, fresh: true };
    fe.p = fe.s.length;
  }
  function leave() {
    if (scr === 'yeq') {
      st.ys[yi] = ye.s;
      persist();
    }
    if (!leaveFields()) return false;
    if (scr === 'matrix' && !commitMatrixCell()) return false;
    G.xe = null;
    return true;
  }
  function goHome() {
    if (scr === 'stat' && !commitCell()) return;
    if (!leave()) return;
    scr = 'home';
    sel = -1;
    G.tr = false;
    G.flow = null;
    G.res = null;
    G.free = null;
  }
  function openMatrixEditor(name: string) {
    matrices[name] ??= [[0]];
    matrixEdit = { name, index: -2, entry: null };
    scr = 'matrix';
    persist();
  }
  function commitMatrixCell() {
    const edit = matrixEdit!;
    const expression = edit.entry?.s.trim();
    if (!expression) {
      edit.entry = null;
      return true;
    }
    const result = calc(expression, ctx());
    if (!result.value) {
      fail2(result.error || 'Enter a number for this field.', 'matrix');
      return false;
    }
    const value = num(result.value);
    const matrix = matrices[edit.name]!;
    const width = matrix[0]!.length;
    try {
      if (edit.index < 0) {
        const height = edit.index === -2 ? matrixSize(value) : matrix.length;
        const cols = edit.index === -1 ? matrixSize(value) : width;
        matrices[edit.name] = makeMatrix(height, cols, (r, c) => matrix[r]?.[c] ?? 0);
      } else {
        if (!Number.isFinite(value)) fail('That number is too large for this calculator.');
        matrix[Math.floor(edit.index / width)]![edit.index % width] = value;
      }
    } catch (e) {
      if (!(e instanceof CalcError || e instanceof MatrixError)) throw e;
      fail2(e.message, 'matrix');
      return false;
    }
    edit.entry = null;
    persist();
    return true;
  }
  function openYeq() {
    if (!leave()) return;
    scr = 'yeq';
    ye = { s: st.ys[yi]!, p: st.ys[yi]!.length };
    yon = false;
  }
  function openFields(which: string) {
    if (!leave()) return;
    scr = which;
    field(0);
  }
  function openOpt(which: string) {
    if (!leave()) return;
    const rows: OptRow[] =
      which === 'statplot'
        ? [
            {
              key: 'plot',
              label: 'Plot1:',
              opts: [
                ['On', true],
                ['Off', false],
              ],
            },
            {
              key: 'plotType',
              label: 'Type:',
              opts: [
                ['Scatter', 'scatter'],
                ['xyLine', 'line'],
              ],
            },
          ]
        : which === 'mode'
          ? [
              {
                key: 'sci',
                opts: [
                  ['NORMAL', false],
                  ['SCI', true],
                ],
              },
              {
                key: 'fix',
                opts: ([['FLOAT', null]] as OptChoice[]).concat(
                  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k): OptChoice => [String(k), k]),
                ),
              },
              {
                key: 'deg',
                opts: [
                  ['RADIAN', false],
                  ['DEGREE', true],
                ],
              },
              {
                key: 'am',
                label: 'ANSWERS:',
                opts: [
                  ['AUTO', 'auto'],
                  ['DEC', 'dec'],
                  ['FRAC', 'frac'],
                ],
              },
            ]
          : [
              {
                key: 'grid',
                opts: [
                  ['GridOff', 'off'],
                  ['GridDot', 'dot'],
                  ['GridLine', 'line'],
                ],
              },
              {
                key: 'axes',
                opts: [
                  ['AxesOn', true],
                  ['AxesOff', false],
                ],
              },
              {
                key: 'labels',
                opts: [
                  ['LabelOff', false],
                  ['LabelOn', true],
                ],
              },
            ];
    opt = {
      which,
      rows,
      r: 0,
      c: Math.max(
        0,
        rows[0]!.opts.findIndex((o) => o[1] === st[rows[0]!.key]),
      ),
    };
    scr = 'opt';
  }
  function pick(r: number, c: number) {
    const row = opt!.rows[r],
      o = row && row.opts[c];
    if (!o) return;
    opt!.r = r;
    opt!.c = c;
    st[row!.key] = o[1];
    persist();
    echoCache.clear();
    if (row!.key === 'deg') live(o[1] ? 'Degrees' : 'Radians');
  }
  const insertBack = (t: string) => () => {
    scr = menu!.back;
    text(t);
  };

  // ---- statistics: lists L1 to L6, worked exactly where the numbers allow
  function encodeListValue(v: CalcValue) {
    const exact = v.q ? `${v.n}${v.d === 1n ? '' : `/${v.d}`}` : '';
    return exact && exact.length < 40 ? exact : num(v).toString().replace(/e\+?/, 'ᴇ');
  }
  function listValue(t: string) {
    if (/^-?\d+(?:\.\d+)?ᴇ-?\d+$/.test(t)) {
      const v = Number(t.replace('ᴇ', 'e'));
      if (Number.isFinite(v)) return F(v);
    }
    return calc(t, { deg: st.deg, ans, vars }).value;
  }
  const valsOf = (k: ListName) => st.lists[k].map(listValue).filter((value): value is CalcValue => value !== undefined);
  const shownV = (v: CalcValue) => (v.q ? screenVal(v, true) : fmtNum(v.v));
  const sumOf = (a: CalcValue[]) => a.reduce((x, y) => add(x, y), Q(0n));
  const sqrtV = (v: CalcValue) => (num(v) < 0 ? F(NaN) : snap(pow(v, Q(1n, 2n))));
  const sorted = (a: CalcValue[]) => a.slice().sort((x, y) => num(x) - num(y));
  const medOf = (a: CalcValue[]) => {
    const n = a.length,
      h = n >> 1;
    return n % 2 ? a[h]! : div(add(a[h - 1]!, a[h]!), Q(2n));
  };
  function openEditor() {
    scr = 'stat';
    ED.e = null;
    ED.r = Math.min(ED.r, st.lists[LISTS[ED.c]!].length);
  }
  function listOf(min: number): ListName | null {
    // the list under the cursor if it has data, else L1
    const k = st.lists[LISTS[ED.c]!].length >= min ? LISTS[ED.c]! : 'L1';
    if (st.lists[k].length < min) {
      note =
        min > 1
          ? `Enter at least ${min} numbers in ${k} first: press stat, then 1.`
          : 'Enter some numbers first: press stat, then 1.';
      return null;
    }
    return k;
  }
  function oneVar() {
    const k = listOf(1);
    if (!k) return;
    const xs = valsOf(k),
      n = xs.length,
      s = sorted(xs),
      sx = sumOf(xs),
      mean = div(sx, Q(BigInt(n))),
      ss = sumOf(xs.map((x) => mul(sub(x, mean), sub(x, mean))));
    const lo = s.slice(0, n >> 1),
      hi = s.slice((n + 1) >> 1);
    res = {
      title: `1-Var Stats ${k}`,
      at: 0,
      lines: [
        ['x̄', shownV(mean)],
        ['Σx', shownV(sx)],
        ['Σx²', shownV(sumOf(xs.map((x) => mul(x, x))))],
        ['Sx', n > 1 ? shownV(sqrtV(div(ss, Q(BigInt(n - 1))))) : '—'],
        ['σx', shownV(sqrtV(div(ss, Q(BigInt(n)))))],
        ['n', String(n)],
        ['minX', shownV(s[0]!)],
        ['Q1', lo.length ? shownV(medOf(lo)) : '—'],
        ['Med', shownV(medOf(s))],
        ['Q3', hi.length ? shownV(medOf(hi)) : '—'],
        ['maxX', shownV(s[n - 1]!)],
      ],
    };
    scr = 'res';
  }
  function pairs() {
    if (!listOf(2)) return null;
    const xs = valsOf('L1'),
      ys = valsOf('L2');
    if (xs.length < 2 || xs.length !== ys.length) {
      note = `L1 and L2 need the same number of values (now ${xs.length} and ${ys.length}).`;
      return null;
    }
    return { xs, ys, n: xs.length };
  }
  function twoVar() {
    const P = pairs();
    if (!P) return;
    const { xs, ys, n } = P,
      N = Q(BigInt(n)),
      part = (a: CalcValue[], name: string): [string, string][] => {
        const sm = sumOf(a),
          mean = div(sm, N),
          ss = sumOf(a.map((v) => mul(sub(v, mean), sub(v, mean))));
        return [
          [name + '̄', shownV(mean)],
          ['Σ' + name, shownV(sm)],
          ['Σ' + name + '²', shownV(sumOf(a.map((v) => mul(v, v))))],
          ['S' + name, shownV(sqrtV(div(ss, Q(BigInt(n - 1)))))],
          ['σ' + name, shownV(sqrtV(div(ss, N)))],
        ];
      };
    const sx = sorted(xs),
      sy = sorted(ys);
    res = {
      title: '2-Var Stats L1, L2',
      at: 0,
      lines: part(xs, 'x').concat([['n', String(n)]], part(ys, 'y'), [
        ['Σxy', shownV(sumOf(xs.map((x, i) => mul(x, ys[i]!))))],
        ['minX', shownV(sx[0]!)],
        ['maxX', shownV(sx[n - 1]!)],
        ['minY', shownV(sy[0]!)],
        ['maxY', shownV(sy[n - 1]!)],
      ]),
    };
    scr = 'res';
  }
  /** a number as Y= text: exact fractions in parentheses, so (3/4)X reads right */
  const yText = (v: CalcValue) =>
    v.q
      ? v.d === 1n
        ? (v.n < 0n ? '−' : '') + babs(v.n)
        : `(${v.n < 0n ? '−' : ''}${babs(v.n)}/${v.d})`
      : fmtNum(v.v);
  function regress(kind: string) {
    const P = pairs();
    if (!P) return;
    const { xs, ys, n } = P,
      N = Q(BigInt(n)),
      S = (a: CalcValue[]) => sumOf(a);
    let lines: [string, string][], eq: string;
    if (kind === 'lin' || kind === 'exp') {
      const Y = (
        kind === 'exp'
          ? ys.map((y) => {
              if (num(y) <= 0) return null;
              return F(Math.log(num(y)));
            })
          : ys
      ) as CalcValue[];
      if (Y.some((y) => !y)) {
        note = 'ExpReg needs every value in L2 to be more than 0.';
        return;
      }
      const sx = S(xs),
        sy = S(Y),
        sxy = S(xs.map((x, i) => mul(x, Y[i]!))),
        sxx = S(xs.map((x) => mul(x, x))),
        syy = S(Y.map((y) => mul(y, y)));
      const top = sub(mul(N, sxy), mul(sx, sy)),
        dx2 = sub(mul(N, sxx), mul(sx, sx)),
        dy2 = sub(mul(N, syy), mul(sy, sy));
      if (num(dx2) === 0) {
        note = 'Every value in L1 is the same, so no line fits.';
        return;
      }
      const a = snap(div(top, dx2)),
        b = snap(div(sub(sy, mul(a, sx)), N));
      const r2 = num(dy2) === 0 ? Q(1n) : snap(div(mul(top, top), mul(dx2, dy2))),
        r = F(Math.sign(num(top)) * Math.sqrt(num(r2)));
      if (kind === 'lin') {
        lines = [
          ['y=ax+b', ''],
          ['a', shownV(a)],
          ['b', shownV(b)],
          ['r²', shownV(r2)],
          ['r', fmtNum(num(r))],
        ];
        eq = `${yText(a)}X${num(b) < 0 ? '' : '+'}${yText(b)}`;
      } else {
        const A = F(Math.exp(num(b))),
          B = F(Math.exp(num(a)));
        lines = [
          ['y=a*b^x', ''],
          ['a', fmtNum(A.v)],
          ['b', fmtNum(B.v)],
          ['r²', fmtNum(num(r2))],
          ['r', fmtNum(num(r))],
        ];
        eq = `${fmtNum(A.v)}*${fmtNum(B.v)}^X`.replace(/\*/g, '×');
      }
    } else {
      if (n < 3) {
        note = 'QuadReg needs at least 3 points.';
        return;
      }
      // the normal equations for y = ax² + bx + c, solved exactly by Cramer's rule
      const p = (k: number) => S(xs.map((x) => pow(x, Q(BigInt(k))))),
        q = (k: number) => S(xs.map((x, i) => mul(pow(x, Q(BigInt(k))), ys[i]!)));
      const M: Mat3 = [
          [p(4), p(3), p(2)],
          [p(3), p(2), p(1)],
          [p(2), p(1), N],
        ],
        R: Row3 = [q(2), q(1), q(0)];
      const det = (m: Mat3) =>
        sub(
          add(
            add(
              mul(m[0][0], sub(mul(m[1][1], m[2][2]), mul(m[1][2], m[2][1]))),
              mul(m[0][2], sub(mul(m[1][0], m[2][1]), mul(m[1][1], m[2][0]))),
            ),
            Q(0n),
          ),
          mul(m[0][1], sub(mul(m[1][0], m[2][2]), mul(m[1][2], m[2][0]))),
        );
      const D = det(M);
      if (num(D) === 0) {
        note = 'These points don’t fix one parabola. Try values of L1 that differ.';
        return;
      }
      const [a, b, c] = [0, 1, 2].map((j) =>
        snap(div(det(M.map((row, i) => row.map((v, k) => (k === j ? R[i]! : v))) as Mat3), D)),
      ) as Row3;
      const mean = div(S(ys), N),
        tot = S(ys.map((y) => mul(sub(y, mean), sub(y, mean)))),
        fit = (x: CalcValue) => add(add(mul(a, mul(x, x)), mul(b, x)), c);
      const rs = S(
          ys.map((y, i) => {
            const e = sub(y, fit(xs[i]!));
            return mul(e, e);
          }),
        ),
        R2 = num(tot) === 0 ? Q(1n) : snap(sub(Q(1n), div(rs, tot)));
      lines = [
        ['y=ax²+bx+c', ''],
        ['a', shownV(a)],
        ['b', shownV(b)],
        ['c', shownV(c)],
        ['R²', shownV(R2)],
      ];
      eq = `${yText(a)}X²${num(b) < 0 ? '' : '+'}${yText(b)}X${num(c) < 0 ? '' : '+'}${yText(c)}`;
    }
    // the equation goes into the first empty Y= line (or Y6), with the points plotted, ready for graph
    let slot = st.ys.findIndex((y) => !y.trim());
    if (slot < 0) slot = NY - 1;
    st.ys[slot] = eq;
    st.on[slot] = true;
    st.plot = true;
    persist();
    lines.push(['', `Saved as Y${slot + 1}. Press graph.`]);
    res = {
      title: kind === 'lin' ? 'LinReg(ax+b) L1, L2' : kind === 'quad' ? 'QuadReg L1, L2' : 'ExpReg L1, L2',
      at: 0,
      lines,
    };
    scr = 'res';
  }
  function sortL1(dir: number) {
    const xs = st.lists.L1,
      idx = xs
        .map((_t, i) => i)
        .sort((i, j) => dir * (num(listValue(xs[i]!) || Q(0n)) - num(listValue(xs[j]!) || Q(0n))));
    const carry = st.lists.L2.length === xs.length;
    st.lists.L1 = idx.map((i) => xs[i]!);
    if (carry) st.lists.L2 = idx.map((i) => st.lists.L2[i]!);
    persist();
    note = `L1 sorted ${dir > 0 ? 'from least to greatest' : 'from greatest to least'}${carry ? ', with L2 moved along' : ''}.`;
  }
  function clearLists() {
    LISTS.forEach((k) => {
      st.lists[k] = [];
    });
    ED.r = 0;
    persist();
    note = 'L1 to L6 are cleared.';
  }
  function zoomStat() {
    const xs = valsOf('L1').map(num),
      ys = valsOf('L2').map(num);
    if (!xs.length || xs.length !== ys.length) {
      note = 'Enter matching values in L1 and L2 first: press stat, then 1.';
      return;
    }
    const fit = (a: number[], lo?: number, hi?: number): [number, number] => {
      lo = Math.min(...a);
      hi = Math.max(...a);
      const pad = (hi - lo || 2) * 0.1;
      return [lo - pad, hi + pad];
    };
    const [x0, x1] = fit(xs),
      [y0, y1] = fit(ys),
      step = (r: number) => {
        const raw = r / 10,
          e = Math.pow(10, Math.floor(Math.log10(raw)));
        return [1, 2, 5, 10].map((m) => m * e).find((v) => v >= raw)!;
      };
    zoomTo({ xmin: x0, xmax: x1, xscl: step(x1 - x0), ymin: y0, ymax: y1, yscl: step(y1 - y0) });
  }
  /** the number typed into the list editor goes into the cell, or the cell is left as it was */
  function commitCell() {
    if (!ED.e) return true;
    const k = LISTS[ED.c]!,
      t = ED.e.s.trim();
    if (!t) {
      ED.e = null;
      return true;
    }
    const r = calc(t, ctx());
    if (!r.value) {
      fail2(r.error || 'Enter a number for this item.', 'stat');
      return false;
    }
    if (ED.r === LIST_LIMIT) {
      fail2(`A list can hold up to ${LIST_LIMIT} values.`, 'stat');
      return false;
    }
    st.lists[k][ED.r] = encodeListValue(r.value);
    ED.e = null;
    persist();
    return true;
  }
  function zoomTo(w: Win) {
    st.win = w;
    persist();
    G.tr = false;
    G.flow = null;
    G.res = null;
    G.free = null;
    return openGraph(false);
  }
  function zoomBy(f: number) {
    const w = st.win,
      cx = G.tr ? G.x : (w.xmin + w.xmax) / 2,
      cy = (w.ymin + w.ymax) / 2,
      hx = ((w.xmax - w.xmin) / 2) * f,
      hy = ((w.ymax - w.ymin) / 2) * f;
    zoomTo(Object.assign({}, w, { xmin: cx - hx, xmax: cx + hx, ymin: cy - hy, ymax: cy + hy }));
  }
  function zoomFit() {
    const fs = funcs();
    if (!Array.isArray(fs) || !fs.length) {
      note = 'Enter a function in y= first.';
      return;
    }
    let lo = Infinity,
      hi = -Infinity;
    fs.forEach((o) => {
      for (let k = 0; k <= STEPS; k++) {
        const y = o.f(st.win.xmin + k * dx());
        if (Number.isFinite(y) && Math.abs(y) < 1e12) {
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
      }
    });
    if (lo === Infinity) {
      note = 'Nothing to fit in this window.';
      return;
    }
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    zoomTo(Object.assign({}, st.win, { ymin: lo, ymax: hi }));
  }
  function openDistribution(name: string) {
    if (scr !== 'home') return insertBack(`${name}(`)();
    dist = {
      name,
      fields: DIST_FIELDS[name]!.map(([, initial = '']) => ({ s: initial, p: initial.length, fresh: true })),
      at: 0,
    };
    scr = 'distribution';
  }
  function pasteDistribution() {
    const wizard = dist!;
    const labels = DIST_FIELDS[wizard.name]!;
    const args = wizard.fields.map(({ s }) => s.trim());
    const missing = args.findIndex((arg, i) => !arg && !labels[i]![2]);
    if (missing >= 0) {
      wizard.at = missing;
      note = `Enter ${labels[missing]![0].toLowerCase()}.`;
      live(note);
      return;
    }
    scr = 'home';
    text(`${wizard.name}(${args.filter(Boolean).join(',')})`);
  }
  const distributionItem = (key: number, name: string): MenuItem => [key, `${name}(`, () => openDistribution(name)];
  function distributionMenus(): MenuTab[] {
    if (st.model !== 'evo')
      return [
        [
          'DISTR',
          DISTRIBUTIONS.map(({ name }, index) => distributionItem(index < 10 ? (index + 1) % 10 : index, name)),
        ],
      ];
    const groups: [string, string[]][] = [
      ['Normal', ['normalpdf', 'normalcdf', 'invNorm']],
      ['Student’s t', ['tpdf', 'tcdf', 'invT']],
      ['Chi-square', ['χ²pdf', 'χ²cdf']],
      ['Binomial', ['binompdf', 'binomcdf', 'invBinom']],
      ['Geometric', ['geometpdf', 'geometcdf']],
      ['Poisson', ['poissonpdf', 'poissoncdf']],
      ['Fisher’s F', ['Fpdf', 'Fcdf']],
    ];
    return [
      [
        'DISTR',
        groups.map(([label, names], index) => [
          index + 1,
          `${label}…`,
          () => {
            menu!.parent = { tabs: menu!.tabs, at: index };
            menu!.tabs = [[label, names.map((name, i) => distributionItem(i + 1, name))]];
            menu!.at = 0;
            scr = 'menu';
          },
        ]),
      ],
    ];
  }
  const MENUS: Record<string, () => MenuTab[]> = {
    math: () => [
      [
        'MATH',
        [
          [1, '►Frac', insertBack('►Frac')],
          [2, '►Dec', insertBack('►Dec')],
          [3, '³', insertBack('³')],
          [4, '³√(', insertBack('∛(')],
          [5, 'ˣ√', insertBack('ˣ√')],
          [6, 'fMin(', insertBack('fMin(')],
          [7, 'fMax(', insertBack('fMax(')],
          [8, 'nDeriv(', insertBack('nDeriv(')],
          [9, 'fnInt(', insertBack('fnInt(')],
          [0, 'Σ(', insertBack('Σ(')],
          [10, 'logBASE(', insertBack('logBASE(')],
        ],
      ],
      [
        'NUM',
        [
          [1, 'abs(', insertBack('abs(')],
          [2, 'round(', insertBack('round(')],
          [3, 'iPart(', insertBack('iPart(')],
          [4, 'fPart(', insertBack('fPart(')],
          [5, 'int(', insertBack('int(')],
          [6, 'min(', insertBack('min(')],
          [7, 'max(', insertBack('max(')],
          [8, 'lcm(', insertBack('lcm(')],
          [9, 'gcd(', insertBack('gcd(')],
          [0, 'remainder(', insertBack('remainder(')],
        ],
      ],
      [
        'PROB',
        [
          [1, 'rand', insertBack('rand')],
          [2, 'nPr', insertBack(' nPr ')],
          [3, 'nCr', insertBack(' nCr ')],
          [4, '!', insertBack('!')],
          [5, 'randInt(', insertBack('randInt(')],
        ],
      ],
    ],
    distr: distributionMenus,
    matrix: () => [
      ['NAMES', MATRIX_NAMES.map((name, i) => [(i + 1) % 10, name, insertBack(name)])],
      [
        'MATH',
        [
          [1, 'det(', insertBack('det(')],
          [2, 'ᵀ', insertBack('ᵀ')],
          [3, 'dim(', insertBack('dim(')],
          [4, 'Fill(', insertBack('Fill(')],
          [5, 'identity(', insertBack('identity(')],
          [6, 'randM(', insertBack('randM(')],
          [7, 'augment(', insertBack('augment(')],
          [8, 'Matr►list(', insertBack('Matr►list(')],
          [9, 'List►matr(', insertBack('List►matr(')],
          [0, 'cumSum(', insertBack('cumSum(')],
          [10, 'ref(', insertBack('ref(')],
          [11, 'rref(', insertBack('rref(')],
          [12, 'rowSwap(', insertBack('rowSwap(')],
          [13, 'row+(', insertBack('row+(')],
          [14, '*row(', insertBack('*row(')],
          [15, '*row+(', insertBack('*row+(')],
        ],
      ],
      ['EDIT', MATRIX_NAMES.map((name, i) => [(i + 1) % 10, name, () => openMatrixEditor(name)])],
    ],
    list: () => [
      ['NAMES', LISTS.map((name, index) => [index + 1, name, insertBack(name)])],
      ['OPS', [[1, 'dim(', insertBack('dim(')]]],
      [
        'MATH',
        [...LIST_MATH.keys()]
          .filter((name) => name !== 'dim')
          .map((name, index) => [index + 1, `${name}(`, insertBack(`${name}(`)]),
      ],
    ],
    catalog: () => {
      const items = [
        ...new Set([
          ...Object.values(NAMES2).map((name) => name + '('),
          ...Object.values(INS).filter((entry) => /\($/.test(entry) && entry !== '('),
          ...['abs(', 'iPart(', 'fPart(', 'int(', 'not(', 'rand', '∛(', '►Frac', '►Dec', '►DMS'],
          ...DISTRIBUTIONS.map(({ name }) => name + '('),
          ...EXTRA_SCALARS.map(({ name }) => name + '('),
          ...[...CALCULUS.keys()].map((name) => name + '('),
          ...[...LIST_MATH.keys()].map((name) => name + '('),
          ...[...MATRIX_CALLS.keys()].map((name) => name + '('),
        ]),
      ].sort((a, b) => a.localeCompare(b, 'en'));
      return [['CATALOG', items.map((item, index) => [index, item, insertBack(item)])]];
    },
    frac: () => [
      [
        'FRAC',
        [
          [1, 'n/d', insertBack('/')],
          [3, '►F◄►D', insertBack('►Frac')],
          [4, '►Dec', insertBack('►Dec')],
        ],
      ],
    ],
    test: () => [
      [
        'TEST',
        [
          [1, '=', insertBack('=')],
          [2, '≠', insertBack('≠')],
          [3, '>', insertBack('>')],
          [4, '≥', insertBack('≥')],
          [5, '<', insertBack('<')],
          [6, '≤', insertBack('≤')],
        ],
      ],
      [
        'LOGIC',
        [
          [1, 'and', insertBack(' and ')],
          [2, 'or', insertBack(' or ')],
          [3, 'xor', insertBack(' xor ')],
          [4, 'not(', insertBack('not(')],
        ],
      ],
    ],
    angle: () => [
      [
        'ANGLE',
        [
          [1, '°', insertBack('°')],
          [2, '′', insertBack("'")],
          [3, 'ʳ', insertBack('ʳ')],
          [4, '►DMS', insertBack('►DMS')],
          [5, 'R►Pr(', insertBack('R►Pr(')],
          [6, 'R►Pθ(', insertBack('R►Pθ(')],
          [7, 'P►Rx(', insertBack('P►Rx(')],
          [8, 'P►Ry(', insertBack('P►Ry(')],
        ],
      ],
    ],
    stat: () => [
      [
        'EDIT',
        [
          [1, 'Edit…', openEditor],
          [2, 'SortA(L1)', () => sortL1(1)],
          [3, 'SortD(L1)', () => sortL1(-1)],
          [4, 'ClrList L1–L6', clearLists],
        ],
      ],
      [
        'CALC',
        [
          [1, '1-Var Stats', () => oneVar()],
          [2, '2-Var Stats', twoVar],
          [4, 'LinReg(ax+b)', () => regress('lin')],
          [5, 'QuadReg', () => regress('quad')],
          [0, 'ExpReg', () => regress('exp')],
        ],
      ],
    ],
    zoom: () => [
      [
        'ZOOM',
        [
          [1, 'ZBox', () => startFlow('box')],
          [2, 'Zoom In', () => zoomBy(1 / 4)],
          [3, 'Zoom Out', () => zoomBy(4)],
          [4, 'ZDecimal', () => zoomTo({ xmin: -6.6, xmax: 6.6, xscl: 1, ymin: -4.1, ymax: 4.1, yscl: 1 })],
          [
            5,
            'ZSquare',
            () => {
              const w = st.win,
                ratio = (cv.clientWidth || 265) / (cv.clientHeight || 165),
                cx = (w.xmin + w.xmax) / 2,
                h = ((w.ymax - w.ymin) / 2) * ratio;
              zoomTo(Object.assign({}, w, { xmin: cx - h, xmax: cx + h }));
            },
          ],
          [6, 'ZStandard', () => zoomTo(Object.assign({}, STD))],
          [
            7,
            'ZTrig',
            () =>
              zoomTo(
                st.deg
                  ? { xmin: -352.5, xmax: 352.5, xscl: 90, ymin: -4, ymax: 4, yscl: 1 }
                  : {
                      xmin: (-47 / 24) * Math.PI,
                      xmax: (47 / 24) * Math.PI,
                      xscl: Math.PI / 2,
                      ymin: -4,
                      ymax: 4,
                      yscl: 1,
                    },
              ),
          ],
          [
            8,
            'ZInteger',
            () => {
              const w = st.win,
                cx = Math.round((w.xmin + w.xmax) / 2),
                cy = Math.round((w.ymin + w.ymax) / 2);
              zoomTo({ xmin: cx - 132, xmax: cx + 132, xscl: 10, ymin: cy - 82, ymax: cy + 82, yscl: 10 });
            },
          ],
          [9, 'ZoomStat', zoomStat],
          [0, 'ZoomFit', zoomFit],
        ],
      ],
    ],
    calc: () => [
      [
        'CALCULATE',
        [
          [1, 'value', () => startFlow('value')],
          [2, 'zero', () => startFlow('zero')],
          [3, 'minimum', () => startFlow('min')],
          [4, 'maximum', () => startFlow('max')],
          [5, 'intersect', () => startFlow('inter')],
          [6, 'dy/dx', () => startFlow('dydx')],
          [7, '∫f(x)dx', () => startFlow('integral')],
        ],
      ],
    ],
  };
  function openMenu(name: string) {
    const back = scr === 'menu' ? menu!.back : scr;
    if (
      ['math', 'test', 'angle', 'frac', 'distr', 'catalog', 'list', 'matrix'].includes(name) &&
      !['home', 'yeq', 'window', 'tblset'].includes(back)
    ) {
      note = `The ${name} menu works on the home screen and in y=.`;
      return;
    }
    if (scr === 'matrix' && !commitMatrixCell()) return;
    if (!leaveFieldsKeep()) return;
    menu = { name, tabs: MENUS[name]!(), tab: 0, at: 0, back };
    scr = 'menu';
  }
  const leaveFieldsKeep = () => {
    if (scr === 'yeq') {
      st.ys[yi] = ye.s;
      persist();
    }
    return true;
  };
  function choose(n?: number) {
    const items = menu!.tabs[menu!.tab]![1],
      it = n === undefined ? items[menu!.at] : items.find((x) => x[0] === n);
    if (!it) return;
    scr = menu!.back === 'menu' ? 'home' : menu!.back;
    it[2]();
  }

  // ---- the graph, trace and the calculate menu
  function checkGraph(): GraphFn[] | null {
    const w = st.win;
    if (scr !== 'table' && st.plot && valsOf('L1').length && !st.ys.some((y, i) => st.on[i] && y.trim())) return [];
    if (!(w.xmin < w.xmax && w.ymin < w.ymax)) {
      fail2('Xmin must be less than Xmax, and Ymin less than Ymax.', 'window');
      return null;
    }
    const fs = funcs();
    if (!Array.isArray(fs)) {
      yi = fs.bad;
      fail2(`Y${fs.bad + 1} can’t be read. ${fs.msg}`, 'yeq');
      return null;
    }
    return fs;
  }
  function openGraph(trace: boolean) {
    if (!leave()) return;
    const fs = checkGraph();
    if (!fs) return;
    scr = 'graph';
    G.res = null;
    G.xe = null;
    if (trace) {
      G.flow = null;
      G.free = null;
      if (!fs.length) {
        note = 'Enter a function in y= to trace it.';
        G.tr = false;
        return;
      }
      if (!G.tr) G.x = clean((st.win.xmin + st.win.xmax) / 2);
      if (!fs.some((o) => o.i === G.fi)) G.fi = fs[0]!.i;
      G.tr = true;
    }
  }
  const PROMPTS: Record<string, string | string[]> = {
    value: 'X=',
    zero: ['Left Bound?', 'Right Bound?', 'Guess?'],
    min: ['Left Bound?', 'Right Bound?', 'Guess?'],
    max: ['Left Bound?', 'Right Bound?', 'Guess?'],
    inter: ['First curve?', 'Second curve?', 'Guess?'],
    dydx: ['dy/dx: move to a point, then press enter'],
    integral: ['Lower Limit?', 'Upper Limit?'],
  };
  function startFlow(kind: string) {
    openGraph(kind !== 'box');
    if (scr !== 'graph') return;
    if (kind === 'box') {
      const w = st.win;
      G.tr = false;
      G.free = { x: clean((w.xmin + w.xmax) / 2), y: clean((w.ymin + w.ymax) / 2) };
      G.flow = { kind, step: 0, prompt: 'Move to a corner, then press enter.' };
      return;
    }
    if (!G.tr) return;
    if (kind === 'inter' && (funcs() as GraphFn[]).length < 2) {
      G.tr = true;
      note = 'Turn on two functions in y= to find where they meet.';
      return;
    }
    G.flow = { kind, step: 0, prompt: kind === 'value' ? '' : PROMPTS[kind]![0]! };
    if (kind === 'value') G.xe = { s: '', p: 0 };
  }
  function graphEnter() {
    const f = G.flow,
      w = st.win;
    if (G.xe) {
      // a typed X: go there, and take it as the answer to the prompt
      const r = calc(G.xe.s, ctx());
      if (r.error) return fail2(r.error, 'graph');
      const x = num(r.value!);
      if (x < w.xmin || x > w.xmax) {
        G.xe = null;
        note = `X has to be in the window, from ${fmtNum(w.xmin)} to ${fmtNum(w.xmax)}.`;
        return;
      }
      G.x = x;
      G.xe = null;
      if (!f || f.kind === 'value') {
        if (f) G.flow = null;
        return;
      }
    }
    if (!f) {
      if (G.tr) {
        const fn = fnOf(G.fi),
          y = fn ? fn(G.x) : NaN,
          hx = (w.xmax - w.xmin) / 2,
          hy = (w.ymax - w.ymin) / 2;
        st.win = Object.assign(
          {},
          w,
          { xmin: G.x - hx, xmax: G.x + hx },
          Number.isFinite(y) ? { ymin: y - hy, ymax: y + hy } : {},
        );
        persist();
      }
      return;
    }
    if (f.kind === 'box') {
      if (f.step === 0) {
        f.c1 = Object.assign({}, G.free);
        f.step = 1;
        f.prompt = 'Move to the opposite corner, then press enter.';
        return;
      }
      const a = f.c1!,
        b = G.free!;
      if (a.x === b.x || a.y === b.y) {
        note = 'Make the box wider and taller first.';
        return;
      }
      G.flow = null;
      G.free = null;
      return zoomTo(
        Object.assign({}, w, {
          xmin: Math.min(a.x, b.x),
          xmax: Math.max(a.x, b.x),
          ymin: Math.min(a.y, b.y),
          ymax: Math.max(a.y, b.y),
        }),
      );
    }
    const fn = fnOf(G.fi);
    if (!fn) return;
    if (f.kind === 'dydx') {
      const d = derivative(fn, G.x);
      G.flow = null;
      G.res = { label: Number.isFinite(d) ? `dy/dx=${fmtNum(clean(d), 8)}` : 'dy/dx isn’t defined here.' };
      return;
    }
    if (f.kind === 'inter' && f.step === 0) {
      f.f1 = G.fi;
      const l = funcs() as GraphFn[],
        k = l.findIndex((o) => o.i === G.fi);
      G.fi = l[(k + 1) % l.length]!.i;
      f.step = 1;
      f.prompt = PROMPTS.inter![1]!;
      return;
    }
    if (f.kind === 'inter' && f.step === 1) {
      if (G.fi === f.f1) {
        note = 'Choose a different curve with ▲ or ▼.';
        return;
      }
      f.f2 = G.fi;
      f.step = 2;
      f.prompt = PROMPTS.inter![2]!;
      return;
    }
    if (f.kind === 'integral' && f.step === 0) {
      f.L = G.x;
      f.step = 1;
      f.prompt = PROMPTS.integral![1]!;
      return;
    }
    if (f.kind === 'integral') {
      const a = f.L!,
        b = G.x,
        n = 2000,
        hh = (b - a) / n;
      let s = fn(a) + fn(b);
      for (let i = 1; i < n; i++) s += fn(a + i * hh) * (i % 2 ? 4 : 2);
      const v = (s * hh) / 3;
      G.flow = null;
      if (!Number.isFinite(v)) {
        G.res = { label: 'The function isn’t defined all the way between the limits.' };
        return;
      }
      G.res = { label: `∫f(x)dx=${fmtNum(clean(v), 8)}`, shade: [Math.min(a, b), Math.max(a, b), G.fi] };
      return;
    }
    if (f.step === 0) {
      f.L = G.x;
      f.step = 1;
      f.prompt = PROMPTS[f.kind]![1]!;
      return;
    }
    if (f.step === 1) {
      f.R = G.x;
      f.step = 2;
      f.prompt = PROMPTS[f.kind]![2]!;
      return;
    }
    // the guess: work it out
    let x: number | null = null,
      label = '';
    if (f.kind === 'inter') {
      const f1 = fnOf(f.f1!),
        f2 = fnOf(f.f2!);
      x = zeroNear((t) => f1!(t) - f2!(t), w.xmin, w.xmax, G.x);
      label = 'Intersection';
      if (x !== null) G.fi = f.f1!;
    } else {
      const a = Math.min(f.L!, f.R!),
        b = Math.max(f.L!, f.R!);
      if (G.x < a || G.x > b) {
        note = 'The guess has to be between the bounds.';
        return;
      }
      x = f.kind === 'zero' ? zeroNear(fn, a, b, G.x) : extreme(fn, a, b, f.kind === 'min' ? 1 : -1);
      label = ({ zero: 'Zero', min: 'Minimum', max: 'Maximum' } as Record<string, string>)[f.kind]!;
    }
    G.flow = null;
    if (x === null) {
      G.res = {
        label:
          f.kind === 'inter'
            ? 'These graphs don’t meet in this window.'
            : f.kind === 'zero'
              ? 'No zero between the bounds.'
              : 'Nothing found between the bounds.',
      };
      return;
    }
    G.x = clean(x);
    G.res = { label };
    live(`${label}: X = ${fmtNum(G.x, 8)}, Y = ${fmtNum(clean(fnOf(G.fi)!(G.x)), 8)}`);
  }
  function graphArrow(d: string) {
    G.res = null;
    note = '';
    const w = st.win;
    if (G.free) {
      const p = G.free;
      if (d === 'left' || d === 'right') p.x = clean(p.x + (d === 'left' ? -1 : 1) * dx());
      else p.y = clean(p.y + (d === 'down' ? -1 : 1) * dy());
      p.x = Math.min(w.xmax, Math.max(w.xmin, p.x));
      p.y = Math.min(w.ymax, Math.max(w.ymin, p.y));
      return;
    }
    if (!G.tr) {
      // arrows on a plain graph: a free cursor, as on the real one
      const fs = funcs();
      if (Array.isArray(fs) && fs.length) return openGraph(true);
      G.free = { x: clean((w.xmin + w.xmax) / 2), y: clean((w.ymin + w.ymax) / 2) };
      return graphArrow(d);
    }
    if (d === 'up' || d === 'down') {
      const l = funcs();
      if (!Array.isArray(l) || !l.length) return;
      const k = l.findIndex((o) => o.i === G.fi);
      G.fi = l[(k + (d === 'down' ? 1 : l.length - 1)) % l.length]!.i;
      return;
    }
    G.x = clean(G.x + (d === 'left' ? -1 : 1) * dx());
    if (G.x > w.xmax || G.x < w.xmin) {
      const shift = G.x - (w.xmin + w.xmax) / 2;
      st.win = Object.assign({}, w, { xmin: w.xmin + shift, xmax: w.xmax + shift });
      persist();
    }
  }
  function plot() {
    const box = cv.getBoundingClientRect(),
      dpr = window.devicePixelRatio || 1;
    const W = Math.max(2, Math.round(box.width * dpr)),
      Hh = Math.max(2, Math.round(box.height * dpr));
    if (cv.width !== W) cv.width = W;
    if (cv.height !== Hh) cv.height = Hh;
    const g = cv.getContext('2d'),
      w = st.win,
      fs = funcs();
    // in words, for a screen reader: what is graphed, and the window
    cv.setAttribute(
      'aria-label',
      `The graph${Array.isArray(fs) && fs.length ? ' of ' + fs.map((o) => `Y${o.i + 1} = ${st.ys[o.i]}`).join(', ') : ''}, with X from ${fmtNum(w.xmin, 4)} to ${fmtNum(w.xmax, 4)} and Y from ${fmtNum(w.ymin, 4)} to ${fmtNum(w.ymax, 4)}.${G.tr && G.fi >= 0 && fnOf(G.fi) ? ` The trace cursor is on Y${G.fi + 1} at X = ${fmtNum(G.x, 6)}, Y = ${fmtNum(clean(fnOf(G.fi)!(G.x)), 6)}.` : ''}`,
    );
    cv.setAttribute('role', 'img');
    // no 2D drawing to be had (a browser out of canvas memory): the words above still say what is graphed
    if (!g) return;
    const X = (x: number) => ((x - w.xmin) / (w.xmax - w.xmin)) * W,
      Y = (y: number) => Hh - ((y - w.ymin) / (w.ymax - w.ymin)) * Hh;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, Hh);
    const marks = (lo: number, hi: number, step: number) => {
      const o: number[] = [];
      if (!(step > 0) || (hi - lo) / step > 150) return o;
      for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) o.push(t);
      return o;
    };
    const tx = marks(w.xmin, w.xmax, w.xscl),
      ty = marks(w.ymin, w.ymax, w.yscl),
      px = (v: number) => Math.round(v) + 0.5;
    if (st.grid === 'line') {
      g.strokeStyle = '#d5dae2';
      g.lineWidth = dpr;
      g.beginPath();
      tx.forEach((t) => {
        g.moveTo(px(X(t)), 0);
        g.lineTo(px(X(t)), Hh);
      });
      ty.forEach((t) => {
        g.moveTo(0, px(Y(t)));
        g.lineTo(W, px(Y(t)));
      });
      g.stroke();
    } else if (st.grid === 'dot') {
      g.fillStyle = '#8b93a1';
      tx.forEach((a) =>
        ty.forEach((b) => g.fillRect(Math.round(X(a)) - dpr, Math.round(Y(b)) - dpr, 2 * dpr, 2 * dpr)),
      );
    }
    const shade = G.res && G.res.shade,
      fnI = (i: number) => Array.isArray(fs) && (fs.find((o) => o.i === i) || ({} as Partial<GraphFn>)).f;
    if (shade && fnI(shade[2])) {
      const f = fnI(shade[2]) as GraphFn['f'];
      g.fillStyle = COLORS[shade[2]] + '55';
      g.beginPath();
      g.moveTo(X(shade[0]), Y(0));
      for (let k = 0; k <= 300; k++) {
        const x = shade[0] + ((shade[1] - shade[0]) * k) / 300,
          y = f(x);
        g.lineTo(
          X(x),
          Y(Number.isFinite(y) ? Math.max(w.ymin - (w.ymax - w.ymin), Math.min(w.ymax + (w.ymax - w.ymin), y)) : 0),
        );
      }
      g.lineTo(X(shade[1]), Y(0));
      g.closePath();
      g.fill();
    }
    if (st.axes) {
      g.strokeStyle = '#1d1d1f';
      g.lineWidth = dpr;
      g.beginPath();
      const ax = px(Y(0)),
        ay = px(X(0)),
        t3 = 3 * dpr;
      if (w.ymin <= 0 && w.ymax >= 0) {
        g.moveTo(0, ax);
        g.lineTo(W, ax);
        tx.forEach((t) => {
          g.moveTo(px(X(t)), ax - t3);
          g.lineTo(px(X(t)), ax + t3);
        });
      }
      if (w.xmin <= 0 && w.xmax >= 0) {
        g.moveTo(ay, 0);
        g.lineTo(ay, Hh);
        ty.forEach((t) => {
          g.moveTo(ay - t3, px(Y(t)));
          g.lineTo(ay + t3, px(Y(t)));
        });
      }
      g.stroke();
      if (st.labels) {
        g.fillStyle = '#1d1d1f';
        g.font = `italic ${13 * dpr}px Georgia, serif`;
        g.fillText('x', W - 11 * dpr, Math.min(Hh - 4 * dpr, Math.max(14 * dpr, ax - 5 * dpr)));
        g.fillText('y', Math.min(W - 10 * dpr, Math.max(3 * dpr, ay + 6 * dpr)), 14 * dpr);
      }
    }
    (Array.isArray(fs) ? fs : []).forEach((o) => {
      g.strokeStyle = COLORS[o.i]!;
      g.lineWidth = 2 * dpr;
      g.lineJoin = 'round';
      g.beginPath();
      let pen = false,
        last2 = 0;
      for (let k = 0; k <= W; k++) {
        const y = o.f(w.xmin + ((w.xmax - w.xmin) * k) / W);
        if (!Number.isFinite(y)) {
          pen = false;
          continue;
        }
        const yy = Math.max(-4 * Hh, Math.min(5 * Hh, Y(y)));
        if (pen && Math.abs(yy - last2) > 2 * Hh) pen = false; // a jump across an asymptote isn't part of the graph
        if (pen) g.lineTo(k, yy);
        else g.moveTo(k, yy);
        pen = true;
        last2 = yy;
      }
      g.stroke();
    });
    if (st.plot) {
      // Plot1: the points in L1 and L2
      const xs = valsOf('L1').map(num),
        ys = valsOf('L2').map(num),
        n = Math.min(xs.length, ys.length),
        s = 3 * dpr;
      if (n) {
        g.strokeStyle = '#1d1d1f';
        g.lineWidth = 1.4 * dpr;
        if (st.plotType === 'line') {
          const o = xs
            .slice(0, n)
            .map((x, i): [number, number] => [x, ys[i]!])
            .sort((p, q) => p[0] - q[0]);
          g.beginPath();
          o.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
          g.stroke();
        }
        for (let i = 0; i < n; i++)
          g.strokeRect(Math.round(X(xs[i]!)) - s + 0.5, Math.round(Y(ys[i]!)) - s + 0.5, 2 * s, 2 * s);
      }
    }
    const f = G.flow;
    g.fillStyle = '#1d1d1f';
    [f && f.L, f && f.R].forEach((b, k) => {
      // the bounds chosen so far, as small triangles
      if (typeof b !== 'number') return;
      const x = X(b),
        s = 6 * dpr;
      g.beginPath();
      if (k === 0) {
        g.moveTo(x, 2 * dpr);
        g.lineTo(x + s, 2 * dpr + s / 2);
        g.lineTo(x, 2 * dpr + s);
      } else {
        g.moveTo(x, 2 * dpr);
        g.lineTo(x - s, 2 * dpr + s / 2);
        g.lineTo(x, 2 * dpr + s);
      }
      g.fill();
    });
    if (f && f.kind === 'box' && f.c1 && G.free) {
      g.strokeStyle = '#1d1d1f';
      g.setLineDash([4 * dpr, 3 * dpr]);
      g.strokeRect(X(f.c1.x), Y(f.c1.y), X(G.free.x) - X(f.c1.x), Y(G.free.y) - Y(f.c1.y));
      g.setLineDash([]);
    }
    const cross = (x: number, y: number, color: string) => {
      const cx = X(x),
        cy = Y(y),
        s = 7 * dpr;
      g.strokeStyle = color;
      g.lineWidth = 1.5 * dpr;
      g.beginPath();
      g.moveTo(cx - s, cy);
      g.lineTo(cx + s, cy);
      g.moveTo(cx, cy - s);
      g.lineTo(cx, cy + s);
      g.stroke();
      g.strokeRect(cx - 3 * dpr, cy - 3 * dpr, 6 * dpr, 6 * dpr);
    };
    if (G.tr) {
      const fn = fnI(G.fi),
        y = fn ? fn(G.x) : NaN;
      if (Number.isFinite(y)) cross(G.x, y, '#1d1d1f');
    }
    if (G.free) cross(G.free.x, G.free.y, '#1d1d1f');
  }

  // ---- the table
  function tableData() {
    const fs = funcs(),
      cols = Array.isArray(fs) ? fs : [];
    const off = Math.max(0, Math.min(T.c - 3, cols.length - 3)),
      shown = cols.slice(off, off + 3);
    const rows: number[][] = [];
    for (let r = 0; r < ROWS; r++) {
      const x = clean(st.tbl.start + (T.top + r) * st.tbl.step);
      rows.push([x].concat(shown.map((o) => o.f(x))));
    }
    return { cols, shown, off, rows };
  }

  /** the Y= lines, written for the graphing page: X², × and − become x^2-style text it reads */
  const toGraph = (y: string) =>
    'y = ' +
    y
      .replace(/X/g, 'x')
      .replace(/×/g, '*')
      .replace(/·/g, '*')
      .replace(/−/g, '-')
      .replace(/÷/g, '/')
      .replace(/⁻¹/g, '^(-1)')
      .replace(/√\(/g, 'sqrt(')
      .replace(/ᴇ/g, '*10^');
  function graphsCard() {
    const card = root.querySelector<HTMLElement>('#cx-tograph')!,
      ys = st.ys.map((y, i) => ({ y: y.trim(), i })).filter((o) => o.y && st.on[o.i]);
    card.hidden = !ys.length || !window.DRAW;
    if (card.hidden) return;
    card.querySelector('#cx-tograph-list')!.textContent = ys.map((o) => `Y${o.i + 1} = ${o.y}`).join('   ');
    card.querySelector<HTMLAnchorElement>('#cx-tograph-btn')!.href =
      '#/graph/' + DRAW.encode(ys.map((o) => toGraph(o.y)).join('\n'));
  }

  // ---- drawing the screen
  function draw() {
    root.querySelector('.cx-st')!.textContent =
      `${st.sci ? 'SCI' : 'NORMAL'} ${st.fix === null ? 'FLOAT' : 'FIX' + st.fix} ${st.am.toUpperCase()} REAL ${st.deg ? 'DEGREE' : 'RADIAN'} MP`;
    const m = root.querySelector('.cx-mod')!;
    m.textContent = mod === '2nd' ? '2ND' : mod === 'lock' ? 'A-LOCK' : mod === 'alpha' ? 'ALPHA' : '';
    m.className = 'cx-mod' + (mod === '2nd' ? ' second' : mod ? ' alpha' : '');
    root.querySelector('[data-k="2nd"]')!.setAttribute('aria-pressed', String(mod === '2nd'));
    root.querySelector('[data-k="alpha"]')!.setAttribute('aria-pressed', String(mod === 'alpha' || mod === 'lock'));
    root
      .querySelectorAll<HTMLElement>('[data-am]')
      .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.am === st.am)));
    const graphing = scr === 'graph';
    cv.hidden = !graphing;
    lcd.classList.toggle('over', graphing);
    let h = '';
    if (scr === 'home') {
      const items = st.hist.slice(0, st.shown).reverse();
      h =
        items
          .map(
            (it, k) =>
              `<div class="cx-q${sel === 2 * k ? ' sel' : ''}" data-h="${2 * k}">${echoOf(it.e)}</div><div class="cx-a${sel === 2 * k + 1 ? ' sel' : ''}" data-h="${2 * k + 1}">${valHtml(it.r.replace(/^[=≈]\s*/, ''))}</div>`,
          )
          .join('') + `<div class="cx-entry">${edHtml(ent)}</div>`;
    } else if (scr === 'error') {
      h = `<div class="cx-err-t">ERROR</div><div class="cx-err-m">${esc(err!.msg)}</div>${['Quit', 'Goto'].map((l, k) => `<div class="cx-item" data-item="${k + 1}"><b class="${err!.at === k ? 'on' : ''}">${k + 1}:</b>${l}</div>`).join('')}`;
    } else if (scr === 'menu') {
      h =
        `<div class="cx-tabs">${menu!.tabs.map((t, k) => `<span class="${k === menu!.tab ? 'on' : ''}" data-tab="${k}">${esc(t[0])}</span>`).join('')}</div>` +
        menu!.tabs[menu!.tab]![1].map(
          (it, k) =>
            `<div class="cx-item" data-item="${it[0]}"><b class="${k === menu!.at ? 'on' : ''}">${menu!.name === 'catalog' ? (k === menu!.at ? '› ' : '  ') : it[0].toString(36).toUpperCase() + ':'}</b>${esc(it[1])}</div>`,
        ).join('');
    } else if (scr === 'opt') {
      h = opt!.rows
        .map(
          (row, r) =>
            `<div class="cx-opt">${row.label ? `<span class="cx-ol">${row.label}</span>` : ''}${row.opts.map((o, c) => `<span class="${st[row.key] === o[1] ? 'on' : ''}${opt!.r === r && opt!.c === c ? ' at' : ''}" data-opt="${r}:${c}">${o[0]}</span>`).join('')}</div>`,
        )
        .join('');
    } else if (scr === 'yeq') {
      h = st.ys
        .map(
          (s, i) =>
            `<div class="cx-y${i === yi ? ' at' : ''}" data-y="${i}"><span class="cx-sw" style="background:${COLORS[i]}"></span><span class="cx-yn${st.on[i] ? ' on' : ''}${i === yi && yon ? ' at' : ''}" data-yon="${i}">Y<sub>${i + 1}</sub>=</span><span class="cx-yx${lineOk(i === yi ? ye.s : s) ? '' : ' bad'}">${i === yi && !yon ? edHtml(ye) : esc(s)}</span></div>`,
        )
        .join('');
    } else if (scr === 'window' || scr === 'tblset') {
      const list = scr === 'window' ? WIN : TBL,
        obj: Record<string, number> = scr === 'window' ? st.win : st.tbl;
      h =
        `<div class="cx-title">${scr === 'window' ? 'WINDOW' : 'TABLE SETUP'}</div>` +
        list
          .map(
            ([k, l], i) =>
              `<div class="cx-field${i === fl ? ' at' : ''}" data-f="${i}">${l}=${i === fl && fe ? edHtml(fe) : esc(fmtNum(obj[k]!))}</div>`,
          )
          .join('');
    } else if (scr === 'distribution') {
      const wizard = dist!;
      h =
        `<div class="cx-title">${esc(wizard.name)}</div>` +
        DIST_FIELDS[wizard.name]!.map(([label, , optional], i) => {
          const entry = wizard.fields[i]!;
          const active = wizard.at === i;
          return `<div class="cx-field${active ? ' at' : ''}" data-dist-field="${i}">${esc(label)}${optional ? ' (optional)' : ''}=${active ? edHtml(entry) : esc(entry.s)}</div>`;
        }).join('') +
        `<button type="button" class="btn sm${wizard.at === wizard.fields.length ? ' primary' : ''}" data-dist-paste>Paste</button>`;
    } else if (scr === 'matrix') {
      const edit = matrixEdit!;
      const matrix = matrices[edit.name]!;
      const width = matrix[0]!.length;
      const row = Math.max(0, Math.floor(edit.index / width));
      const col = Math.max(0, edit.index % width);
      const top = Math.max(0, row - 1);
      const left = Math.max(0, Math.min(width - 3, col - 1));
      const visibleWidth = Math.min(3, width);
      const dimensions = [matrix.length, width]
        .map((size, i) => {
          const index = i - 2;
          return `<div class="cx-field${edit.index === index ? ' at' : ''}" data-matrix-field="${index}">${i === 0 ? 'Rows' : 'Columns'}=${edit.index === index && edit.entry ? edHtml(edit.entry) : size}</div>`;
        })
        .join('');
      const cells = matrix
        .slice(top, top + 3)
        .map((values, r) =>
          values
            .slice(left, left + visibleWidth)
            .map((v, c) => {
              const index = (top + r) * width + left + c;
              return `<span class="${edit.index === index ? 'on' : ''}" data-matrix-field="${index}">${esc(fmtNum(v))}</span>`;
            })
            .join(''),
        )
        .join('');
      h = `<div class="cx-title">Matrix ${edit.name}</div>${dimensions}<div class="cx-tbl" style="--cols:${visibleWidth}">${cells}</div>`;
      if (edit.index >= 0)
        h += `<div class="cx-tfoot">${edit.name}(${row + 1},${col + 1})=${edit.entry ? edHtml(edit.entry) : esc(fmtNum(matrix[row]![col]!))}</div>`;
    } else if (scr === 'stat') {
      const off = Math.max(0, Math.min(ED.c - 2, 3)),
        cols = LISTS.slice(off, off + 3),
        longest = Math.max(...LISTS.map((k) => st.lists[k].length));
      if (ED.r - ED.top >= ROWS - 2) ED.top = ED.r - (ROWS - 3);
      if (ED.r >= 0 && ED.r < ED.top) ED.top = ED.r;
      h = `<div class="cx-tbl cx-lists" style="--cols:3">${cols.map((k, c) => `<span class="hd${ED.r < 0 && off + c === ED.c ? ' on' : ''}" data-cell="${off + c}:-1">${k}</span>`).join('')}`;
      for (let r = ED.top; r < ED.top + ROWS - 2; r++)
        h += cols
          .map(
            (k, c) =>
              `<span class="${r === ED.r && off + c === ED.c ? 'on' : ''}" data-cell="${off + c}:${r}">${r < st.lists[k].length ? esc(st.lists[k][r]) : r === st.lists[k].length && off + c === ED.c ? '' : ''}</span>`,
          )
          .join('');
      const k = LISTS[ED.c]!;
      h += `</div><div class="cx-tfoot">${ED.r < 0 ? `${k} = {${esc(st.lists[k].slice(0, 6).join(', '))}${st.lists[k].length > 6 ? ', …' : ''}}` : `${k}(${ED.r + 1})=${ED.e ? edHtml(ED.e) : esc(st.lists[k][ED.r] || '')}`}</div>`;
      if (!longest) h += '<div class="cx-hint">Type a number and press enter. Arrows move between L1 to L6.</div>';
    } else if (scr === 'res') {
      h =
        `<div class="cx-title">${esc(res!.title)}</div>` +
        res!.lines
          .slice(res!.at, res!.at + ROWS)
          .map(
            ([l, v]) =>
              `<div class="cx-res">${l ? `<span>${esc(l)}${v ? '=' : ''}</span>` : ''}<span>${esc(v)}</span></div>`,
          )
          .join('') +
        (res!.lines.length > ROWS ? `<div class="cx-more">${res!.at + ROWS < res!.lines.length ? '↓' : ''}</div>` : '');
    } else if (scr === 'table') {
      const d = tableData();
      if (!d.cols.length) h = '<div class="cx-err-m">Enter a function in y= to see its table.</div>';
      else {
        const cell = (v: number) => (Number.isFinite(v) ? fmtNum(v, 6) : 'ERROR');
        h =
          `<div class="cx-tbl" style="--cols:${d.shown.length + 1}"><span class="hd">X</span>${d.shown.map((o) => `<span class="hd" style="box-shadow:inset 0 -.8cqw 0 ${COLORS[o.i]}">Y<sub>${o.i + 1}</sub></span>`).join('')}` +
          d.rows
            .map((row, r) =>
              row
                .map(
                  (v, c) =>
                    `<span class="${r === T.r && c === Math.min(T.c, 0) + (T.c ? T.c - d.off : 0) ? 'on' : ''}">${esc(cell(v))}</span>`,
                )
                .join(''),
            )
            .join('') +
          '</div>';
        const rv = d.rows[T.r]!,
          c = T.c ? T.c - d.off : 0,
          label = c ? `Y${d.shown[c - 1]!.i + 1}` : 'X';
        h += `<div class="cx-tfoot">${label}=${esc(Number.isFinite(rv[c]) ? fmtNum(rv[c]!) : 'ERROR')}</div>`;
      }
    } else if (graphing) {
      const fn = G.tr ? fnOf(G.fi) : null,
        y = fn ? fn(G.x) : NaN,
        show = G.tr || G.free,
        at = G.free || { x: G.x, y };
      const lines: string[] = [];
      if (G.flow && G.flow.prompt) lines.push(esc(G.flow.prompt));
      if (G.res) lines.push(esc(G.res.label));
      if (G.xe) lines.push('X=' + edHtml(G.xe));
      else if (show)
        lines.push(
          `<span>X=${esc(fmtNum(at.x, 8))}</span><span>Y=${Number.isFinite(at.y) ? esc(fmtNum(clean(at.y), 8)) : ''}</span>`,
        );
      h =
        (G.tr && G.fi >= 0
          ? `<div class="cx-gtop"><span class="cx-sw" style="background:${COLORS[G.fi]}"></span><span>Y<sub>${G.fi + 1}</sub>=${esc(st.ys[G.fi])}</span></div>`
          : '') + (lines.length ? `<div class="cx-gbot">${lines.map((l) => `<div>${l}</div>`).join('')}</div>` : '');
    }
    lcd.innerHTML = h;
    graphsCard();
    const nb = root.querySelector<HTMLElement>('.cx-note')!;
    nb.textContent = note;
    nb.hidden = !note;
    if (graphing) plot();
    if (scr === 'home') {
      const s = lcd.querySelector<HTMLElement>('.sel');
      if (s) {
        if (s.offsetTop < lcd.scrollTop) lcd.scrollTop = s.offsetTop;
        else if (s.offsetTop + s.offsetHeight > lcd.scrollTop + lcd.clientHeight)
          lcd.scrollTop = s.offsetTop + s.offsetHeight - lcd.clientHeight;
      } else lcd.scrollTop = lcd.scrollHeight;
    } else if (scr === 'menu' || scr === 'distribution') {
      const active =
        scr === 'menu'
          ? lcd.querySelectorAll<HTMLElement>('.cx-item')[menu!.at]
          : lcd.querySelector<HTMLElement>(
              dist!.at === dist!.fields.length ? '[data-dist-paste]' : `[data-dist-field="${dist!.at}"]`,
            );
      if (active && active.offsetTop < lcd.scrollTop) lcd.scrollTop = active.offsetTop;
      else if (active && active.offsetTop + active.offsetHeight > lcd.scrollTop + lcd.clientHeight)
        lcd.scrollTop = active.offsetTop + active.offsetHeight - lcd.clientHeight;
    } else lcd.scrollTop = 0;
    const fn = G.tr ? fnOf(G.fi) : null;
    root.__calc = {
      screen: scr,
      entry: ent.s,
      input: last ? last.src : '',
      error: err && scr === 'error' ? err.msg : null,
      text: last && last.answer ? last.answer.text : null,
      shown: st.shown && st.hist[0] ? st.hist[0].r : null,
      forms: last && last.answer ? last.answer.forms.map((f) => f[0]) : [],
      steps: last && last.steps ? last.steps.length : 0,
      deg: st.deg,
      mod,
      note,
      model: st.model,
      am: st.am,
      trace: G.tr ? { x: G.x, y: fn ? fn(G.x) : NaN, fi: G.fi } : null,
      res: G.res ? G.res.label : null,
      prompt: G.flow ? G.flow.prompt : null,
      table: scr === 'table' ? tableData().rows : null,
      ys: st.ys.slice(),
      win: Object.assign({}, st.win),
      lists: JSON.parse(JSON.stringify(st.lists)),
      stats: res && scr === 'res' ? res.lines.map((l) => l.join('=')) : null,
      menu: scr === 'menu' ? menu!.tabs.map((t) => t[0]) : null,
    };
  }

  // ---- what each key does
  function text(t: string) {
    if (scr === 'menu') {
      if (menu!.name === 'catalog' && /^[a-z]$/i.test(t)) {
        const i = menu!.tabs[0]![1].findIndex((item) => item[1].toLowerCase().startsWith(t.toLowerCase()));
        if (i >= 0) menu!.at = i;
      } else if (menu!.name !== 'catalog' && /^[0-9a-z]$/i.test(t)) choose(parseInt(t, 36));
      return;
    }
    if (scr === 'error') {
      if (/^\d$/.test(t)) errChoose(Number(t) - 1);
      return;
    }
    if (scr === 'graph') {
      if (!G.tr && !G.flow) return;
      if (!G.xe) G.xe = { s: '', p: 0 };
      G.res = null;
      ins(G.xe, t);
      return;
    }
    if (scr === 'stat') {
      if (ED.r < 0) ED.r = 0;
      if (!ED.e) ED.e = { s: '', p: 0 };
      ins(ED.e, t);
      return;
    }
    if (scr === 'matrix') {
      matrixEdit!.entry ??= { s: '', p: 0 };
      ins(matrixEdit!.entry, t);
      return;
    }
    if (scr === 'distribution') {
      const field = dist!.fields[dist!.at];
      if (field) ins(field, t);
      return;
    }
    if (scr === 'res') return;
    const E = scr === 'home' ? ent : scr === 'yeq' ? ye : scr === 'window' || scr === 'tblset' ? fe : null;
    if (!E) return;
    if (scr === 'home') {
      sel = -1;
      if (wasDone && !ent.s && /^([+−×÷^²!→►]|⁻¹)/.test(t)) t = 'Ans' + t;
    } // straight after an answer, an operator carries on from it
    if (scr === 'yeq') yon = false;
    ins(E, t);
    if (scr === 'yeq') {
      st.ys[yi] = ye.s;
      persist();
    }
  }
  function errChoose(k: number) {
    const from = err!.from;
    err = null;
    if (k === 0) {
      scr = 'home';
      if (from === 'home') {
        ent.s = '';
        ent.p = 0;
      }
      return;
    }
    scr = from;
    if (from === 'yeq') ye = { s: st.ys[yi]!, p: st.ys[yi]!.length };
    if (from === 'window' || from === 'tblset') field(fl);
    if (from === 'graph') G.xe = null;
  }
  const KEYS_BY_SCREEN: Record<string, (n: string) => void> = {
    home(n) {
      if (n === 'enter') return sel >= 0 ? useLine(sel) : enterHome();
      if (n === 'clear') {
        if (sel >= 0) sel = -1;
        else if (ent.s) {
          undo = { scr: 'home', s: ent.s, p: ent.p };
          ent.s = '';
          ent.p = 0;
        } else if (st.shown) {
          undo = { scr: 'home', shown: st.shown };
          st.shown = 0;
          persist();
        }
        return;
      }
      if (n === 'del') return delAt(ent);
      if (n === 'back') return back(ent);
      if (n === 'left' || n === 'right') {
        sel = -1;
        return move(ent, n === 'left' ? -1 : 1);
      }
      if (n === 'bol' || n === 'eol') {
        ent.p = n === 'bol' ? 0 : ent.s.length;
        return;
      }
      const total = 2 * st.shown;
      if (n === 'up') {
        if (total) sel = sel < 0 ? total - 1 : Math.max(0, sel - 1);
        return;
      }
      if (n === 'down') {
        if (sel >= 0) sel = sel + 1 >= total ? -1 : sel + 1;
        return;
      }
      if (n === 'entry') {
        if (!st.hist.length) return;
        recall = Math.min(recall + 1, st.hist.length - 1);
        ent.s = st.hist[recall]!.e;
        ent.p = ent.s.length;
      }
    },
    yeq(n) {
      if (n === 'up' || n === 'down' || n === 'enter') {
        if (n === 'enter' && yon) {
          st.on[yi] = !st.on[yi];
          persist();
          return;
        }
        st.ys[yi] = ye.s;
        persist();
        const to = n === 'up' ? yi - 1 : yi + 1;
        if (to < 0 || to >= NY) return;
        const p = n === 'enter' ? 0 : Math.min(ye.p, st.ys[to]!.length);
        yi = to;
        ye = { s: st.ys[yi]!, p: n === 'enter' ? st.ys[yi]!.length : p };
        yon = false;
        return;
      }
      if (n === 'left') {
        if (yon) return;
        if (ye.p === 0) {
          yon = true;
          return;
        }
        return move(ye, -1);
      }
      if (n === 'right') {
        if (yon) {
          yon = false;
          return;
        }
        return move(ye, 1);
      }
      if (n === 'bol' || n === 'eol') {
        yon = false;
        ye.p = n === 'bol' ? 0 : ye.s.length;
        return;
      }
      if (n === 'clear') {
        if (ye.s) undo = { scr: 'yeq', i: yi, s: ye.s };
        ye.s = '';
        ye.p = 0;
        yon = false;
      } else if (n === 'del') delAt(ye);
      else if (n === 'back') back(ye);
      st.ys[yi] = ye.s;
      persist();
    },
    fields(n) {
      const count = (scr === 'window' ? WIN : TBL).length;
      if (n === 'up' || n === 'down' || n === 'enter') {
        if (!leaveFields()) return;
        const to = n === 'up' ? fl - 1 : fl + 1;
        field(Math.max(0, Math.min(count - 1, to)));
        return;
      }
      if (!fe) field(fl);
      if (n === 'clear') {
        fe!.s = '';
        fe!.p = 0;
        fe!.fresh = false;
      } else if (n === 'del') delAt(fe!);
      else if (n === 'back') back(fe!);
      else if (n === 'left' || n === 'right') move(fe!, n === 'left' ? -1 : 1);
      else if (n === 'bol' || n === 'eol') {
        fe!.fresh = false;
        fe!.p = n === 'bol' ? 0 : fe!.s.length;
      }
    },
    menu(n) {
      const items = menu!.tabs[menu!.tab]![1];
      if (n === 'up') menu!.at = (menu!.at + items.length - 1) % items.length;
      else if (n === 'down') menu!.at = (menu!.at + 1) % items.length;
      else if (n === 'left' || n === 'right') {
        menu!.tab = (menu!.tab + (n === 'left' ? menu!.tabs.length - 1 : 1)) % menu!.tabs.length;
        menu!.at = 0;
      } else if (n === 'enter') choose();
      else if (n === 'clear') {
        const parent = menu!.parent;
        if (parent) {
          menu!.tabs = parent.tabs;
          menu!.at = parent.at;
          delete menu!.parent;
        } else scr = menu!.back;
      }
    },
    opt(n) {
      const row = opt!.rows[opt!.r]!;
      if (n === 'left') opt!.c = Math.max(0, opt!.c - 1);
      else if (n === 'right') opt!.c = Math.min(row.opts.length - 1, opt!.c + 1);
      else if (n === 'up' || n === 'down') {
        opt!.r = Math.max(0, Math.min(opt!.rows.length - 1, opt!.r + (n === 'up' ? -1 : 1)));
        const nr = opt!.rows[opt!.r]!;
        opt!.c = Math.max(
          0,
          nr.opts.findIndex((o) => o[1] === st[nr.key]),
        );
      } else if (n === 'enter') pick(opt!.r, opt!.c);
      else if (n === 'clear') scr = 'home';
    },
    error(n) {
      if (n === 'up' || n === 'down') err!.at = 1 - err!.at;
      else if (n === 'enter') errChoose(err!.at);
      else if (n === 'clear') errChoose(0);
    },
    graph(n) {
      if (G.xe) {
        if (n === 'clear') {
          G.xe = null;
          if (G.flow && G.flow.kind === 'value') G.flow = null;
          return;
        }
        if (n === 'enter') return graphEnter();
        if (n === 'del') return delAt(G.xe);
        if (n === 'back') return back(G.xe);
        if (n === 'left' || n === 'right') return move(G.xe, n === 'left' ? -1 : 1);
        return;
      }
      if (['up', 'down', 'left', 'right'].includes(n)) return graphArrow(n);
      if (n === 'enter') return graphEnter();
      if (n === 'clear') {
        if (G.tr || G.free || G.flow || G.res) {
          G.tr = false;
          G.free = null;
          G.flow = null;
          G.res = null;
        } else goHome();
      }
    },
    distribution(n) {
      const wizard = dist!;
      const field = wizard.fields[wizard.at];
      if (n === 'enter' && !field) return pasteDistribution();
      if (n === 'enter' || n === 'down') wizard.at = Math.min(wizard.fields.length, wizard.at + 1);
      else if (n === 'up') wizard.at = Math.max(0, wizard.at - 1);
      else if (field && n === 'clear') wizard.fields[wizard.at] = { s: '', p: 0 };
      else if (field && n === 'del') delAt(field);
      else if (field && n === 'back') back(field);
      else if (field && (n === 'left' || n === 'right')) move(field, n === 'left' ? -1 : 1);
    },
    matrix(n) {
      const edit = matrixEdit!;
      if (n === 'clear') {
        edit.entry = null;
        return;
      }
      if (edit.entry) {
        if (n === 'del') return delAt(edit.entry);
        if (n === 'back') return back(edit.entry);
        if (n === 'left' || n === 'right') return move(edit.entry, n === 'left' ? -1 : 1);
      }
      if (!['enter', 'up', 'down', 'left', 'right'].includes(n) || !commitMatrixCell()) return;
      const matrix = matrices[edit.name]!;
      const width = matrix[0]!.length;
      const step =
        n === 'enter' || n === 'right' ? 1 : n === 'left' ? -1 : (edit.index < 0 ? 1 : width) * (n === 'up' ? -1 : 1);
      edit.index = Math.max(-2, Math.min(matrix.length * width - 1, edit.index + step));
    },
    stat(n) {
      const k = LISTS[ED.c]!,
        len = st.lists[k].length;
      if (n === 'up' || n === 'down' || n === 'enter') {
        if (!commitCell()) return;
        if (n === 'up') ED.r = Math.max(-1, ED.r - 1);
        else ED.r = Math.min(st.lists[k].length, ED.r + 1);
        return;
      }
      if (n === 'left' || n === 'right') {
        if (!commitCell()) return;
        ED.c = Math.max(0, Math.min(5, ED.c + (n === 'left' ? -1 : 1)));
        ED.r = Math.min(ED.r, st.lists[LISTS[ED.c]!].length);
        return;
      }
      if (n === 'clear') {
        if (ED.e) {
          ED.e = null;
          return;
        }
        if (ED.r < 0) {
          st.lists[k] = [];
          ED.r = 0;
          persist();
          note = `${k} is cleared.`;
        }
        return;
      }
      if (n === 'del') {
        if (ED.e) return delAt(ED.e);
        if (ED.r >= 0 && ED.r < len) {
          st.lists[k].splice(ED.r, 1);
          persist();
        }
        return;
      }
      if (n === 'back' && ED.e) return back(ED.e);
    },
    res(n) {
      if (n === 'up') res!.at = Math.max(0, res!.at - 1);
      else if (n === 'down') res!.at = Math.max(0, Math.min(res!.lines.length - ROWS, res!.at + 1));
      else if (n === 'clear' || n === 'enter') scr = 'home';
    },
    table(n) {
      const d = tableData();
      if (n === 'up') {
        if (T.r > 0) T.r--;
        else T.top--;
      } else if (n === 'down') {
        if (T.r < ROWS - 1) T.r++;
        else T.top++;
      } else if (n === 'left') T.c = Math.max(0, T.c - 1);
      else if (n === 'right') T.c = Math.min(d.cols.length, T.c + 1);
      else if (n === 'clear') scr = 'home';
    },
  };
  function act(n: string) {
    if (n === 'quit') return goHome();
    if (scr === 'distribution' && st.model === 'evo' && (n === 'window' || n === 'zoom')) return pasteDistribution();
    if (n === 'mode') return openOpt('mode');
    if (n === 'format') return openOpt('format');
    if (n === 'yeq') return openYeq();
    if (n === 'window' || n === 'tblset') return openFields(n);
    if (Object.hasOwn(MENUS, n)) return openMenu(n);
    if (n === 'statplot') return openOpt('statplot');
    if (n === 'graph' || n === 'trace') return openGraph(n === 'trace');
    if (n === 'table') {
      if (!leave()) return;
      const fs = checkGraph();
      if (!fs) return;
      scr = 'table';
      T.top = 0;
      T.r = 0;
      T.c = 0;
      return;
    }
    if (n === 'fd') return switchAnswer();
    if (n === 'undo') return undoClear();
    if (isListName(n)) return text(n);
    if (GONE[n]) {
      note = GONE[n];
      live(note);
      return;
    }
    if (INS[n] !== undefined) return text(INS[n]);
    const h = KEYS_BY_SCREEN[scr === 'window' || scr === 'tblset' ? 'fields' : scr];
    if (h) h(n);
  }
  function press(k: string) {
    note = '';
    if (k === '2nd') {
      mod = mod === '2nd' ? '' : '2nd';
      return draw();
    }
    if (k === 'alpha') {
      mod = mod === '2nd' ? 'lock' : mod === 'alpha' || mod === 'lock' ? '' : 'alpha';
      return draw();
    }
    const two = mod === '2nd',
      al = mod === 'alpha' || mod === 'lock';
    if (mod !== 'lock') mod = '';
    wasDone = justDone;
    justDone = false;
    const evo = st.model === 'evo',
      ALP = evo ? ALPHA_EVO : ALPHA,
      SEC = evo ? SECOND_EVO : SECOND;
    if (al && ALP[k] !== undefined) {
      const a = ALP[k]!;
      if (a === 'frac' || a === 'distr') openMenu(a);
      else if (a === 'nd') act('nd');
      else if (GONE[a]) {
        note = GONE[a];
        live(note);
      } else text(a);
    } else act(two ? SEC[k] || k : evo && k === 'on' ? 'home' : k);
    draw();
  }
  /** a line of history chosen with the arrows (or a tap) goes into the entry line at the cursor */
  function useLine(k: number) {
    const it = st.hist.slice(0, st.shown).reverse()[k >> 1];
    sel = -1;
    if (!it) return;
    ins(ent, k % 2 ? it.r.replace(/^[=≈]\s*/, '') : it.e);
  }

  // ---- the keys, taps on the screen, and the keyboard
  calcEl.addEventListener('mousedown', (ev) => {
    if ((ev.target as HTMLElement).closest('button')) ev.preventDefault();
  }); // keys don't take the focus from the calculator
  calcEl.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-k]');
    if (b) {
      if (fine) calcEl.focus({ preventScroll: true });
      return press(b.dataset.k!);
    }
    if (fine) calcEl.focus({ preventScroll: true });
    const t = (ev.target as HTMLElement).closest<HTMLElement>(
      '[data-h],[data-item],[data-opt],[data-tab],[data-y],[data-f],[data-cell],[data-matrix-field],[data-dist-field],[data-dist-paste]',
    );
    if (!t) return;
    note = '';
    if (t.dataset.h !== undefined && scr === 'home') useLine(Number(t.dataset.h));
    else if (t.dataset.item !== undefined && scr === 'menu') choose(Number(t.dataset.item));
    else if (t.dataset.item !== undefined && scr === 'error') errChoose(Number(t.dataset.item) - 1);
    else if (t.dataset.tab !== undefined && scr === 'menu') {
      menu!.tab = Number(t.dataset.tab);
      menu!.at = 0;
    } else if (t.dataset.opt !== undefined && scr === 'opt') {
      const [r, c] = t.dataset.opt.split(':').map(Number);
      pick(r!, c!);
    } else if (t.dataset.y !== undefined && scr === 'yeq') {
      const i = Number(t.dataset.y);
      st.ys[yi] = ye.s;
      if ((ev.target as HTMLElement).closest('[data-yon]')) {
        st.on[i] = !st.on[i];
        persist();
      }
      yi = i;
      ye = { s: st.ys[i]!, p: st.ys[i]!.length };
      yon = false;
    } else if (t.dataset.f !== undefined && (scr === 'window' || scr === 'tblset')) {
      if (leaveFields()) field(Number(t.dataset.f));
    } else if (t.dataset.distField !== undefined && scr === 'distribution') {
      dist!.at = Number(t.dataset.distField);
    } else if (t.dataset.distPaste !== undefined && scr === 'distribution') {
      pasteDistribution();
    } else if (t.dataset.matrixField !== undefined && scr === 'matrix') {
      if (commitMatrixCell()) {
        const edit = matrixEdit!;
        const matrix = matrices[edit.name]!;
        edit.index = Math.min(Number(t.dataset.matrixField), matrix.length * matrix[0]!.length - 1);
      }
    } else if (t.dataset.cell !== undefined && scr === 'stat') {
      if (commitCell()) {
        const [c, r] = t.dataset.cell.split(':').map(Number);
        ED.c = c!;
        ED.r = Math.min(r!, st.lists[LISTS[c!]!].length);
      }
    }
    draw();
  });
  cv.addEventListener('click', (ev) => {
    // a tap on the graph moves the cursor there
    const r = cv.getBoundingClientRect(),
      w = st.win,
      x = w.xmin + ((ev.clientX - r.left) / r.width) * (w.xmax - w.xmin),
      y = w.ymax - ((ev.clientY - r.top) / r.height) * (w.ymax - w.ymin);
    G.res = null;
    note = '';
    if (G.free) G.free = { x: clean(x), y: clean(y) };
    else {
      const fs = funcs();
      if (!Array.isArray(fs) || !fs.length) {
        G.free = { x: clean(x), y: clean(y) };
        return draw();
      }
      if (!G.tr) {
        G.tr = true;
        if (!fs.some((o) => o.i === G.fi)) G.fi = fs[0]!.i;
      }
      let best = G.fi,
        bd = Infinity; // the curve nearest the tap
      if (!G.flow || G.flow.kind !== 'inter' || G.flow.step === 2)
        fs.forEach((o) => {
          const d = Math.abs(o.f(x) - y);
          if (d < bd) {
            bd = d;
            best = o.i;
          }
        });
      G.fi = best;
      G.x = clean(w.xmin + Math.round((x - w.xmin) / dx()) * dx());
    }
    draw();
  });
  calcEl.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if ((ev.target as HTMLElement).closest('button') && (ev.key === 'Enter' || ev.key === ' ')) return; // a key reached with Tab: the browser presses it
    const map: Record<string, string> = {
      Enter: 'enter',
      Delete: 'del',
      Escape: 'clear',
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      Home: 'bol',
      End: 'eol',
    };
    let n = map[ev.key];
    if (ev.key === 'Backspace') n = 'back';
    if (n) {
      ev.preventDefault();
      mod = mod === 'lock' ? 'lock' : '';
      note = '';
      wasDone = justDone;
      justDone = false;
      act(n);
      return draw();
    }
    if (ev.key.length !== 1) return;
    ev.preventDefault();
    let c = ev.key;
    if (c === ' ') return;
    if (c === '*') c = '×';
    else if (c === '-') c = '−';
    else if (c === 'x') c = scr === 'yeq' ? 'X' : '×';
    note = '';
    wasDone = justDone;
    justDone = false;
    text(c);
    draw();
  });
  calcEl.addEventListener('paste', (ev) => {
    const t = ev.clipboardData && ev.clipboardData.getData('text');
    if (!t) return;
    ev.preventDefault();
    text(
      t
        .replace(/[\r\n\t]+/g, ' ')
        .trim()
        .slice(0, 200),
    );
    draw();
  });
  if (window.ResizeObserver)
    new ResizeObserver(() => {
      if (scr === 'graph' && root.isConnected) plot();
    }).observe(cv);
  root.querySelector('.cx-page')!.addEventListener('click', (ev) => {
    const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-copy]');
    if (!c) return;
    const t = c.dataset.copy!,
      done = () => {
        c.textContent = 'Copied';
        setTimeout(() => {
          c.textContent = 'Copy';
        }, 1400);
      };
    try {
      navigator.clipboard.writeText(t).then(done, () => window.VIEWS.toast('Couldn’t copy'));
    } catch {
      window.VIEWS.toast('Couldn’t copy');
    }
  });
  // ---- shortcuts above the keys: the model, decimals or fractions, percent of, and large keys
  const page0 = root.querySelector('.cx-page')!;
  /** the last answer shown again in a form: 'dec' or 'frac' (it stays where it is on the screen) */
  function reshow(form: string) {
    const h = st.hist[0];
    if (!h || !ans) return false;
    const was = h.r;
    h.r = screenVal(ans, false, form);
    if (last && last.value) last.answer = answer(last.value, form === 'dec' ? 'always' : false);
    panels();
    persist();
    return h.r !== was;
  }
  /** the Evo's ◄► key: the last answer switches between a fraction and a decimal */
  function switchAnswer() {
    if (scr !== 'home') goHome();
    if (scr !== 'home') return;
    const h = st.hist[0];
    if (!h || !ans || !st.shown) {
      note = 'Work something out first. Then ◄► switches the answer between a fraction and a decimal.';
      live(note);
      return;
    }
    if (!ans.q) {
      note = 'This answer has no exact fraction, so it stays a decimal.';
      live(note);
      return;
    }
    if (ans.d === 1n) {
      note = 'A whole number has no fraction form.';
      live(note);
      return;
    }
    if (!reshow(/\//.test(h.r) ? 'dec' : 'frac')) {
      note = 'This fraction is too long to show on the screen. Every form shows it.';
      live(note);
      return;
    }
    live(`${h.r}`);
  }
  /** Decimal or Fraction above the calculator: how answers come out from now on, the last one included */
  function setForm(form: string) {
    st.am = form;
    save(st);
    if (ans && ans.q && ans.d !== 1n && st.shown) reshow(form);
    live(form === 'dec' ? 'Answers come out as decimals.' : 'Answers come out as fractions when they can.');
  }
  /** 2nd clear on the Evo: brings back what the last clear took away, once */
  function undoClear() {
    const u = undo;
    if (!u || u.scr !== (scr === 'yeq' ? 'yeq' : scr === 'home' ? 'home' : '')) {
      note = 'Nothing to undo. 2nd clear brings back what clear just took away.';
      live(note);
      return;
    }
    undo = null;
    if (u.scr === 'home') {
      if (u.s !== undefined) {
        ent.s = u.s;
        ent.p = u.p;
      } else {
        st.shown = Math.min(u.shown, st.hist.length);
        persist();
      }
    } else {
      yi = u.i;
      st.ys[yi] = u.s;
      ye = { s: u.s, p: u.s.length };
      yon = false;
      persist();
    }
  }
  /** the model: its keypad, as printed on the real one */
  function setModel(m: string) {
    if (!MODELS[m] || m === st.model) return;
    st.model = m;
    save(st);
    mod = '';
    undo = null;
    calcEl.classList.toggle('evo', m === 'evo');
    calcEl.setAttribute('aria-label', 'Calculator, ' + MODELS[m]);
    root.querySelector('.cx-keys')!.innerHTML = keysHtml(m);
    root
      .querySelectorAll<HTMLElement>('[data-model]')
      .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.model === m)));
    tips();
    live(`Keys laid out like the ${MODELS[m]}.`);
    draw();
  }
  root.querySelector('#cx-model')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-model]');
    if (b) {
      stopDemo();
      setModel(b.dataset.model!);
    }
  });
  root.querySelector('#cx-am')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-am]');
    if (!b) return;
    stopDemo();
    note = '';
    setForm(b.dataset.am!);
    draw();
    if (fine) calcEl.focus({ preventScroll: true });
  });
  function percentOf() {
    if (scr !== 'home' && scr !== 'yeq') goHome();
    if (scr === 'home' && !ent.s.trim() && !justDone) {
      note = 'Type the percent, then % of, then the number: 20 % of 50 is 10.';
      live(note);
    }
    if (scr === 'home' && justDone && !ent.s) {
      ins(ent, 'Ans');
    }
    justDone = false;
    wasDone = false;
    text('% of ');
  }
  root.querySelector('.cx-bar')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-x]');
    if (!b) return;
    stopDemo();
    note = '';
    mod = mod === 'lock' ? 'lock' : '';
    if (b.dataset.x === 'pct') percentOf();
    else if (b.dataset.x === 'large') {
      st.large = !st.large;
      save(st);
      page0.classList.toggle('cx-large', st.large);
      b.setAttribute('aria-pressed', String(st.large));
    }
    draw();
    if (fine) calcEl.focus({ preventScroll: true });
  });

  // ---- history to search, and the numbers stored in letters
  let memTab = 'hist',
    memFind = '';
  const memBody = root.querySelector<HTMLElement>('#cx-mem-body')!;
  const fold = (t: string) => String(t).toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '');
  function memPanel() {
    root.querySelectorAll<HTMLElement>('[data-mem]').forEach((b) => {
      const on = b.dataset.mem === memTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    if (memTab === 'hist') {
      const q = fold(memFind),
        hits = st.hist
          .map((h, k) => ({ h, k }))
          .filter(({ h }) => !q || fold(h.e).includes(q) || fold(h.r).includes(q));
      const find = memBody.querySelector('#cx-find');
      if (!find || !!memBody.querySelector('#cx-hist-clear') !== st.hist.length > 0)
        memBody.innerHTML = `<div class="cx-find-row">${H.searchBox({ id: 'cx-find', label: 'Search your history', placeholder: 'Search', value: memFind })}${st.hist.length ? '<button type="button" class="btn sm ghost" id="cx-hist-clear">Clear</button>' : ''}</div><div id="cx-hist-list"></div>`;
      const box = memBody.querySelector('#cx-hist-list')!;
      box.innerHTML = !st.hist.length
        ? '<p class="small muted" style="margin:0">Nothing worked out yet. Each calculation and its answer is kept here, newest first.</p>'
        : !hits.length
          ? `<p class="small muted" style="margin:0">Nothing in your history matches “${esc(memFind)}”.</p>`
          : `<ol class="cx-hist">${hits
              .slice(0, 40)
              .map(
                ({ h, k }) =>
                  `<li><button type="button" class="cx-he" data-he="${k}" title="Put this calculation on the entry line">${echoOf(h.e)}</button><button type="button" class="cx-hr" data-hr="${k}" title="Put this answer on the entry line">= ${valHtml(h.r.replace(/^[=≈]\s*/, ''))}</button></li>`,
              )
              .join(
                '',
              )}</ol>${hits.length > 40 ? `<p class="tiny muted" style="margin:6px 0 0">The newest 40 of ${hits.length} are shown. Search to find older ones.</p>` : ''}<p class="tiny muted" style="margin:8px 0 0">Tap a calculation or an answer to use it again.</p>`;
      return;
    }
    const letters = Object.keys(vars).sort(
      (a, b) => ((a === 'θ') as unknown as number) - ((b === 'θ') as unknown as number) || a.localeCompare(b),
    );
    const row = (name: string, v: CalcValue, del: boolean) =>
      `<li><span class="cx-vn">${name}</span><span class="cx-vv">${valHtml(screenVal(v))}</span><button type="button" class="btn sm" data-use="${name}" aria-label="Use ${name}">Use</button>${del ? `<button type="button" class="iconbtn sm" data-unstore="${name}" aria-label="Forget ${name}">${ICONS.svg('close', 18)}</button>` : '<span></span>'}</li>`;
    memBody.innerHTML =
      (letters.length || ans
        ? `<ul class="cx-vars">${ans ? row('Ans', ans, false) : ''}${letters.map((k) => row(k, vars[k]!, true)).join('')}</ul>`
        : '') +
      (letters.length
        ? ''
        : '<p class="small muted" style="margin:8px 0 0">No letters hold a number yet. To store 5 in A: type 5, press <b>sto→</b>, then <b>alpha</b> and <b>math</b> (the A key), then <b>enter</b>.</p>');
  }
  root.querySelector('.cx-mem')!.addEventListener('click', (ev) => {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-mem]'),
      he = (ev.target as HTMLElement).closest<HTMLElement>('[data-he]'),
      hr = (ev.target as HTMLElement).closest<HTMLElement>('[data-hr]'),
      use = (ev.target as HTMLElement).closest<HTMLElement>('[data-use]'),
      un = (ev.target as HTMLElement).closest<HTMLElement>('[data-unstore]');
    if (t) {
      memTab = t.dataset.mem!;
      memBody.innerHTML = '';
      memPanel();
      return;
    }
    if ((ev.target as HTMLElement).closest('#cx-hist-clear')) {
      st.hist = [];
      st.shown = 0;
      persist();
      memBody.innerHTML = '';
      memPanel();
      draw();
      return;
    }
    if (un) {
      delete vars[un.dataset.unstore!];
      persist();
      memPanel();
      return;
    }
    if (!he && !hr && !use) return;
    stopDemo();
    if (scr !== 'home') goHome();
    if (scr !== 'home') return draw();
    const h = he ? st.hist[Number(he.dataset.he)] : hr ? st.hist[Number(hr.dataset.hr)] : null;
    if (he && h) ins(ent, h.e);
    else if (hr && h) ins(ent, h.r.replace(/^[=≈]\s*/, ''));
    else if (use) ins(ent, use.dataset.use!);
    justDone = false;
    sel = -1;
    draw();
    if (fine) calcEl.focus({ preventScroll: true });
    else calcEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  memBody.addEventListener('input', (ev) => {
    if ((ev.target as HTMLInputElement).id === 'cx-find') {
      memFind = (ev.target as HTMLInputElement).value;
      memPanel();
    }
  });

  // ---- lessons the calculator plays by itself
  let demoRun = 0;
  const stopDemo = () => {
    demoRun++;
    root.querySelectorAll('.cx-k.cx-demo, .cx-arrow.cx-demo').forEach((b) => b.classList.remove('cx-demo'));
    root.querySelectorAll('[data-demo]').forEach((b) => b.classList.remove('on'));
  };
  async function demo(name: string) {
    const D = Object.assign({}, DEMOS[name]),
      run = ++demoRun,
      list = root.querySelector<HTMLElement>('#cx-demo-steps')!,
      btn = root.querySelector(`[data-demo="${name}"]`);
    if (st.model === 'evo' && D.evo) D.steps = D.evo;
    root.querySelectorAll('[data-demo]').forEach((b) => b.classList.toggle('on', b === btn));
    const says = D.steps.filter((x) => x[1]);
    list.hidden = false;
    list.innerHTML = says.map((x) => `<li>${esc(x[1])}</li>`).join('');
    mod = '';
    note = '';
    draw();
    if (!fine) calcEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    let at = -1;
    for (const [k, why] of D.steps) {
      if (run !== demoRun || !root.isConnected) return;
      if (why) {
        at++;
        list.querySelectorAll('li').forEach((li, i) => li.classList.toggle('on', i === at));
        live(why);
      }
      const key = root.querySelector(`[data-k="${k === 'quit' ? 'mode' : k}"]`);
      if (key) key.classList.add('cx-demo');
      await new Promise((r) => setTimeout(r, why ? 900 : 420));
      if (run !== demoRun) return;
      if (key) key.classList.remove('cx-demo');
      if (k === 'quit') {
        mod = '';
        goHome();
        draw();
      } else if (k === 'y1') {
        st.ys[yi] = ye.s;
        yi = 0;
        ye = { s: st.ys[0]!, p: st.ys[0]!.length };

        yon = false;
        draw();
      } // y= opens on Y1, as on the classroom calculator
      else press(k);
    }
    list.querySelectorAll('li').forEach((li) => li.classList.remove('on'));
    root.querySelectorAll('[data-demo]').forEach((b) => b.classList.remove('on'));
  }
  root.querySelector('.cx-demos')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-demo]');
    if (b) {
      stopDemo();
      demo(b.dataset.demo!);
    }
  });
  calcEl.addEventListener(
    'pointerdown',
    (ev) => {
      if (ev.isTrusted) stopDemo();
    },
    true,
  );
  calcEl.addEventListener(
    'keydown',
    (ev) => {
      if (ev.isTrusted) stopDemo();
    },
    true,
  );
  root.__demo = demo;

  const how = root.querySelector('#cx-how');
  if (how) {
    const close = () => {
      st.seenHow = true;
      save(st);
      how.remove();
      if (fine) calcEl.focus({ preventScroll: true });
    };
    how.querySelector('#cx-how-ok')!.addEventListener('click', close);
    how.querySelector('#cx-how-try')!.addEventListener('click', () => {
      close();
      ent.s = '1/3+1/4';
      ent.p = ent.s.length;
      enterHome();
      draw();
    });
  }

  if (st.hist.length) {
    const r = run(st.hist[0]!.e);
    if (!r.error) last = r;
  } // the panels show the last answer again
  panels();
  if (start) {
    ent.s = String(start);
    ent.p = ent.s.length;
    enterHome();
  }
  if (st.openGraph) {
    delete st.openGraph;
    save(st);
    const fs = checkGraph();
    if (fs) openGraph(false);
    note = 'Your graphs from the graphing calculator are in Y=.';
  }
  draw();
  if (fine) calcEl.focus({ preventScroll: true });
  if (!start)
    H.tutorCtx({
      notes:
        'The student is on the calculator, laid out like a graphing calculator, which keeps fractions exact and shows the order of operations step by step.',
    });
}

/* ---- a calculator answer, offered in a practice question's answer box. The learner works something out here,
   goes back to the question, and the box offers it (once) for the next half hour. */
let fresh: { text: string; at: number } | null = null;
/** an answer as a practice answer box reads it: 7/12, −3, 0.75 or a decimal to 10 digits */
function forAnswerBox(v: CalcValue | null | undefined, shown?: string): string {
  const t = String(shown || '').replace(/^[=≈]\s*/, '');
  if (/^−?(\d{1,3}(,\d{3})*|\d+)(\.\d+)?$|^−?\d+\/\d+$/.test(t)) return t.replace(/,/g, '');
  if (v && v.q) return (v.n < 0n ? '−' : '') + babs(v.n) + (v.d === 1n ? '' : '/' + v.d);
  return v ? String(Number(num(v).toPrecision(10))).replace('-', '−') : '';
}
function offer(ev: FocusEvent) {
  const inp = ev.target as HTMLInputElement;
  if (!inp || inp.id !== 'ans' || !inp.classList || !inp.classList.contains('ans-input')) return;
  if (!fresh || Date.now() - fresh.at > 30 * 60 * 1000 || !fresh.text || fresh.text.length > 16) return; // a practice answer is never that long
  if (!document.getElementById('pad-toggle') && !document.getElementById('ans-pad')) return; // only where the answer is a number
  const row = inp.closest('.ans-row');
  if (!row || (row.nextElementSibling && row.nextElementSibling.classList.contains('cx-useans'))) return;
  row.insertAdjacentHTML(
    'afterend',
    `<div class="cx-useans"><button type="button" class="chip-btn">Use ${esc(fresh.text)} from the calculator</button></div>`,
  );
  const box = row.nextElementSibling!;
  box.querySelector('button')!.addEventListener('click', () => {
    if (!fresh) {
      box.remove();
      return;
    }
    inp.value = fresh.text;
    fresh = null;
    box.remove();
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.focus();
  });
}
document.addEventListener('focusin', offer);

/** lines from the graphing page go into Y=, and the calculator opens on their graph */
function receive(ys: string[]) {
  const st = load();
  st.ys = ys.slice(0, 6).map((y) => String(y).slice(0, 120));
  while (st.ys.length < 6) st.ys.push('');
  st.on = st.ys.map((y) => !!y);
  st.openGraph = true;
  save(st);
}
export const CALCULATOR = { page, calc, parse, answer, compile, receive, exactOf, forAnswerBox, offered: () => fresh };
window.CALCULATOR = CALCULATOR;
