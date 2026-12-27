/* AMC 12. New practice problems in the style of the AMC 12, the 25-question, 75-minute multiple-choice contest for
   students in grade 12 and below: algebra and functions, trigonometry and complex numbers, counting and
   probability, number theory, geometry, and sequences. Every problem is written here from scratch; none is taken
   from a contest. Like the real contest, every question has five choices, and numeric choices are listed from
   least to greatest. verify() works each answer out again another way: by finding the actual roots, listing every
   case, multiplying out with BigInt, searching numerically for a minimum, or rebuilding a figure in coordinates,
   then reads the value of the choice the learner sees. */
import { ACADEMY as A } from '../core/content.ts';
import { M } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import type { Course, Question } from '../core/types.ts';

/** a choice: its value and how it is written */
type Cand = { v: number; h: string };
/** a fraction as [numerator, denominator], denominator positive */
type Q = [number, number];
/** a complex number as [real, imaginary] */
type Cx = [number, number];
type Choice = { type: 'choice'; answer: string; choices: string[]; keepOrder: true };

(function () {
  const F = M.frac,
    N = M.n,
    V = M.v;
  const NAMES = [
    'Ana',
    'Ben',
    'Chloe',
    'Dev',
    'Ella',
    'Finn',
    'Grace',
    'Hugo',
    'Iris',
    'Jai',
    'Kai',
    'Lena',
    'Milo',
    'Nora',
    'Omar',
    'Ravi',
    'Sara',
    'Theo',
    'Uma',
    'Zoe',
  ];
  const p = (s: string) => `<p>${s}</p>`;
  const example = (title: string, body: string) =>
    `<div class="example"><div class="ex-title">${title}</div>${body}</div>`;
  const big = (s: string) => `<div class="big">${s}</div>`;
  const X = V('x'),
    Y = V('y'),
    Z = V('z'),
    I = V('i');
  const gcd = M.gcd;
  const sq = (b: string | number) => M.sup(typeof b === 'number' ? N(b) : b, 2);
  const WORD = [
    'Zero',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
  ];
  /** a number to follow an operator: negatives in parentheses */
  const par = (x: number) => (x < 0 ? `(${N(x)})` : N(x));
  const key = (h: string) => A.normText(A.stripTags(h));
  const isSquare = (n: number) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
  const choose = (n: number, k: number) => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let t = 1; t <= k; t++) r = (r * (n - k + t)) / t;
    return Math.round(r);
  };
  const fact = (n: number) => {
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  /** every ordering of 0 … n−1 (for brute-force checks) */
  function perms(n: number): number[][] {
    const out: number[][] = [];
    const walk = (cur: number[], used: boolean[]) => {
      if (cur.length === n) {
        out.push(cur.slice());
        return;
      }
      for (let i = 0; i < n; i++)
        if (!used[i]) {
          used[i] = true;
          cur.push(i);
          walk(cur, used);
          cur.pop();
          used[i] = false;
        }
    };
    walk([], []);
    return out;
  }

  /* ---------- fractions ---------- */
  const fq = (n: number, d = 1): Q => M.simp(n, d);
  const qa = (a: Q, b: Q) => fq(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  const qs = (a: Q, b: Q) => fq(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  const qm = (a: Q, b: Q) => fq(a[0] * b[0], a[1] * b[1]);
  const qd = (a: Q, b: Q) => fq(a[0] * b[1], a[1] * b[0]);
  const qk = (k: number, a: Q) => fq(k * a[0], a[1]);
  const qt = (a: Q) => M.fracText(a[0], a[1]);

  /* ---------- complex numbers, for checking ---------- */
  const cadd = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
  const csub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
  const cmul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a: Cx, b: Cx): Cx => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };
  const csqrt = (a: Cx): Cx => {
    const r = Math.hypot(a[0], a[1]);
    return [Math.sqrt(Math.max(0, (r + a[0]) / 2)), (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2))];
  };
  const cis = (t: number): Cx => [Math.cos(t), Math.sin(t)];
  /** both roots of a x² + b x + c = 0, real or not */
  const quadRoots = (a: number, b: number, c: number): [Cx, Cx] => {
    const s = csqrt([b * b - 4 * a * c, 0]);
    return [cdiv(cadd([-b, 0], s), [2 * a, 0]), cdiv(csub([-b, 0], s), [2 * a, 0])];
  };
  const DEG = Math.PI / 180;

  /* ---------- writing choices ---------- */
  const int = (k: number): Cand => ({ v: k, h: N(k) });
  const fr = (a: Q): Cand => {
    const [n, d] = fq(a[0], a[1]);
    return { v: n / d, h: F(n, d) };
  };
  /** n = k² m with m square-free: [k, m] */
  function sqf(n: number): [number, number] {
    if (!Number.isSafeInteger(n) || n > 1e12) return [1, n]; // not a whole number (or too big to factor quickly)
    let k = 1,
      m = n;
    for (let f = 2; f * f <= m; f++)
      while (m % (f * f) === 0) {
        m /= f * f;
        k *= f;
      }
    return [k, m];
  }
  /** a√b over c, simplified, from the square root of a fraction: √(n/d) */
  /** a whole number that floating point has nudged (45.000000001 from squaring a square root) back to whole */
  const whole = (x: number) => (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : x);
  function surd(n: number, d = 1): Cand {
    const [a, b] = fq(whole(n), whole(d));
    if (a === 0) return { v: 0, h: N(0) };
    const [k, m] = sqf(a * b),
      g = gcd(k, b),
      top = k / g,
      den = b / g;
    const root = (top === 1 ? '' : N(top)) + M.sqrt(m);
    return { v: Math.sqrt(n / d), h: m === 1 ? F(top, den) : den === 1 ? root : F(root, den) };
  }
  /** a radical times π: (a√b / c)π, from √(n/d) */
  function surdPi(n: number, d = 1): Cand {
    const [a, b] = fq(whole(n), whole(d)),
      [k, m] = sqf(a * b),
      g = gcd(k, b),
      top = k / g,
      den = b / g;
    const head = (top === 1 ? '' : N(top)) + (m === 1 ? '' : M.sqrt(m)) + 'π';
    return { v: Math.sqrt(n / d) * Math.PI, h: den === 1 ? head : F(head, den) };
  }
  /** 1, −1, 2, −2, 3, … */
  const step = (k: number) => (k % 2 ? 1 : -1) * Math.ceil(k / 2);
  const intFill =
    (a: number, by = 1, min = -Infinity) =>
    (k: number): Cand | null => {
      const v = a + step(k) * by;
      return v >= min ? int(v) : null;
    };
  const fracFill =
    (a: Q, min = -Infinity) =>
    (k: number): Cand | null => {
      const c = fr([a[0] + step(k) * (a[1] === 1 ? 1 : Math.max(1, Math.round(a[1] / 6))), a[1]]);
      return c.v >= min ? c : null;
    };
  /** the answer's spot, A to E (0 to 4), worked out from the question's own numbers: evenly spread, and the same
      every time for the same question */
  const spotFor = (text: string) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    return h % 5;
  };
  /** five choices as the AMC lists them: the answer and four wrong ones, least to greatest. Sorted choices would put
      the answer in the middle most of the time, so its spot is picked first; each side takes its own real mistakes
      first and nearby values from fill() only when it runs out, and a spot with no room moves to the nearest one
      that has room */
  function five(ans: Cand, wrongs: (Cand | null)[], fill: (k: number) => Cand | null): Choice {
    // each choice's key is worked out once: fill() can offer hundreds of values, and comparing every new one with
    // all the earlier ones' keys made a question take tens of milliseconds
    const seen = [ans.v],
      keys = new Set([key(ans.h)]);
    const fresh = (c: Cand | null): c is Cand => {
      if (!c || !isFinite(c.v)) return false;
      const k = key(c.h);
      if (keys.has(k) || !seen.every((v) => Math.abs(v - c.v) > 1e-4 * Math.max(1, Math.abs(c.v)))) return false;
      seen.push(c.v);
      keys.add(k);
      return true;
    };
    const below: Cand[] = [],
      above: Cand[] = [];
    for (const w of wrongs) if (fresh(w)) (w.v < ans.v ? below : above).push(w);
    const nearBelow: Cand[] = [],
      nearAbove: Cand[] = [];
    for (let k = 1; k < 500 && (nearBelow.length < 4 || nearAbove.length < 4); k++) {
      const c = fill(k);
      if (fresh(c)) (c.v < ans.v ? nearBelow : nearAbove).push(c);
    }
    nearBelow.sort((a, b) => b.v - a.v);
    nearAbove.sort((a, b) => a.v - b.v);
    const spot = spotFor(ans.h + '|' + wrongs.map((w) => (w ? w.h : '')).join('|')),
      fits = [0, 1, 2, 3, 4].filter(
        (nb) => nb <= below.length + nearBelow.length && 4 - nb <= above.length + nearAbove.length,
      );
    if (!fits.length) throw new Error('could not find five different choices');
    const nb = fits.reduce((best, x) => (Math.abs(x - spot) < Math.abs(best - spot) ? x : best));
    const side = (mistakes: Cand[], near: Cand[], k: number) => [
      ...mistakes.slice(0, k),
      ...near.slice(0, k - Math.min(k, mistakes.length)),
    ];
    const out = [ans, ...side(below, nearBelow, nb), ...side(above, nearAbove, 4 - nb)];
    out.sort((a, b) => a.v - b.v);
    return { type: 'choice', answer: ans.h, choices: out.map((c) => c.h), keepOrder: true };
  }

  /* ---------- reading choices ---------- */
  /** the value of a choice as the learner reads it: numbers, stacked fractions, square roots, π, powers, brackets */
  function val(html: string): number {
    const s = M.untag(
      String(html)
        .replace(/<span class="frac"><span class="num">/g, '((')
        .replace(/<\/span><span class="den">/g, ')/(')
        .replace(/<span class="sqrt">√<span class="rad">/g, 'r((')
        .replace(/<\/span><\/span>/g, '))')
        .replace(/<sup>/g, '^(')
        .replace(/<\/sup>/g, ')'),
    )
      .replace(/−/g, '-')
      .replace(/(\d),(?=\d{3})/g, '$1')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/\s+/g, '');
    let i = 0;
    const atom = (): number => {
      const c = s[i];
      if (c === '(') {
        i++;
        const v = expr();
        return s[i++] === ')' ? v : NaN;
      }
      if (c === 'r') {
        i++;
        return Math.sqrt(atom());
      }
      if (c === 'π') {
        i++;
        return Math.PI;
      }
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (!m) return NaN;
      i += m[0].length;
      return Number(m[0]);
    };
    const power = (): number => {
      const b = atom();
      if (s[i] === '^') {
        i++;
        return b ** unary();
      }
      return b;
    };
    const unary = (): number => {
      if (s[i] === '-') {
        i++;
        return -unary();
      }
      return power();
    };
    const term = (): number => {
      let v = unary();
      for (;;) {
        const c = s[i];
        if (c === '*' || c === '/') {
          i++;
          const t = unary();
          v = c === '*' ? v * t : v / t;
        } else if (c !== undefined && /[\d(rπ]/.test(c)) v *= power();
        else return v;
      }
    };
    const expr = (): number => {
      let v = term();
      while (s[i] === '+' || s[i] === '-') {
        const op = s[i++];
        const t = term();
        v = op === '+' ? v + t : v - t;
      }
      return v;
    };
    const v = expr();
    return i === s.length ? v : NaN;
  }
  /** the last step of every verify(): the value of the choice picked, against the value worked out again */
  function same(q: { answer: unknown }, want: number, tol = 1e-9): true | string {
    const got = val(String(q.answer));
    if (!isFinite(want)) return `the check could not work out a value (${want})`;
    return Math.abs(got - want) <= tol * Math.max(1, Math.abs(want))
      ? true
      : `worked out ${want}, but the answer reads ${got}`;
  }
  /** the least value of a function that falls and then rises on [lo, hi] (golden-section search) */
  function least(f: (x: number) => number, lo: number, hi: number): number {
    const g = (Math.sqrt(5) - 1) / 2;
    let a = lo,
      b = hi;
    for (let k = 0; k < 160; k++) {
      const c = b - g * (b - a),
        d = a + g * (b - a);
      if (f(c) < f(d)) b = d;
      else a = c;
    }
    return f((a + b) / 2);
  }

  const COURSE: Course = {
    id: 'amc-12',
    title: 'AMC 12',
    subject: 'High school',
    area: 'prep',
    added: '2026-12-22',
    grade: 12,
    icon: 'A12',
    hue: 215,
    blurb:
      'New practice problems in the style of the AMC 12, the 25-question, 75-minute multiple-choice contest for students in grade 12 and below that students take at schools across California and the country. Every problem is written here from scratch.',
    exam: {
      n: 25,
      minutes: 75,
      name: 'AMC 12',
      score: 'amc12',
      /* the real contest's mix, from the AMC 12A and 12B of 2022–2025 (200 problems): trigonometry, complex numbers,
         logarithms and polynomials in the middle, solids, roots of unity and functions late. The AMC 12 shares 10 to
         13 problems with the same year's AMC 10, mostly early ones, so those entries are AMC 10 skills, as on the
         real test. A list takes turns from test to test. */
      blueprint: [
        'amc10.percents-ratios',
        ['amc10.word-equations', 'amc10.rates-work'],
        ['amc10.divisors', 'amc12.divisor-functions'],
        'amc10.statistics',
        'amc10.logic',
        'amc12.logarithms',
        ['amc12.coordinate-geometry', 'amc12.conics'],
        ['amc10.arrangements', 'amc12.stars-bars'],
        ['amc10.arithmetic-geometric', 'amc12.recursive-sequences', 'amc12.series'],
        'amc12.modular-powers',
        'amc12.optimization',
        'amc10.circles',
        'amc12.complex',
        'amc12.vieta',
        'amc12.trig-identities',
        ['amc10.diophantine', 'amc12.digits-floor', 'amc10.bases'],
        ['amc10.probability', 'amc12.conditional-probability', 'amc12.expected-value'],
        ['amc10.polygons', 'amc10.exponents'],
        'amc12.triangle-laws',
        'amc12.solids',
        'amc12.triangle-radii',
        'amc12.roots-of-unity',
        'amc10.geometric-probability',
        ['amc10.arrangements', 'amc12.inclusion-exclusion'],
        'amc12.functions',
      ],
      bands: [10, 20],
    },
    units: [
      {
        id: 'algebra',
        title: 'Algebra and functions',
        blurb: "Vieta's formulas, logarithms, functional equations, and finding a least or greatest value.",
        skills: ['amc12.vieta', 'amc12.logarithms', 'amc12.functions', 'amc12.optimization'],
      },
      {
        id: 'trig-complex',
        title: 'Trigonometry and complex numbers',
        blurb: 'Exact trig values and identities, the laws of sines and cosines, complex numbers and roots of unity.',
        skills: ['amc12.trig-identities', 'amc12.triangle-laws', 'amc12.complex', 'amc12.roots-of-unity'],
      },
      {
        id: 'counting-probability',
        title: 'Counting and probability',
        blurb: 'Stars and bars, inclusion and exclusion, conditional probability, and expected value.',
        skills: [
          'amc12.stars-bars',
          'amc12.inclusion-exclusion',
          'amc12.conditional-probability',
          'amc12.expected-value',
        ],
      },
      {
        id: 'number-theory',
        title: 'Number theory',
        blurb: 'Remainders of huge powers, counting and adding divisors, digits, and floor functions.',
        skills: ['amc12.modular-powers', 'amc12.divisor-functions', 'amc12.digits-floor'],
      },
      {
        id: 'geometry',
        title: 'Geometry',
        blurb: 'Circles and lines in coordinates, parabolas and ellipses, solids, and the circles of a triangle.',
        skills: ['amc12.coordinate-geometry', 'amc12.conics', 'amc12.solids', 'amc12.triangle-radii'],
      },
      {
        id: 'sequences',
        title: 'Sequences and series',
        blurb: 'Geometric series and their cousins, and recursive sequences that repeat or have a formula.',
        skills: ['amc12.series', 'amc12.recursive-sequences'],
      },
    ],
  };
  A.course(COURSE);

  /* ---------- Unit 1: algebra and functions ---------- */
  const R = V('r'),
    S = V('s'),
    T = V('t');
  type Sym = { e1: Q; e2: Q; e3: Q };
  type VietaAsk = {
    say: (k: number) => string;
    val: (e: Sym, k: number) => Q;
    wrong: (e: Sym, k: number) => (Q | null)[];
    how: (k: number) => string;
    from: (z: Cx[], k: number) => Cx;
  };
  const Q1: Q = [1, 1],
    Q2: Q = [2, 1],
    Q3: Q = [3, 1],
    Q4: Q = [4, 1];
  const neg = (a: Q): Q => [-a[0], a[1]];
  const inv = (a: Q): Q | null => (a[0] === 0 ? null : fq(a[1], a[0]));
  const csum = (z: Cx[], f: (w: Cx) => Cx) => z.reduce<Cx>((s, w) => cadd(s, f(w)), [0, 0]);
  const cpow = (w: Cx, n: number) => {
    let r: Cx = [1, 0];
    for (let k = 0; k < n; k++) r = cmul(r, w);
    return r;
  };
  const shiftCube = (e: Sym, k: number, sg: number): Q =>
    // (k − r)(k − s)(k − t) when sg = −1; (k + r)(k + s)(k + t) when sg = 1
    qa(qa(fq(k ** 3), qk(sg * k * k, e.e1)), qa(qk(k, e.e2), qk(sg, e.e3)));
  const VIETA: Record<string, VietaAsk> = {
    squares: {
      say: () => `${sq(R)} + ${sq(S)} + ${sq(T)}`,
      val: (e) => qs(qm(e.e1, e.e1), qk(2, e.e2)),
      wrong: (e) => [qa(qm(e.e1, e.e1), qk(2, e.e2)), qs(qm(e.e1, e.e1), e.e2), qs(e.e1, qk(2, e.e2))],
      how: () => `${sq(R)} + ${sq(S)} + ${sq(T)} = (${R} + ${S} + ${T})² − 2(${R}${S} + ${S}${T} + ${T}${R}).`,
      from: (z) => csum(z, (w) => cmul(w, w)),
    },
    recip: {
      say: () => `${F(1, R)} + ${F(1, S)} + ${F(1, T)}`,
      val: (e) => qd(e.e2, e.e3),
      wrong: (e) => [neg(qd(e.e2, e.e3)), e.e2[0] ? qd(e.e3, e.e2) : null, qd(e.e1, e.e3), neg(qd(e.e1, e.e3))],
      how: () =>
        `Over a common denominator, ${F(1, R)} + ${F(1, S)} + ${F(1, T)} = ${F(`${R}${S} + ${S}${T} + ${T}${R}`, `${R}${S}${T}`)}.`,
      from: (z) => csum(z, (w) => cdiv([1, 0], w)),
    },
    shift: {
      say: (k) => `(${N(k)} − ${R})(${N(k)} − ${S})(${N(k)} − ${T})`,
      val: (e, k) => shiftCube(e, k, -1),
      wrong: (e, k) => [neg(shiftCube(e, k, -1)), shiftCube(e, k, 1), neg(shiftCube(e, k, 1))],
      how: (k) =>
        `If the polynomial is ${V('a')}(${X} − ${R})(${X} − ${S})(${X} − ${T}), then putting ${X} = ${N(k)} gives ${V('a')} times the product you want. So evaluate the polynomial at ${N(k)} and divide by the leading coefficient.`,
      from: (z, k) => z.reduce<Cx>((s, w) => cmul(s, csub([k, 0], w)), [1, 0]),
    },
    cubes: {
      say: () => `${M.sup(R, 3)} + ${M.sup(S, 3)} + ${M.sup(T, 3)}`,
      val: (e) => qa(qs(qm(qm(e.e1, e.e1), e.e1), qk(3, qm(e.e1, e.e2))), qk(3, e.e3)),
      wrong: (e) => {
        const c = qm(qm(e.e1, e.e1), e.e1);
        return [
          qs(qs(c, qk(3, qm(e.e1, e.e2))), qk(3, e.e3)),
          qs(c, qk(3, qm(e.e1, e.e2))),
          qa(qa(c, qk(3, qm(e.e1, e.e2))), qk(3, e.e3)),
        ];
      },
      how: () =>
        `Use ${M.sup(R, 3)} + ${M.sup(S, 3)} + ${M.sup(T, 3)} = (${R} + ${S} + ${T})³ − 3(${R} + ${S} + ${T})(${R}${S} + ${S}${T} + ${T}${R}) + 3${R}${S}${T}.`,
      from: (z) => csum(z, (w) => cpow(w, 3)),
    },
    pairs: {
      say: () => `(${R} + ${S})(${S} + ${T})(${T} + ${R})`,
      val: (e) => qs(qm(e.e1, e.e2), e.e3),
      wrong: (e) => [qa(qm(e.e1, e.e2), e.e3), qm(e.e1, e.e2), qs(e.e3, qm(e.e1, e.e2))],
      how: () =>
        `With ${V('p')} = ${R} + ${S} + ${T}, each factor is ${V('p')} minus one root, so the product is (${V('p')} − ${R})(${V('p')} − ${S})(${V('p')} − ${T}) = (${R} + ${S} + ${T})(${R}${S} + ${S}${T} + ${T}${R}) − ${R}${S}${T}.`,
      from: (z) => {
        const [a, b, c] = z as [Cx, Cx, Cx];
        return cmul(cmul(cadd(a, b), cadd(b, c)), cadd(c, a));
      },
    },
    recipsq: {
      say: () => `${F(1, sq(R))} + ${F(1, sq(S))} + ${F(1, sq(T))}`,
      val: (e) => qd(qs(qm(e.e2, e.e2), qk(2, qm(e.e1, e.e3))), qm(e.e3, e.e3)),
      wrong: (e) => [
        qd(qa(qm(e.e2, e.e2), qk(2, qm(e.e1, e.e3))), qm(e.e3, e.e3)),
        qd(qm(e.e2, e.e2), qm(e.e3, e.e3)),
        qd(qs(qm(e.e2, e.e2), qk(2, qm(e.e1, e.e3))), e.e3),
        qd(qs(qm(e.e1, e.e1), qk(2, e.e2)), qm(e.e3, e.e3)),
      ],
      how: () =>
        `The numbers ${F(1, R)}, ${F(1, S)}, ${F(1, T)} have sum ${F(`${R}${S} + ${S}${T} + ${T}${R}`, `${R}${S}${T}`)} and pairwise products adding to ${F(`${R} + ${S} + ${T}`, `${R}${S}${T}`)}. Then the sum of squares is (sum)² − 2(pair sum).`,
      from: (z) => csum(z, (w) => cdiv([1, 0], cmul(w, w))),
    },
    cubes2: {
      say: () => `${M.sup(R, 3)} + ${M.sup(S, 3)}`,
      val: (e) => qs(qm(qm(e.e1, e.e1), e.e1), qk(3, qm(e.e1, e.e2))),
      wrong: (e) => {
        const c = qm(qm(e.e1, e.e1), e.e1);
        return [qa(c, qk(3, qm(e.e1, e.e2))), qs(c, qk(3, e.e2)), qs(c, qm(e.e1, e.e2))];
      },
      how: () => `${M.sup(R, 3)} + ${M.sup(S, 3)} = (${R} + ${S})³ − 3${R}${S}(${R} + ${S}).`,
      from: (z) => csum(z, (w) => cpow(w, 3)),
    },
    diff: {
      say: () => `(${R} − ${S})²`,
      val: (e) => qs(qm(e.e1, e.e1), qk(4, e.e2)),
      wrong: (e) => [qa(qm(e.e1, e.e1), qk(4, e.e2)), qs(qm(e.e1, e.e1), qk(2, e.e2)), qs(qk(4, e.e2), qm(e.e1, e.e1))],
      how: () => `(${R} − ${S})² = (${R} + ${S})² − 4${R}${S}.`,
      from: (z) => {
        const d = csub(z[0]!, z[1]!);
        return cmul(d, d);
      },
    },
    newq: {
      say: () => '',
      val: (e) => qa(qa(e.e2, Q2), inv(e.e2)!),
      wrong: (e) => [
        qa(e.e2, inv(e.e2)!),
        qa(qa(e.e2, Q1), inv(e.e2)!),
        qa(e.e2, Q2),
        neg(qa(qa(e.e2, Q2), inv(e.e2)!)),
      ],
      how: () =>
        `The constant term is the product of the roots: (${R} + ${F(1, S)})(${S} + ${F(1, R)}) = ${R}${S} + 1 + 1 + ${F(1, `${R}${S}`)}.`,
      from: (z) => {
        const [a, b] = z as [Cx, Cx];
        return cmul(cadd(a, cdiv([1, 0], b)), cadd(b, cdiv([1, 0], a)));
      },
    },
  };
  const symOf = (co: number[]): Sym =>
    co.length === 4
      ? { e1: fq(-co[1]!, co[0]), e2: fq(co[2]!, co[0]), e3: fq(-co[3]!, co[0]) }
      : { e1: fq(-co[1]!, co[0]), e2: fq(co[2]!, co[0]), e3: [0, 1] };
  type VietaP = { co: number[]; ask: string; k: number };
  function vietaQuestion(co: number[], ask: string, k: number): Question<VietaP> {
    const A1 = VIETA[ask]!,
      e = symOf(co),
      ans = A1.val(e, k),
      cubic = co.length === 4;
    const roots = cubic ? `${R}, ${S} and ${T}` : `${R} and ${S}`;
    const prompt =
      ask === 'newq'
        ? `Let ${R} and ${S} be the roots of the equation below. The quadratic ${sq(X)} + ${V('b')}${X} + ${V('c')} has roots ${R} + ${F(1, S)} and ${S} + ${F(1, R)}. What is ${V('c')}?${big(`${M.poly(co)} = 0`)}`
        : `Let ${roots} be the roots of the equation below. What is ${A1.say(k)}?${big(`${M.poly(co)} = 0`)}`;
    const sums = cubic
      ? `${R} + ${S} + ${T} = ${qt(e.e1)}, ${R}${S} + ${S}${T} + ${T}${R} = ${qt(e.e2)} and ${R}${S}${T} = ${qt(e.e3)}`
      : `${R} + ${S} = ${qt(e.e1)} and ${R}${S} = ${qt(e.e2)}`;
    return {
      prompt,
      ...five(
        fr(ans),
        A1.wrong(e, k).map((w) => (w ? fr(w) : null)),
        fracFill(ans),
      ),
      params: { co, ask, k },
      hints: [
        `You don't need the roots themselves. Vieta's formulas read the symmetric sums straight from the coefficients: ${sums}.`,
        A1.how(k),
        `Put the numbers in: <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function vietaCubic(rng: Rng, hard: boolean): Question<VietaP> {
    let r0: number, u: number, v: number;
    do {
      r0 = rng.nz(-5, 5);
      u = rng.int(-6, 6);
      v = rng.nz(-9, 9);
    } while (isSquare(u * u - 4 * v));
    const L = hard ? rng.pick([1, 2, 3]) : 1,
      co = [L, -L * (u + r0), L * (v + r0 * u), -L * r0 * v];
    const ask = rng.pick(hard ? ['cubes', 'pairs', 'recipsq', 'shift'] : ['squares', 'recip', 'shift']);
    let k = rng.pick([1, 2, 3, -1, -2]);
    while (k === r0) k++;
    return vietaQuestion(co, ask, k);
  }
  function vietaQuad(rng: Rng): Question<VietaP> {
    const co = [rng.pick([1, 1, 2, 3]), rng.nz(-9, 9), rng.nz(-9, 9)];
    return vietaQuestion(co, rng.pick(['cubes2', 'diff', 'newq']), 0);
  }
  A.skill<VietaP>({
    id: 'amc12.vieta',
    title: "Vieta's formulas",
    learn:
      p(
        `For a polynomial with leading coefficient ${V('a')}, the roots are tied to the coefficients. <b>For ${V('a')}${M.sup(X, 3)} + ${V('b')}${sq(X)} + ${V('c')}${X} + ${V('d')}: ${R} + ${S} + ${T} = −${F(V('b'), V('a'))}, ${R}${S} + ${S}${T} + ${T}${R} = ${F(V('c'), V('a'))}, and ${R}${S}${T} = −${F(V('d'), V('a'))}.</b> For a quadratic, the sum is −${F(V('b'), V('a'))} and the product is ${F(V('c'), V('a'))}.`,
      ) +
      p(
        `Contest problems rarely want the roots themselves, which may be messy or not even real. They ask for a symmetric expression, one that stays the same when you swap the roots. Rewrite it using the sum, the pair sum and the product, then substitute.`,
      ) +
      p(
        `Two identities do most of the work: ${sq(R)} + ${sq(S)} + ${sq(T)} = (${R} + ${S} + ${T})² − 2(${R}${S} + ${S}${T} + ${T}${R}), and for a product like (2 − ${R})(2 − ${S})(2 − ${T}), just evaluate the polynomial at 2 and divide by the leading coefficient.`,
      ) +
      example(
        'Example',
        `For ${M.poly([1, -4, 1, 6])} = 0, the sum of the roots is 4 and the pair sum is 1. So ${sq(R)} + ${sq(S)} + ${sq(T)} = 4² − 2 × 1 = <b>14</b>, without solving the cubic.`,
      ),
    make(rng) {
      return rng.chance(0.55) ? vietaCubic(rng, false) : vietaQuad(rng);
    },
    challenge(rng) {
      return vietaCubic(rng, true);
    },
    verify(q) {
      const { co, ask, k } = q.params,
        A1 = VIETA[ask];
      if (!A1) return 'unknown question';
      let z: Cx[];
      if (co.length === 4) {
        // find the whole-number root by trying every candidate, then divide it out
        const at = (x: number) => ((co[0]! * x + co[1]!) * x + co[2]!) * x + co[3]!;
        let x0 = NaN;
        for (let x = -60; x <= 60 && isNaN(x0); x++) if (at(x) === 0) x0 = x;
        if (isNaN(x0)) return 'no whole-number root';
        const a2 = co[0]!,
          b2 = co[1]! + x0 * a2,
          c2 = co[2]! + x0 * b2;
        z = [[x0, 0], ...quadRoots(a2, b2, c2)];
      } else z = quadRoots(co[0]!, co[1]!, co[2]!);
      const w = A1.from(z, k);
      if (Math.abs(w[1]) > 1e-7) return 'the expression came out non-real';
      return same(q, w[0], 1e-7);
    },
  });

  const lg = (b: number | string, arg: number | string) =>
    `log<sub>${typeof b === 'number' ? N(b) : b}</sub>${typeof arg === 'number' ? ' ' + N(arg) : arg}`;
  /** "(x + 3)" or "x" */
  const fac = (a: number) => (a === 0 ? X : `(${X} ${M.signed(a)})`);
  /** " x" or "(x + 3)" */
  const xArg = (a: number) => (a === 0 ? ' ' + X : `(${X} ${M.signed(a)})`);
  type LogP = {
    kind: string;
    b: number;
    k?: number;
    m?: number;
    a1?: number;
    a2?: number;
    i?: number;
    j?: number;
    n?: number;
    T?: Q;
    P?: number;
    bases?: number[];
    rhs?: number;
  };
  const CHAINS: [number, number][] = [
    [2, 3],
    [2, 4],
    [2, 5],
    [2, 6],
    [2, 7],
    [2, 8],
    [2, 9],
    [3, 2],
    [3, 3],
    [3, 4],
    [3, 5],
    [3, 6],
    [4, 2],
    [4, 3],
    [4, 4],
    [5, 2],
    [5, 3],
    [5, 4],
    [6, 2],
    [6, 3],
    [7, 2],
    [7, 3],
    [9, 2],
    [9, 3],
    [10, 2],
    [10, 3],
  ];
  function logChain(rng: Rng): Question<LogP> {
    const [b, k] = rng.pick(CHAINS),
      Nn = b ** k;
    return {
      prompt: `What is the value of the product below?${big(`${lg(b, b + 1)} · ${lg(b + 1, b + 2)} · ${lg(b + 2, b + 3)} · … · ${lg(Nn - 1, Nn)}`)}`,
      ...five(int(k), [int(k - 1), int(k + 1), int(Nn - b), int(k + 2)], intFill(k, 1, 0)),
      params: { kind: 'chain', b, k },
      hints: [
        `Change every factor to natural logs: ${lg(V('n'), ` (${V('n')} + 1)`)} = ${F(`ln(${V('n')} + 1)`, `ln ${V('n')}`)}.`,
        `Each numerator cancels the next denominator, leaving ${F(`ln ${N(Nn)}`, `ln ${b}`)} = ${lg(b, Nn)}.`,
        `${N(Nn)} = ${M.sup(b, k)}, so the product is <b>${k}</b>.`,
      ],
    };
  }
  function logSolve(rng: Rng): Question<LogP> {
    const b = rng.pick([2, 3]),
      m = b === 2 ? rng.int(3, 6) : rng.int(2, 4);
    let i: number;
    do i = rng.int(0, m);
    while (2 * i === m);
    const j = m - i,
      x0 = rng.int(-4, 10),
      a1 = b ** i - x0,
      a2 = b ** j - x0,
      x1 = -(a1 + a2) - x0,
      sum = rng.bool();
    return {
      prompt: `${sum ? 'What is the sum of all real numbers' : 'Which real number'} ${X} ${sum ? 'that satisfy' : 'satisfies'} the equation below?${big(`${lg(b, xArg(a1))} + ${lg(b, xArg(a2))} = ${m}`)}`,
      ...five(int(x0), [int(x1), int(x0 + x1), int(x0 - x1)], intFill(x0)),
      params: { kind: 'solve', b, m, a1, a2 },
      hints: [
        `A sum of logs with the same base is the log of the product: ${fac(a1)}${fac(a2)} = ${M.sup(b, m)} = ${N(b ** m)}.`,
        `That quadratic factors with roots ${N(x0)} and ${N(x1)}.`,
        `A log needs a positive input. At ${X} = ${N(x1)}, ${a1 === 0 ? X : `${X} ${M.signed(a1)}`} = ${N(x1 + a1)}, which isn't positive, so that root doesn't count.`,
        `The only solution is <b>${N(x0)}</b>.`,
      ],
    };
  }
  function logBase(rng: Rng): Question<LogP> {
    const c = rng.pick([2, 2, 3, 5]),
      [i, j] = rng.sample(c === 5 ? [1, 2] : [1, 2, 3], 2) as [number, number],
      m = rng.int(2, c === 5 ? 3 : 4),
      k = rng.pick([2, 3]),
      ans = fq(i * m * k, j);
    return {
      prompt: `If ${lg(c ** i, ' ' + X)} = ${m}, what is ${lg(c ** j, ` (${M.sup(X, k)})`)}?`,
      ...five(fr(ans), [fr([j * m * k, i]), fr([m * k, 1]), fr([i * m, j]), fr([i * m * k + j, j])], fracFill(ans, 0)),
      params: { kind: 'base', b: c, i, j, m, k },
      hints: [
        `Write everything as a power of ${c}: ${X} = ${M.sup(c ** i, m)} = ${M.sup(c, i * m)}.`,
        `So ${M.sup(X, k)} = ${M.sup(c, i * m * k)}, and ${c ** j} = ${M.sup(c, j)}.`,
        `${lg(M.sup(c, j), ' ' + M.sup(c, i * m * k))} = ${F(i * m * k, j, { raw: true })} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function logPower(rng: Rng): Question<LogP> {
    const b = rng.pick([2, 3]),
      k = rng.pick([2, 3]),
      n = rng.pick([3, 5, 6, 7, 10].filter((x) => x !== b)),
      B = b ** k,
      ans = n ** k;
    return {
      prompt: `What is the value of the expression below?${big(`${B}<sup>${lg(b, n)}</sup>`)}`,
      ...five(int(ans), [int(k * n), int(k ** n), int(n ** (k + 1)), int(B * n)], intFill(ans, 1, 1)),
      params: { kind: 'power', b, k, n },
      hints: [
        `Write ${B} as ${M.sup(b, k)}: the expression is ${M.sup(b, `${k} ${lg(b, n)}`)}.`,
        `${k} ${lg(b, n)} = ${lg(b, ' ' + M.sup(N(n), k))}, and ${M.sup(b, lg(b, ' ' + V('y')))} = ${V('y')}.`,
        `So it equals ${M.sup(n, k)} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function logSystem(rng: Rng): Question<LogP> {
    const [c, k] = rng.pick<[number, number]>([
        [2, 2],
        [2, 3],
        [2, 4],
        [3, 2],
        [3, 3],
        [4, 2],
        [4, 3],
        [5, 2],
        [6, 2],
      ]),
      P = c ** (k + 1),
      Tq = fq(k * k + 1, k),
      ans = c + c ** k;
    return {
      prompt: `Real numbers ${X} and ${Y} with 1 &lt; ${X} &lt; ${Y} satisfy both equations below. What is ${X} + ${Y}?${big(`${lg(X, ' ' + Y)} + ${lg(Y, ' ' + X)} = ${F(Tq[0], Tq[1])}<br>${X}${Y} = ${N(P)}`)}`,
      ...five(int(ans), [int(c ** k), int(P), int(2 * c ** k), int(c * c + c ** (k - 1))], intFill(ans, c, 2)),
      params: { kind: 'system', b: c, T: Tq, P },
      hints: [
        `Let ${V('u')} = ${lg(X, ' ' + Y)}. Then ${lg(Y, ' ' + X)} = ${F(1, V('u'))}, so ${V('u')} + ${F(1, V('u'))} = ${F(Tq[0], Tq[1])}.`,
        `That gives ${V('u')} = ${k} or ${F(1, k)}. Since ${Y} &gt; ${X} &gt; 1, ${V('u')} &gt; 1, so ${V('u')} = ${k} and ${Y} = ${M.sup(X, k)}.`,
        `Then ${X}${Y} = ${M.sup(X, k + 1)} = ${N(P)}, so ${X} = ${c} and ${Y} = ${N(c ** k)}.`,
        `${X} + ${Y} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function logSum(rng: Rng): Question<LogP> {
    const b = rng.pick([2, 3]),
      tops = rng.pick([
        [1, 2, 3],
        [1, 2, 4],
        [1, 3, 6],
        [2, 3, 6],
        [1, 4, 8],
        [1, 2, 6],
      ]),
      bases = tops.map((t) => b ** t),
      Ssum = tops.reduce<Q>((s, t) => qa(s, fq(1, t)), [0, 1]),
      mult = rng.pick([1, 2, 3].filter((u) => b ** (Ssum[1] * u) <= 70000)),
      L = Ssum[1] * mult,
      rhs = (Ssum[0] * L) / Ssum[1],
      ans = b ** L;
    return {
      prompt: `What positive number ${X} satisfies the equation below?${big(`${bases.map((B) => lg(B, ' ' + X)).join(' + ')} = ${rhs}`)}`,
      ...five(
        int(ans),
        [int(b ** (L / 2)), int(b ** (L - 1)), int(b ** (L + 1)), rhs <= 22 ? int(b ** rhs) : null],
        (t) => int(b ** (L + 1 + t)),
      ),
      params: { kind: 'sum', b, bases, rhs },
      hints: [
        `Change every log to base ${b}: ${lg(M.sup(b, V('k')), ' ' + X)} = ${F(1, V('k'))} ${lg(b, ' ' + X)}.`,
        `The left side is (${tops.map((t) => (t === 1 ? '1' : `${F(1, t)}`)).join(' + ')}) ${lg(b, ' ' + X)} = ${F(Ssum[0], Ssum[1])} ${lg(b, ' ' + X)}.`,
        `So ${lg(b, ' ' + X)} = ${rhs} × ${F(Ssum[1], Ssum[0])} = ${L}.`,
        `${X} = ${M.sup(b, L)} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<LogP>({
    id: 'amc12.logarithms',
    title: 'Logarithms',
    learn:
      p(
        `<b>${lg(V('b'), ' ' + X)} = ${Y} means ${M.sup(V('b'), Y)} = ${X}.</b> The laws follow from the laws of exponents: a log of a product is a sum of logs, a log of a quotient is a difference, and an exponent inside comes out in front: ${lg(V('b'), ` ${M.sup(X, V('k'))}`)} = ${V('k')} ${lg(V('b'), ' ' + X)}.`,
      ) +
      p(
        `<b>Change of base:</b> ${lg(V('a'), ' ' + V('c'))} = ${F(`ln ${V('c')}`, `ln ${V('a')}`)}, using any base you like on the right. It explains why ${lg(V('a'), ' ' + V('b'))} · ${lg(V('b'), ' ' + V('c'))} = ${lg(V('a'), ' ' + V('c'))}, and why ${lg(V('a'), ' ' + V('b'))} and ${lg(V('b'), ' ' + V('a'))} are reciprocals.`,
      ) +
      p(
        `When you solve a log equation, check each answer in the original: a log is only defined for positive inputs, and combining logs can bring in a root that doesn't work.`,
      ) +
      example(
        'Example',
        `Solve ${lg(2, ' ' + X)} + ${lg(2, ` (${X} − 2)`)} = 3. Combine: ${X}(${X} − 2) = 8, so ${sq(X)} − 2${X} − 8 = 0 and ${X} = 4 or ${X} = −2. A log of −2 isn't defined, so the only solution is <b>${X} = 4</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['chain', 'solve', 'solve', 'base', 'power']);
      if (kind === 'chain') return logChain(rng);
      if (kind === 'solve') return logSolve(rng);
      if (kind === 'base') return logBase(rng);
      return logPower(rng);
    },
    challenge(rng) {
      return rng.bool() ? logSystem(rng) : logSum(rng);
    },
    verify(q) {
      const P = q.params,
        ln = Math.log;
      if (P.kind === 'chain') {
        let prod = 1;
        for (let n = P.b; n < P.b ** P.k!; n++) prod *= ln(n + 1) / ln(n);
        return same(q, prod, 1e-9);
      }
      if (P.kind === 'solve') {
        // solve the quadratic with the formula and keep the roots that make both logs defined
        const a1 = P.a1!,
          a2 = P.a2!,
          B = a1 + a2,
          C = a1 * a2 - P.b ** P.m!,
          d = Math.sqrt(B * B - 4 * C);
        const ok = [(-B + d) / 2, (-B - d) / 2].filter((x) => x + a1 > 0 && x + a2 > 0);
        if (ok.length !== 1) return `${ok.length} solutions`;
        return same(q, ok[0]!, 1e-9);
      }
      if (P.kind === 'base') {
        const x = (P.b ** P.i!) ** P.m!;
        return same(q, (P.k! * ln(x)) / ln(P.b ** P.j!), 1e-9);
      }
      if (P.kind === 'power') return same(q, Math.pow(P.b ** P.k!, ln(P.n!) / ln(P.b)), 1e-9);
      if (P.kind === 'system') {
        const t = P.T![0] / P.T![1],
          hits: number[] = [];
        for (let x = 2; x * x < P.P!; x++)
          if (P.P! % x === 0) {
            const y = P.P! / x;
            if (Math.abs(ln(y) / ln(x) + ln(x) / ln(y) - t) < 1e-9) hits.push(x + y);
          }
        if (hits.length !== 1) return `${hits.length} pairs found`;
        return same(q, hits[0]!);
      }
      // sum of logs: put the chosen number back into the left side
      const x = val(String(q.answer));
      if (!(x > 0)) return 'not positive';
      const lhs = P.bases!.reduce((s, B) => s + ln(x) / ln(B), 0);
      return Math.abs(lhs - P.rhs!) < 1e-9 ? true : `the left side comes to ${lhs}, not ${P.rhs}`;
    },
  });

  type FnP = {
    kind: string;
    a?: number;
    b?: number;
    c?: number;
    d?: number;
    p?: number;
    r?: number;
    e?: number;
    k?: Q;
    n?: number;
    f?: string;
  };
  const fx = (arg: string | number) => `${V('f')}(${arg})`;
  const coefStr = (a: number) => (a === 1 ? '' : a === -1 ? '−' : N(a));
  /** the right side p·xᵉ + r */
  const rhsStr = (p0: number, e: number, r: number) =>
    `${coefStr(p0)}${e === 1 ? X : M.sup(X, e)}${r ? ' ' + M.signed(r) : ''}`;
  const kq = (k: Q) => F(k[0], k[1]);
  /** a fraction in text, in parentheses when negative (after an operator) */
  const pq = (a: Q) => (a[0] < 0 ? `(${qt(a)})` : qt(a));
  /** p/xᵉ + r: the right side after 1/x replaces x */
  const rhsRecip = (p0: number, e: number, r: number) =>
    `${p0 < 0 ? '−' : ''}${F(N(Math.abs(p0)), e === 1 ? X : M.sup(X, e))}${r ? ' ' + M.signed(r) : ''}`;
  const KS: Q[] = [
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [-2, 1],
    [-3, 1],
    [1, 2],
    [1, 3],
    [3, 2],
    [-1, 2],
    [2, 3],
    [5, 2],
  ];
  function fnRecip(rng: Rng, hard: boolean): Question<FnP> {
    const e = hard ? 2 : 1,
      [a, b] = rng.sample(hard ? [1, 2, 3] : [1, 2, 3, 4], 2) as [number, number],
      p0 = rng.nz(hard ? -4 : -6, hard ? 4 : 6),
      r = rng.int(-6, 6),
      k = rng.pick(hard ? [2, -2] : [2, 3, 4, -2, -3]),
      ke = k ** e,
      D = a * a - b * b;
    // f(x) = [a(p xᵉ + r) − b(p/xᵉ + r)] / (a² − b²)
    const v = fq(a * p0 * ke * ke + (a - b) * r * ke - b * p0, ke * D),
      w = fq(a * p0 + (a - b) * r * ke - b * p0 * ke * ke, ke * D),
      h = fq(p0 * ke + r, 1);
    return {
      prompt: `A function ${V('f')} satisfies the equation below for every nonzero real number ${X}. What is ${fx(N(k))}?${big(`${coefStr(a)}${fx(X)} + ${coefStr(b)}${fx(F('1', X))} = ${rhsStr(p0, e, r)}`)}`,
      ...five(fr(v), [fr(qd(h, fq(a + b))), fr(qd(h, fq(a))), fr(w), fr(neg(v))], fracFill(v)),
      params: { kind: 'recip', a, b, p: p0, r, e, k: [k, 1] },
      hints: [
        `Replace ${X} with ${F('1', X)} to get a second equation: ${coefStr(a)}${fx(F('1', X))} + ${coefStr(b)}${fx(X)} = ${rhsRecip(p0, e, r)}.`,
        `At ${X} = ${N(k)} the two equations are ${coefStr(a)}${V('u')} + ${coefStr(b)}${V('w')} = ${qt(h)} and ${coefStr(b)}${V('u')} + ${coefStr(a)}${V('w')} = ${qt(fq(p0 + r * ke, ke))}, where ${V('u')} = ${fx(N(k))} and ${V('w')} = ${fx(F(1, k))}.`,
        `Eliminate ${V('w')}: multiply the first by ${a}, the second by ${b}, and subtract. Then ${V('u')} = ${F(`${a}(${qt(h)}) − ${b}(${qt(fq(p0 + r * ke, ke))})`, N(D))}.`,
        `${fx(N(k))} = <b>${F(v[0], v[1])}</b>.`,
      ],
    };
  }
  function fnInverse(rng: Rng): Question<FnP> {
    let a: number, b: number, c: number, d: number, k: number;
    do {
      a = rng.nz(-5, 5);
      b = rng.int(-6, 6);
      c = rng.nz(-4, 4);
      d = rng.int(-6, 6);
      k = rng.int(-6, 6);
    } while (a * d - b * c === 0 || c * k === a || c * k + d === 0);
    const x = fq(b - d * k, c * k - a);
    return {
      prompt: `Let ${fx(X)} = ${F(M.poly([a, b]), M.poly([c, d]))}. What is ${M.sup(V('f'), '−1')}(${N(k)})?`,
      ...five(
        fr(x),
        [fr(fq(a * k + b, c * k + d)), fr(neg(x)), a * k + b ? fr(fq(c * k + d, a * k + b)) : null],
        fracFill(x),
      ),
      params: { kind: 'inverse', a, b, c, d, k: [k, 1] },
      hints: [
        `${M.sup(V('f'), '−1')}(${N(k)}) is the input that ${V('f')} sends to ${N(k)}. It is not ${fx(N(k))}, and not 1 ÷ ${fx(N(k))}.`,
        `Solve ${F(M.poly([a, b]), M.poly([c, d]))} = ${N(k)}: ${M.poly([a, b])} = ${N(k)}(${M.poly([c, d])}), so ${M.term(a - c * k, 'x')} = ${N(d * k - b)}.`,
        `${X} = <b>${F(x[0], x[1])}</b>.`,
      ],
    };
  }
  const CYCLES: Record<string, { show: string; apply: (x: Q) => Q; bad: Q[] }> = {
    one: {
      show: F('1', `1 − ${X}`),
      apply: (x) => fq(x[1], x[1] - x[0]),
      bad: [
        [0, 1],
        [1, 1],
      ],
    },
    minus: {
      show: F(`${X} − 1`, `${X} + 1`),
      apply: (x) => fq(x[0] - x[1], x[0] + x[1]),
      bad: [
        [0, 1],
        [1, 1],
        [-1, 1],
      ],
    },
    plus: {
      show: F(`1 + ${X}`, `1 − ${X}`),
      apply: (x) => fq(x[1] + x[0], x[1] - x[0]),
      bad: [
        [0, 1],
        [1, 1],
        [-1, 1],
      ],
    },
  };
  function fnCycle(rng: Rng): Question<FnP> {
    const f = rng.pick(Object.keys(CYCLES)),
      C = CYCLES[f]!;
    const k = rng.pick(KS.filter((x) => !C.bad.some((b) => b[0] === x[0] && b[1] === x[1]))),
      n = rng.int(20, 99);
    const cyc: Q[] = [k];
    for (let x = C.apply(k); x[0] !== k[0] || x[1] !== k[1]; x = C.apply(x)) cyc.push(x);
    const ans = cyc[n % cyc.length]!,
      fn = (j: number | string) => M.sub(V('f'), j);
    return {
      prompt: `Let ${fn(1)}(${X}) = ${C.show}, and for ${V('n')} ≥ 1 let ${fn(`${V('n')} + 1`)}(${X}) = ${fn(1)}(${fn(V('n'))}(${X})). What is ${fn(n)}(${kq(k)})?`,
      ...five(fr(ans), [...cyc.map(fr), fr(neg(k)), inv(k) ? fr(inv(k)!) : null, fr(neg(ans))], fracFill(ans)),
      params: { kind: 'cycle', f, k, n },
      hints: [
        `Apply the function a few times, starting from ${kq(k)}: ${cyc.map((c) => qt(c)).join(', ')}, then back to ${qt(k)}.`,
        `The values repeat every ${cyc.length} steps, so ${fn(V('n'))}(${kq(k)}) depends only on the remainder of ${V('n')} ÷ ${cyc.length}.`,
        `${n} = ${cyc.length} × ${Math.floor(n / cyc.length)} + ${n % cyc.length}, so ${fn(n)}(${kq(k)}) = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function fnThree(rng: Rng): Question<FnP> {
    const p0 = rng.nz(-6, 6),
      r = rng.int(-6, 6),
      k = rng.pick(KS.filter((x) => x[0] !== x[1] && x[0] !== 0)),
      g = (x: Q) => fq(x[1], x[1] - x[0]),
      h = (x: Q) => qa(qk(p0, x), fq(r)),
      k1 = g(k),
      k2 = g(k1);
    const sum3 = qa(qs(h(k), h(k1)), h(k2)),
      v = fq(sum3[0], 2 * sum3[1]),
      v1 = qs(h(k), v),
      v2 = qs(h(k1), v1);
    return {
      prompt: `A function ${V('f')} satisfies the equation below for every real number ${X} other than 0 and 1. What is ${fx(kq(k))}?${big(`${fx(X)} + ${fx(F('1', `1 − ${X}`))} = ${rhsStr(p0, 1, r)}`)}`,
      ...five(fr(v), [fr(v1), fr(v2), fr(fq(h(k)[0], 2 * h(k)[1])), fr(neg(v))], fracFill(v)),
      params: { kind: 'three', p: p0, r, k },
      hints: [
        `Let ${V('g')}(${X}) = ${F('1', `1 − ${X}`)}. Applying ${V('g')} three times brings you back: ${qt(k)} → ${qt(k1)} → ${qt(k2)} → ${qt(k)}.`,
        `Put ${X} = ${qt(k)}, ${qt(k1)} and ${qt(k2)} into the equation: ${fx(qt(k))} + ${fx(qt(k1))} = ${qt(h(k))}, ${fx(qt(k1))} + ${fx(qt(k2))} = ${qt(h(k1))}, ${fx(qt(k2))} + ${fx(qt(k))} = ${qt(h(k2))}.`,
        `Add the first and third and subtract the second: 2${fx(qt(k))} = ${qt(h(k))} − ${pq(h(k1))} + ${pq(h(k2))} = ${qt(sum3)}.`,
        `${fx(kq(k))} = <b>${F(v[0], v[1])}</b>.`,
      ],
    };
  }
  A.skill<FnP>({
    id: 'amc12.functions',
    title: 'Functions and functional equations',
    learn:
      p(
        `A functional equation describes a function by a rule it obeys instead of a formula. <b>The main move is substitution: replace ${X} with another expression so that the same unknown values show up again, then solve the equations together.</b>`,
      ) +
      p(
        `If the equation mixes ${fx(X)} and ${fx(F('1', X))}, put ${F('1', X)} in place of ${X}; you get a second equation in the same two unknowns. If it mixes ${fx(X)} and ${fx(F('1', `1 − ${X}`))}, substituting three times closes a loop. For an inverse, ${M.sup(V('f'), '−1')}(${V('k')}) is the input ${V('f')} sends to ${V('k')}: solve ${fx(X)} = ${V('k')}.`,
      ) +
      p(
        `When a function is applied over and over, work out the first few values. They often repeat, and then only the remainder matters.`,
      ) +
      example(
        'Example',
        `If ${fx(X)} + 2${fx(F('1', X))} = 3${X}, then also ${fx(F('1', X))} + 2${fx(X)} = ${F(3, X)}. At ${X} = 2: ${V('u')} + 2${V('w')} = 6 and ${V('w')} + 2${V('u')} = ${F(3, 2)}. Doubling the second and subtracting the first gives 3${V('u')} = −3, so <b>${fx(2)} = −1</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['recip', 'inverse', 'cycle']);
      if (kind === 'recip') return fnRecip(rng, false);
      if (kind === 'inverse') return fnInverse(rng);
      return fnCycle(rng);
    },
    challenge(rng) {
      return rng.bool() ? fnThree(rng) : fnRecip(rng, true);
    },
    verify(q) {
      const P = q.params,
        v = val(String(q.answer)),
        k = P.k![0] / P.k![1];
      if (!isFinite(v)) return 'unreadable answer';
      const close = (x: number, y: number) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(y));
      if (P.kind === 'recip') {
        // put the value back: the equation at x = k gives f(1/k); the equation at x = 1/k must then hold too
        const ke = k ** P.e!,
          w = (P.p! * ke + P.r! - P.a! * v) / P.b!;
        return close(P.a! * w + P.b! * v, P.p! / ke + P.r!) ? true : 'the equation at 1/k fails';
      }
      if (P.kind === 'inverse') {
        const den = P.c! * v + P.d!;
        return Math.abs(den) > 1e-12 && close((P.a! * v + P.b!) / den, k) ? true : `f(${v}) is not ${k}`;
      }
      if (P.kind === 'cycle') {
        let x: Q = P.k!;
        for (let t = 0; t < P.n!; t++) x = CYCLES[P.f!]!.apply(x);
        return same(q, x[0] / x[1], 1e-12);
      }
      // three-cycle: go round the loop of substitutions from the chosen value; it must close up
      const h = (x: number) => P.p! * x + P.r!,
        k1 = 1 / (1 - k),
        k2 = 1 / (1 - k1),
        f1 = h(k) - v,
        f2 = h(k1) - f1;
      return close(f2 + v, h(k2)) ? true : 'the loop of substitutions does not close';
    },
  });

  type OptP = {
    kind: string;
    a?: number;
    b?: number;
    c?: number;
    P?: number;
    co?: number[];
    q?: number;
    p?: number;
  };
  function optAmgm2(rng: Rng): Question<OptP> {
    const [a, b] = rng.sample([1, 2, 3, 4, 5, 6, 8, 9], 2) as [number, number],
      m = sqf(a * b)[1],
      P = m * rng.int(1, 6) ** 2,
      W = 2 * Math.sqrt(a * b * P);
    return {
      prompt: `Positive real numbers ${X} and ${Y} satisfy ${X}${Y} = ${N(P)}. What is the least possible value of ${coefStr(a)}${X} + ${coefStr(b)}${Y}?`,
      ...five(surd(W * W), [surd((a + b) ** 2 * P), surd((W * W) / 4), surd(4 * (a + b) * P)], (k) =>
        W + step(k) > 0 ? surd((W + step(k)) ** 2) : null,
      ),
      params: { kind: 'amgm2', a, b, P },
      hints: [
        `AM–GM: for positive numbers, ${coefStr(a)}${X} + ${coefStr(b)}${Y} ≥ 2${M.sqrt(`${coefStr(a)}${X} · ${coefStr(b)}${Y}`)}, with equality when the two terms are equal.`,
        `Here ${coefStr(a)}${X} · ${coefStr(b)}${Y} = ${a * b} × ${N(P)} = ${N(a * b * P)}, so the sum is at least 2${M.sqrt(N(a * b * P))} = ${N(W)}.`,
        `Equality happens when ${coefStr(a)}${X} = ${coefStr(b)}${Y} = ${N(W / 2)}, which is allowed. The least value is <b>${N(W)}</b>.`,
      ],
    };
  }
  function optLine(rng: Rng): Question<OptP> {
    const a = rng.int(1, 6),
      b = rng.nz(-6, 6),
      c = rng.nz(-15, 15),
      ans = fq(c * c, a * a + b * b);
    return {
      prompt: `Real numbers ${X} and ${Y} satisfy ${coefStr(a)}${X} ${b < 0 ? '−' : '+'} ${coefStr(Math.abs(b))}${Y} = ${N(c)}. What is the least possible value of ${sq(X)} + ${sq(Y)}?`,
      ...five(
        fr(ans),
        [
          a + b ? fr(fq(2 * c * c, (a + b) ** 2)) : null,
          fr(fq(c * c, Math.max(a * a, b * b))),
          a + b ? fr(fq(c * c, (a + b) ** 2)) : null,
          fr(fq(c * c, 2 * (a * a + b * b))),
        ],
        fracFill(ans, 0),
      ),
      params: { kind: 'line', a, b, c },
      hints: [
        `${sq(X)} + ${sq(Y)} is the squared distance from the origin to the point (${X}, ${Y}), which must lie on the line.`,
        `The distance from the origin to the line ${V('a')}${X} + ${V('b')}${Y} = ${V('c')} is ${F(`|${V('c')}|`, M.sqrt(`${V('a')}² + ${V('b')}²`))}; here ${F(Math.abs(c), M.sqrt(a * a + b * b))}.`,
        `Square it: <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function optQuartic(rng: Rng): Question<OptP> {
    let a: number, b: number, c: number, d: number;
    do {
      [a, b, c] = rng.sample([-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7], 3) as [number, number, number];
      d = b + c - a;
    } while (Math.abs(d) > 9 || new Set([a, b, c, d]).size < 4 || (a * d - b * c) % 2 !== 0 || a * d === b * c);
    const co = [a, b, c, d].sort((x, y) => x - y),
      m = co[0]! * co[3]!,
      n = co[1]! * co[2]!,
      ans = -((m - n) ** 2) / 4;
    return {
      prompt: `What is the least possible value of the expression below, over all real numbers ${X}?${big(co.map(fac).join(''))}`,
      ...five(
        int(ans),
        [int(-((m - n) ** 2) / 2), int(-((m - n) ** 2)), int(m * n), int(-Math.abs(m - n))],
        intFill(ans),
      ),
      params: { kind: 'quartic', co },
      hints: [
        `Pair the outside factors and the inside factors: ${fac(co[0]!)}${fac(co[3]!)} = ${M.poly([1, co[0]! + co[3]!, m])} and ${fac(co[1]!)}${fac(co[2]!)} = ${M.poly([1, co[1]! + co[2]!, n])}. Both start with the same ${sq(X)} ${M.signed(co[0]! + co[3]!)}${X}.`,
        `Let ${V('u')} = ${M.poly([1, co[0]! + co[3]!, 0])}. The expression is (${V('u')} ${M.signed(m)})(${V('u')} ${M.signed(n)}), a quadratic in ${V('u')} whose vertex is halfway between its roots, at ${V('u')} = ${qt(fq(-(m + n), 2))}.`,
        `There the value is −(${F(`${N(m)} − ${par(n)}`, 2)})² = −(${N(Math.abs(m - n) / 2)})². That ${V('u')} is reachable, so the least value is <b>${N(ans)}</b>.`,
      ],
    };
  }
  function optAmgm3(rng: Rng): Question<OptP> {
    const [a, b, c] = rng.sample([1, 2, 3, 4, 6, 9], 3) as [number, number, number],
      t = a * b * c;
    let e2 = 0,
      e3 = 0,
      u = t;
    while (u % 2 === 0) {
      u /= 2;
      e2++;
    }
    while (u % 3 === 0) {
      u /= 3;
      e3++;
    }
    const P = 2 ** ((3 - (e2 % 3)) % 3) * 3 ** ((3 - (e3 % 3)) % 3) * rng.pick([1, 8, 27]),
      w = Math.round(Math.cbrt(t * P)),
      ans = 3 * w;
    return {
      prompt: `Positive real numbers ${X}, ${Y} and ${Z} satisfy ${X}${Y}${Z} = ${N(P)}. What is the least possible value of ${coefStr(a)}${X} + ${coefStr(b)}${Y} + ${coefStr(c)}${Z}?`,
      ...five(int(ans), [int(w), int(2 * w), int(ans + a + b + c), int(4 * w)], intFill(ans, w, 1)),
      params: { kind: 'amgm3', a, b, c, P },
      hints: [
        `AM–GM for three terms: ${V('p')} + ${V('q')} + ${V('r')} ≥ 3∛(${V('p')}${V('q')}${V('r')}), with equality when all three are equal.`,
        `The product of the three terms is ${a * b * c} × ${N(P)} = ${N(t * P)} = ${M.sup(w, 3)}.`,
        `So the sum is at least 3 × ${w}, and it equals that when each term is ${w}. The least value is <b>${N(ans)}</b>.`,
      ],
    };
  }
  function optShifted(rng: Rng): Question<OptP> {
    const qq = rng.int(1, 6),
      s = qq + rng.int(1, 8),
      p0 = s * s - qq * qq,
      ans = 2 * s + 2 * qq;
    return {
      prompt: `What is the least possible value of the expression below, over all real numbers ${X} &gt; ${qq}?${big(F(`${sq(X)} + ${N(p0)}`, `${X} − ${qq}`))}`,
      ...five(int(ans), [int(2 * s), int(2 * s + qq), int(s + 2 * qq), int(2 * s + 4 * qq)], intFill(ans, 1, 1)),
      params: { kind: 'shifted', q: qq, p: p0 },
      hints: [
        `Let ${V('u')} = ${X} − ${qq} &gt; 0, so ${X} = ${V('u')} + ${qq} and ${sq(X)} + ${N(p0)} = ${sq(V('u'))} + ${2 * qq}${V('u')} + ${N(s * s)}.`,
        `Divide by ${V('u')}: the expression is ${V('u')} + ${F(N(s * s), V('u'))} + ${2 * qq}.`,
        `By AM–GM, ${V('u')} + ${F(N(s * s), V('u'))} ≥ 2 × ${s} = ${2 * s}, with equality at ${V('u')} = ${s}. The least value is ${2 * s} + ${2 * qq} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<OptP>({
    id: 'amc12.optimization',
    title: 'Inequalities and optimization',
    learn:
      p(
        `<b>AM–GM: for positive numbers, the average is at least the geometric mean, so ${V('a')} + ${V('b')} ≥ 2${M.sqrt(V('ab'))} and ${V('a')} + ${V('b')} + ${V('c')} ≥ 3∛(${V('abc')}).</b> Equality holds exactly when the numbers are equal. It finds a least sum when the product is fixed.`,
      ) +
      p(
        `Other least-value problems give way to a picture or a substitution: ${sq(X)} + ${sq(Y)} on a line is a squared distance to the origin, and a product of four factors can often be paired into a quadratic in a new variable, whose least value sits at its vertex.`,
      ) +
      p(`Always check that the equality case can really happen; a bound nobody can reach is not the answer.`) +
      example(
        'Example',
        `If ${X}${Y} = 6 with ${X}, ${Y} &gt; 0, then 2${X} + 3${Y} ≥ 2${M.sqrt('2' + X + ' · 3' + Y)} = 2${M.sqrt(36)} = 12, with equality when 2${X} = 3${Y} = 6, that is ${X} = 3 and ${Y} = 2. The least value is <b>12</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['amgm2', 'line', 'quartic']);
      if (kind === 'amgm2') return optAmgm2(rng);
      if (kind === 'line') return optLine(rng);
      return optQuartic(rng);
    },
    challenge(rng) {
      return rng.bool() ? optAmgm3(rng) : optShifted(rng);
    },
    verify(q) {
      const P = q.params,
        e = Math.exp;
      if (P.kind === 'amgm2')
        return same(
          q,
          least((t) => P.a! * e(t) + (P.b! * P.P!) / e(t), -20, 20),
          1e-7,
        );
      if (P.kind === 'line')
        return same(
          q,
          least((x) => x * x + ((P.c! - P.a! * x) / P.b!) ** 2, -200, 200),
          1e-7,
        );
      if (P.kind === 'quartic') {
        const f = (x: number) => P.co!.reduce((s, c) => s * (x + c), 1);
        const lo = -P.co![3]! - 1,
          hi = -P.co![0]! + 1;
        let best = lo;
        for (let x = lo; x <= hi; x += 0.001) if (f(x) < f(best)) best = x;
        return same(q, least(f, best - 0.002, best + 0.002), 1e-7);
      }
      if (P.kind === 'amgm3') {
        const f = (u: number, v: number) => P.a! * e(u) + P.b! * e(v) + (P.c! * P.P!) / e(u + v);
        return same(
          q,
          least((u) => least((v) => f(u, v), -12, 12), -12, 12),
          1e-6,
        );
      }
      return same(
        q,
        least((t) => ((P.q! + e(t)) ** 2 + P.p!) / e(t), -20, 20),
        1e-7,
      );
    },
  });

  /* ---------- Unit 2: trigonometry and complex numbers ---------- */
  const TH = V('θ'),
    AL = V('α'),
    BE = V('β');
  const TRIPLES: [number, number, number][] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [20, 21, 29],
  ];
  const piOver = (k: number, d: number) => (d === 1 ? (k === 1 ? 'π' : `${k}π`) : F(k === 1 ? 'π' : `${k}π`, d));
  const QUAD_RANGE: [string, number, number][] = [
    [`0 &lt; ${TH} &lt; ${piOver(1, 2)}`, 0, Math.PI / 2],
    [`${piOver(1, 2)} &lt; ${TH} &lt; π`, Math.PI / 2, Math.PI],
    [`π &lt; ${TH} &lt; ${piOver(3, 2)}`, Math.PI, 1.5 * Math.PI],
    [`${piOver(3, 2)} &lt; ${TH} &lt; 2π`, 1.5 * Math.PI, 2 * Math.PI],
  ];
  type TrigP = {
    kind: string;
    fn?: string;
    g?: Q;
    qd?: number;
    ask: string;
    s1?: Q;
    c2?: Q;
    ang?: number;
    s?: Q;
    tp?: Q;
    tq?: Q;
  };
  const TRIG_FN: Record<string, (t: number) => number> = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
  function trigDouble(rng: Rng): Question<TrigP> {
    const [l1, l2, c] = rng.pick(TRIPLES),
      [u, w] = rng.bool() ? [l1, l2] : [l2, l1],
      qd = rng.pick([1, 2, 2, 3, 3, 4, 4]),
      ss = qd <= 2 ? 1 : -1,
      cs = qd === 1 || qd === 4 ? 1 : -1,
      fn = rng.pick(['sin', 'cos']),
      ask = rng.pick(['sin', 'cos', 'tan']);
    const sn = fq(ss * u, c),
      cn = fq(cs * w, c),
      s2 = fq(2 * ss * cs * u * w, c * c),
      c2 = fq(w * w - u * u, c * c),
      t2 = fq(2 * ss * cs * u * w, w * w - u * u),
      ans = ask === 'sin' ? s2 : ask === 'cos' ? c2 : t2;
    const wrong: Record<string, Q[]> = {
      sin: [neg(s2), c2, fq(2 * ss * u, c), fq(ss * cs * u * w, c * c)],
      cos: [neg(c2), s2, fq(2 * w * w, c * c), fq(2 * cs * w, c)],
      tan: [neg(t2), fq(2 * ss * cs * u, w), inv(t2)!, s2],
    };
    const g = fn === 'sin' ? sn : cn;
    return {
      prompt: `If ${fn} ${TH} = ${F(g[0], g[1])} and ${QUAD_RANGE[qd - 1]![0]}, what is ${ask} 2${TH}?`,
      ...five(fr(ans), wrong[ask]!.map(fr), fracFill(ans)),
      params: { kind: 'double', fn, g, qd, ask },
      hints: [
        `Find the other value from ${sq('sin')} ${TH} + ${sq('cos')} ${TH} = 1, using the quadrant for its sign: sin ${TH} = ${qt(sn)} and cos ${TH} = ${qt(cn)}.`,
        ask === 'sin'
          ? `sin 2${TH} = 2 sin ${TH} cos ${TH} = 2(${qt(sn)})(${qt(cn)}).`
          : ask === 'cos'
            ? `cos 2${TH} = ${sq('cos')} ${TH} − ${sq('sin')} ${TH} = ${F(w * w, c * c)} − ${F(u * u, c * c)}.`
            : `tan 2${TH} = ${F(`sin 2${TH}`, `cos 2${TH}`)} = ${F(`${qt(s2)}`, `${qt(c2)}`)}.`,
        `So ${ask} 2${TH} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function trigSum(rng: Rng): Question<TrigP> {
    let a1: number, b1: number, c1: number, a2: number, b2: number, c2: number;
    do {
      [a1, b1, c1] = rng.pick(TRIPLES);
      [b2, a2, c2] = rng.pick(TRIPLES);
      if (rng.bool()) [a1, b1] = [b1, a1];
      if (rng.bool()) [a2, b2] = [b2, a2];
    } while (a1 * b2 === b1 * a2 || b1 * b2 === a1 * a2);
    // sin α = a1/c1, cos α = b1/c1, sin β = a2/c2, cos β = b2/c2
    const d = c1 * c2,
      vals: Record<string, Q> = {
        'sin(α + β)': fq(a1 * b2 + b1 * a2, d),
        'sin(α − β)': fq(a1 * b2 - b1 * a2, d),
        'cos(α + β)': fq(b1 * b2 - a1 * a2, d),
        'cos(α − β)': fq(b1 * b2 + a1 * a2, d),
      },
      ask = rng.pick(Object.keys(vals)),
      ans = vals[ask]!;
    const formula: Record<string, string> = {
      'sin(α + β)': `sin ${AL} cos ${BE} + cos ${AL} sin ${BE}`,
      'sin(α − β)': `sin ${AL} cos ${BE} − cos ${AL} sin ${BE}`,
      'cos(α + β)': `cos ${AL} cos ${BE} − sin ${AL} sin ${BE}`,
      'cos(α − β)': `cos ${AL} cos ${BE} + sin ${AL} sin ${BE}`,
    };
    const say = (k: string) => k.replace('α', AL).replace('β', BE);
    return {
      prompt: `Angles ${AL} and ${BE} are acute, sin ${AL} = ${F(a1, c1)}, and cos ${BE} = ${F(b2, c2)}. What is ${say(ask)}?`,
      ...five(
        fr(ans),
        Object.keys(vals)
          .filter((k) => k !== ask)
          .map((k) => fr(vals[k]!))
          .concat([fr(neg(ans))]),
        fracFill(ans),
      ),
      params: { kind: 'sum', ask, s1: [a1, c1], c2: [b2, c2] },
      hints: [
        `Both angles are acute, so their other values are positive: cos ${AL} = ${F(b1, c1)} and sin ${BE} = ${F(a2, c2)}.`,
        `${say(ask)} = ${formula[ask]} = ${
          ask.startsWith('sin')
            ? `(${F(a1, c1)})(${F(b2, c2)}) ${ask.includes('+') ? '+' : '−'} (${F(b1, c1)})(${F(a2, c2)})`
            : `(${F(b1, c1)})(${F(b2, c2)}) ${ask.includes('+') ? '−' : '+'} (${F(a1, c1)})(${F(a2, c2)})`
        }.`,
        `That is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  /* exact values at odd multiples of 15° */
  const R62 = `${M.sqrt(6)} + ${M.sqrt(2)}`,
    R62m = `${M.sqrt(6)} − ${M.sqrt(2)}`;
  const EXACT: Record<string, string> = {
    P: F(R62, 4),
    M: F(R62m, 4),
    p3: F(`${M.sqrt(3)} + 1`, 4),
    m3: F(`${M.sqrt(3)} − 1`, 4),
    'T+': `2 + ${M.sqrt(3)}`,
    'T-': `2 − ${M.sqrt(3)}`,
    T3: `${M.sqrt(3)} − 1`,
  };
  const NEG_EXACT: Record<string, string> = {
    P: '−' + EXACT.P!,
    M: '−' + EXACT.M!,
    p3: '−' + EXACT.p3!,
    m3: '−' + EXACT.m3!,
    'T+': `−2 − ${M.sqrt(3)}`,
    'T-': `${M.sqrt(3)} − 2`,
    T3: `1 − ${M.sqrt(3)}`,
  };
  const exactC = (name: string, sg: number): Cand => {
    const h = sg > 0 ? EXACT[name]! : NEG_EXACT[name]!;
    return { v: val(h), h };
  };
  function trigExact(rng: Rng): Question<TrigP> {
    const ang = 15 * rng.pick([1, 5, 7, 11, 13, 17, 19, 23]),
      fn = rng.pick(['sin', 'cos', 'tan']),
      qd = Math.floor(ang / 90) + 1,
      ref = qd === 1 ? ang : qd === 2 ? 180 - ang : qd === 3 ? ang - 180 : 360 - ang,
      sg = fn === 'sin' ? (qd <= 2 ? 1 : -1) : fn === 'cos' ? (qd === 1 || qd === 4 ? 1 : -1) : qd % 2 ? 1 : -1;
    // reference angle 15° or 75°
    const base = fn === 'tan' ? (ref === 15 ? 'T-' : 'T+') : (fn === 'sin') === (ref === 15) ? 'M' : 'P';
    const other = base === 'M' ? 'P' : base === 'P' ? 'M' : base === 'T-' ? 'T+' : 'T-',
      look = fn === 'tan' ? 'T3' : base === 'M' ? 'm3' : 'p3';
    const ans = exactC(base, sg);
    const split = ref === 15 ? '45° − 30°' : '45° + 30°';
    return {
      prompt: `What is the exact value of ${fn} ${M.deg(ang)}?`,
      ...five(ans, [exactC(base, -sg), exactC(other, sg), exactC(other, -sg), exactC(look, sg)], () => null),
      params: { kind: 'exact', fn, ang, ask: fn },
      hints: [
        `${M.deg(ang)} is in quadrant ${['I', 'II', 'III', 'IV'][qd - 1]}, with reference angle ${M.deg(ref)}. There ${fn} is ${sg > 0 ? 'positive' : 'negative'}.`,
        fn === 'tan'
          ? `tan ${M.deg(ref)} = tan(${split}) = ${F(`1 ${ref === 15 ? '−' : '+'} ${F(1, M.sqrt(3))}`, `1 ${ref === 15 ? '+' : '−'} ${F(1, M.sqrt(3))}`)} = ${EXACT[base]}.`
          : `${fn} ${M.deg(ref)} = ${fn}(${split}); with the ${fn === 'sin' ? 'sine' : 'cosine'} sum formula and the 45° and 30° values this is ${EXACT[base]}.`,
        `With the sign: ${fn} ${M.deg(ang)} = <b>${ans.h}</b>.`,
      ],
    };
  }
  const S_LIST: Q[] = [
    [7, 5],
    [17, 13],
    [23, 17],
    [31, 25],
    [4, 3],
    [5, 4],
    [6, 5],
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [3, 5],
  ];
  function trigSumSquare(rng: Rng): Question<TrigP> {
    const s = rng.pick(S_LIST),
      ask = rng.pick(['sin2', 'cubes', 'tancot', 'fourth']),
      ss = qm(s, s),
      p2 = qs(ss, Q1); // sin 2x = s² − 1
    const half = (a: Q) => fq(a[0], 2 * a[1]);
    const table: Record<string, { say: string; ans: Q; wrong: (Q | null)[]; how: string }> = {
      sin2: {
        say: `sin 2${X}`,
        ans: p2,
        wrong: [neg(p2), ss, half(p2), qs(qk(2, s), Q1)],
        how: `Square both sides: ${sq('sin')} ${X} + 2 sin ${X} cos ${X} + ${sq('cos')} ${X} = ${qt(ss)}, so 1 + sin 2${X} = ${qt(ss)}.`,
      },
      cubes: {
        say: `${M.sup('sin', 3)} ${X} + ${M.sup('cos', 3)} ${X}`,
        ans: qm(s, qs(Q1, half(p2))),
        wrong: [qm(s, qa(Q1, half(p2))), qm(ss, s), qm(s, qs(Q1, p2)), qs(Q1, half(p2))],
        how: `Squaring gives sin ${X} cos ${X} = ${F(`${qt(ss)} − 1`, 2)} = ${qt(half(p2))}. Then ${M.sup('sin', 3)} ${X} + ${M.sup('cos', 3)} ${X} = (sin ${X} + cos ${X})(1 − sin ${X} cos ${X}).`,
      },
      tancot: {
        say: `tan ${X} + cot ${X}`,
        ans: qd(Q2, p2),
        wrong: [half(p2), neg(qd(Q2, p2)), inv(p2), qd(Q2, ss)],
        how: `tan ${X} + cot ${X} = ${F(`${sq('sin')} ${X} + ${sq('cos')} ${X}`, `sin ${X} cos ${X}`)} = ${F(1, `sin ${X} cos ${X}`)}, and squaring the given equation gives sin ${X} cos ${X} = ${qt(half(p2))}.`,
      },
      fourth: {
        say: `${M.sup('sin', 4)} ${X} + ${M.sup('cos', 4)} ${X}`,
        ans: qs(Q1, half(qm(p2, p2))),
        wrong: [qs(Q1, qm(p2, p2)), half(qm(p2, p2)), qa(Q1, half(qm(p2, p2))), qs(Q1, half(p2))],
        how: `Squaring gives sin ${X} cos ${X} = ${qt(half(p2))}. Then ${M.sup('sin', 4)} ${X} + ${M.sup('cos', 4)} ${X} = (${sq('sin')} ${X} + ${sq('cos')} ${X})² − 2${M.sup('sin', 2)} ${X} ${M.sup('cos', 2)} ${X} = 1 − 2(${qt(half(p2))})².`,
      },
    };
    const t = table[ask]!;
    return {
      prompt: `A real number ${X} satisfies sin ${X} + cos ${X} = ${F(s[0], s[1])}. What is ${t.say}?`,
      ...five(
        fr(t.ans),
        t.wrong.map((w) => (w ? fr(w) : null)),
        fracFill(t.ans),
      ),
      params: { kind: 'sumsq', s, ask },
      hints: [t.how, `Put in the numbers: <b>${F(t.ans[0], t.ans[1])}</b>.`],
    };
  }
  function trigTanC(rng: Rng): Question<TrigP> {
    let tp: Q, tq: Q;
    do
      [tp, tq] = rng.sample<Q>(
        [
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
          [5, 1],
          [1, 2],
          [1, 3],
          [3, 2],
          [2, 3],
          [3, 4],
          [4, 3],
        ],
        2,
      ) as [Q, Q];
    while (tp[0] * tq[0] === tp[1] * tq[1]);
    const sum = qa(tp, tq),
      pr = qm(tp, tq),
      ans = qd(sum, qs(pr, Q1));
    return {
      prompt: `In triangle ${V('ABC')}, tan ${V('A')} = ${kq(tp)} and tan ${V('B')} = ${kq(tq)}. What is tan ${V('C')}?`,
      ...five(fr(ans), [neg(ans), qd(sum, qa(Q1, pr)), qd(qs(pr, Q1), sum), sum].map(fr), fracFill(ans)),
      params: { kind: 'tanC', ask: 'tanC', tp, tq },
      hints: [
        `The angles add to 180°, so ${V('C')} = 180° − (${V('A')} + ${V('B')}) and tan ${V('C')} = −tan(${V('A')} + ${V('B')}).`,
        `tan(${V('A')} + ${V('B')}) = ${F(`tan ${V('A')} + tan ${V('B')}`, `1 − tan ${V('A')} tan ${V('B')}`)} = ${F(qt(sum), `1 − ${qt(pr)}`)} = ${qt(qd(sum, qs(Q1, pr)))}.`,
        `So tan ${V('C')} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<TrigP>({
    id: 'amc12.trig-identities',
    title: 'Trig values and identities',
    learn:
      p(
        `<b>Sum formulas: sin(${AL} ± ${BE}) = sin ${AL} cos ${BE} ± cos ${AL} sin ${BE}, and cos(${AL} ± ${BE}) = cos ${AL} cos ${BE} ∓ sin ${AL} sin ${BE}.</b> With ${AL} = ${BE} they give the double-angle formulas sin 2${TH} = 2 sin ${TH} cos ${TH} and cos 2${TH} = ${sq('cos')} ${TH} − ${sq('sin')} ${TH}.`,
      ) +
      p(
        `When you know one value, the identity ${sq('sin')} ${TH} + ${sq('cos')} ${TH} = 1 gives the other up to sign, and the quadrant decides the sign: sine is positive in quadrants I and II, cosine in I and IV, tangent in I and III. Angles like 15° and 105° are sums and differences of 30°, 45° and 60°.`,
      ) +
      p(
        `If you know sin ${X} + cos ${X}, square it: you get 1 + 2 sin ${X} cos ${X}. That one product unlocks sin 2${X}, tan ${X} + cot ${X}, and sums of cubes and fourth powers.`,
      ) +
      example(
        'Example',
        `If sin ${TH} = ${F(3, 5)} and ${TH} is in quadrant II, then cos ${TH} = −${F(4, 5)} (cosine is negative there). So sin 2${TH} = 2 × ${F(3, 5)} × (−${F(4, 5)}) = <b>−${F(24, 25)}</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['double', 'sum', 'exact']);
      if (kind === 'double') return trigDouble(rng);
      if (kind === 'sum') return trigSum(rng);
      return trigExact(rng);
    },
    challenge(rng) {
      return rng.chance(0.6) ? trigSumSquare(rng) : trigTanC(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'double') {
        // find the actual angle in the stated quadrant, then take the function of twice it
        const g = P.g![0] / P.g![1],
          [, lo, hi] = QUAD_RANGE[P.qd! - 1]!;
        const base = P.fn === 'sin' ? [Math.asin(g), Math.PI - Math.asin(g)] : [Math.acos(g), -Math.acos(g)];
        const th = base.flatMap((b) => [b, b + 2 * Math.PI, b - 2 * Math.PI]).filter((t) => t > lo && t < hi);
        if (th.length !== 1) return 'no single angle in that quadrant';
        return same(q, TRIG_FN[P.ask]!(2 * th[0]!), 1e-9);
      }
      if (P.kind === 'sum') {
        const al = Math.asin(P.s1![0] / P.s1![1]),
          be = Math.acos(P.c2![0] / P.c2![1]);
        const f = P.ask.startsWith('sin') ? Math.sin : Math.cos;
        return same(q, f(P.ask.includes('+') ? al + be : al - be), 1e-9);
      }
      if (P.kind === 'exact') return same(q, TRIG_FN[P.fn!]!(P.ang! * DEG), 1e-9);
      if (P.kind === 'sumsq') {
        // an actual x with sin x + cos x = s
        const s = P.s![0] / P.s![1],
          x = Math.asin(s / Math.SQRT2) - Math.PI / 4,
          sn = Math.sin(x),
          cs = Math.cos(x);
        const want = {
          sin2: Math.sin(2 * x),
          cubes: sn ** 3 + cs ** 3,
          tancot: sn / cs + cs / sn,
          fourth: sn ** 4 + cs ** 4,
        }[P.ask as 'sin2'];
        return same(q, want, 1e-9);
      }
      const C = Math.PI - Math.atan(P.tp![0] / P.tp![1]) - Math.atan(P.tq![0] / P.tq![1]);
      return same(q, Math.tan(C), 1e-9);
    },
  });

  type LawP = {
    kind: string;
    a?: number;
    k?: number;
    m?: number;
    C?: number;
    sides?: number[];
    ask?: string;
    A?: number;
    B?: number;
  };
  const SIN2: Record<number, Q> = {
    30: [1, 4],
    45: [1, 2],
    60: [3, 4],
    90: [1, 1],
    120: [3, 4],
    135: [1, 2],
    150: [1, 4],
  };
  const COS2: Record<number, Q> = {
    30: [3, 4],
    45: [1, 2],
    60: [1, 4],
    90: [0, 1],
    120: [1, 4],
    135: [1, 2],
    150: [3, 4],
  };
  const tri = (s: string) => s.split('').map(V).join('');
  function lawCosSide(rng: Rng): Question<LawP> {
    const m = rng.pick([1, 1, 2, 3]),
      acute = rng.bool(),
      C = { 1: 60, 2: 45, 3: 30 }[m]! + (acute ? 0 : { 1: 60, 2: 90, 3: 120 }[m]!),
      sg = acute ? 1 : -1,
      a = rng.int(2, 12),
      k = rng.int(1, m === 1 ? 12 : 7),
      bH = m === 1 ? N(k) : `${k === 1 ? '' : k}${M.sqrt(m)}`,
      c2 = a * a + m * k * k - sg * m * a * k;
    return {
      prompt: `In triangle ${tri('ABC')}, ${tri('BC')} = ${a}, ${tri('CA')} = ${bH}, and ∠${V('C')} = ${M.deg(C)}. What is ${tri('AB')}?`,
      ...five(
        surd(c2),
        [
          surd(a * a + m * k * k + sg * m * a * k),
          surd(a * a + m * k * k),
          surd(2 * a * a + 2 * m * k * k - sg * m * a * k, 2),
          a * a + m * k * k - 2 * sg * m * a * k > 0 ? surd(a * a + m * k * k - 2 * sg * m * a * k) : null,
        ],
        (t) => (c2 + step(t) > 0 ? surd(c2 + step(t)) : null),
      ),
      params: { kind: 'cos-side', a, k, m, C },
      hints: [
        `Law of cosines: ${sq(tri('AB'))} = ${sq(tri('BC'))} + ${sq(tri('CA'))} − 2 · ${tri('BC')} · ${tri('CA')} · cos ${V('C')}.`,
        `cos ${M.deg(C)} = ${acute ? '' : '−'}${m === 1 ? F(1, 2) : F(M.sqrt(m), 2)}, so ${sq(tri('AB'))} = ${a * a} + ${m * k * k} ${acute ? '−' : '+'} ${m * a * k} = ${c2}.`,
        `${tri('AB')} = ${M.sqrt(c2)} = <b>${surd(c2).h}</b>.`,
      ],
    };
  }
  function lawCosAngle(rng: Rng): Question<LawP> {
    let s: number[];
    do s = [rng.int(2, 15), rng.int(2, 15), rng.int(2, 15)].sort((x, y) => x - y);
    while (s[0]! + s[1]! <= s[2]! || new Set(s).size < 3 || s[0]! ** 2 + s[1]! ** 2 === s[2]! ** 2);
    const [a, b, c] = s as [number, number, number],
      ask = rng.pick(['largest', 'smallest']),
      cosOpp = (o: number, x: number, y: number) => fq(x * x + y * y - o * o, 2 * x * y),
      cL = cosOpp(c, a, b),
      cS = cosOpp(a, b, c),
      cM = cosOpp(b, a, c),
      [opp, x, y] = ask === 'largest' ? [c, a, b] : [a, b, c],
      ans = ask === 'largest' ? cL : cS;
    return {
      prompt: `A triangle has sides of lengths ${M.list(rng.shuffle(s).map((v) => N(v)))}. What is the cosine of its ${ask} angle?`,
      ...five(
        fr(ans),
        [fr(ask === 'largest' ? cS : cL), fr(cM), fr(neg(ans)), fr(fq(x * x + y * y - opp * opp, x * y))],
        fracFill(ans),
      ),
      params: { kind: 'cos-angle', sides: [a, b, c], ask },
      hints: [
        `The ${ask} angle is opposite the ${ask === 'largest' ? 'longest' : 'shortest'} side, ${opp}.`,
        `Law of cosines: cos = ${F(`${sq(x)} + ${sq(y)} − ${sq(opp)}`, `2 · ${x} · ${y}`)} = ${F(x * x + y * y - opp * opp, 2 * x * y, { raw: true })}.`,
        `That is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function lawSines(rng: Rng): Question<LawP> {
    let A0: number, B0: number;
    do [A0, B0] = rng.sample([30, 45, 60, 90, 120, 135], 2) as [number, number];
    while (A0 + B0 >= 180 || qv(SIN2[A0]!) === qv(SIN2[B0]!));
    const a = rng.int(2, 12),
      s2A = SIN2[A0]!,
      s2B = SIN2[B0]!,
      ans = qm(fq(a * a), qd(s2B, s2A)),
      cosR = COS2[A0]![0] ? qm(fq(a * a), qd(COS2[B0]!, COS2[A0]!)) : null;
    const sv = (d: number) => {
      const h = surd(SIN2[d]![0], SIN2[d]![1]).h;
      return h;
    };
    return {
      prompt: `In triangle ${tri('ABC')}, ∠${V('A')} = ${M.deg(A0)}, ∠${V('B')} = ${M.deg(B0)}, and ${tri('BC')} = ${a}. What is ${tri('CA')}?`,
      ...five(
        surd(ans[0], ans[1]),
        [
          surd(...qm(fq(a * a), qd(s2A, s2B))),
          surd(...qm(fq(a * a), s2B)),
          surd(...qd(fq(a * a), s2A)),
          cosR && cosR[0] ? surd(...cosR) : null,
        ],
        (t) => {
          const v = fq(ans[0] * (4 + step(t)) ** 2, ans[1] * 16);
          return v[0] > 0 ? surd(...v) : null;
        },
      ),
      params: { kind: 'sines', a, A: A0, B: B0 },
      hints: [
        `${tri('BC')} is opposite ∠${V('A')} and ${tri('CA')} is opposite ∠${V('B')}. Law of sines: ${F(tri('CA'), `sin ${V('B')}`)} = ${F(tri('BC'), `sin ${V('A')}`)}.`,
        `sin ${M.deg(A0)} = ${sv(A0)} and sin ${M.deg(B0)} = ${sv(B0)}, so ${tri('CA')} = ${a} · ${F(`sin ${M.deg(B0)}`, `sin ${M.deg(A0)}`)}.`,
        `${tri('CA')} = <b>${surd(ans[0], ans[1]).h}</b>.`,
      ],
    };
  }
  const qv = (a: Q) => a[0] / a[1];
  /** integer triangles with a 60° or 120° angle opposite c */
  const SIXTY: [number, number, number, number][] = [];
  for (let a = 1; a <= 30; a++)
    for (let b = a + 1; b <= 30; b++)
      for (const sg of [1, -1]) {
        const c2 = a * a + b * b - sg * a * b,
          c = Math.round(Math.sqrt(c2));
        if (c * c === c2 && c <= 40) SIXTY.push([a, b, c, sg > 0 ? 60 : 120]);
      }
  function lawSixty(rng: Rng): Question<LawP> {
    const [a, b, c, ang] = rng.pick(SIXTY),
      ask = rng.pick(['area', 'R', 'r']),
      per = a + b + c,
      L: Record<string, { say: string; ans: Cand; wrong: Cand[] }> = {
        area: {
          say: 'area',
          ans: surd(3 * a * a * b * b, 16),
          wrong: [
            surd(3 * a * a * b * b, 4),
            surd(a * a * b * b, 16),
            surd(3 * a * a * b * b, 64),
            surd(3 * a * a * c * c, 16),
          ],
        },
        R: {
          say: 'circumradius (the radius of the circle through its three vertices)',
          ans: surd(c * c, 3),
          wrong: [surd(c * c, 12), surd(4 * c * c, 3), surd(c * c, 4), surd(3 * c * c, 4)],
        },
        r: {
          say: 'inradius (the radius of the circle tangent to its three sides)',
          ans: surd(3 * a * a * b * b, 4 * per * per),
          wrong: [
            surd(3 * a * a * b * b, per * per),
            surd(3 * a * a * b * b, 16 * per * per),
            surd(c * c, 12),
            surd(3 * a * a * b * b, 4 * (a + b) * (a + b)),
          ],
        },
      },
      t = L[ask]!;
    return {
      prompt: `A triangle has sides of lengths ${M.list(rng.shuffle([a, b, c]).map((v) => N(v)))}. What is its ${t.say}?`,
      ...five(t.ans, t.wrong, (k) => {
        const v = t.ans.v * (1 + step(k) / 8);
        return v > 0 ? surd(Math.round(v * v * 64 * 3), 64 * 3) : null;
      }),
      params: { kind: 'sixty', sides: [a, b, c], ask },
      hints: [
        `Look for a special angle. The angle opposite the side ${c} has cosine ${F(`${sq(a)} + ${sq(b)} − ${sq(c)}`, `2 · ${a} · ${b}`)} = ${ang === 60 ? F(1, 2) : '−' + F(1, 2)}, so it is ${M.deg(ang)} and its sine is ${F(M.sqrt(3), 2)}.`,
        ask === 'area'
          ? `Area = ${F(1, 2)} · ${a} · ${b} · sin ${M.deg(ang)} = ${F(`${a * b}${M.sqrt(3)}`, 4)}.`
          : ask === 'R'
            ? `Law of sines: 2${V('R')} = ${F(c, `sin ${M.deg(ang)}`)} = ${F(2 * c, M.sqrt(3))}, so ${V('R')} = ${F(c, M.sqrt(3))}.`
            : `The area is ${F(1, 2)} · ${a} · ${b} · sin ${M.deg(ang)} = ${F(`${a * b}${M.sqrt(3)}`, 4)}, and the inradius is area ÷ semiperimeter, with semiperimeter ${F(per, 2)}.`,
        `That is <b>${t.ans.h}</b>.`,
      ],
    };
  }
  A.skill<LawP>({
    id: 'amc12.triangle-laws',
    title: 'The laws of sines and cosines',
    learn:
      p(
        `<b>Law of cosines: ${sq(V('c'))} = ${sq(V('a'))} + ${sq(V('b'))} − 2${V('ab')} cos ${V('C')}.</b> Use it for two sides and the angle between them, or for all three sides when you want an angle. A 60° angle gives ${sq(V('c'))} = ${sq(V('a'))} + ${sq(V('b'))} − ${V('ab')}, and a 120° angle gives ${sq(V('c'))} = ${sq(V('a'))} + ${sq(V('b'))} + ${V('ab')}.`,
      ) +
      p(
        `<b>Law of sines: ${F(V('a'), `sin ${V('A')}`)} = ${F(V('b'), `sin ${V('B')}`)} = ${F(V('c'), `sin ${V('C')}`)} = 2${V('R')},</b> where ${V('R')} is the circumradius. Use it when you know an angle and the side across from it. Area is ${F(1, 2)}${V('ab')} sin ${V('C')}.`,
      ) +
      p(
        `Contest triangles often hide a 60° or 120° angle: sides 3, 5, 7 or 5, 7, 8 look random until the law of cosines shows the cosine is ±${F(1, 2)}.`,
      ) +
      example(
        'Example',
        `Sides 5 and 8 with a 60° angle between them: ${sq(V('c'))} = 25 + 64 − 2 · 5 · 8 · ${F(1, 2)} = 49, so the third side is <b>7</b>, and the area is ${F(1, 2)} · 5 · 8 · ${F(M.sqrt(3), 2)} = 10${M.sqrt(3)}.`,
      ),
    make(rng) {
      const kind = rng.pick(['cos-side', 'cos-side', 'cos-angle', 'sines']);
      if (kind === 'cos-side') return lawCosSide(rng);
      if (kind === 'cos-angle') return lawCosAngle(rng);
      return lawSines(rng);
    },
    challenge(rng) {
      return lawSixty(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'cos-side') {
        // build the triangle in coordinates: C at the origin, B on the x-axis
        const b = P.k! * Math.sqrt(P.m!),
          Ax = b * Math.cos(P.C! * DEG),
          Ay = b * Math.sin(P.C! * DEG);
        return same(q, Math.hypot(Ax - P.a!, Ay), 1e-9);
      }
      if (P.kind === 'cos-angle' || P.kind === 'sixty') {
        const [a, b, c] = P.sides as [number, number, number];
        if (P.kind === 'sixty') {
          // Heron's formula, then R = abc / 4K and r = K / s
          const s = (a + b + c) / 2,
            K = Math.sqrt(s * (s - a) * (s - b) * (s - c));
          return same(q, P.ask === 'area' ? K : P.ask === 'R' ? (a * b * c) / (4 * K) : K / s, 1e-9);
        }
        // place the triangle and measure the angle with vectors
        const pB: Cx = [0, 0],
          pC: Cx = [a, 0],
          x = (a * a + c * c - b * b) / (2 * a),
          pA: Cx = [x, Math.sqrt(c * c - x * x)];
        const angle = (o: Cx, u: Cx, w: Cx) =>
          Math.abs(Math.atan2(u[1] - o[1], u[0] - o[0]) - Math.atan2(w[1] - o[1], w[0] - o[0]));
        // BC = a is the shortest side, so A holds the smallest angle; AB = c is the longest, so C holds the largest
        const at = P.ask === 'largest' ? angle(pC, pA, pB) : angle(pA, pB, pC);
        return same(q, Math.cos(at > Math.PI ? 2 * Math.PI - at : at), 1e-9);
      }
      // law of sines check: B at the origin, C at (a, 0), A where the two rays meet
      const a = P.a!,
        Bq = P.B! * DEG,
        Cq = Math.PI - P.A! * DEG - Bq,
        d1: Cx = [Math.cos(Bq), Math.sin(Bq)],
        d2: Cx = [-Math.cos(Cq), Math.sin(Cq)];
      // t·d1 = (a, 0) + u·d2
      const det = d1[0] * -d2[1] - d1[1] * -d2[0],
        t = (a * -d2[1]) / det,
        pA: Cx = [t * d1[0], t * d1[1]];
      return same(q, Math.hypot(pA[0] - a, pA[1]), 1e-9);
    },
  });

  const zbar = `<span style="text-decoration:overline">${Z}</span>`;
  /** a complex number written a + bi */
  function cxH(re: number, im: number): string {
    const ip = (b: number) => (b === 1 ? I : b === -1 ? '−' + I : N(b) + I);
    if (im === 0) return N(re);
    if (re === 0) return ip(im);
    return `${N(re)} ${im < 0 ? '−' : '+'} ${Math.abs(im) === 1 ? I : N(Math.abs(im)) + I}`;
  }
  /** five choices that are not numbers on a line (complex numbers): the engine shuffles them */
  function fiveText(ans: string, wrongs: string[]) {
    const out = [ans];
    for (const w of wrongs) if (out.length < 5 && out.every((o) => key(o) !== key(w))) out.push(w);
    if (out.length < 5) throw new Error('could not find five different choices');
    return { type: 'choice' as const, answer: ans, choices: out };
  }
  type CxP = {
    kind: string;
    k?: number;
    A?: number;
    B?: number;
    z1?: Cx;
    z2?: Cx;
    m?: number;
    n?: number;
    sub?: string;
    c?: number;
  };
  const kzbar = (k: number) => `${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${zbar}`;
  function cxConj(rng: Rng): Question<CxP> {
    const k = rng.pick([2, 3, 4, -2, -3]),
      x = rng.nz(-6, 6),
      y = rng.nz(-6, 6),
      A0 = (1 + k) * x,
      B0 = (1 - k) * y,
      ans = x * x + y * y;
    return {
      prompt: `The complex number ${Z} satisfies the equation below, where ${zbar} is the complex conjugate of ${Z}. What is ${sq(`|${Z}|`)}?${big(`${Z} ${kzbar(k)} = ${cxH(A0, B0)}`)}`,
      ...five(
        int(ans),
        [int(A0 * A0 + B0 * B0), int(x * x - y * y), int((x + y) ** 2), int(2 * ans)],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'conj', k, A: A0, B: B0 },
      hints: [
        `Write ${Z} = ${V('a')} + ${V('b')}${I}, so ${zbar} = ${V('a')} − ${V('b')}${I}.`,
        `Real parts: ${V('a')} ${M.signed(k).replace(/ (\d+)$/, ' $1')}${V('a')} = ${N(A0)}, so ${V('a')} = ${N(x)}. Imaginary parts: ${V('b')} ${M.signed(-k)}${V('b')} = ${N(B0)}, so ${V('b')} = ${N(y)}.`,
        `${sq(`|${Z}|`)} = ${sq(V('a'))} + ${sq(V('b'))} = ${x * x} + ${y * y} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function cxModulus(rng: Rng): Question<CxP> {
    const [t1, t2] = rng.sample(TRIPLES.slice(0, 4), 2) as [[number, number, number], [number, number, number]];
    const pick = (t: [number, number, number]): Cx => {
      const [u, w] = rng.bool() ? [t[0], t[1]] : [t[1], t[0]];
      return [u * rng.sign(), w * rng.sign()];
    };
    const z1 = pick(t1),
      z2 = pick(t2),
      m = rng.int(1, 3),
      n = rng.int(1, 2),
      r1 = t1[2],
      r2 = t2[2],
      ans = fq(r1 ** m, r2 ** n);
    const pw = (z: Cx, e: number) => (e === 1 ? `(${cxH(z[0], z[1])})` : `(${cxH(z[0], z[1])})<sup>${e}</sup>`);
    return {
      prompt: `What is ${`|${Z}|`} for the complex number below?${big(`${Z} = ${F(pw(z1, m), pw(z2, n))}`)}`,
      ...five(
        fr(ans),
        [
          fr(fq(r1 ** n, r2 ** m)),
          fr(fq(r1 ** (2 * m), r2 ** (2 * n))),
          fr(fq(r1 * m, r2 * n)),
          fr(fq((Math.abs(z1[0]) + Math.abs(z1[1])) ** m, (Math.abs(z2[0]) + Math.abs(z2[1])) ** n)),
        ],
        fracFill(ans, 0),
      ),
      params: { kind: 'modulus', z1, z2, m, n },
      hints: [
        `Absolute values multiply and divide: |${V('u')}<sup>${V('m')}</sup> / ${V('w')}<sup>${V('n')}</sup>| = |${V('u')}|<sup>${V('m')}</sup> / |${V('w')}|<sup>${V('n')}</sup>. No need to multiply anything out.`,
        `|${cxH(z1[0], z1[1])}| = ${M.sqrt(`${sq(z1[0] < 0 ? `(${N(z1[0])})` : N(z1[0]))} + ${sq(z1[1] < 0 ? `(${N(z1[1])})` : N(z1[1]))}`)} = ${r1} and |${cxH(z2[0], z2[1])}| = ${r2}.`,
        `${`|${Z}|`} = ${F(m === 1 ? N(r1) : M.sup(r1, m), n === 1 ? N(r2) : M.sup(r2, n))} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  const IPOW: Cx[] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  /** i + 2i² + … + n iⁿ, by groups of four (each group adds 2 − 2i) */
  function kikSum(n: number): Cx {
    const g = Math.floor(n / 4);
    let s: Cx = [2 * g, -2 * g];
    for (let k = 4 * g + 1; k <= n; k++) s = cadd(s, [k * IPOW[k % 4]![0], k * IPOW[k % 4]![1]]);
    return s;
  }
  function cxPowers(rng: Rng): Question<CxP> {
    const sub = rng.pick(['kik', 'kik', 'isq']),
      n = rng.int(sub === 'kik' ? 10 : 8, sub === 'kik' ? 60 : 40);
    if (sub === 'kik') {
      const s = kikSum(n),
        o1 = kikSum(n - 1),
        o2 = kikSum(n + 1);
      return {
        prompt: `What is the value of the sum below, where ${sq(I)} = −1?${big(`${I} + 2${sq(I)} + 3${M.sup(I, 3)} + 4${M.sup(I, 4)} + ⋯ + ${n}${M.sup(I, n)}`)}`,
        ...fiveText(cxH(s[0], s[1]), [
          cxH(s[1], s[0]),
          cxH(s[0], -s[1]),
          cxH(-s[0], -s[1]),
          cxH(o1[0], o1[1]),
          cxH(o2[0], o2[1]),
          cxH(-s[1], -s[0]),
        ]),
        params: { kind: 'powers', sub, n },
        hints: [
          `The powers of ${I} repeat every four: ${I}, −1, −${I}, 1. Group the terms four at a time.`,
          `Each group (4${V('j')} + 1)${I} − (4${V('j')} + 2) − (4${V('j')} + 3)${I} + (4${V('j')} + 4) adds up to 2 − 2${I}. There are ${Math.floor(n / 4)} full groups${n % 4 ? `, plus ${n % 4} leftover term${n % 4 > 1 ? 's' : ''}` : ''}.`,
          `The sum is <b>${cxH(s[0], s[1])}</b>.`,
        ],
      };
    }
    const ev = Math.floor(n / 2),
      od = n - ev,
      plain = IPOW.slice(1)
        .concat([IPOW[0]!])
        .slice(0, n % 4)
        .reduce<Cx>((a, b) => cadd(a, b), [0, 0]);
    return {
      prompt: `What is the value of the sum below, where ${sq(I)} = −1?${big(`${M.sup(I, sq(1))} + ${M.sup(I, sq(2))} + ${M.sup(I, sq(3))} + ⋯ + ${M.sup(I, sq(n))}`)}`,
      ...fiveText(cxH(ev, od), [
        cxH(od, ev),
        cxH(ev, -od),
        cxH(plain[0], plain[1]),
        cxH(n, 0),
        cxH(ev - od, od),
        cxH(od, -ev),
      ]),
      params: { kind: 'powers', sub, n },
      hints: [
        `An even ${V('k')} has ${sq(V('k'))} a multiple of 4, so ${M.sup(I, sq(V('k')))} = 1. An odd ${V('k')} has ${sq(V('k'))} one more than a multiple of 4, so ${M.sup(I, sq(V('k')))} = ${I}.`,
        `From 1 to ${n} there are ${ev} even and ${od} odd numbers.`,
        `The sum is <b>${cxH(ev, od)}</b>.`,
      ],
    };
  }
  function cxRoot(rng: Rng): Question<CxP> {
    let x: number, y: number;
    do {
      x = rng.int(1, 9);
      y = rng.nz(-9, 9);
    } while (x === Math.abs(y));
    const A0 = x * x - y * y,
      B0 = 2 * x * y;
    return {
      prompt: `Which of the following is a square root of ${cxH(A0, B0)}?`,
      ...fiveText(cxH(x, y), [cxH(x, -y), cxH(y, x), cxH(-x, y), cxH(y, -x), cxH(-y, x)]),
      params: { kind: 'root', A: A0, B: B0 },
      hints: [
        `Suppose (${V('a')} + ${V('b')}${I})² = ${cxH(A0, B0)}. Then ${sq(V('a'))} − ${sq(V('b'))} = ${N(A0)} and 2${V('ab')} = ${N(B0)}.`,
        `Also |${V('a')} + ${V('b')}${I}|² = |${cxH(A0, B0)}|, so ${sq(V('a'))} + ${sq(V('b'))} = ${M.sqrt(N(A0 * A0 + B0 * B0))} = ${x * x + y * y}. Adding and subtracting gives ${sq(V('a'))} = ${x * x} and ${sq(V('b'))} = ${y * y}.`,
        `With 2${V('ab')} = ${N(B0)} the signs match as ${cxH(x, y)} (or its negative). The answer is <b>${cxH(x, y)}</b>.`,
      ],
    };
  }
  function cxAbs(rng: Rng): Question<CxP> {
    let x = 0,
      y = 0,
      r = 0,
      c = 1,
      k = 1,
      A0 = 0,
      B0 = 0,
      ok = false;
    while (!ok) {
      const [l1, l2, h] = rng.pick(TRIPLES.slice(0, 4)),
        sc = rng.pick([1, 1, 2]);
      [x, y] = rng.bool() ? [l1 * sc, l2 * sc] : [l2 * sc, l1 * sc];
      x *= rng.sign();
      y *= rng.sign();
      r = h * sc;
      c = rng.pick([1, 2]);
      k = rng.pick([1, 2, 3]);
      A0 = c * x + k * r;
      B0 = c * y;
      // unique: solve c·a + k·√(a² + y²) = A for a
      const yy = B0 / c,
        qa2 = k * k - c * c,
        qb = 2 * A0 * c,
        qc = k * k * yy * yy - A0 * A0;
      const roots =
        qa2 === 0
          ? [-qc / qb]
          : (() => {
              const d = qb * qb - 4 * qa2 * qc;
              return d < 0 ? [] : [(-qb + Math.sqrt(d)) / (2 * qa2), (-qb - Math.sqrt(d)) / (2 * qa2)];
            })();
      ok = A0 !== 0 && roots.filter((a) => A0 - c * a >= -1e-9).length === 1;
    }
    const ans = r * r;
    return {
      prompt: `The complex number ${Z} satisfies the equation below. What is ${sq(`|${Z}|`)}?${big(`${c === 1 ? '' : c}${Z} + ${k === 1 ? '' : k}|${Z}| = ${cxH(A0, B0)}`)}`,
      ...five(int(ans), [int(A0 * A0 + B0 * B0), int(x * x), int(2 * ans), int(B0 * B0)], intFill(ans, 1, 1)),
      params: { kind: 'abs', c, k, A: A0, B: B0 },
      hints: [
        `${k === 1 ? '' : k}|${Z}| is real, so the imaginary part comes only from ${c === 1 ? '' : c}${Z}. With ${Z} = ${V('a')} + ${V('b')}${I}: ${c === 1 ? '' : c}${V('b')} = ${N(B0)}, so ${V('b')} = ${N(y)}.`,
        `Real parts: ${c === 1 ? '' : c}${V('a')} + ${k === 1 ? '' : k}${M.sqrt(`${sq(V('a'))} + ${y * y}`)} = ${N(A0)}. Isolate the root and square, and keep only the solution where ${N(A0)} − ${c === 1 ? '' : c}${V('a')} ≥ 0: ${V('a')} = ${N(x)}.`,
        `${sq(`|${Z}|`)} = ${sq(par(x))} + ${sq(par(y))} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<CxP>({
    id: 'amc12.complex',
    title: 'Complex numbers',
    learn:
      p(
        `A complex number is ${V('a')} + ${V('b')}${I} with ${sq(I)} = −1. <b>Its conjugate is ${V('a')} − ${V('b')}${I} and its absolute value is |${V('a')} + ${V('b')}${I}| = ${M.sqrt(`${sq(V('a'))} + ${sq(V('b'))}`)}.</b> Two complex numbers are equal only when their real parts match and their imaginary parts match, which turns one equation into two.`,
      ) +
      p(
        `Absolute values multiply: |${V('u')}${V('w')}| = |${V('u')}| · |${V('w')}| and |${V('u')} / ${V('w')}| = |${V('u')}| / |${V('w')}|. Powers of ${I} repeat every four: ${I}, −1, −${I}, 1.`,
      ) +
      p(
        `For an equation with ${Z} and ${zbar} or |${Z}|, write ${Z} = ${V('a')} + ${V('b')}${I} and compare the two parts. Remember |${Z}| is a real number, so it only changes the real part.`,
      ) +
      example(
        'Example',
        `If ${Z} + 2${zbar} = 9 − 4${I}, write ${Z} = ${V('a')} + ${V('b')}${I}: then 3${V('a')} − ${V('b')}${I} = 9 − 4${I}, so ${V('a')} = 3 and ${V('b')} = 4. So ${sq(`|${Z}|`)} = 9 + 16 = <b>25</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['conj', 'modulus', 'powers']);
      if (kind === 'conj') return cxConj(rng);
      if (kind === 'modulus') return cxModulus(rng);
      return cxPowers(rng);
    },
    challenge(rng) {
      return rng.bool() ? cxRoot(rng) : cxAbs(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'conj') {
        // try every whole-number z = a + bi in a wide box
        const hits: number[] = [];
        for (let a = -60; a <= 60; a++)
          for (let b = -60; b <= 60; b++) if (a + P.k! * a === P.A && b - P.k! * b === P.B) hits.push(a * a + b * b);
        if (hits.length !== 1) return `${hits.length} solutions`;
        return same(q, hits[0]!);
      }
      if (P.kind === 'modulus') {
        const z = cdiv(cpow(P.z1!, P.m!), cpow(P.z2!, P.n!));
        return same(q, Math.hypot(z[0], z[1]), 1e-9);
      }
      if (P.kind === 'powers') {
        // add the terms one at a time
        let s: Cx = [0, 0];
        for (let k = 1; k <= P.n!; k++) {
          const w = IPOW[(P.sub === 'kik' ? k : k * k) % 4]!;
          s = cadd(s, P.sub === 'kik' ? [k * w[0], k * w[1]] : w);
        }
        return q.answer === cxH(s[0], s[1]) ? true : `the sum is ${cxH(s[0], s[1])}`;
      }
      if (P.kind === 'root') {
        const roots: string[] = [];
        for (let a = -30; a <= 30; a++)
          for (let b = -30; b <= 30; b++) if (a * a - b * b === P.A && 2 * a * b === P.B) roots.push(cxH(a, b));
        return roots.includes(String(q.answer)) ? true : `square roots are ${roots.join(', ')}`;
      }
      // c·z + k|z| = A + Bi: the imaginary part gives b; solve for a by trying the real line finely, then refine
      const b = P.B! / P.c!,
        g = (a: number) => P.c! * a + P.k! * Math.hypot(a, b) - P.A!;
      const sols: number[] = [];
      for (let a = -400; a < 400; a += 0.25) {
        const u = g(a),
          w = g(a + 0.25);
        if (u === 0) sols.push(a);
        else if (u * w < 0) {
          let lo = a,
            hi = a + 0.25;
          for (let t = 0; t < 80; t++) {
            const mid = (lo + hi) / 2;
            if (g(lo) * g(mid) <= 0) hi = mid;
            else lo = mid;
          }
          sols.push((lo + hi) / 2);
        }
      }
      if (sols.length !== 1) return `${sols.length} solutions`;
      return same(q, sols[0]! ** 2 + b * b, 1e-7);
    },
  });

  type RootP = {
    kind: string;
    base?: string;
    n?: number;
    a?: number;
    b?: number;
    c?: number;
    d?: number;
    h?: number;
  };
  const OM = V('ω');
  const BASES: Record<string, { h: string; z: Cx; ns: number[]; mod: number; ang: number }> = {
    a: { h: `1 + ${I}${M.sqrt(3)}`, z: [1, Math.sqrt(3)], ns: [4, 5, 6, 7, 8, 9, 10, 11, 12], mod: 2, ang: 60 },
    b: { h: `1 − ${I}${M.sqrt(3)}`, z: [1, -Math.sqrt(3)], ns: [4, 5, 6, 7, 8, 9, 10, 11, 12], mod: 2, ang: -60 },
    c: { h: `−1 + ${I}${M.sqrt(3)}`, z: [-1, Math.sqrt(3)], ns: [4, 5, 6, 7, 8, 9, 10, 11], mod: 2, ang: 120 },
    d: { h: `${M.sqrt(3)} + ${I}`, z: [Math.sqrt(3), 1], ns: [4, 6, 8, 10, 12], mod: 2, ang: 30 },
    e: { h: `1 + ${I}`, z: [1, 1], ns: [8, 12, 16, 20], mod: Math.SQRT2, ang: 45 },
    f: { h: `1 − ${I}`, z: [1, -1], ns: [4, 8, 12, 16, 20], mod: Math.SQRT2, ang: -45 },
  };
  function rootDeMoivre(rng: Rng): Question<RootP> {
    const base = rng.pick(Object.keys(BASES)),
      B = BASES[base]!,
      n = rng.pick(B.ns),
      R = Math.round(B.mod ** n),
      ang = (((B.ang * n) % 360) + 360) % 360,
      cs = Math.round(2 * Math.cos(ang * DEG)) / 2,
      ans = Math.round(R * cs);
    return {
      prompt: `What is the real part of the number below?${big(`(${B.h})<sup>${n}</sup>`)}`,
      ...five(int(ans), [int(-ans), int(R), int(-R), int(R / 2), int(-R / 2), int(0)], intFill(ans, R / 4)),
      params: { kind: 'demoivre', base, n },
      hints: [
        `In polar form, ${B.h} has absolute value ${B.mod === 2 ? 2 : M.sqrt(2)} and angle ${M.deg(B.ang)}.`,
        `By De Moivre's theorem, raising to the ${M.ordinal(n)} power raises the absolute value to ${N(R)} and multiplies the angle by ${n}: ${M.deg(B.ang * n)}, which points the same way as ${M.deg(ang)}.`,
        `Real part: ${N(R)} · cos ${M.deg(ang)} = ${N(R)} · ${cs === 0.5 ? F(1, 2) : cs === -0.5 ? `(−${F(1, 2)})` : par(cs)} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function rootOmega(rng: Rng): Question<RootP> {
    let a: number, b: number, c: number;
    do {
      a = rng.nz(-5, 7);
      b = rng.nz(-5, 7);
      c = rng.nz(-5, 7);
    } while (a === b && b === c);
    const ans = a * a + b * b + c * c - a * b - b * c - c * a,
      ss = a * a + b * b + c * c;
    const f = (u: number, w: number) => `(${N(a)} ${M.signed(u)}${OM} ${M.signed(w)}${sq(OM)})`;
    const g = (u: number, w: number) => `(${N(a)} ${M.signed(u)}${sq(OM)} ${M.signed(w)}${OM})`;
    return {
      prompt:
        `Let ${OM} be a root of ${M.sup(Z, 3)} = 1 that is not real. What is the value of the product below?${big(f(b, c) + g(b, c))}`.replace(
          /([+−]) 1(<i>ω)/g,
          '$1 $2',
        ),
      ...five(
        int(ans),
        [int(ss), int((a + b + c) ** 2), int(ss + a * b + b * c + c * a), int(ss - 2 * (a * b + b * c + c * a))],
        intFill(ans, 1, 0),
      ),
      params: { kind: 'omega', a, b, c },
      hints: [
        `${OM} satisfies ${M.sup(OM, 3)} = 1 and 1 + ${OM} + ${sq(OM)} = 0, so ${M.sup(OM, 4)} = ${OM}.`,
        `Multiplying out, the ${sq(V('a'))}, ${sq(V('b'))}, ${sq(V('c'))} terms appear once each, and every cross term comes with ${OM} + ${sq(OM)} = −1. So the product is ${sq(V('a'))} + ${sq(V('b'))} + ${sq(V('c'))} − ${V('ab')} − ${V('bc')} − ${V('ca')}.`,
        `${ss} − (${N(a * b)}) − (${N(b * c)}) − (${N(c * a)}) = <b>${N(ans)}</b>.`,
      ],
    };
  }
  /** "z₁, z₂, z₃" or "z₁, z₂, …, z₆" */
  const zList = (n: number) =>
    n <= 3
      ? M.list(Array.from({ length: n }, (_, j) => M.sub(Z, j + 1)))
      : `${M.sub(Z, 1)}, ${M.sub(Z, 2)}, …, ${M.sub(Z, n)}`;
  function rootProduct(rng: Rng): Question<RootP> {
    const n = rng.int(3, 8),
      c = rng.pick(n > 6 ? [2, -2] : [2, 3, -2]),
      d = rng.pick([1, -1, 2]),
      ans = c ** n - d;
    const zs = (j: number | string) => M.sub(Z, j);
    return {
      prompt: `Let ${zList(n)} be the ${n} complex solutions of ${M.sup(Z, n)} = ${N(d)}. What is the product below?${big(n === 3 ? `(${N(c)} − ${zs(1)})(${N(c)} − ${zs(2)})(${N(c)} − ${zs(3)})` : `(${N(c)} − ${zs(1)})(${N(c)} − ${zs(2)}) ⋯ (${N(c)} − ${zs(n)})`)}`,
      ...five(
        int(ans),
        [int(c ** n + d), int(c ** n), int(c ** n - n * d), int((c - 1) ** n), int(-ans)],
        intFill(ans, 1),
      ),
      params: { kind: 'product', n, c, d },
      hints: [
        `The solutions are exactly the roots of ${M.sup(Z, n)} − ${par(d)}, so ${M.sup(Z, n)} − ${par(d)} = (${Z} − ${zs(1)})(${Z} − ${zs(2)}) ⋯ (${Z} − ${zs(n)}).`,
        `Put ${Z} = ${N(c)} on both sides.`,
        `The product is ${M.sup(par(c), n)} − ${par(d)} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  const POLY_SIN2: Record<number, Q> = { 3: [3, 4], 4: [1, 1], 6: [3, 4], 8: [1, 2], 12: [1, 4] };
  function rootPolygon(rng: Rng): Question<RootP> {
    const n = rng.pick([3, 4, 6, 8, 12]),
      r2 = rng.pick(n === 3 ? [1, 4] : n === 4 ? [1, 2, 4, 9] : n === 6 ? [1, 2, 3, 4] : [1, 2]),
      c = (n === 3 ? Math.round(Math.sqrt(r2)) ** 3 : r2 ** (n / 2)) * (n % 2 === 0 && rng.bool() ? -1 : 1),
      h = rng.pick([0, 0, 1, -2, 3]),
      s2 = POLY_SIN2[n]!,
      ans = surd(n * n * r2 * r2 * s2[0], 4 * s2[1]);
    return {
      prompt: `The solutions of the equation below are the vertices of a regular polygon in the complex plane. What is its area?${big(`${h === 0 ? M.sup(Z, n) : `(${Z} ${M.signed(-h)})<sup>${n}</sup>`} = ${N(c)}`)}`,
      ...five(
        ans,
        [
          surd(n * n * r2 * r2, 4),
          r2 !== 1 ? surd(n * n * r2 * s2[0], 4 * s2[1]) : surd(n * n * s2[0], 16 * s2[1]),
          surd(n * n * r2 * r2 * s2[0], s2[1]),
          surd(n * n * r2 * r2 * s2[0], 16 * s2[1]),
        ],
        (k) => (4 + step(k) > 0 ? surd(n * n * r2 * r2 * s2[0] * (4 + step(k)) ** 2, 64 * s2[1]) : null),
      ),
      params: { kind: 'polygon', n, c, h },
      hints: [
        `${h === 0 ? '' : `Shifting by ${N(h)} doesn't change the shape. `}The ${n} solutions all have absolute value ${M.sup(`|${N(c)}|`, `1/${n}`)}, so they lie on a circle of radius ${V('R')} with ${sq(V('R'))} = ${r2}, equally spaced.`,
        `The polygon splits into ${n} triangles from the center, each with two sides ${V('R')} and angle ${M.deg(360 / n)}: area ${F(1, 2)}${sq(V('R'))} sin ${M.deg(360 / n)} each.`,
        `Total: ${F(n, 2)} · ${r2} · sin ${M.deg(360 / n)} = <b>${ans.h}</b>.`,
      ],
    };
  }
  function rootRecip(rng: Rng): Question<RootP> {
    const c = rng.pick([2, 3]),
      n = rng.int(3, c === 2 ? 7 : 5),
      ans = fq(n * c ** (n - 1), c ** n - 1);
    const zs = (j: number | string) => M.sub(Z, j);
    return {
      prompt: `Let ${zList(n)} be the ${n} complex solutions of ${M.sup(Z, n)} = 1. What is the sum below?${big(n === 3 ? `${F(1, `${c} − ${zs(1)}`)} + ${F(1, `${c} − ${zs(2)}`)} + ${F(1, `${c} − ${zs(3)}`)}` : `${F(1, `${c} − ${zs(1)}`)} + ${F(1, `${c} − ${zs(2)}`)} + ⋯ + ${F(1, `${c} − ${zs(n)}`)}`)}`,
      ...five(
        fr(ans),
        [
          fr(fq(n, c ** n - 1)),
          fr(fq(n * c ** (n - 1), c ** n + 1)),
          fr(fq(c ** (n - 1), c ** n - 1)),
          fr(fq(n * c ** n, c ** n - 1)),
        ],
        fracFill(ans, 0),
      ),
      params: { kind: 'recip', n, c },
      hints: [
        `Let ${V('P')}(${Z}) = ${M.sup(Z, n)} − 1 = (${Z} − ${zs(1)}) ⋯ (${Z} − ${zs(n)}). Then ${F(`${V('P')}′(${Z})`, `${V('P')}(${Z})`)} = ${F(1, `${Z} − ${zs(1)}`)} + ⋯ + ${F(1, `${Z} − ${zs(n)}`)}.`,
        `${V('P')}′(${Z}) = ${n}${M.sup(Z, n - 1)}. At ${Z} = ${c}: ${F(`${n} · ${M.sup(c, n - 1)}`, `${M.sup(c, n)} − 1`)}.`,
        `That is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<RootP>({
    id: 'amc12.roots-of-unity',
    title: 'Polar form and roots of unity',
    learn:
      p(
        `Every complex number can be written by its size and direction: ${Z} = ${V('r')}(cos ${TH} + ${I} sin ${TH}). <b>De Moivre's theorem: ${M.sup(Z, V('n'))} = ${M.sup(V('r'), V('n'))}(cos ${V('n')}${TH} + ${I} sin ${V('n')}${TH}).</b> To raise to a power, raise the size to that power and multiply the angle.`,
      ) +
      p(
        `The ${V('n')} solutions of ${M.sup(Z, V('n'))} = ${V('c')} sit on a circle of radius ${M.sup(`|${V('c')}|`, `1/${V('n')}`)}, equally spaced, so they form a regular polygon. Because they are the roots of ${M.sup(Z, V('n'))} − ${V('c')}, that polynomial equals the product (${Z} − ${M.sub(Z, 1)})(${Z} − ${M.sub(Z, 2)}) ⋯ (${Z} − ${M.sub(Z, V('n'))}); putting in a number for ${Z} evaluates products over all the roots at once.`,
      ) +
      p(
        `A nonreal cube root of 1, called ${OM}, satisfies ${M.sup(OM, 3)} = 1 and 1 + ${OM} + ${sq(OM)} = 0. Those two facts simplify almost any expression in ${OM}.`,
      ) +
      example(
        'Example',
        `1 + ${I}${M.sqrt(3)} has size 2 and angle 60°. So (1 + ${I}${M.sqrt(3)})<sup>6</sup> has size 64 and angle 360°, which points along the positive real axis: (1 + ${I}${M.sqrt(3)})<sup>6</sup> = <b>64</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['demoivre', 'omega', 'product']);
      if (kind === 'demoivre') return rootDeMoivre(rng);
      if (kind === 'omega') return rootOmega(rng);
      return rootProduct(rng);
    },
    challenge(rng) {
      return rng.bool() ? rootPolygon(rng) : rootRecip(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'demoivre') {
        // multiply it out, one factor at a time
        const z = BASES[P.base!]!.z;
        let w: Cx = [1, 0];
        for (let k = 0; k < P.n!; k++) w = cmul(w, z);
        return same(q, w[0], 1e-9);
      }
      if (P.kind === 'omega') {
        const w = cis((2 * Math.PI) / 3),
          w2 = cmul(w, w),
          lin = (u: Cx, v: Cx): Cx => cadd(cadd([P.a!, 0], cmul([P.b!, 0], u)), cmul([P.c!, 0], v));
        const pr = cmul(lin(w, w2), lin(w2, w));
        return Math.abs(pr[1]) < 1e-9 ? same(q, pr[0], 1e-9) : 'not real';
      }
      // the actual roots, from polar form
      const n = P.n!,
        cc = P.kind === 'product' ? P.d! : P.kind === 'recip' ? 1 : P.c!,
        rad = Math.abs(cc) ** (1 / n),
        arg = cc < 0 ? Math.PI : 0,
        zs = Array.from({ length: n }, (_, j) => {
          const w = cis((arg + 2 * Math.PI * j) / n);
          return [rad * w[0] + (P.h || 0), rad * w[1]] as Cx;
        });
      if (P.kind === 'product') {
        const pr = zs.reduce<Cx>((s, z) => cmul(s, csub([P.c!, 0], z)), [1, 0]);
        return same(q, pr[0], 1e-9);
      }
      if (P.kind === 'recip') {
        const sm = zs.reduce<Cx>((s, z) => cadd(s, cdiv([1, 0], csub([P.c!, 0], z))), [0, 0]);
        return same(q, sm[0], 1e-9);
      }
      // shoelace formula over the vertices in angle order
      let area = 0;
      for (let j = 0; j < n; j++) {
        const [x1, y1] = zs[j]!,
          [x2, y2] = zs[(j + 1) % n]!;
        area += x1 * y2 - x2 * y1;
      }
      return same(q, Math.abs(area) / 2, 1e-9);
    },
  });

  /* ---------- Unit 3: counting and probability ---------- */
  const VARS = ['a', 'b', 'c', 'd', 'e'];
  const TUPLE = ['', '', 'pairs', 'triples', 'quadruples', 'quintuples'];
  type StarsP = { k: number; n: number; lo: number; hi: number; le: boolean };
  /** how many k-tuples with entries in [lo, hi] have sum n (or at most n): built up one entry at a time */
  function tupleCount(P: StarsP): number {
    let ways = new Map<number, number>([[0, 1]]);
    for (let i = 0; i < P.k; i++) {
      const next = new Map<number, number>();
      for (const [s, c] of ways)
        for (let v = P.lo; v <= P.hi && s + v <= P.n; v++) next.set(s + v, (next.get(s + v) || 0) + c);
      ways = next;
    }
    let total = 0;
    for (const [s, c] of ways) if (P.le ? s <= P.n : s === P.n) total += c;
    return total;
  }
  function starsBasic(rng: Rng): Question<StarsP> {
    const story = rng.pick(['tuple', 'share', 'shop']),
      k = rng.int(3, story === 'tuple' ? 5 : 4),
      lo = story === 'shop' ? rng.pick([0, 1]) : rng.pick([0, 1, 2]),
      n = rng.int(k * lo + 4, k * lo + 14),
      free = n - k * lo,
      ans = choose(free + k - 1, k - 1),
      name = rng.pick(NAMES);
    const vars = VARS.slice(0, k).map(V);
    const prompt =
      story === 'tuple'
        ? `How many ordered ${TUPLE[k]} (${vars.join(', ')}) of ${lo === 0 ? 'nonnegative integers' : lo === 1 ? 'positive integers' : 'integers, each at least 2,'} satisfy ${vars.join(' + ')} = ${n}?`
        : story === 'share'
          ? `${name} has ${n} identical marbles to give to ${k} friends. In how many ways can the marbles be shared if ${lo === 0 ? 'some friends may get none' : lo === 1 ? 'every friend gets at least one' : 'every friend gets at least two'}?`
          : `A bakery sells ${k} kinds of muffins. In how many ways can ${name} choose ${n} muffins${lo === 1 ? ', with at least one of each kind' : ''}? Muffins of the same kind are identical.`;
    return {
      prompt,
      ...five(
        int(ans),
        [
          int(choose(free + k - 1, k)),
          int(choose(free + k, k - 1)),
          int(choose(n + k - 1, k - 1)),
          int(choose(free - 1, k - 1)),
        ],
        intFill(ans, Math.max(1, Math.round(ans / 20)), 1),
      ),
      params: { k, n, lo, hi: n, le: false },
      hints: [
        lo === 0
          ? `Picture ${n} stars in a row and ${k - 1} bars that split them into ${k} groups (a group may be empty).`
          : `First give ${lo === 1 ? 'one' : 'two'} to each of the ${k}: that uses ${k * lo}, leaving ${free} to share with no limit.`,
        `Arranging ${free} stars and ${k - 1} bars: choose which ${k - 1} of the ${free + k - 1} places are bars, C(${free + k - 1}, ${k - 1}).`,
        `C(${free + k - 1}, ${k - 1}) = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function starsBounded(rng: Rng): Question<StarsP> {
    const kind = rng.pick(['dice', 'digits', 'atmost']);
    if (kind === 'atmost') {
      const k = rng.int(3, 4),
        lo = rng.pick([0, 1]),
        n = rng.int(k + 3, 14),
        ans = lo === 0 ? choose(n + k, k) : choose(n, k),
        vars = VARS.slice(0, k).map(V);
      return {
        prompt: `How many ordered ${TUPLE[k]} (${vars.join(', ')}) of ${lo === 0 ? 'nonnegative' : 'positive'} integers satisfy ${vars.join(' + ')} ≤ ${n}?`,
        ...five(
          int(ans),
          [
            int(lo === 0 ? choose(n + k - 1, k - 1) : choose(n - 1, k - 1)),
            int(lo === 0 ? choose(n + k, k + 1) : choose(n, k + 1)),
            int(lo === 0 ? choose(n + k - 1, k) : choose(n - 1, k)),
            int(lo === 0 ? choose(n + k + 1, k) : choose(n + 1, k)),
          ],
          intFill(ans, Math.max(1, Math.round(ans / 20)), 1),
        ),
        params: { k, n, lo, hi: n, le: true },
        hints: [
          `Add a slack variable ${V('s')} ≥ 0 for the leftover: ${vars.join(' + ')} + ${V('s')} = ${n}, an equation in ${k + 1} unknowns.`,
          lo === 0
            ? `Stars and bars with ${k} bars: C(${n} + ${k}, ${k}).`
            : `Each of ${vars.join(', ')} is at least 1; take ${k} away first: C(${n - k} + ${k}, ${k}).`,
          `That is <b>${N(ans)}</b>.`,
        ],
      };
    }
    const k = kind === 'dice' ? rng.int(3, 4) : 4,
      lo = kind === 'dice' ? 1 : 0,
      hi = kind === 'dice' ? 6 : 9,
      n = kind === 'dice' ? rng.int(k + 6, 6 * k - 6) : rng.int(10, 26),
      w = hi - lo + 1;
    let ans = 0;
    const terms: number[] = [];
    for (let j = 0; j <= k; j++) {
      const t = choose(k, j) * choose(n - k * lo - j * w + k - 1, k - 1);
      terms.push(t);
      ans += (j % 2 ? -1 : 1) * t;
    }
    const noBound = terms[0]!;
    return {
      prompt:
        kind === 'dice'
          ? `${k === 3 ? 'Three' : 'Four'} standard six-sided dice are rolled, one after another. In how many of the ${M.sup(6, k)} possible ordered results is the sum of the numbers ${n}?`
          : `How many strings of four digits, from 0000 to 9999, have digits that add up to ${n}?`,
      ...five(
        int(ans),
        [noBound, noBound - terms[1]!, noBound - terms[1]! - terms[2]!, ans + terms[2]!].map((w) =>
          w > 0 ? int(w) : null,
        ),
        intFill(ans, Math.max(1, Math.round(ans / 25)), 1),
      ),
      params: { k, n, lo, hi, le: false },
      hints: [
        `Without the upper limit of ${hi}, stars and bars gives C(${n - k * lo + k - 1}, ${k - 1}) = ${N(noBound)}${lo ? ` (after giving each ${kind === 'dice' ? 'die' : 'digit'} its minimum 1)` : ''}.`,
        `Take away the results where some entry is more than ${hi}: subtract ${w} from that entry and count again, then add back the ones where two entries are too big (inclusion and exclusion).`,
        `${terms
          .map((t, j) => (j === 0 ? N(t) : `${j % 2 ? '−' : '+'} ${N(t)}`))
          .filter((_, j) => terms[j]! > 0)
          .join(' ')} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<StarsP>({
    id: 'amc12.stars-bars',
    title: 'Stars and bars',
    learn:
      p(
        `<b>The number of ways to write ${V('n')} as an ordered sum of ${V('k')} nonnegative integers is C(${V('n')} + ${V('k')} − 1, ${V('k')} − 1).</b> Picture ${V('n')} stars in a row and ${V('k')} − 1 bars cutting them into ${V('k')} groups; every arrangement of stars and bars is one solution.`,
      ) +
      p(
        `If each part must be at least 1 (or at least 2), hand out those minimums first and count what is left. For "at most ${V('n')}", add one more variable for the leftover. Choosing identical items from ${V('k')} kinds is the same problem: the parts are how many of each kind.`,
      ) +
      p(
        `If each part has an upper limit, as with dice or digits, count without the limit and subtract the solutions that break it, using inclusion and exclusion.`,
      ) +
      example(
        'Example',
        `Positive integers with ${V('a')} + ${V('b')} + ${V('c')} = 10: give each one 1 first, leaving 7 to split freely into 3 parts. That is C(7 + 2, 2) = C(9, 2) = <b>36</b>.`,
      ),
    make(rng) {
      return starsBasic(rng);
    },
    challenge(rng) {
      return starsBounded(rng);
    },
    verify(q) {
      return same(q, tupleCount(q.params));
    },
  });

  type IeP = { kind: string; ds?: number[]; Nn?: number; ask?: string; n?: number; j?: number; k?: number; c?: number };
  const DER = [1, 0, 1, 2, 9, 44, 265, 1854, 14833];
  const PERMS: Record<number, number[][]> = {};
  const permsOf = (n: number) => (PERMS[n] ||= perms(n));
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  function ieDivisors(rng: Rng, hard: boolean): Question<IeP> {
    let ds: number[];
    do ds = (rng.sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15], 3) as number[]).sort((x, y) => x - y);
    while (ds.some((x) => ds.some((y) => x !== y && y % x === 0)));
    const Nn = rng.pick([100, 120, 150, 180, 200, 210, 240, 250, 300, 360, 400, 500, 600, 1000]),
      ask = rng.pick(hard ? ['one', 'two'] : ['any', 'none']),
      [a, b, c] = ds as [number, number, number],
      f = (d: number) => Math.floor(Nn / d),
      S1 = f(a) + f(b) + f(c),
      S2 = f(lcm(a, b)) + f(lcm(b, c)) + f(lcm(a, c)),
      S3 = f(lcm(lcm(a, b), c)),
      any = S1 - S2 + S3;
    const T: Record<string, { say: string; ans: number; wrong: number[]; how: string }> = {
      any: {
        say: `divisible by at least one of ${a}, ${b} and ${c}`,
        ans: any,
        wrong: [S1, S1 - S2, S1 - S2 - S3, Nn - any],
        how: `At least one = ${S1} − ${S2} + ${S3}`,
      },
      none: {
        say: `divisible by none of ${a}, ${b} and ${c}`,
        ans: Nn - any,
        wrong: [Nn - S1, Nn - S1 + S2, any, Nn - (S1 - S2 - S3)],
        how: `At least one = ${S1} − ${S2} + ${S3} = ${any}; none = ${N(Nn)} − ${any}`,
      },
      one: {
        say: `divisible by exactly one of ${a}, ${b} and ${c}`,
        ans: S1 - 2 * S2 + 3 * S3,
        wrong: [any, S1 - S2, S1 - 2 * S2 + S3, S2 - 3 * S3],
        how: `Exactly one = (singles) − 2(pairs) + 3(all three) = ${S1} − ${2 * S2} + ${3 * S3}`,
      },
      two: {
        say: `divisible by exactly two of ${a}, ${b} and ${c}`,
        ans: S2 - 3 * S3,
        wrong: [S2, S2 - S3, S2 - 2 * S3, S1 - 2 * S2 + 3 * S3],
        how: `Exactly two = (pairs) − 3(all three) = ${S2} − ${3 * S3}`,
      },
    };
    const t = T[ask]!;
    return {
      prompt: `How many integers from 1 to ${N(Nn)} are ${t.say}?`,
      ...five(int(t.ans), t.wrong.map(int), intFill(t.ans, 1, 0)),
      params: { kind: 'div', ds, Nn, ask },
      hints: [
        `Multiples of each: ${f(a)}, ${f(b)} and ${f(c)}, adding to ${S1}.`,
        `Multiples of two at once are multiples of the LCM: ${lcm(a, b)}, ${lcm(b, c)} and ${lcm(a, c)} give ${f(lcm(a, b))} + ${f(lcm(b, c))} + ${f(lcm(a, c))} = ${S2}. Multiples of all three (LCM ${lcm(lcm(a, b), c)}): ${S3}.`,
        `${t.how} = <b>${N(t.ans)}</b>.`,
      ],
    };
  }
  function ieDerange(rng: Rng): Question<IeP> {
    const n = rng.int(4, 7),
      j = rng.pick([0, 0, 1, 2]),
      ans = choose(n, j) * DER[n - j]!;
    return {
      prompt: `${WORD[n]} friends each write their name on a card. The cards are shuffled and each friend draws one. In how many of the ${n}! possible ways ${j === 0 ? 'does nobody draw their own card' : j === 1 ? 'does exactly one friend draw their own card' : 'do exactly two friends draw their own cards'}?`,
      ...five(
        int(ans),
        [
          int(j ? DER[n]! : fact(n) - DER[n]!),
          int(choose(n, j) * fact(n - j)),
          int(j ? DER[n - j]! : fact(n - 1)),
          int(choose(n, j) * DER[n - j - 1]!),
          int(fact(n) - ans),
        ],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'derange', n, j },
      hints: [
        j
          ? `Choose who gets their own card: C(${n}, ${j}) = ${choose(n, j)} ways. The other ${n - j} must all miss.`
          : `Count all ${n}! orders and take away those where somebody draws their own card, using inclusion and exclusion.`,
        `The number of ways ${n - j} people can all miss is ${n - j}! (1 − 1/1! + 1/2! − ⋯) = ${DER[n - j]}.`,
        `${j ? `${choose(n, j)} × ${DER[n - j]} = ` : ''}<b>${N(ans)}</b>.`,
      ],
    };
  }
  function ieOnto(rng: Rng, hard: boolean): Question<IeP> {
    const k = rng.int(2, hard ? 4 : 3),
      n = rng.int(Math.max(k + 1, 4), hard ? 8 : 6);
    let ans = 0;
    for (let j = 0; j <= k; j++) ans += (j % 2 ? -1 : 1) * choose(k, j) * (k - j) ** n;
    return {
      prompt: `${WORD[n]} different books are handed out to ${k} students, and every student must get at least one book. In how many ways can this be done?`,
      ...five(
        int(ans),
        [int(k ** n), int(choose(n - 1, k - 1)), int(k ** n - k * (k - 1) ** n), int(ans / fact(k))],
        intFill(ans, Math.max(1, Math.round(ans / 30)), 1),
      ),
      params: { kind: 'onto', n, k },
      hints: [
        `Without the rule, each book goes to any of ${k} students: ${M.sup(k, n)} = ${N(k ** n)} ways.`,
        `Subtract the ways that leave out a student: C(${k}, 1) · ${M.sup(k - 1, n)}. Then add back the ways that leave out two, and so on.`,
        `${Array.from({ length: k }, (_, j) => `${j ? (j % 2 ? '− ' : '+ ') : ''}${choose(k, j) === 1 ? '' : choose(k, j) + ' · '}${M.sup(k - j, n)}`).join(' ')} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function ieCouples(rng: Rng): Question<IeP> {
    const c = rng.pick([3, 4]),
      n = 2 * c,
      ask = rng.pick(['apart', 'together']);
    const terms = Array.from({ length: c + 1 }, (_, j) => choose(c, j) * 2 ** j * fact(n - j));
    const apart = terms.reduce((s, t, j) => s + (j % 2 ? -t : t), 0),
      ans = ask === 'apart' ? apart : fact(n) - apart;
    return {
      prompt: `${c === 3 ? 'Three' : 'Four'} couples sit in a row of ${n} chairs in a random order. In how many of the ${n}! seatings ${ask === 'apart' ? 'does no couple sit side by side' : 'does at least one couple sit side by side'}?`,
      ...five(
        int(ans),
        [
          int(ask === 'apart' ? fact(n) - terms[1]! + terms[2]! : terms[1]!),
          int(ask === 'apart' ? terms[1]! - terms[2]! : terms[1]! - terms[2]!),
          int(fact(n) - ans),
          int(ask === 'apart' ? fact(n) - c * fact(n - 1) : c * 2 * fact(n - 1) - fact(n - 2) * choose(c, 2) * 4 + 0),
        ],
        intFill(ans, Math.max(1, Math.round(ans / 30)), 1),
      ),
      params: { kind: 'couples', c, ask },
      hints: [
        `Count seatings where a chosen set of ${V('j')} couples sit together: glue each into a block (2 orders each), leaving ${n} − ${V('j')} blocks: C(${c}, ${V('j')}) · ${M.sup(2, V('j'))} · (${n} − ${V('j')})!.`,
        `By inclusion and exclusion, seatings with at least one couple together: ${terms
          .slice(1)
          .map((t, j) => `${j ? (j % 2 ? '− ' : '+ ') : ''}${N(t)}`)
          .join(' ')} = ${N(fact(n) - apart)}.`,
        ask === 'apart'
          ? `So no couple together: ${N(fact(n))} − ${N(fact(n) - apart)} = <b>${N(ans)}</b>.`
          : `That is <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<IeP>({
    id: 'amc12.inclusion-exclusion',
    title: 'Inclusion and exclusion',
    learn:
      p(
        `<b>|${V('A')} ∪ ${V('B')} ∪ ${V('C')}| = |${V('A')}| + |${V('B')}| + |${V('C')}| − |${V('A')} ∩ ${V('B')}| − |${V('B')} ∩ ${V('C')}| − |${V('A')} ∩ ${V('C')}| + |${V('A')} ∩ ${V('B')} ∩ ${V('C')}|.</b> Add the singles, subtract the pairs, add back the triple: each element ends up counted exactly once.`,
      ) +
      p(
        `It shines when the "bad" cases are easy to count in groups: numbers divisible by something (multiples of an LCM), arrangements where some chosen people get their own item, or handouts where a chosen student gets nothing. Count the bad ones with inclusion and exclusion and subtract from the total.`,
      ) +
      p(
        `For "exactly one" of three sets, the count is singles − 2 · pairs + 3 · triple; for "exactly two", it is pairs − 3 · triple.`,
      ) +
      example(
        'Example',
        `From 1 to 60, multiples of 2, 3 or 5: 30 + 20 + 12 singles, minus 10 + 4 + 6 pairs (multiples of 6, 15, 10), plus 2 multiples of 30. That is 62 − 20 + 2 = <b>44</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['div', 'div', 'derange', 'onto']);
      if (kind === 'div') return ieDivisors(rng, false);
      if (kind === 'derange') return ieDerange(rng);
      return ieOnto(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['div', 'couples', 'onto']);
      if (kind === 'div') return ieDivisors(rng, true);
      if (kind === 'couples') return ieCouples(rng);
      return ieOnto(rng, true);
    },
    verify(q) {
      const P = q.params;
      let count = 0;
      if (P.kind === 'div') {
        for (let x = 1; x <= P.Nn!; x++) {
          const hits = P.ds!.filter((d) => x % d === 0).length;
          if ({ any: hits > 0, none: hits === 0, one: hits === 1, two: hits === 2 }[P.ask as 'any']) count++;
        }
      } else if (P.kind === 'derange') {
        for (const pm of permsOf(P.n!)) if (pm.filter((v, i) => v === i).length === P.j) count++;
      } else if (P.kind === 'onto') {
        for (let code = 0; code < P.k! ** P.n!; code++) {
          const got = new Set<number>();
          for (let x = code, t = 0; t < P.n!; t++, x = Math.floor(x / P.k!)) got.add(x % P.k!);
          if (got.size === P.k) count++;
        }
      } else {
        // people 2i and 2i + 1 are a couple; pm[seat] = person
        for (const pm of permsOf(2 * P.c!)) {
          const together = pm.some((v, s) => s > 0 && Math.floor(v / 2) === Math.floor(pm[s - 1]! / 2));
          if (P.ask === 'apart' ? !together : together) count++;
        }
      }
      return same(q, count);
    },
  });

  type CondP = {
    kind: string;
    r1?: number;
    b1?: number;
    r2?: number;
    b2?: number;
    red?: boolean;
    sub?: string;
    s?: number;
    k?: number;
    n?: number;
    m?: number;
    j?: number;
    exact?: boolean;
    c?: number;
    d?: number;
    ask?: string;
  };
  function condUrns(rng: Rng): Question<CondP> {
    let r1: number, b1: number, r2: number, b2: number;
    do {
      r1 = rng.int(1, 8);
      b1 = rng.int(1, 8);
      r2 = rng.int(1, 8);
      b2 = rng.int(1, 8);
    } while (r1 * (r2 + b2) === r2 * (r1 + b1));
    const red = rng.bool(),
      n1 = r1 + b1,
      n2 = r2 + b2,
      c1 = red ? r1 : b1,
      c2 = red ? r2 : b2,
      col = red ? 'red' : 'blue',
      ans = fq(c1 * n2, c1 * n2 + c2 * n1),
      name = rng.pick(NAMES);
    return {
      prompt: `Box A holds ${r1} red and ${b1} blue marbles, and Box B holds ${r2} red and ${b2} blue marbles. ${name} flips a fair coin to choose a box, then draws one marble from it at random. The marble is ${col}. What is the probability that it came from Box A?`,
      ...five(fr(ans), [fr(fq(c1, c1 + c2)), fr(fq(c1, n1)), fr(fq(c1, 2 * n1)), fr(qs(Q1, ans))], fracFill(ans, 0)),
      params: { kind: 'urns', r1, b1, r2, b2, red },
      hints: [
        `P(Box A and ${col}) = ${F(1, 2)} · ${F(c1, n1, { raw: true })} and P(Box B and ${col}) = ${F(1, 2)} · ${F(c2, n2, { raw: true })}.`,
        `Given ${col}, the chance of Box A is its share: ${F(F(c1, n1, { raw: true }), `${F(c1, n1, { raw: true })} + ${F(c2, n2, { raw: true })}`)}. Pooling all ${c1 + c2} ${col} marbles would be wrong, because the boxes have different sizes.`,
        `That simplifies to <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  const pairsWithSum = (s: number) => 6 - Math.abs(s - 7);
  function condDice(rng: Rng): Question<CondP> {
    const sub = rng.pick(['given-k', 'given-diff', 'given-sum']);
    let s: number, k: number, num: number, den: number, uncond: number, wrongDen: number, giv: string, ev: string;
    if (sub === 'given-k') {
      k = rng.int(1, 6);
      s = k + rng.int(1, 6);
      num = s === 2 * k ? 1 : 2;
      den = 11;
      uncond = pairsWithSum(s);
      wrongDen = 12;
      giv = `at least one die shows a ${k}`;
      ev = `the sum is ${s}`;
    } else if (sub === 'given-diff') {
      k = 0;
      s = rng.int(3, 11);
      num = pairsWithSum(s) - (s % 2 === 0 ? 1 : 0);
      den = 30;
      uncond = pairsWithSum(s);
      wrongDen = 36;
      giv = 'the two dice show different numbers';
      ev = `the sum is ${s}`;
    } else {
      s = rng.int(4, 10);
      k = rng.int(Math.max(1, s - 6), Math.min(6, s - 1));
      num = s === 2 * k ? 1 : 2;
      den = pairsWithSum(s);
      uncond = 11;
      wrongDen = 6;
      giv = `the sum is ${s}`;
      ev = `at least one die shows a ${k}`;
    }
    const ans = fq(num, den);
    return {
      prompt: `Two fair six-sided dice are rolled. Given that ${giv}, what is the probability that ${ev}?`,
      ...five(fr(ans), [fr(fq(num, 36)), fr(fq(num, wrongDen)), fr(fq(num, uncond)), fr(fq(uncond, 36))], (t) =>
        num + step(t) > 0 ? fr(fq(num + step(t), den)) : null,
      ),
      params: { kind: 'dice', sub, s, k },
      hints: [
        `Of the 36 equally likely ordered rolls, count those where ${giv}: ${den}.${sub === 'given-k' ? ' (Six with the first die, six with the second, minus the one counted twice.)' : ''}`,
        `Among those, count the rolls where ${ev}: ${num}.`,
        `The probability is ${ans[1] === den ? '' : `${F(num, den, { raw: true })} = `}<b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function condCoins(rng: Rng): Question<CondP> {
    const n = rng.int(4, 8),
      m = rng.pick([1, 2]),
      j = rng.int(m + 1, n - 1),
      exact = rng.bool(),
      tail = (from: number) => {
        let t = 0;
        for (let i = from; i <= n; i++) t += choose(n, i);
        return t;
      },
      den = tail(m),
      num = exact ? choose(n, j) : tail(j),
      ans = fq(num, den);
    return {
      prompt: `A fair coin is flipped ${n} times. Given that at least ${m === 1 ? 'one flip is' : 'two flips are'} heads, what is the probability that ${exact ? `exactly ${j}` : `at least ${j}`} flips are heads?`,
      ...five(
        fr(ans),
        [
          fr(fq(num, 2 ** n)),
          fr(fq(num, den - choose(n, m))),
          fr(fq(num, den + choose(n, m - 1))),
          fr(fq(choose(n, j), 2 ** n - 1)),
        ],
        fracFill(ans, 0),
      ),
      params: { kind: 'coins', n, m, j, exact },
      hints: [
        `There are ${M.sup(2, n)} = ${2 ** n} equally likely sequences. Those with at least ${m} heads: ${M.sup(2, n)} − ${m === 1 ? 1 : `1 − ${n}`} = ${den}.`,
        `Those with ${exact ? `exactly ${j}` : `at least ${j}`} heads: ${exact ? `C(${n}, ${j}) = ${num}` : num}.`,
        `The probability is ${ans[1] === den ? '' : `${F(num, den, { raw: true })} = `}<b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function condCoinBag(rng: Rng): Question<CondP> {
    const c = rng.int(2, 9),
      d = rng.int(1, 3),
      k = rng.int(2, 5),
      ask = rng.pick(['which', 'next']),
      t = 2 ** k,
      which = fq(d * t, d * t + c),
      next = fq(2 * d * t + c, 2 * (d * t + c)),
      ans = ask === 'which' ? which : next;
    const wrong =
      ask === 'which'
        ? [fq(d, c + d), qs(Q1, which), fq(d * k, d * k + c), fq(d * (t / 2), d * (t / 2) + c)]
        : [fq(1, 2), which, fq(2 * d + c, 2 * (c + d)), fq(d * t + c, 2 * ((d * t) / 2 + c))];
    return {
      prompt: `A bag holds ${c} fair coins and ${d} coin${d > 1 ? 's' : ''} with heads on both sides. A coin is chosen at random and flipped ${k} times, landing heads every time. ${ask === 'which' ? 'What is the probability that the chosen coin has two heads?' : 'What is the probability that its next flip is also heads?'}`,
      ...five(fr(ans), wrong.map(fr), fracFill(ans, 0)),
      params: { kind: 'bag', c, d, k, ask },
      hints: [
        `P(two-headed and ${k} heads) = ${F(d, c + d)} · 1, and P(fair and ${k} heads) = ${F(c, c + d)} · ${F(1, M.sup(2, k))}.`,
        `Given ${k} heads, the two-headed chance is ${F(d, `${d} + ${F(c, t)}`)} = ${qt(which)}${ask === 'next' ? `, and a fair coin is left with probability ${qt(qs(Q1, which))}` : ''}.`,
        ask === 'which'
          ? `That is <b>${F(ans[0], ans[1])}</b>.`
          : `Next flip heads: ${qt(which)} · 1 + ${qt(qs(Q1, which))} · ${F(1, 2)} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function condTransfer(rng: Rng): Question<CondP> {
    const r1 = rng.int(1, 6),
      b1 = rng.int(1, 6),
      r2 = rng.int(1, 6),
      b2 = rng.int(1, 6),
      ans = fq(r1 * (r2 + 1), r1 * (r2 + 1) + b1 * r2),
      n1 = r1 + b1,
      n2 = r2 + b2;
    return {
      prompt: `Jar 1 holds ${r1} red and ${b1} blue beads, and Jar 2 holds ${r2} red and ${b2} blue beads. One bead is moved from Jar 1 to Jar 2 without looking. Then a bead is drawn at random from Jar 2, and it is red. What is the probability that the bead that was moved was red?`,
      ...five(
        fr(ans),
        [fr(fq(r1, n1)), fr(fq(r2 + 1, n2 + 1)), fr(fq(r1 * r2, r1 * r2 + b1 * r2)), fr(qs(Q1, ans))],
        fracFill(ans, 0),
      ),
      params: { kind: 'transfer', r1, b1, r2, b2 },
      hints: [
        `Moved red, then red drawn: ${F(r1, n1)} · ${F(r2 + 1, n2 + 1)}. Moved blue, then red drawn: ${F(b1, n1)} · ${F(r2, n2 + 1)}.`,
        `Given a red draw, the chance the moved bead was red is ${F(`${r1} · ${r2 + 1}`, `${r1} · ${r2 + 1} + ${b1} · ${r2}`)} (the common factors cancel).`,
        `That is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<CondP>({
    id: 'amc12.conditional-probability',
    title: 'Conditional probability',
    learn:
      p(
        `<b>P(${V('A')} given ${V('B')}) = P(${V('A')} and ${V('B')}) ÷ P(${V('B')}).</b> Knowing that ${V('B')} happened shrinks the world to the outcomes in ${V('B')}; the answer is the share of that smaller world where ${V('A')} also happens.`,
      ) +
      p(
        `With equally likely outcomes (dice, coins), just count: list the outcomes where ${V('B')} happens, then count how many of those also have ${V('A')}. When the stages aren't equally likely (choose a box, then a ball), multiply along each path first, then take the share of the paths that match what you saw.`,
      ) +
      p(
        `A common trap: pooling all the red marbles from two boxes of different sizes. A marble in a small box is more likely to be drawn, so the counts must be weighted by each path's probability.`,
      ) +
      example(
        'Example',
        `Two dice are rolled and at least one shows a 6. That leaves 11 outcomes, not 12 (6–6 is counted once). The sum is 10 in two of them, 4–6 and 6–4, so the probability is <b>${F(2, 11)}</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['urns', 'dice', 'coins']);
      if (kind === 'urns') return condUrns(rng);
      if (kind === 'dice') return condDice(rng);
      return condCoins(rng);
    },
    challenge(rng) {
      return rng.bool() ? condCoinBag(rng) : condTransfer(rng);
    },
    verify(q) {
      const P = q.params;
      // count with whole-number weights: every listed outcome below is equally likely, or weighted to be
      let hit = 0,
        all = 0;
      if (P.kind === 'urns') {
        const n1 = P.r1! + P.b1!,
          n2 = P.r2! + P.b2!,
          L = lcm(n1, n2);
        const balls: [number, boolean, number][] = [];
        for (let i = 0; i < n1; i++) balls.push([1, i < P.r1!, L / n1]);
        for (let i = 0; i < n2; i++) balls.push([2, i < P.r2!, L / n2]);
        for (const [box, isRed, w] of balls)
          if (isRed === P.red) {
            all += w;
            if (box === 1) hit += w;
          }
      } else if (P.kind === 'dice') {
        for (let a = 1; a <= 6; a++)
          for (let b = 1; b <= 6; b++) {
            const given =
              P.sub === 'given-k' ? a === P.k || b === P.k : P.sub === 'given-diff' ? a !== b : a + b === P.s;
            const event = P.sub === 'given-sum' ? a === P.k || b === P.k : a + b === P.s;
            if (given) {
              all++;
              if (event) hit++;
            }
          }
      } else if (P.kind === 'coins') {
        for (let mask = 0; mask < 2 ** P.n!; mask++) {
          let h = 0;
          for (let x = mask; x; x >>= 1) h += x & 1;
          if (h >= P.m!) {
            all++;
            if (P.exact ? h === P.j : h >= P.j!) hit++;
          }
        }
      } else if (P.kind === 'bag') {
        // every coin and every sequence of k + 1 flips; a two-headed coin's only sequence carries all the weight
        const k = P.k!,
          seqs = 2 ** (k + 1);
        for (let coin = 0; coin < P.c! + P.d!; coin++) {
          const two = coin >= P.c!;
          for (let sq2 = 0; sq2 < seqs; sq2++) {
            const w = two ? (sq2 === seqs - 1 ? seqs : 0) : 1,
              firstK = (sq2 & ((1 << k) - 1)) === (1 << k) - 1;
            if (!firstK || !w) continue;
            all += w;
            if (P.ask === 'which' ? two : sq2 === seqs - 1) hit += w;
          }
        }
      } else {
        const n1 = P.r1! + P.b1!,
          n2 = P.r2! + P.b2!;
        for (let mv = 0; mv < n1; mv++) {
          const movedRed = mv < P.r1!;
          for (let dr = 0; dr <= n2; dr++) {
            const drawnRed = dr < P.r2! || (dr === n2 && movedRed);
            if (drawnRed) {
              all++;
              if (movedRed) hit++;
            }
          }
        }
      }
      return all ? same(q, hit / all, 1e-12) : 'nothing to condition on';
    },
  });

  type EvP = {
    kind: string;
    m?: number;
    w?: number;
    sub?: string;
    s?: number;
    k?: number;
    n?: number;
    u?: number;
    v?: number;
  };
  function evAdjacent(rng: Rng): Question<EvP> {
    const m = rng.int(2, 6),
      w = rng.int(2, 6),
      n = m + w,
      sub = rng.pick(['row-mixed', 'row-same', 'circle']),
      mixedRow = fq(2 * m * w, n),
      ans = sub === 'row-mixed' ? mixedRow : sub === 'row-same' ? qs(fq(n - 1), mixedRow) : fq(2 * m * w, n - 1);
    const wrong: Record<string, Q[]> = {
      'row-mixed': [fq((n - 1) * 2 * m * w, n * n), fq(m * w, n), fq(2 * m * w, n - 1), fq(n - 1, 2)],
      'row-same': [qs(fq(n - 1), fq(2 * m * w, n - 1)), fq((n - 1) * (m * m + w * w), n * n), mixedRow, fq(n - 1, 2)],
      circle: [fq(2 * m * w, n), fq(m * w, n - 1), fq(2 * m * w, n * n), fq(n, 2)],
    };
    const prob = fq(2 * m * w, n * (n - 1)),
      pairs = sub === 'circle' ? n : n - 1;
    return {
      prompt:
        sub === 'circle'
          ? `${WORD[m]} red beads and ${WORD[w]!.toLowerCase()} blue beads are put in a random order around a circle. What is the expected number of places where a red bead and a blue bead are next to each other?`
          : `${WORD[m]} red tiles and ${WORD[w]!.toLowerCase()} blue tiles are laid in a row in a random order. What is the expected number of neighboring pairs that are ${sub === 'row-mixed' ? 'different colors' : 'the same color'}?`,
      ...five(fr(ans), wrong[sub]!.map(fr), fracFill(ans, 0)),
      params: { kind: 'adjacent', m, w, sub },
      hints: [
        `Linearity of expectation: add up, over the ${pairs} neighboring pairs of spots, the probability that the pair is mixed. You don't need the pairs to be independent.`,
        `A given pair of spots is mixed with probability 2 · ${F(m, n)} · ${F(w, n - 1)} = ${qt(prob)}.`,
        sub === 'row-same'
          ? `Mixed pairs: ${pairs} · ${qt(prob)} = ${qt(mixedRow)}, so same-color pairs: ${pairs} − ${qt(mixedRow)} = <b>${F(ans[0], ans[1])}</b>.`
          : `Expected number: ${pairs} · ${qt(prob)} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function evDistinct(rng: Rng): Question<EvP> {
    const s = rng.pick([4, 6, 8]),
      k = rng.int(2, s === 8 ? 3 : 4),
      sub = rng.pick(['distinct', 'missing']),
      miss = fq((s - 1) ** k, s ** (k - 1)),
      ans = sub === 'missing' ? miss : qs(fq(s), miss);
    const wrong =
      sub === 'distinct'
        ? [
            fq(s ** k - (s - 1) ** k, s ** k),
            qs(fq(s), fq((s - 1) ** (k - 1), s ** (k - 2))),
            fq(k),
            fq(s ** k - 1, s ** (k - 1)),
          ]
        : [fq((s - 1) ** k, s ** k), fq((s - 1) ** (k - 1), s ** (k - 2)), fq(s - k), fq((s - 1) ** k, s ** k - 1)];
    return {
      prompt: `A fair ${s}-sided die (faces 1 to ${s}) is rolled ${k} times. What is the expected number of ${sub === 'distinct' ? 'different numbers that appear' : `faces that never appear`}?`,
      ...five(fr(ans), wrong.map(fr), fracFill(ans, 0)),
      params: { kind: 'distinct', s, k, sub },
      hints: [
        `Linearity: for each face, find the probability it ${sub === 'distinct' ? 'appears at least once' : 'never appears'}, then add over all ${s} faces.`,
        `A given face is missed in all ${k} rolls with probability ${M.sup(`(${F(s - 1, s)})`, k)}${sub === 'distinct' ? `, so it appears with probability 1 − ${M.sup(`(${F(s - 1, s)})`, k)}` : ''}.`,
        `Expected number: ${s} · ${sub === 'distinct' ? `(1 − ${M.sup(`(${F(s - 1, s)})`, k)})` : M.sup(`(${F(s - 1, s)})`, k)} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function evMaxMin(rng: Rng): Question<EvP> {
    const s = rng.pick([4, 6, 8, 10, 12, 20]),
      sub = rng.pick(['max', 'min', 'diff']),
      mx = fq((s + 1) * (4 * s - 1), 6 * s),
      mn = fq((s + 1) * (2 * s + 1), 6 * s),
      df = fq(s * s - 1, 3 * s),
      ans = sub === 'max' ? mx : sub === 'min' ? mn : df,
      others = [mx, mn, df].filter((x) => x !== ans);
    return {
      prompt: `Two fair ${s}-sided dice, with faces 1 to ${s}, are rolled. What is the expected value of ${sub === 'max' ? 'the larger of the two numbers' : sub === 'min' ? 'the smaller of the two numbers' : 'the positive difference between the two numbers'}?`,
      ...five(fr(ans), [...others, fq(s + 1, 2), sub === 'diff' ? fq(s - 1, 2) : fq(s, 2)].map(fr), fracFill(ans, 0)),
      params: { kind: 'maxmin', s, sub },
      hints: [
        sub === 'diff'
          ? `A difference of ${V('d')} ≥ 1 happens in 2(${s} − ${V('d')}) of the ${s * s} ordered rolls.`
          : `The ${sub === 'max' ? 'larger' : 'smaller'} number is ${V('k')} in ${sub === 'max' ? `${sq(V('k'))} − ${sq(`(${V('k')} − 1)`)} = 2${V('k')} − 1` : `2(${s} − ${V('k')}) + 1`} of the ${s * s} ordered rolls.`,
        sub === 'diff'
          ? `Expected value: ${F(1, s * s)} Σ 2${V('d')}(${s} − ${V('d')}), over ${V('d')} from 1 to ${s - 1}.`
          : `Expected value: ${F(1, s * s)} Σ ${V('k')} · (${sub === 'max' ? `2${V('k')} − 1` : `${2 * s + 1} − 2${V('k')}`}), over ${V('k')} from 1 to ${s}.`,
        `That works out to <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  const harmonic = (n: number) => {
    let h: Q = [0, 1];
    for (let i = 1; i <= n; i++) h = qa(h, fq(1, i));
    return h;
  };
  function evPerm(rng: Rng): Question<EvP> {
    const n = rng.int(4, 7),
      sub = rng.pick(['records', 'peaks', 'inversions']);
    const T: Record<string, { say: string; ans: Q; wrong: Q[]; how: string[] }> = {
      records: {
        say: `numbers that are larger than every number before them (the first number always counts)`,
        ans: harmonic(n),
        wrong: [harmonic(n - 1), fq(n + 1, 2), fq(n, 2), qa(harmonic(n), Q1)],
        how: [
          `The number in position ${V('k')} beats everything before it exactly when it is the largest of the first ${V('k')}: probability ${F(1, V('k'))}.`,
          `Add over all positions: 1 + ${F(1, 2)} + ⋯ + ${F(1, n)}.`,
        ],
      },
      peaks: {
        say: `numbers that are larger than each of their neighbors (an end number has only one neighbor)`,
        ans: fq(n + 1, 3),
        wrong: [fq(n - 2, 3), fq(n, 3), fq(n + 1, 2), fq(n, 2)],
        how: [
          `An end number beats its one neighbor with probability ${F(1, 2)}; a middle number beats both neighbors with probability ${F(1, 3)} (it must be the largest of three).`,
          `Add: 2 · ${F(1, 2)} + ${n - 2} · ${F(1, 3)}.`,
        ],
      },
      inversions: {
        say: `pairs of positions where the larger number comes first`,
        ans: fq(n * (n - 1), 4),
        wrong: [fq(n * (n - 1), 2), fq(n - 1, 2), fq(n * (n + 1), 4), fq(n * n, 4)],
        how: [
          `There are C(${n}, 2) = ${choose(n, 2)} pairs of positions, and each pair is out of order with probability ${F(1, 2)}.`,
          `Add: ${choose(n, 2)} · ${F(1, 2)}.`,
        ],
      },
    };
    const t = T[sub]!;
    return {
      prompt: `The numbers 1 to ${n} are arranged in a random order. What is the expected number of ${t.say}?`,
      ...five(fr(t.ans), t.wrong.map(fr), fracFill(t.ans, 0)),
      params: { kind: 'perm', n, sub },
      hints: [...t.how, `That is <b>${F(t.ans[0], t.ans[1])}</b>.`],
    };
  }
  function evRuns(rng: Rng): Question<EvP> {
    const [u, v] = rng.pick<[number, number]>([
        [1, 3],
        [2, 3],
        [1, 4],
        [3, 4],
        [2, 5],
        [3, 5],
      ]),
      n = rng.int(5, 10),
      pq2 = fq(u * (v - u), v * v),
      ans = qa(Q1, qk(2 * (n - 1), pq2));
    return {
      prompt: `A coin that lands heads with probability ${F(u, v)} is flipped ${n} times. A run is a maximal block of equal results in a row; for example, HHTHH has three runs. What is the expected number of runs?`,
      ...five(
        fr(ans),
        [fq(n + 1, 2), qa(Q1, qk(n - 1, pq2)), qk(2 * (n - 1), pq2), qk(2 * n, pq2)].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'runs', u, v, n },
      hints: [
        `The number of runs is 1 plus the number of places where a flip differs from the one before it.`,
        `Each of the ${n - 1} neighboring pairs differs with probability 2 · ${F(u, v)} · ${F(v - u, v)} = ${qt(qk(2, pq2))}.`,
        `Expected runs: 1 + ${n - 1} · ${qt(qk(2, pq2))} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<EvP>({
    id: 'amc12.expected-value',
    title: 'Expected value',
    learn:
      p(
        `The expected value is the long-run average: each possible value times its probability, added up. <b>Linearity of expectation: the expected value of a sum is the sum of the expected values, even when the parts depend on each other.</b>`,
      ) +
      p(
        `To find an expected count, break it into yes-or-no pieces: one for each pair of neighbors, each face of a die, each position in a line. The expected count is the sum of the probabilities of the pieces. This avoids listing every arrangement.`,
      ) +
      p(
        `For the largest or smallest of a few dice, count how many outcomes give each value; for example, with two dice the larger number is ${V('k')} in 2${V('k')} − 1 of the outcomes.`,
      ) +
      example(
        'Example',
        `A fair die is rolled 3 times. Each face is missed every time with probability (${F(5, 6)})³ = ${F(125, 216)}, so the expected number of faces that never appear is 6 · ${F(125, 216)} = <b>${F(125, 36)}</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['adjacent', 'distinct', 'maxmin']);
      if (kind === 'adjacent') return evAdjacent(rng);
      if (kind === 'distinct') return evDistinct(rng);
      return evMaxMin(rng);
    },
    challenge(rng) {
      return rng.bool() ? evPerm(rng) : evRuns(rng);
    },
    verify(q) {
      const P = q.params;
      // average over every outcome, with whole-number weights
      let total = 0,
        weight = 0;
      if (P.kind === 'adjacent') {
        const n = P.m! + P.w!;
        for (let mask = 0; mask < 2 ** n; mask++) {
          let ones = 0;
          for (let x = mask; x; x >>= 1) ones += x & 1;
          if (ones !== P.m) continue;
          const bit = (i: number) => (mask >> (i % n)) & 1;
          let cnt = 0;
          for (let i = 0; i < (P.sub === 'circle' ? n : n - 1); i++)
            if ((bit(i) !== bit(i + 1)) === (P.sub !== 'row-same')) cnt++;
          total += cnt;
          weight++;
        }
      } else if (P.kind === 'distinct') {
        for (let code = 0; code < P.s! ** P.k!; code++) {
          const seen = new Set<number>();
          for (let x = code, t = 0; t < P.k!; t++, x = Math.floor(x / P.s!)) seen.add(x % P.s!);
          total += P.sub === 'distinct' ? seen.size : P.s! - seen.size;
          weight++;
        }
      } else if (P.kind === 'maxmin') {
        for (let a = 1; a <= P.s!; a++)
          for (let b = 1; b <= P.s!; b++) {
            total += P.sub === 'max' ? Math.max(a, b) : P.sub === 'min' ? Math.min(a, b) : Math.abs(a - b);
            weight++;
          }
      } else if (P.kind === 'perm') {
        for (const pm of permsOf(P.n!)) {
          let cnt = 0;
          pm.forEach((x, i) => {
            if (P.sub === 'records') cnt += pm.slice(0, i).every((y) => y < x) ? 1 : 0;
            else if (P.sub === 'peaks')
              cnt += (i === 0 || pm[i - 1]! < x) && (i === pm.length - 1 || pm[i + 1]! < x) ? 1 : 0;
            else for (let j = i + 1; j < pm.length; j++) cnt += x > pm[j]! ? 1 : 0;
          });
          total += cnt;
          weight++;
        }
      } else {
        for (let mask = 0; mask < 2 ** P.n!; mask++) {
          let h = 0,
            runs = 1;
          for (let i = 0; i < P.n!; i++) {
            h += (mask >> i) & 1;
            if (i && ((mask >> i) & 1) !== ((mask >> (i - 1)) & 1)) runs++;
          }
          const w = P.u! ** h * (P.v! - P.u!) ** (P.n! - h);
          total += runs * w;
          weight += w;
        }
      }
      return same(q, total / weight, 1e-12);
    },
  });

  /* ---------- Unit 4: number theory ---------- */
  /** a^e mod m by repeated squaring, in BigInt (for checking) */
  function modpow(a: bigint, e: bigint, m: bigint): bigint {
    let r = 1n,
      b = ((a % m) + m) % m;
    for (let x = e; x > 0n; x >>= 1n) {
      if (x & 1n) r = (r * b) % m;
      b = (b * b) % m;
    }
    return r % m;
  }
  /** a^e mod m with small numbers, one multiplication at a time */
  const powMod = (a: number, e: number, m: number) => {
    let r = 1 % m;
    for (let i = 0; i < e; i++) r = (r * a) % m;
    return r;
  };
  const resFill = (ans: number, m: number) => (k: number) => {
    const v = ans + step(k);
    return v >= 0 && v < m ? int(v) : null;
  };
  type ModP = { kind: string; a: number; n?: number; m: number; b?: number; c?: number };
  function modFermat(rng: Rng): Question<ModP> {
    const p = rng.pick([7, 11, 13, 17, 19, 23]);
    let a: number;
    do a = rng.int(2, 30);
    while (a % p === 0);
    const n = rng.int(100, 3000),
      r = n % (p - 1),
      ans = powMod(a % p, r, p);
    return {
      prompt: `What is the remainder when ${M.sup(a, n)} is divided by ${p}?`,
      ...five(
        int(ans),
        [
          int(powMod(a % p, r + 1, p)),
          int(powMod(a % p, (r + p - 3) % (p - 1), p)),
          int(powMod(a % p, n % p, p)),
          int(n % p),
        ],
        resFill(ans, p),
      ),
      params: { kind: 'fermat', a, n, m: p },
      hints: [
        `${p} is prime and doesn't divide ${a}, so by Fermat's little theorem ${M.sup(a, p - 1)} leaves remainder 1 when divided by ${p}.`,
        `${n} = ${p - 1} × ${Math.floor(n / (p - 1))} + ${r}, so ${M.sup(a, n)} has the same remainder as ${M.sup(a, r)}.`,
        `${M.sup(a, r)} leaves remainder <b>${ans}</b>.`,
      ],
    };
  }
  function modLastTwo(rng: Rng): Question<ModP> {
    const a = rng.pick([3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29, 31, 33, 37, 39]),
      n = rng.int(50, 3000),
      r = n % 40,
      ans = powMod(a, r, 100);
    return {
      prompt: `What is the remainder when ${M.sup(a, n)} is divided by 100? (That is, what number do its last two digits form?)`,
      ...five(
        int(ans),
        [
          int(powMod(a, (r + 1) % 40, 100)),
          int(powMod(a, n % 10, 100)),
          int(ans % 10),
          int(powMod(a, (r + 39) % 40, 100)),
        ],
        resFill(ans, 100),
      ),
      params: { kind: 'lasttwo', a, n, m: 100 },
      hints: [
        `${a} shares no factor with 100, and φ(100) = 40, so by Euler's theorem ${M.sup(a, 40)} leaves remainder 1 when divided by 100.`,
        `${n} = 40 × ${Math.floor(n / 40)} + ${r}, so you only need ${M.sup(a, r)} mod 100. Multiply step by step, keeping only the last two digits.`,
        `The remainder is <b>${ans}</b>.`,
      ],
    };
  }
  function modSum(rng: Rng): Question<ModP> {
    const p = rng.pick([7, 11, 13]);
    let a: number, b: number;
    do [a, b] = rng.sample([2, 3, 4, 5, 6, 8, 9, 10, 12], 2) as [number, number];
    while (a % p === 0 || b % p === 0);
    const n = rng.int(100, 2500),
      r = n % (p - 1),
      ans = (powMod(a, r, p) + powMod(b, r, p)) % p;
    return {
      prompt: `What is the remainder when ${M.sup(a, n)} + ${M.sup(b, n)} is divided by ${p}?`,
      ...five(
        int(ans),
        [
          int((powMod(a, n % p, p) + powMod(b, n % p, p)) % p),
          int((powMod(a, r + 1, p) + powMod(b, r + 1, p)) % p),
          int(powMod(a + b, r, p)),
          int((powMod(a, r, p) * powMod(b, r, p)) % p),
        ],
        resFill(ans, p),
      ),
      params: { kind: 'sum', a, b, n, m: p },
      hints: [
        `By Fermat's little theorem, the ${p - 1}th power of anything not divisible by ${p} leaves remainder 1, so exponents only matter modulo ${p - 1}.`,
        `${n} leaves remainder ${r} when divided by ${p - 1}: ${M.sup(a, r)} ≡ ${powMod(a, r, p)} and ${M.sup(b, r)} ≡ ${powMod(b, r, p)} (mod ${p}).`,
        `Add and reduce: <b>${ans}</b>.`,
      ],
    };
  }
  function modTower(rng: Rng): Question<ModP> {
    const m = rng.pick([7, 11, 13, 100]);
    let a: number, b: number, c: number;
    do {
      a = m === 100 ? rng.pick([3, 7, 9, 11, 13]) : rng.pick([2, 3, 5, 6, 7, 10]);
      b = rng.int(2, 9);
      c = rng.int(2, 6);
    } while (a % m === 0 || b ** c > 1e9 || b ** c < 12);
    const per = m === 100 ? 40 : m - 1,
      e = powMod(b, c, per),
      ans = powMod(a % m, e, m);
    return {
      prompt: `What is the remainder when ${a}<sup>${b}<sup>${c}</sup></sup> is divided by ${m}? The exponent is ${M.sup(b, c)}.`,
      ...five(
        int(ans),
        [
          int(powMod(a % m, powMod(b, c, m), m)),
          int(powMod(a % m, (b * c) % per, m)),
          int(powMod(a % m, (e + 1) % per, m)),
          int(powMod(a % m, b ** c % 10, m)),
        ],
        resFill(ans, m),
      ),
      params: { kind: 'tower', a, b, c, m },
      hints: [
        `${m === 100 ? `Euler's theorem: φ(100) = 40` : `Fermat's little theorem`} says ${M.sup(a, per)} leaves remainder 1 when divided by ${m}, so only the exponent modulo ${per} matters.`,
        `${M.sup(b, c)} mod ${per}: work it out step by step, ${b}, ${b}², … reducing modulo ${per} each time. It is ${e}.`,
        `So the remainder is that of ${M.sup(a, e)}, which is <b>${ans}</b>.`,
      ],
    };
  }
  function modComposite(rng: Rng): Question<ModP> {
    const [pp, qq] = rng.pick<[number, number]>([
        [3, 7],
        [3, 11],
        [5, 7],
        [3, 13],
        [5, 11],
        [5, 13],
        [7, 11],
        [7, 13],
      ]),
      m = pp * qq,
      lam = lcm(pp - 1, qq - 1);
    let a: number;
    do a = rng.int(2, 20);
    while (gcd(a, m) !== 1);
    const n = rng.int(200, 5000),
      ans = powMod(a, n % lam, m);
    return {
      prompt: `What is the remainder when ${M.sup(a, n)} is divided by ${m}?`,
      ...five(
        int(ans),
        [
          int(powMod(a, n % (m - 1), m)),
          int(powMod(a, (n % lam) + 1, m)),
          int(powMod(a, n % (pp - 1), m)),
          int(powMod(a, n % (qq - 1), m)),
        ],
        resFill(ans, m),
      ),
      params: { kind: 'composite', a, n, m },
      hints: [
        `${m} = ${pp} × ${qq}. By Fermat, ${M.sup(a, pp - 1)} ≡ 1 (mod ${pp}) and ${M.sup(a, qq - 1)} ≡ 1 (mod ${qq}), so ${M.sup(a, lam)} ≡ 1 modulo both, and so modulo ${m} (${lam} is the LCM of ${pp - 1} and ${qq - 1}).`,
        `${n} leaves remainder ${n % lam} when divided by ${lam}, so find ${M.sup(a, n % lam)} mod ${m}.`,
        `The remainder is <b>${ans}</b>.`,
      ],
    };
  }
  A.skill<ModP>({
    id: 'amc12.modular-powers',
    title: 'Remainders of large powers',
    learn:
      p(
        `<b>Fermat's little theorem: if ${V('p')} is prime and doesn't divide ${V('a')}, then ${M.sup(V('a'), `${V('p')} − 1`)} leaves remainder 1 when divided by ${V('p')}.</b> So to find ${M.sup(V('a'), V('n'))} mod ${V('p')}, you can replace ${V('n')} by its remainder when divided by ${V('p')} − 1.`,
      ) +
      p(
        `For a number that isn't prime, Euler's theorem does the same job: ${M.sup(V('a'), `φ(${V('m')})`)} ≡ 1 (mod ${V('m')}) when ${V('a')} and ${V('m')} share no factor. For example φ(100) = 40, which is why last two digits repeat every 40 powers (or sooner). For ${V('m')} = ${V('pq')}, the LCM of ${V('p')} − 1 and ${V('q')} − 1 already works.`,
      ) +
      p(
        `For a tower like ${V('a')}<sup>${V('b')}<sup>${V('c')}</sup></sup>, reduce the exponent ${M.sup(V('b'), V('c'))} first, modulo the cycle length, then finish with a small power.`,
      ) +
      example(
        'Example',
        `Find ${M.sup(3, 100)} mod 7. Since ${M.sup(3, 6)} ≡ 1 (mod 7) and 100 = 6 × 16 + 4, ${M.sup(3, 100)} ≡ ${M.sup(3, 4)} = 81 = 7 × 11 + 4. The remainder is <b>4</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['fermat', 'lasttwo', 'sum']);
      if (kind === 'fermat') return modFermat(rng);
      if (kind === 'lasttwo') return modLastTwo(rng);
      return modSum(rng);
    },
    challenge(rng) {
      return rng.bool() ? modTower(rng) : modComposite(rng);
    },
    verify(q) {
      const P = q.params,
        B = BigInt,
        m = B(P.m);
      let r: bigint;
      if (P.kind === 'sum') r = (modpow(B(P.a), B(P.n!), m) + modpow(B(P.b!), B(P.n!), m)) % m;
      else if (P.kind === 'tower') r = modpow(B(P.a), B(P.b!) ** B(P.c!), m);
      else r = modpow(B(P.a), B(P.n!), m);
      return same(q, Number(r));
    },
  });

  type DivP = { kind: string; ps?: number[]; es?: number[]; ask?: string; Nn?: number; k?: number; d?: number };
  const PRIME_SETS = [
    [2, 3, 5],
    [2, 3, 7],
    [2, 5, 7],
    [3, 5, 7],
    [2, 3],
    [2, 3, 5],
  ];
  /** every positive divisor of n, by trial division */
  function divisors(n: number): number[] {
    const lo: number[] = [],
      hi: number[] = [];
    for (let d = 1; d * d <= n; d++)
      if (n % d === 0) {
        lo.push(d);
        if (d * d !== n) hi.push(n / d);
      }
    return lo.concat(hi.reverse());
  }
  const factored = (ps: number[], es: number[]) =>
    ps.map((pr, i) => (es[i] === 1 ? N(pr) : M.sup(pr, es[i]!))).join(' · ');
  const prodOf = (xs: number[]) => xs.reduce((s, x) => s * x, 1);
  function divKinds(rng: Rng): Question<DivP> {
    let ps: number[], es: number[], Nn: number;
    do {
      ps = rng.pick(PRIME_SETS);
      es = ps.map(() => rng.int(1, ps.length === 2 ? 8 : 6));
      Nn = prodOf(ps.map((pr, i) => pr ** es[i]!));
    } while (Nn > 3e7 || Nn < 1000);
    const ask = rng.pick(['squares', 'cubes', 'multiple', ps[0] === 2 ? 'odd' : 'squares']),
      tau = prodOf(es.map((e) => e + 1));
    let k = 0,
      ans: number,
      wrong: number[],
      say: string,
      how: string;
    if (ask === 'squares') {
      ans = prodOf(es.map((e) => Math.floor(e / 2) + 1));
      wrong = [
        tau,
        prodOf(es.map((e) => Math.floor(e / 2))),
        prodOf(es.map((e) => Math.ceil(e / 2))),
        Math.floor(tau / 2),
      ];
      say = 'perfect squares';
      how = `A square divisor uses an even exponent of each prime: ${ps.map((pr, i) => `${M.plural(Math.floor(es[i]! / 2) + 1, 'choice')} for ${pr}`).join(', ')}.`;
    } else if (ask === 'cubes') {
      ans = prodOf(es.map((e) => Math.floor(e / 3) + 1));
      wrong = [
        prodOf(es.map((e) => Math.floor(e / 2) + 1)),
        prodOf(es.map((e) => Math.floor(e / 3))),
        prodOf(es.map((e) => Math.ceil(e / 3))),
        Math.floor(tau / 3),
      ];
      say = 'perfect cubes';
      how = `A cube divisor uses an exponent that is a multiple of 3 for each prime: ${ps.map((pr, i) => `${M.plural(Math.floor(es[i]! / 3) + 1, 'choice')} for ${pr}`).join(', ')}.`;
    } else if (ask === 'odd') {
      ans = prodOf(es.slice(1).map((e) => e + 1));
      wrong = [tau - ans, tau, prodOf(es.slice(1).map((e) => e)), Math.floor(tau / 2)];
      say = 'odd';
      how = `An odd divisor uses no factor of 2 at all, and any exponents of the other primes: ${es
        .slice(1)
        .map((e) => e + 1)
        .join(' × ')}.`;
    } else {
      const [i, j] = rng.sample(
        ps.map((_, t) => t),
        2,
      ) as [number, number];
      k = ps[i]! * ps[j]!;
      const left = es.map((e, t) => (t === i || t === j ? e - 1 : e));
      ans = prodOf(left.map((e) => e + 1));
      wrong = [
        tau - ans,
        prodOf(left),
        Math.floor(tau / 2),
        prodOf(es.map((e, t) => (t === i || t === j ? e : e + 1))),
      ];
      say = `multiples of ${k}`;
      how = `A multiple of ${k} is ${k} times a divisor of ${factored(ps, left.map((e) => e) as number[]).replace(/<sup>0<\/sup>/g, '')}: count those, ${left.map((e) => e + 1).join(' × ')}.`;
    }
    return {
      prompt: `How many positive divisors of ${factored(ps, es)} are ${say}?`,
      ...five(int(ans), wrong.map(int), intFill(ans, 1, 1)),
      params: { kind: 'kinds', ps, es, ask, k },
      hints: [
        `Every divisor is ${ps.map((pr, i) => `${M.sup(pr, M.sub(V('e'), i + 1))}`).join(' · ')}, with each exponent from 0 up to the exponent in the number.`,
        how,
        `That gives <b>${N(ans)}</b>.`,
      ],
    };
  }
  /** prime factorization of a small number */
  function factorize(n: number): [number, number][] {
    const out: [number, number][] = [];
    for (let pr = 2; pr * pr <= n; pr++)
      if (n % pr === 0) {
        let e = 0;
        while (n % pr === 0) {
          n /= pr;
          e++;
        }
        out.push([pr, e]);
      }
    if (n > 1) out.push([n, 1]);
    return out;
  }
  function divSigma(rng: Rng): Question<DivP> {
    let Nn: number, fs: [number, number][];
    do {
      Nn = rng.int(48, 900);
      fs = factorize(Nn);
    } while (fs.length < 2 || prodOf(fs.map(([, e]) => e + 1)) < 8 || (fs[0]![0] !== 2 && rng.bool()));
    const ask = fs[0]![0] === 2 && rng.bool() ? 'odd' : 'all',
      geo = (pr: number, e: number) => (pr ** (e + 1) - 1) / (pr - 1),
      sigma = prodOf(fs.map(([pr, e]) => geo(pr, e))),
      odd = prodOf(fs.filter(([pr]) => pr !== 2).map(([pr, e]) => geo(pr, e))),
      ans = ask === 'all' ? sigma : odd;
    const wrong =
      ask === 'all'
        ? [sigma - Nn, prodOf(fs.map(([pr, e]) => geo(pr, e - 1))), prodOf(fs.map(([pr, e]) => 1 + pr * e)), sigma + Nn]
        : [sigma - odd, odd - 1, prodOf(fs.filter(([pr]) => pr !== 2).map(([pr, e]) => geo(pr, e - 1))), sigma];
    return {
      prompt: `What is the sum of all the ${ask === 'odd' ? 'odd ' : ''}positive divisors of ${N(Nn)}?`,
      ...five(int(ans), wrong.map(int), intFill(ans, 1, 1)),
      params: { kind: 'sigma', Nn, ask },
      hints: [
        `${N(Nn)} = ${fs.map(([pr, e]) => (e === 1 ? N(pr) : M.sup(pr, e))).join(' · ')}.`,
        `The sum of divisors multiplies one factor per prime, (1 + ${V('p')} + ⋯ + ${M.sup(V('p'), V('e'))}): ${fs
          .filter(([pr]) => ask === 'all' || pr !== 2)
          .map(([pr, e]) => `(${Array.from({ length: e + 1 }, (_, t) => N(pr ** t)).join(' + ')})`)
          .join('')}${ask === 'odd' ? `, leaving out the 2s since an odd divisor has no factor of 2` : ''}.`,
        `That is <b>${N(ans)}</b>.`,
      ],
    };
  }
  const SMALL_PRIMES = [2, 3, 5, 7, 11, 13];
  /** every way to write d as a product of factors ≥ 2, largest first */
  function factorings(d: number, max = d): number[][] {
    if (d === 1) return [[]];
    const out: number[][] = [];
    for (let f = Math.min(d, max); f >= 2; f--)
      if (d % f === 0) for (const rest of factorings(d / f, f)) out.push([f, ...rest]);
    return out;
  }
  function divSmallest(rng: Rng): Question<DivP> {
    const d = rng.pick([6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 24]);
    const cands = factorings(d).map((fs) => prodOf(fs.map((f, i) => SMALL_PRIMES[i]! ** (f - 1))));
    const best = Math.min(...cands),
      bestF = factorings(d).find((fs) => prodOf(fs.map((f, i) => SMALL_PRIMES[i]! ** (f - 1))) === best)!;
    const swapped =
      bestF.length > 1 ? prodOf(bestF.map((f, i) => SMALL_PRIMES[bestF.length - 1 - i]! ** (f - 1))) : best * 3;
    const others = [...new Set(cands.filter((c) => c !== best))].sort((x, y) => x - y);
    return {
      prompt: `What is the smallest positive integer that has exactly ${d} positive divisors?`,
      ...five(int(best), [int(swapped), ...others.map(int), int(best * 2)], intFill(best, 6, 1)),
      params: { kind: 'smallest', d },
      hints: [
        `A number ${M.sup(V('p'), V('a'))}${M.sup(V('q'), V('b'))}⋯ has (${V('a')} + 1)(${V('b')} + 1)⋯ divisors, so write ${d} as a product of such factors.`,
        `The options for the exponents give ${others
          .concat([best])
          .sort((x, y) => x - y)
          .slice(0, 4)
          .map((c) => N(c))
          .join(', ')}${others.length > 3 ? ', …' : ''}, putting the largest exponents on the smallest primes.`,
        `The smallest is ${bestF.map((f, i) => (f - 1 === 1 ? SMALL_PRIMES[i] : M.sup(SMALL_PRIMES[i]!, f - 1))).join(' · ')} = <b>${N(best)}</b>.`,
      ],
    };
  }
  function divLcmPairs(rng: Rng): Question<DivP> {
    let ps: number[], es: number[], Nn: number;
    do {
      ps = rng.pick(PRIME_SETS);
      es = ps.map(() => rng.int(1, 4));
      Nn = prodOf(ps.map((pr, i) => pr ** es[i]!));
    } while (Nn > 50000);
    const ans = prodOf(es.map((e) => 2 * e + 1)),
      tau = prodOf(es.map((e) => e + 1));
    return {
      prompt: `How many ordered pairs (${X}, ${Y}) of positive integers have least common multiple ${factored(ps, es)}?`,
      ...five(
        int(ans),
        [int(tau * tau), int((ans + 1) / 2), int(2 * tau - 1), int(prodOf(es.map((e) => 2 * e)))],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'lcm', ps, es },
      hints: [
        `Work one prime at a time. For a prime with exponent ${V('e')}, the exponents in ${X} and ${Y} can be anything from 0 to ${V('e')}, as long as at least one of them equals ${V('e')}.`,
        `That is ${sq(`(${V('e')} + 1)`)} − ${sq(V('e'))} = 2${V('e')} + 1 choices: ${es.map((e) => 2 * e + 1).join(' × ')}.`,
        `So there are <b>${N(ans)}</b> ordered pairs.`,
      ],
    };
  }
  function divProduct(rng: Rng): Question<DivP> {
    const a = rng.int(1, 6),
      b = rng.int(1, 6),
      tau = (a + 1) * (b + 1),
      ans = ((a + b) * tau) / 2;
    return {
      prompt: `The product of all the positive divisors of ${factored([2, 3], [a, b])} equals ${M.sup(2, X)} · ${M.sup(3, Y)}. What is ${X} + ${Y}?`,
      ...five(
        int(ans),
        [(a + b) * tau, tau * Math.max(a, b), ((a + b) * (tau - 2)) / 2, (a * b * tau) / 2, ans + a + b]
          .filter((w) => Number.isInteger(w) && w > 0)
          .map(int),
        intFill(ans, 1, 1),
      ),
      params: { kind: 'product', ps: [2, 3], es: [a, b] },
      hints: [
        `The number has (${a} + 1)(${b} + 1) = ${tau} divisors. They pair up as ${V('d')} and ${F(V('N'), V('d'))}, and each pair multiplies to the number itself.`,
        `So the product is the number to the power ${F(tau, 2, { raw: true })}: ${M.sup(2, `${a} · ${qt(fq(tau, 2))}`)} · ${M.sup(3, `${b} · ${qt(fq(tau, 2))}`)}.`,
        `${X} + ${Y} = (${a} + ${b}) · ${qt(fq(tau, 2))} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<DivP>({
    id: 'amc12.divisor-functions',
    title: 'Counting and adding divisors',
    learn:
      p(
        `Write the number as ${M.sup(V('p'), V('a'))}${M.sup(V('q'), V('b'))}${M.sup(V('r'), V('c'))}⋯. A divisor picks an exponent for each prime, from 0 up to the one in the number. <b>So the number of divisors is (${V('a')} + 1)(${V('b')} + 1)(${V('c')} + 1)⋯, and the sum of the divisors is (1 + ${V('p')} + ⋯ + ${M.sup(V('p'), V('a'))})(1 + ${V('q')} + ⋯ + ${M.sup(V('q'), V('b'))})⋯.</b>`,
      ) +
      p(
        `To count special divisors, restrict the exponents: a perfect square needs every exponent even, a cube needs multiples of 3, an odd divisor needs exponent 0 on the prime 2, and a multiple of ${V('k')} needs at least the exponents in ${V('k')}.`,
      ) +
      p(
        `Turning it around, the smallest number with a given number of divisors puts the biggest exponents on the smallest primes.`,
      ) +
      example(
        'Example',
        `${M.sup(2, 4)} · ${M.sup(3, 3)} · 5 has 5 · 4 · 2 = 40 divisors. Its square divisors use exponents 0, 2, 4 for 2, then 0, 2 for 3, then 0 for 5: 3 · 2 · 1 = <b>6</b> of them.`,
      ),
    make(rng) {
      const kind = rng.pick(['kinds', 'kinds', 'sigma', 'smallest']);
      if (kind === 'kinds') return divKinds(rng);
      if (kind === 'sigma') return divSigma(rng);
      return divSmallest(rng);
    },
    challenge(rng) {
      return rng.bool() ? divLcmPairs(rng) : divProduct(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'smallest') {
        let n = 1;
        while (divisors(n).length !== P.d) n++;
        return same(q, n);
      }
      if (P.kind === 'sigma') {
        const ds = divisors(P.Nn!).filter((d) => P.ask === 'all' || d % 2 === 1);
        return same(
          q,
          ds.reduce((s, d) => s + d, 0),
        );
      }
      const Nn = prodOf(P.ps!.map((pr, i) => pr ** P.es![i]!)),
        ds = divisors(Nn);
      if (P.kind === 'lcm') {
        let c = 0;
        for (const x of ds) for (const y of ds) if (lcm(x, y) === Nn) c++;
        return same(q, c);
      }
      if (P.kind === 'product') {
        // add up the powers of 2 and of 3 in every divisor
        let e = 0;
        for (let d of ds) {
          while (d % 2 === 0) {
            d /= 2;
            e++;
          }
          while (d % 3 === 0) {
            d /= 3;
            e++;
          }
        }
        return same(q, e);
      }
      const test = {
        squares: (d: number) => isSquare(d),
        cubes: (d: number) => Math.round(Math.cbrt(d)) ** 3 === d,
        odd: (d: number) => d % 2 === 1,
        multiple: (d: number) => d % P.k! === 0,
      }[P.ask as 'squares'];
      return same(q, ds.filter(test).length);
    },
  });

  type DigP = { kind: string; n: number; c?: number; m?: number; b?: number; a?: number };
  const digitSum = (s: string) => s.split('').reduce((t, ch) => t + Number(ch), 0);
  function digFloorSqrt(rng: Rng): Question<DigP> {
    const n = rng.int(20, 200),
      m = Math.floor(Math.sqrt(n));
    let full = 0,
      noPlus = 0;
    for (let j = 1; j < m; j++) {
      full += j * (2 * j + 1);
      noPlus += j * 2 * j;
    }
    const last = m * (n - m * m + 1),
      ans = full + last;
    return {
      prompt: `What is the value of the sum below? Here ⌊${X}⌋ is the greatest integer less than or equal to ${X}.${big(`⌊${M.sqrt(1)}⌋ + ⌊${M.sqrt(2)}⌋ + ⌊${M.sqrt(3)}⌋ + ⋯ + ⌊${M.sqrt(n)}⌋`)}`,
      ...five(
        int(ans),
        [int(ans - m), int(noPlus + m * (n - m * m)), int(ans + m), int(full + m * (n - m * m))],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'floor-sqrt', n },
      hints: [
        `⌊${M.sqrt(V('k'))}⌋ = ${V('j')} for ${V('k')} from ${sq(V('j'))} to ${sq(`(${V('j')} + 1)`)} − 1: that is 2${V('j')} + 1 values of ${V('k')}.`,
        `Full blocks ${V('j')} = 1 to ${m - 1} give ${Array.from({ length: Math.min(m - 1, 4) }, (_, t) => `${t + 1} · ${2 * t + 3}`).join(' + ')}${m - 1 > 4 ? ' + ⋯' : ''} = ${N(full)}. The last block, ${V('k')} = ${m * m} to ${n}, gives ${m} · ${n - m * m + 1} = ${N(last)}.`,
        `Total: <b>${N(ans)}</b>.`,
      ],
    };
  }
  const legendre = (n: number, pr: number) => {
    let e = 0;
    for (let t = pr; t <= n; t *= pr) e += Math.floor(n / t);
    return e;
  };
  function digLegendre(rng: Rng, hard: boolean): Question<DigP> {
    const c = rng.pick(hard ? [12, 18, 20, 24, 45, 50] : [2, 3, 5, 6, 10, 15]),
      n = rng.int(hard ? 30 : 15, hard ? 90 : 60),
      fs = factorize(c),
      parts = fs.map(([pr, e]) => [pr, e, legendre(n, pr), Math.floor(legendre(n, pr) / e)] as const),
      ans = Math.min(...parts.map((t) => t[3])),
      big1 = parts.reduce((s, t) => (t[3] > s[3] ? t : s));
    return {
      prompt: `What is the largest integer ${V('k')} such that ${M.sup(c, V('k'))} divides ${n}! ?`,
      ...five(
        int(ans),
        [
          int(Math.floor(n / Math.max(...fs.map(([pr]) => pr)))),
          int(big1[3]),
          int(Math.min(...parts.map((t) => t[2]))),
          int(Math.floor(n / c)),
        ],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'legendre', n, c },
      hints: [
        `${c} = ${fs.map(([pr, e]) => (e === 1 ? N(pr) : M.sup(pr, e))).join(' · ')}. Count each prime in ${n}! with Legendre's formula: ⌊${F(n, V('p'))}⌋ + ⌊${F(n, sq(V('p')))}⌋ + ⋯.`,
        parts.map(([pr, , v]) => `${pr} appears ${v} times`).join('; ') + '.',
        `${fs.length > 1 || fs[0]![1] > 1 ? `Each ${c} needs ${fs.map(([pr, e]) => `${e === 1 ? 'one' : e} ${pr}${e > 1 ? 's' : ''}`).join(' and ')}, so the limit is ${parts.map((t) => (t[1] > 1 ? `⌊${t[2]}/${t[1]}⌋` : t[2])).join(' and ')}, whichever is smaller` : `So the exponent is ${ans}`}: <b>${ans}</b>.`,
      ],
    };
  }
  function digDigitSum(rng: Rng): Question<DigP> {
    const n = rng.int(10, 40),
      m = rng.int(2, 999),
      d = String(m).length,
      tail = String(10 ** d - m).padStart(d, '0'),
      ans = 9 * (n - d) + digitSum(tail);
    return {
      prompt: `What is the sum of the digits of ${M.sup(10, n)} − ${m}?`,
      ...five(
        int(ans),
        [int(9 * n - digitSum(String(m))), int(9 * (n - d) + digitSum(String(m))), int(ans + 9), int(ans - 9)],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'digits', n, m },
      hints: [
        `Think of ${M.sup(10, n)} − ${m} as (${M.sup(10, n)} − ${M.sup(10, d)}) + (${M.sup(10, d)} − ${m}).`,
        `${M.sup(10, n)} − ${M.sup(10, d)} is ${n - d} nines followed by ${d} zero${d > 1 ? 's' : ''}, and ${M.sup(10, d)} − ${m} = ${10 ** d - m} fills in the last ${d} digit${d > 1 ? 's' : ''} as ${tail}.`,
        `Digit sum: 9 × ${n - d} + ${digitSum(tail)} = <b>${N(ans)}</b>.`,
      ],
    };
  }
  function digFloorLog(rng: Rng): Question<DigP> {
    const b = rng.pick([2, 2, 3]),
      n = rng.int(b === 2 ? 40 : 30, b === 2 ? 600 : 400);
    let ans = 0,
      j = 0,
      parts: string[] = [];
    for (let lo = 1; lo <= n; lo *= b, j++) {
      const hi = Math.min(n, lo * b - 1),
        cnt = hi - lo + 1;
      ans += j * cnt;
      if (j) parts.push(`${j} · ${cnt}`);
    }
    parts = parts.length > 5 ? [...parts.slice(0, 3), '⋯', parts[parts.length - 1]!] : parts;
    const topLo = b ** (j - 1);
    return {
      prompt: `What is the value of the sum below? Here ⌊${X}⌋ is the greatest integer less than or equal to ${X}.${big(`⌊${lg(b, 1)}⌋ + ⌊${lg(b, 2)}⌋ + ⌊${lg(b, 3)}⌋ + ⋯ + ⌊${lg(b, n)}⌋`)}`,
      ...five(
        int(ans),
        [int(ans - (j - 1)), int(ans + (j - 1)), int(ans - (n - topLo + 1)), int(ans + j)],
        intFill(ans, 1, 1),
      ),
      params: { kind: 'floor-log', n, b },
      hints: [
        `⌊${lg(b, V('k'))}⌋ = ${V('j')} exactly when ${M.sup(b, V('j'))} ≤ ${V('k')} &lt; ${M.sup(b, `${V('j')} + 1`)}.`,
        `Group by value: ${parts.join(' + ')}, where the last group, from ${N(topLo)} to ${N(n)}, is cut short.`,
        `Total: <b>${N(ans)}</b>.`,
      ],
    };
  }
  function digCount(rng: Rng): Question<DigP> {
    let a: number, b: number;
    do {
      a = rng.int(8, 40);
      b = rng.int(8, 40);
    } while (a === b);
    const lo = Math.min(a, b),
      rest = a > b ? 2 ** (a - b) : 5 ** (b - a),
      ans = lo + String(rest).length,
      base4 = a % 2 === 0 && rng.bool();
    return {
      prompt: `How many digits does the number ${base4 ? M.sup(4, a / 2) : M.sup(2, a)} · ${M.sup(5, b)} have when written out in full?`,
      ...five(int(ans), [int(a + b), int(Math.max(a, b)), int(lo + Math.abs(a - b)), int(ans - 1)], intFill(ans, 1, 1)),
      params: { kind: 'count', n: 0, a, b },
      hints: [
        `${base4 ? `${M.sup(4, a / 2)} = ${M.sup(2, a)}. ` : ''}Pair up 2s and 5s to make 10s: ${M.sup(2, a)} · ${M.sup(5, b)} = ${M.sup(10, lo)} · ${a > b ? M.sup(2, a - b) : M.sup(5, b - a)}.`,
        `${a > b ? M.sup(2, a - b) : M.sup(5, b - a)} = ${N(rest)}, which has ${String(rest).length} digit${String(rest).length > 1 ? 's' : ''}; the ${M.sup(10, lo)} adds ${lo} zeros.`,
        `Total: <b>${ans}</b> digits.`,
      ],
    };
  }
  A.skill<DigP>({
    id: 'amc12.digits-floor',
    title: 'Digits and floor functions',
    learn:
      p(
        `<b>⌊${X}⌋, the floor of ${X}, is the greatest integer that is at most ${X}.</b> A sum like ⌊${M.sqrt(1)}⌋ + ⌊${M.sqrt(2)}⌋ + ⋯ is easiest in blocks: ⌊${M.sqrt(V('k'))}⌋ stays equal to ${V('j')} for all 2${V('j')} + 1 values of ${V('k')} from ${sq(V('j'))} to ${sq(`(${V('j')} + 1)`)} − 1.`,
      ) +
      p(
        `<b>Legendre's formula: the prime ${V('p')} appears in ${V('n')}! exactly ⌊${F(V('n'), V('p'))}⌋ + ⌊${F(V('n'), sq(V('p')))}⌋ + ⌊${F(V('n'), M.sup(V('p'), 3))}⌋ + ⋯ times.</b> For a composite base such as 12 = 2² · 3, count each prime and see which one runs out first.`,
      ) +
      p(
        `For digits, rewrite the number in a friendlier form: ${M.sup(10, V('n'))} − 37 is a row of nines ending in 63, and ${M.sup(2, V('a'))} · ${M.sup(5, V('b'))} is a power of 10 times a leftover power of 2 or 5.`,
      ) +
      example(
        'Example',
        `How many times does 3 divide 30!? Legendre: ⌊30/3⌋ + ⌊30/9⌋ + ⌊30/27⌋ = 10 + 3 + 1 = <b>14</b>. So the largest power of 3 dividing 30! is ${M.sup(3, 14)}.`,
      ),
    make(rng) {
      const kind = rng.pick(['floor-sqrt', 'legendre', 'digits']);
      if (kind === 'floor-sqrt') return digFloorSqrt(rng);
      if (kind === 'legendre') return digLegendre(rng, false);
      return digDigitSum(rng);
    },
    challenge(rng) {
      const kind = rng.pick(['floor-log', 'legendre', 'count']);
      if (kind === 'floor-log') return digFloorLog(rng);
      if (kind === 'legendre') return digLegendre(rng, true);
      return digCount(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'floor-sqrt') {
        let s = 0;
        for (let k = 1; k <= P.n; k++) {
          let r = 0;
          while ((r + 1) * (r + 1) <= k) r++;
          s += r;
        }
        return same(q, s);
      }
      if (P.kind === 'floor-log') {
        let s = 0;
        for (let k = 1; k <= P.n; k++) {
          let e = 0;
          for (let t = P.b!; t <= k; t *= P.b!) e++;
          s += e;
        }
        return same(q, s);
      }
      if (P.kind === 'legendre') {
        // multiply out n! and divide by c while it goes
        let f = 1n;
        for (let i = 2n; i <= BigInt(P.n); i++) f *= i;
        let k = 0;
        while (f % BigInt(P.c!) === 0n) {
          f /= BigInt(P.c!);
          k++;
        }
        return same(q, k);
      }
      if (P.kind === 'digits') return same(q, digitSum((10n ** BigInt(P.n) - BigInt(P.m!)).toString()));
      return same(q, (2n ** BigInt(P.a!) * 5n ** BigInt(P.b!)).toString().length);
    },
  });

  /* ---------- Unit 5: geometry ---------- */
  /** "work = <b>answer</b>", or just the bold answer when the two read the same */
  const thenBold = (work: string, ans: string) =>
    A.stripTags(work).replace(/\s+/g, '') === A.stripTags(ans).replace(/\s+/g, '')
      ? `<b>${ans}</b>`
      : `${work} = <b>${ans}</b>`;
  /** "x² + y² − 4x + 6y − 12 = 0" from D, E, F */
  const circleEq = (D: number, E: number, Fc: number) =>
    `${sq(X)} + ${sq(Y)}${D ? ` ${D < 0 ? '−' : '+'} ${coefStr(Math.abs(D))}${X}` : ''}${E ? ` ${E < 0 ? '−' : '+'} ${coefStr(Math.abs(E))}${Y}` : ''}${Fc ? ' ' + M.signed(Fc) : ''} = 0`;
  /** "3x − 4y = 7" */
  const lineEq = (a: number, b: number, k: number) =>
    `${a ? `${coefStr(a)}${X}` : ''}${b ? `${a ? (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${coefStr(Math.abs(b))}${Y}` : ''} = ${N(k)}`;
  type CoordP = {
    kind: string;
    a?: number;
    b?: number;
    k?: number;
    pt?: number[];
    D?: number;
    E?: number;
    Fc?: number;
    c2?: number[];
    A?: number[];
    B?: number[];
    mirror?: string;
  };
  const DIRS: [number, number][] = [
    [3, 4],
    [4, 3],
    [5, 12],
    [12, 5],
    [1, 1],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 1],
    [2, 3],
    [8, 15],
  ];
  function coordPointLine(rng: Rng): Question<CoordP> {
    let a: number, b: number, k: number, x0: number, y0: number, Nv: number;
    do {
      [a, b] = rng.pick(DIRS);
      b *= rng.sign();
      k = rng.int(-20, 20);
      x0 = rng.int(-8, 8);
      y0 = rng.int(-8, 8);
      Nv = a * x0 + b * y0 - k;
    } while (Nv === 0 || a * x0 + b * y0 === 0);
    const L2 = a * a + b * b;
    return {
      prompt: `What is the distance from the point ${M.pt(x0, y0)} to the line ${lineEq(a, b, k)}?`,
      ...five(
        surd(Nv * Nv, L2),
        [
          surd(Nv * Nv, L2 * L2),
          surd(Nv * Nv, (Math.abs(a) + Math.abs(b)) ** 2),
          Nv + 2 * k ? surd((Nv + 2 * k) ** 2, L2) : null,
          surd((a * x0 + b * y0) ** 2, L2),
        ],
        (t) => (4 + step(t) > 0 ? surd(Nv * Nv * (4 + step(t)) ** 2, 16 * L2) : null),
      ),
      params: { kind: 'point-line', a, b, k, pt: [x0, y0] },
      hints: [
        `The distance from (${V('x')}₀, ${V('y')}₀) to ${V('a')}${X} + ${V('b')}${Y} = ${V('k')} is ${F(`|${V('a')}${V('x')}₀ + ${V('b')}${V('y')}₀ − ${V('k')}|`, M.sqrt(`${sq(V('a'))} + ${sq(V('b'))}`))}.`,
        `Here the top is |${a} · ${par(x0)} + ${par(b)} · ${par(y0)} − ${par(k)}| = ${Math.abs(Nv)} and the bottom is ${M.sqrt(L2)}.`,
        `The distance is <b>${surd(Nv * Nv, L2).h}</b>.`,
      ],
    };
  }
  const PYTH_DIRS: [number, number, number][] = [
    [3, 4, 5],
    [4, 3, 5],
    [5, 12, 13],
    [12, 5, 13],
    [1, 0, 1],
    [0, 1, 1],
  ];
  function coordChord(rng: Rng): Question<CoordP> {
    const h = rng.int(-5, 5),
      kk = rng.int(-5, 5),
      R2 = rng.int(10, 100),
      [a, b0, c5] = rng.pick(PYTH_DIRS),
      b = b0 * rng.sign();
    let Nv: number;
    do Nv = c5 * rng.nz(-Math.floor(Math.sqrt(R2)), Math.floor(Math.sqrt(R2)));
    while (Nv * Nv >= R2 * c5 * c5);
    const e = a * h + b * kk - Nv,
      D = -2 * h,
      E = -2 * kk,
      Fc = h * h + kk * kk - R2,
      in2 = R2 * c5 * c5 - Nv * Nv;
    return {
      prompt: `The line ${lineEq(a, b, e)} cuts the circle below in two points. How long is the chord between them?${big(circleEq(D, E, Fc))}`,
      ...five(
        surd(4 * in2, c5 * c5),
        [
          surd(in2, c5 * c5),
          surd(4 * (R2 * c5 * c5 + Nv * Nv), c5 * c5),
          surd(4 * R2),
          R2 * c5 - Math.abs(Nv) > 0 ? surd(4 * (R2 * c5 - Math.abs(Nv)), c5) : null,
        ],
        (t) => (4 + step(t) > 0 ? surd(4 * in2 * (4 + step(t)) ** 2, 16 * c5 * c5) : null),
      ),
      params: { kind: 'chord', a, b, k: e, D, E, Fc },
      hints: [
        `Complete the squares: (${X} ${M.signed(-h)})² + (${Y} ${M.signed(-kk)})² = ${R2}, so the center is ${M.pt(h, kk)} and ${sq(V('r'))} = ${R2}.`.replace(
          /\(([^()]*) \+ 0\)/g,
          '$1',
        ),
        `Distance from the center to the line: ${V('d')} = ${F(`|${a} · ${par(h)} + ${par(b)} · ${par(kk)} − ${par(e)}|`, M.sqrt(a * a + b * b))} = ${F(Math.abs(Nv), c5)}.`,
        `Half the chord is ${M.sqrt(`${sq(V('r'))} − ${sq(V('d'))}`)}, so the chord is 2${M.sqrt(`${R2} − ${qt(fq(Nv * Nv, c5 * c5))}`)} = <b>${surd(4 * in2, c5 * c5).h}</b>.`,
      ],
    };
  }
  function coordTangent(rng: Rng): Question<CoordP> {
    let h: number, kk: number, R2: number, x0: number, y0: number, d2: number;
    do {
      h = rng.int(-5, 5);
      kk = rng.int(-5, 5);
      R2 = rng.int(4, 40);
      x0 = rng.int(-9, 9);
      y0 = rng.int(-9, 9);
      d2 = (x0 - h) ** 2 + (y0 - kk) ** 2;
    } while (d2 <= R2 + 1 || (h === 0 && kk === 0));
    const D = -2 * h,
      E = -2 * kk,
      Fc = h * h + kk * kk - R2,
      plain = x0 * x0 + y0 * y0 + Fc;
    return {
      prompt: `A line through the point ${M.pt(x0, y0)} is tangent to the circle below. How long is the tangent segment, from ${M.pt(x0, y0)} to the point of tangency?${big(circleEq(D, E, Fc))}`,
      ...five(surd(d2 - R2), [surd(d2), surd(d2 + R2), plain > 0 ? surd(plain) : null, surd(R2)], (t) =>
        d2 - R2 + step(t) > 0 ? surd(d2 - R2 + step(t)) : null,
      ),
      params: { kind: 'tangent', pt: [x0, y0], D, E, Fc },
      hints: [
        `Complete the squares to find the center ${M.pt(h, kk)} and ${sq(V('r'))} = ${R2}.`,
        `The radius to the point of tangency is perpendicular to the tangent, so the tangent length ${V('t')} satisfies ${sq(V('t'))} + ${sq(V('r'))} = (distance to the center)² = ${d2}.`,
        `${sq(V('t'))} = ${d2} − ${R2} = ${d2 - R2}, so the tangent is <b>${surd(d2 - R2).h}</b>.`,
      ],
    };
  }
  function coordCommonChord(rng: Rng): Question<CoordP> {
    let h: number, kk: number, dx: number, dy: number, d: number, R1: number, R2: number, num: number, in2: number;
    do {
      h = rng.int(-4, 4);
      kk = rng.int(-4, 4);
      const [p0, q0, c0] = rng.pick(PYTH_DIRS),
        sc = rng.int(1, c0 === 1 ? 8 : 2);
      dx = p0 * sc * rng.sign();
      dy = q0 * sc * rng.sign();
      d = c0 * sc;
      // the chord sits t from the first center and |d − t| from the second, with half-length √w
      const t = rng.int(1, d + 3),
        w = rng.int(2, 60);
      R1 = t * t + w;
      R2 = (d - t) ** 2 + w;
      num = d * d + R1 - R2;
      in2 = 4 * R1 * d * d - num * num;
    } while (R1 === R2);
    const c2 = [h + dx, kk + dy];
    return {
      prompt: `The two circles below meet in two points. How long is their common chord?${big(`${circleEq(-2 * h, -2 * kk, h * h + kk * kk - R1)}<br>${circleEq(-2 * c2[0]!, -2 * c2[1]!, c2[0]! ** 2 + c2[1]! ** 2 - R2)}`)}`,
      ...five(
        surd(in2, d * d),
        [
          surd(in2, 4 * d * d),
          4 * R1 - d * d > 0 ? surd(4 * R1 - d * d) : null,
          surd(4 * R1 * d * d + num * num, d * d),
          surd(4 * R1),
        ],
        (t) => (4 + step(t) > 0 ? surd(in2 * (4 + step(t)) ** 2, 16 * d * d) : null),
      ),
      params: {
        kind: 'common',
        D: -2 * h,
        E: -2 * kk,
        Fc: h * h + kk * kk - R1,
        c2: [-2 * c2[0]!, -2 * c2[1]!, c2[0]! ** 2 + c2[1]! ** 2 - R2],
      },
      hints: [
        `The centers are ${M.pt(h, kk)} and ${M.pt(c2[0]!, c2[1]!)}, ${d} apart, with ${sq(V('r'))} = ${R1} and ${R2}.`,
        `Subtracting the equations gives the line through both meeting points. It is perpendicular to the line of centers, at distance ${V('t')} = ${F(`${sq(d)} + ${R1} − ${R2}`, 2 * d)} = ${qt(fq(num, 2 * d))} from the first center.`,
        `Half the chord is ${M.sqrt(`${R1} − ${sq(V('t'))}`)}, so the chord is <b>${surd(in2, d * d).h}</b>.`,
      ],
    };
  }
  function coordReflect(rng: Rng): Question<CoordP> {
    const x1 = rng.int(-6, 4),
      y1 = rng.int(1, 8),
      x2 = x1 + rng.int(2, 10),
      y2 = rng.int(1, 8),
      name = rng.pick(NAMES),
      len2 = (x2 - x1) ** 2 + (y1 + y2) ** 2;
    return {
      prompt: `${name} walks from ${M.pt(x1, y1)} to a point on the ${X}-axis, and then on to ${M.pt(x2, y2)}, in straight lines. What is the shortest possible total distance?`,
      ...five(
        surd(len2),
        [
          surd((x2 - x1) ** 2 + (y1 - y2) ** 2),
          surd((x2 - x1 + y1 + y2) ** 2),
          surd(y1 * y1 + y2 * y2 + (x2 - x1) ** 2),
          surd(len2 + 4 * y1 * y2),
        ],
        (t) => (len2 + step(t) > 0 ? surd(len2 + step(t)) : null),
      ),
      params: { kind: 'reflect', A: [x1, y1], B: [x2, y2] },
      hints: [
        `Reflect the end point across the ${X}-axis to ${M.pt(x2, -y2)}. Any path that touches the axis is as long as a path from the start to the reflection.`,
        `The shortest such path is a straight line, of length ${M.sqrt(`${sq(x2 - x1)} + ${sq(y1 + y2)}`)}.`,
        `That is <b>${surd(len2).h}</b>.`,
      ],
    };
  }
  A.skill<CoordP>({
    id: 'amc12.coordinate-geometry',
    title: 'Circles and lines in coordinates',
    learn:
      p(
        `<b>The distance from (${V('x')}₀, ${V('y')}₀) to the line ${V('a')}${X} + ${V('b')}${Y} = ${V('k')} is ${F(`|${V('a')}${V('x')}₀ + ${V('b')}${V('y')}₀ − ${V('k')}|`, M.sqrt(`${sq(V('a'))} + ${sq(V('b'))}`))}.</b> For a circle written as ${sq(X)} + ${sq(Y)} + ${V('D')}${X} + ${V('E')}${Y} + ${V('F')} = 0, complete the squares to find its center and radius.`,
      ) +
      p(
        `Then right triangles do the rest. A chord at distance ${V('d')} from the center has half-length ${M.sqrt(`${sq(V('r'))} − ${sq(V('d'))}`)}. A tangent from a point at distance ${V('p')} from the center has length ${M.sqrt(`${sq(V('p'))} − ${sq(V('r'))}`)}, because the radius meets the tangent at a right angle.`,
      ) +
      p(
        `For a shortest path that must touch a line, reflect one end point across the line: the best path becomes a straight segment.`,
      ) +
      example(
        'Example',
        `The circle ${circleEq(-2, 4, -20)} is (${X} − 1)² + (${Y} + 2)² = 25: center (1, −2), radius 5. The line ${Y} = 1 is 3 from the center, so its chord is 2${M.sqrt('25 − 9')} = <b>8</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['point-line', 'chord', 'tangent']);
      if (kind === 'point-line') return coordPointLine(rng);
      if (kind === 'chord') return coordChord(rng);
      return coordTangent(rng);
    },
    challenge(rng) {
      return rng.bool() ? coordCommonChord(rng) : coordReflect(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'point-line') {
        // the nearest point on the line, by a numerical search along it
        const [x0, y0] = P.pt as [number, number];
        const d2 = least((x) => (x - x0) ** 2 + ((P.k! - P.a! * x) / P.b! - y0) ** 2, -500, 500);
        return same(q, Math.sqrt(d2), 1e-7);
      }
      const centre = (D: number, E: number, Fc: number) => [-D / 2, -E / 2, (D * D) / 4 + (E * E) / 4 - Fc] as const;
      if (P.kind === 'chord') {
        // meet the line with the circle: points on the line are P0 + t(−b, a)
        const [h, k, r2] = centre(P.D!, P.E!, P.Fc!),
          a = P.a!,
          b = P.b!,
          L2 = a * a + b * b,
          x0 = (a * P.k!) / L2 - h,
          y0 = (b * P.k!) / L2 - k;
        const [t1, t2] = quadRoots(L2, 2 * (x0 * -b + y0 * a), x0 * x0 + y0 * y0 - r2);
        return Math.abs(t1[1]) > 1e-12
          ? 'the line misses the circle'
          : same(q, Math.abs(t1[0] - t2[0]) * Math.sqrt(L2), 1e-9);
      }
      if (P.kind === 'tangent') {
        const [h, k, r2] = centre(P.D!, P.E!, P.Fc!),
          [x0, y0] = P.pt as [number, number];
        return same(q, Math.sqrt((x0 - h) ** 2 + (y0 - k) ** 2 - r2), 1e-9);
      }
      if (P.kind === 'common') {
        // walk around the first circle and find where it crosses the second
        const [h, k, r2] = centre(P.D!, P.E!, P.Fc!),
          [h2, k2, s2] = centre(P.c2![0]!, P.c2![1]!, P.c2![2]!),
          r = Math.sqrt(r2),
          at = (t: number): Cx => [h + r * Math.cos(t), k + r * Math.sin(t)],
          g = (t: number) => {
            const [x, y] = at(t);
            return (x - h2) ** 2 + (y - k2) ** 2 - s2;
          };
        const roots: Cx[] = [];
        const n = 3600;
        for (let i = 0; i < n; i++) {
          let lo = (2 * Math.PI * i) / n,
            hi = (2 * Math.PI * (i + 1)) / n;
          if (g(lo) * g(hi) > 0) continue;
          for (let t = 0; t < 60; t++) {
            const mid = (lo + hi) / 2;
            if (g(lo) * g(mid) <= 0) hi = mid;
            else lo = mid;
          }
          const pt = at((lo + hi) / 2);
          // a crossing that lands exactly on a grid line shows up in two neighboring steps
          if (!roots.some((u) => Math.hypot(u[0] - pt[0], u[1] - pt[1]) < 1e-6)) roots.push(pt);
        }
        if (roots.length !== 2) return `${roots.length} meeting points`;
        return same(q, Math.hypot(roots[0]![0] - roots[1]![0], roots[0]![1] - roots[1]![1]), 1e-8);
      }
      const [x1, y1] = P.A as [number, number],
        [x2, y2] = P.B as [number, number];
      return same(
        q,
        least((x) => Math.hypot(x - x1, y1) + Math.hypot(x2 - x, y2), -200, 200),
        1e-8,
      );
    },
  });

  type ConicP = {
    kind: string;
    p?: number;
    q?: number;
    r?: number;
    ask?: string;
    co?: Q[];
    m?: Q;
    b?: number;
    c?: number;
    D?: number;
    E?: number;
    Fc?: number;
    pf?: Q;
  };
  /** a polynomial in x with fractional coefficients, highest power first */
  function qpoly(co: Q[]): string {
    const deg = co.length - 1;
    let out = '';
    co.forEach((c, i) => {
      if (c[0] === 0) return;
      const pw = deg - i,
        mag: Q = [Math.abs(c[0]), c[1]],
        neg0 = c[0] < 0,
        coef = pw && mag[0] === 1 && mag[1] === 1 ? '' : F(mag[0], mag[1]),
        body = coef + (pw === 0 ? '' : pw === 1 ? X : sq(X));
      out += out === '' ? (neg0 ? '−' : '') + body : (neg0 ? ' − ' : ' + ') + body;
    });
    return out || '0';
  }
  const ELL = [4, 9, 16, 25, 36, 49, 5, 8, 12, 20, 18, 45];
  function conicEllipse(rng: Rng): Question<ConicP> {
    const [A2, B2] = rng.sample(ELL, 2) as [number, number],
      g = gcd(gcd(B2, A2), A2 * B2),
      p0 = B2 / g,
      q0 = A2 / g,
      r0 = (A2 * B2) / g,
      ask = rng.pick(['foci', 'foci', 'sum']),
      big2 = Math.max(A2, B2),
      small2 = Math.min(A2, B2),
      diff = big2 - small2;
    const ans = ask === 'foci' ? surd(4 * diff) : surd(4 * big2);
    const wrong =
      ask === 'foci'
        ? [surd(4 * (A2 + B2)), surd(diff), surd(4 * big2), surd(4 * small2)]
        : [surd(4 * small2), surd(big2), surd(4 * diff), surd(4 * (A2 + B2))];
    return {
      prompt:
        ask === 'foci'
          ? `What is the distance between the foci of the ellipse ${p0 === 1 ? '' : p0}${sq(X)} + ${q0 === 1 ? '' : q0}${sq(Y)} = ${N(r0)}?`
          : `For any point ${V('P')} on the ellipse ${p0 === 1 ? '' : p0}${sq(X)} + ${q0 === 1 ? '' : q0}${sq(Y)} = ${N(r0)}, what is the sum of the distances from ${V('P')} to the two foci?`,
      ...five(ans, wrong, (t) => (4 + step(t) > 0 ? surd(ans.v ** 2 * (4 + step(t)) ** 2, 16) : null)),
      params: { kind: 'ellipse', p: p0, q: q0, r: r0, ask },
      hints: [
        `Divide by ${N(r0)}: ${F(sq(X), A2)} + ${F(sq(Y), B2)} = 1. The semi-axes are ${M.sqrt(A2)} and ${M.sqrt(B2)}, and the longer one, ${surd(big2).h}, runs along the ${A2 > B2 ? X : Y}-axis.`,
        ask === 'foci'
          ? `The center-to-focus distance ${V('c')} satisfies ${sq(V('c'))} = ${big2} − ${small2} = ${diff}.`
          : `The sum of the distances to the foci is the same for every point: it is the length of the major axis, twice the longer semi-axis.`,
        `That is <b>${ans.h}</b>.`,
      ],
    };
  }
  const PARA_A: Q[] = [
    [1, 4],
    [1, 2],
    [1, 1],
    [2, 1],
    [-1, 4],
    [-1, 2],
    [-1, 1],
    [-2, 1],
    [1, 8],
    [-1, 8],
  ];
  function conicFocus(rng: Rng): Question<ConicP> {
    const a = rng.pick(PARA_A),
      h = rng.int(-4, 4),
      k = rng.int(-5, 5),
      co: Q[] = [a, qk(-2 * h, a), qa(qk(h * h, a), fq(k))],
      f = qd(Q1, qk(4, a)),
      ans = qa(fq(k), f);
    return {
      prompt: `What is the ${Y}-coordinate of the focus of the parabola ${Y} = ${qpoly(co)}?`,
      ...five(fr(ans), [qs(fq(k), f), qa(fq(k), qk(2, f)), qa(fq(k), qd(a, Q4)), f].map(fr), fracFill(ans)),
      params: { kind: 'focus', co },
      hints: [
        `Complete the square: ${Y} = ${qpoly([a, [0, 1], [0, 1]])
          .replace(sq(X), `(${X} ${M.signed(-h)})²`)
          .replace(/\(x \+ 0\)/, X)} ${M.signed(k)}. The vertex is ${M.pt(h, k)}.`.replace(`(<i>x</i> + 0)²`, sq(X)),
        `For ${Y} = ${V('a')}(${X} − ${V('h')})² + ${V('k')}, the focus is ${F(1, `4${V('a')}`)} above the vertex (below, if ${V('a')} &lt; 0). Here ${F(1, `4${V('a')}`)} = ${qt(f)}.`,
        `The focus has ${Y}-coordinate ${N(k)} ${f[0] < 0 ? '−' : '+'} ${qt([Math.abs(f[0]), f[1]])} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function conicTangent(rng: Rng): Question<ConicP> {
    let b: number, c: number, m: number;
    do {
      b = rng.int(-6, 6);
      c = rng.int(-8, 8);
      m = rng.int(-6, 6);
    } while (m === b);
    const x0 = fq(m - b, 2),
      y0 = qa(qa(qm(x0, x0), qk(b, x0)), fq(c)),
      ans = qs(y0, qk(m, x0)),
      sh = fq((m - b) ** 2, 4);
    return {
      prompt:
        `For what value of ${V('t')} is the line ${Y} = ${M.poly([m, 0]).replace(/^0$/, '')}${m ? ' + ' : ''}${V('t')} tangent to the parabola ${Y} = ${M.poly([1, b, c])}?`.replace(
          '= + ',
          '= ',
        ),
      ...five(
        fr(ans),
        [qa(fq(c), sh), qs(fq(c), qk(2, sh)), qs(fq(c), fq((m + b) ** 2, 4)), y0].map(fr),
        fracFill(ans),
      ),
      params: { kind: 'tangent', b, c, m: fq(m) },
      hints: [
        `The parabola's slope at ${X} is 2${X} ${M.signed(b)}. It equals ${N(m)} at ${X} = ${qt(x0)}.`,
        `There the parabola has ${Y} = ${qt(y0)}, and the tangent line must pass through ${M.pt(qt(x0) as unknown as number, qt(y0) as unknown as number)}.`,
        `So ${V('t')} = ${qt(y0)} − ${par(m)} · ${pq(x0)} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function conicShifted(rng: Rng): Question<ConicP> {
    const [A2, B2] = rng.sample([4, 9, 16, 25, 36], 2) as [number, number],
      h = rng.nz(-4, 4),
      k = rng.nz(-4, 4),
      D = -2 * B2 * h,
      E = -2 * A2 * k,
      Fc = B2 * h * h + A2 * k * k - A2 * B2,
      ask = rng.pick(['area', 'foci']),
      big2 = Math.max(A2, B2),
      diff = Math.abs(A2 - B2);
    const ans = ask === 'area' ? surdPi(A2 * B2) : surd(4 * diff),
      wrong =
        ask === 'area'
          ? [surdPi(big2 * big2), surdPi(4 * A2 * B2), surdPi(A2 * B2, 4), surdPi((A2 + B2) ** 2, 4)]
          : [surd(4 * (A2 + B2)), surd(diff), surd(4 * big2), surd(4 * Math.min(A2, B2))];
    const eq = `${B2}${sq(X)} + ${A2}${sq(Y)} ${M.signed(D)}${X} ${M.signed(E)}${Y} ${M.signed(Fc)} = 0`.replace(
      / \+ 0 = 0$/,
      ' = 0',
    );
    return {
      prompt: `What is the ${ask === 'area' ? 'area enclosed by' : 'distance between the foci of'} the ellipse below?${big(eq)}`,
      ...five(ans, wrong, (t) =>
        4 + step(t) > 0
          ? {
              v: ans.v * (1 + step(t) / 4),
              h:
                ask === 'area' ? surdPi(A2 * B2 * (4 + step(t)) ** 2, 16).h : surd(4 * diff * (4 + step(t)) ** 2, 16).h,
            }
          : null,
      ),
      params: { kind: 'shifted', p: B2, q: A2, D, E, Fc, ask },
      hints: [
        `Complete the squares: ${B2}(${X} ${M.signed(-h)})² + ${A2}(${Y} ${M.signed(-k)})² = ${N(A2 * B2)}, so ${F(`(${X} ${M.signed(-h)})²`, A2)} + ${F(`(${Y} ${M.signed(-k)})²`, B2)} = 1.`,
        ask === 'area'
          ? `The semi-axes are ${Math.sqrt(A2)} and ${Math.sqrt(B2)}, and an ellipse's area is π times the product of its semi-axes.`
          : `The semi-axes are ${Math.sqrt(A2)} and ${Math.sqrt(B2)}; the center-to-focus distance ${V('c')} has ${sq(V('c'))} = ${big2} − ${Math.min(A2, B2)} = ${diff}.`,
        `That is <b>${ans.h}</b>.`,
      ],
    };
  }
  function conicFocalChord(rng: Rng): Question<ConicP> {
    const pf = rng.pick<Q>([
        [1, 2],
        [1, 1],
        [2, 1],
        [3, 1],
        [1, 4],
      ]),
      m = rng.pick<Q>([
        [1, 1],
        [2, 1],
        [3, 1],
        [1, 2],
        [3, 4],
        [4, 3],
        [1, 3],
      ]),
      one = qa(Q1, qm(m, m)),
      ans = qk(4, qm(pf, one)),
      fourP = qk(4, pf);
    return {
      prompt: `A line with slope ${kq(m)} passes through the focus of the parabola ${sq(X)} = ${fourP[1] === 1 ? (fourP[0] === 1 ? '' : fourP[0]) : kq(fourP)}${Y} and meets the parabola at ${V('A')} and ${V('B')}. What is the length ${V('AB')}?`,
      ...five(
        fr(ans),
        [qk(4, qm(pf, qa(Q1, m))), qk(2, qm(pf, one)), qk(4, qm(pf, qm(m, m))), qa(fourP, qm(m, m))].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'focal', pf, m },
      hints: [
        `${sq(X)} = 4${V('p')}${Y} has its focus at (0, ${V('p')}); here ${V('p')} = ${qt(pf)}. The line is ${Y} = ${qt(m)}${X} + ${qt(pf)}.`,
        `Each point of a parabola is as far from the focus as from the directrix ${Y} = −${qt(pf)}, so ${V('AB')} = (${M.sub(V('y'), V('A'))} + ${qt(pf)}) + (${M.sub(V('y'), V('B'))} + ${qt(pf)}). Substituting the line, the ${X}-values satisfy ${sq(X)} − ${qt(qk(4, qm(pf, m)))}${X} − ${qt(qk(4, qm(pf, pf)))} = 0, so they add to ${qt(qk(4, qm(pf, m)))}.`,
        `Then ${M.sub(V('y'), V('A'))} + ${M.sub(V('y'), V('B'))} = ${qt(m)} · ${qt(qk(4, qm(pf, m)))} + 2 · ${qt(pf)}, and ${V('AB')} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<ConicP>({
    id: 'amc12.conics',
    title: 'Parabolas and ellipses',
    learn:
      p(
        `<b>An ellipse ${F(sq(X), sq(V('a')))} + ${F(sq(Y), sq(V('b')))} = 1 with ${V('a')} &gt; ${V('b')} has its foci at distance ${V('c')} from the center, where ${sq(V('c'))} = ${sq(V('a'))} − ${sq(V('b'))}.</b> For every point on it, the distances to the two foci add up to 2${V('a')}, and it encloses area π${V('ab')}. If the equation has extra ${X} and ${Y} terms, complete the squares first.`,
      ) +
      p(
        `<b>A parabola ${Y} = ${V('a')}(${X} − ${V('h')})² + ${V('k')} has its focus ${F(1, `4${V('a')}`)} above the vertex and its directrix the same distance below.</b> Each point on it is equally far from the focus and the directrix, which often turns a length into a simple sum.`,
      ) +
      p(
        `For a line tangent to a parabola, either set the slope 2${V('a')}${X} + ${V('b')} equal to the line's slope, or substitute the line and ask for a double root.`,
      ) +
      example(
        'Example',
        `9${sq(X)} + 25${sq(Y)} = 225 is ${F(sq(X), 25)} + ${F(sq(Y), 9)} = 1, so ${V('a')} = 5, ${V('b')} = 3 and ${sq(V('c'))} = 25 − 9 = 16. The foci are 4 from the center, <b>8</b> apart.`,
      ),
    make(rng) {
      const kind = rng.pick(['ellipse', 'focus', 'tangent']);
      if (kind === 'ellipse') return conicEllipse(rng);
      if (kind === 'focus') return conicFocus(rng);
      return conicTangent(rng);
    },
    challenge(rng) {
      return rng.bool() ? conicShifted(rng) : conicFocalChord(rng);
    },
    verify(q) {
      const P = q.params,
        v = val(String(q.answer));
      if (!isFinite(v)) return 'unreadable answer';
      if (P.kind === 'ellipse' || P.kind === 'shifted') {
        // read the semi-axes off the equation (completing the squares when shifted)
        const h = P.kind === 'shifted' ? -P.D! / (2 * P.p!) : 0,
          k = P.kind === 'shifted' ? -P.E! / (2 * P.q!) : 0,
          rhs = P.kind === 'shifted' ? P.p! * h * h + P.q! * k * k - P.Fc! : P.r!,
          a = Math.sqrt(rhs / P.p!),
          b = Math.sqrt(rhs / P.q!),
          pt = (t: number): Cx => [h + a * Math.cos(t), k + b * Math.sin(t)];
        if (P.ask === 'foci') {
          // the foci are the two points whose distance sum is the same all the way round
          const c = v / 2,
            f1: Cx = a > b ? [h + c, k] : [h, k + c],
            f2: Cx = a > b ? [h - c, k] : [h, k - c],
            sums = [0.3, 1.1, 2.0, 2.9, 4.4].map((t) => {
              const [x, y] = pt(t);
              return Math.hypot(x - f1[0], y - f1[1]) + Math.hypot(x - f2[0], y - f2[1]);
            });
          return Math.max(...sums) - Math.min(...sums) < 1e-9 ? true : 'distance sums are not constant';
        }
        if (P.ask === 'sum') {
          // the longest chord through the center
          let best = 0;
          for (let i = 0; i <= 1000; i++) {
            const t = (Math.PI * i) / 1000,
              [x1, y1] = pt(t),
              [x2, y2] = pt(t + Math.PI);
            best = Math.max(best, Math.hypot(x1 - x2, y1 - y2));
          }
          return same(q, best, 1e-9);
        }
        // area: a polygon with many vertices on the ellipse
        let area = 0;
        const n = 6000;
        for (let i = 0; i < n; i++) {
          const [x1, y1] = pt((2 * Math.PI * i) / n),
            [x2, y2] = pt((2 * Math.PI * (i + 1)) / n);
          area += x1 * y2 - x2 * y1;
        }
        return same(q, area / 2, 1e-5);
      }
      if (P.kind === 'focus') {
        // a point is on the parabola exactly when it is as far from the focus as from the directrix
        const [a, b, c] = P.co!.map((x) => x[0] / x[1]) as [number, number, number],
          h = -b / (2 * a),
          vy = c - (b * b) / (4 * a),
          dirY = 2 * vy - v;
        const ok = [h - 2, h + 1, h + 3].every((x) => {
          const y = a * x * x + b * x + c;
          return Math.abs(Math.hypot(x - h, y - v) - Math.abs(y - dirY)) < 1e-9;
        });
        return ok ? true : 'not the focus';
      }
      if (P.kind === 'tangent') {
        // substitute the line: x² + (b − m)x + (c − t) = 0 must have a double root
        const m = P.m![0],
          disc = (P.b! - m) ** 2 - 4 * (P.c! - v);
        return Math.abs(disc) < 1e-9 ? true : 'the line crosses or misses the parabola';
      }
      // focal chord: intersect the line with the parabola and measure
      const pf = P.pf![0] / P.pf![1],
        m = P.m![0] / P.m![1],
        [x1, x2] = quadRoots(1, -4 * pf * m, -4 * pf * pf),
        y = (x: number) => (x * x) / (4 * pf);
      return same(q, Math.hypot(x1[0] - x2[0], y(x1[0]) - y(x2[0])), 1e-9);
    },
  });

  type SolidP = {
    kind: string;
    sub?: string;
    data?: number[];
    R?: number;
    th?: number;
    ask?: string;
    a?: number;
    s?: number;
    e?: number;
    r?: number;
    h?: number;
  };
  /** a fraction times π, written (n/d)π */
  const qPi = (a: Q): Cand => {
    const [n, d] = fq(a[0], a[1]);
    return { v: (n / d) * Math.PI, h: d === 1 ? `${n === 1 ? '' : N(n)}π` : F(`${n === 1 ? '' : N(n)}π`, d) };
  };
  function solidBox(rng: Rng): Question<SolidP> {
    let a: number, b: number, c: number;
    do [a, b, c] = [rng.int(1, 12), rng.int(1, 12), rng.int(1, 12)].sort((x, y) => x - y) as [number, number, number];
    while (a === b && b === c);
    const sub = rng.pick(['edges-area', 'face-diag', 'face-areas']),
      d2 = a * a + b * b + c * c;
    if (sub === 'edges-area') {
      const L = 4 * (a + b + c),
        S = 2 * (a * b + b * c + c * a);
      return {
        prompt: `A rectangular box has a total edge length of ${L} (all 12 edges together) and a surface area of ${S}. How long is its space diagonal, the segment between opposite corners?`,
        ...five(surd(d2), [surd((L * L) / 16 + S), surd((L * L) / 16 - S / 2), surd((L * L) / 16), surd(S / 2)], (t) =>
          d2 + step(t) > 0 ? surd(d2 + step(t)) : null,
        ),
        params: { kind: 'box', sub, data: [L, S] },
        hints: [
          `With edges ${V('a')}, ${V('b')}, ${V('c')}: 4(${V('a')} + ${V('b')} + ${V('c')}) = ${L} and 2(${V('ab')} + ${V('bc')} + ${V('ca')}) = ${S}. The diagonal is ${M.sqrt(`${sq(V('a'))} + ${sq(V('b'))} + ${sq(V('c'))}`)}.`,
          `${sq(V('a'))} + ${sq(V('b'))} + ${sq(V('c'))} = (${V('a')} + ${V('b')} + ${V('c')})² − 2(${V('ab')} + ${V('bc')} + ${V('ca')}) = ${sq(L / 4)} − ${S} = ${d2}.`,
          `The diagonal is <b>${surd(d2).h}</b>.`,
        ],
      };
    }
    if (sub === 'face-diag') {
      const ds = [a * a + b * b, b * b + c * c, a * a + c * c];
      return {
        prompt: `The three faces of a rectangular box that meet at one corner have diagonals of lengths ${M.list(ds.map((x) => surd(x).h))}. How long is the space diagonal of the box?`,
        ...five(surd(d2), [surd(2 * d2), surd(2 * d2, 3), surd(Math.max(...ds) + Math.min(...ds)), surd(d2, 2)], (t) =>
          d2 + step(t) > 0 ? surd(d2 + step(t)) : null,
        ),
        params: { kind: 'box', sub, data: ds },
        hints: [
          `If the edges are ${V('a')}, ${V('b')}, ${V('c')}, the squared face diagonals are ${sq(V('a'))} + ${sq(V('b'))}, ${sq(V('b'))} + ${sq(V('c'))} and ${sq(V('a'))} + ${sq(V('c'))}.`,
          `Adding them counts each squared edge twice: ${ds.join(' + ')} = ${2 * d2} = 2(${sq(V('a'))} + ${sq(V('b'))} + ${sq(V('c'))}).`,
          `So the space diagonal is ${thenBold(M.sqrt(d2), surd(d2).h)}.`,
        ],
      };
    }
    const fa = [a * b, b * c, a * c],
      vol = a * b * c;
    return {
      prompt: `The three faces of a rectangular box that meet at one corner have areas ${M.list(fa.map((x) => N(x)))}. What is the volume of the box?`,
      ...five(
        int(vol),
        [int(fa[0]! + fa[1]! + fa[2]!), int(2 * (fa[0]! + fa[1]! + fa[2]!)), int(2 * vol), int(b * b * Math.max(a, c))],
        intFill(vol, 1, 1),
      ),
      params: { kind: 'box', sub, data: fa },
      hints: [
        `With edges ${V('a')}, ${V('b')}, ${V('c')}, the areas are ${V('ab')}, ${V('bc')} and ${V('ca')}. Their product is ${sq(`(${V('abc')})`)}.`,
        `${fa.join(' × ')} = ${N(fa[0]! * fa[1]! * fa[2]!)}.`,
        `The volume is ${M.sqrt(N(fa[0]! * fa[1]! * fa[2]!))} = <b>${N(vol)}</b>.`,
      ],
    };
  }
  function solidCone(rng: Rng): Question<SolidP> {
    let R: number, th: number, r: number;
    do {
      R = rng.pick([6, 8, 9, 10, 12, 15, 16, 18, 20]);
      th = rng.pick([60, 90, 120, 144, 180, 216, 240, 270, 288, 300]);
      r = (R * th) / 360;
    } while (!Number.isInteger(r));
    const ask = rng.pick(['height', 'volume']),
      h2 = R * R - r * r;
    const ans = ask === 'height' ? surd(h2) : surdPi(r ** 4 * h2, 9);
    const wrong =
      ask === 'height'
        ? [
            surd(R * R + r * r),
            R * R - 4 * r * r > 0 ? surd(R * R - 4 * r * r) : null,
            surd((R - r) ** 2),
            surd(R * R - r),
          ]
        : [surdPi(r ** 4 * h2), surdPi(R ** 4 * h2, 9), surdPi(r ** 4 * R * R, 9), surdPi(r * r * h2, 9)];
    return {
      prompt: `A sector of a circle with radius ${R} and central angle ${M.deg(th)} is rolled up so that its two straight edges meet, forming the curved surface of a cone. What is the ${ask === 'height' ? 'height' : 'volume'} of the cone?`,
      ...five(ans, wrong, (t) =>
        4 + step(t) > 0
          ? ask === 'height'
            ? surd(h2 * (4 + step(t)) ** 2, 16)
            : surdPi(r ** 4 * h2 * (4 + step(t)) ** 2, 144)
          : null,
      ),
      params: { kind: 'cone', R, th, ask },
      hints: [
        `The arc of the sector becomes the edge of the base: ${F(th, 360)} · 2π · ${R} = 2π${V('r')}, so the base radius is ${V('r')} = ${r}. The sector's radius ${R} becomes the slant height.`,
        `Height: ${M.sqrt(`${sq(R)} − ${sq(r)}`)} = ${surd(h2).h}.`,
        ask === 'height'
          ? `The height is <b>${ans.h}</b>.`
          : `Volume: ${F(1, 3)}π${sq(V('r'))}${V('h')} = ${F(1, 3)}π · ${r * r} · ${surd(h2).h} = <b>${ans.h}</b>.`,
      ],
    };
  }
  function solidPyramid(rng: Rng): Question<SolidP> {
    if (rng.bool()) {
      const a = rng.int(2, 12);
      return {
        prompt: `What is the volume of a regular tetrahedron (four equilateral triangle faces) with edge length ${a}?`,
        ...five(
          surd(a ** 6, 72),
          [surd(a ** 6, 18), surd(3 * a ** 6, 144), surd(a ** 6, 36), surd(a ** 6, 288)],
          (t) => (4 + step(t) > 0 ? surd(a ** 6 * (4 + step(t)) ** 2, 72 * 16) : null),
        ),
        params: { kind: 'tetra', a },
        hints: [
          `The base is equilateral with area ${F(M.sqrt(3), 4)} · ${sq(a)}. The top vertex sits over the center of the base, which is ${F(a, M.sqrt(3))} from each base corner.`,
          `Height: ${M.sqrt(`${sq(a)} − ${F(sq(a), 3)}`)} = ${a}${M.sqrt(F(2, 3))}.`,
          `Volume = ${F(1, 3)} · base · height, which works out to ${F(`${M.sup(V('a'), 3)}${M.sqrt(2)}`, 12)} = ${thenBold(F(`${N(a ** 3)}${M.sqrt(2)}`, 12), surd(a ** 6, 72).h)}.`,
        ],
      };
    }
    let s: number, e: number;
    do {
      s = rng.int(2, 12);
      e = rng.int(2, 14);
    } while (2 * e * e <= s * s + 2);
    const h = surd(2 * e * e - s * s, 2);
    return {
      prompt: `A pyramid has a square base with side ${s}, and each of its four slanted edges has length ${e}. What is the height of the pyramid?`,
      ...five(
        h,
        [
          e * e - s * s > 0 ? surd(e * e - s * s) : null,
          surd(4 * e * e - s * s, 4),
          surd(2 * e * e + s * s, 2),
          surd(e * e),
        ],
        (t) => (4 + step(t) > 0 ? surd((2 * e * e - s * s) * (4 + step(t)) ** 2, 32) : null),
      ),
      params: { kind: 'pyramid', s, e },
      hints: [
        `The top is directly above the center of the square. The center is half a diagonal from each corner: ${F(`${s}${M.sqrt(2)}`, 2)}.`,
        `A slanted edge, the height and that half diagonal form a right triangle: ${sq(V('h'))} = ${sq(e)} − ${F(sq(s), 2)} = ${qt(fq(2 * e * e - s * s, 2))}.`,
        `The height is <b>${h.h}</b>.`,
      ],
    };
  }
  function solidConeSphere(rng: Rng): Question<SolidP> {
    const [l1, l2, l3] = rng.pick(TRIPLES.slice(0, 4)),
      sc = rng.int(1, 3),
      [r, h] = rng.bool() ? [l1 * sc, l2 * sc] : [l2 * sc, l1 * sc],
      l = l3 * sc,
      rho = fq(r * h, r + l),
      ask = rng.pick(['radius', 'volume']);
    const cube = (x: Q): Q => qm(qm(x, x), x);
    const ans = ask === 'radius' ? fr(rho) : qPi(qk(4, qd(cube(rho), Q3)));
    const alts: Q[] = [fq(r * h, l), fq(r * h, r + h), fq(r + h - l, 2), fq(r, 2)];
    return {
      prompt: `A right circular cone has base radius ${r} and height ${h}. A sphere inside it touches the base and the curved surface all the way around. What is the ${ask === 'radius' ? 'radius' : 'volume'} of the sphere?`,
      ...five(
        ans,
        alts.map((x) => (ask === 'radius' ? fr(x) : qPi(qk(4, qd(cube(x), Q3))))),
        (t) => {
          const x = fq(rho[0] * (8 + step(t)), rho[1] * 8);
          return x[0] > 0 ? (ask === 'radius' ? fr(x) : qPi(qk(4, qd(cube(x), Q3)))) : null;
        },
      ),
      params: { kind: 'cone-sphere', r, h, ask },
      hints: [
        `Slice through the axis: you get an isosceles triangle with base ${2 * r}, height ${h} and equal sides ${M.sqrt(`${sq(r)} + ${sq(h)}`)} = ${l}, and the sphere becomes its inscribed circle.`,
        `Inradius = area ÷ semiperimeter = ${F(`${F(1, 2)} · ${2 * r} · ${h}`, `${r} + ${l}`)} = ${qt(rho)}.`,
        ask === 'radius' ? `The radius is <b>${ans.h}</b>.` : `Volume: ${F(4, 3)}π · (${qt(rho)})³ = <b>${ans.h}</b>.`,
      ],
    };
  }
  function solidCubeSphere(rng: Rng): Question<SolidP> {
    const R = rng.int(1, 6),
      ask = rng.pick(['volume', 'inner']);
    const ans = ask === 'volume' ? surd(64 * R ** 6, 27) : surd(R * R, 3),
      wrong =
        ask === 'volume'
          ? [surd(64 * R ** 6), surd(8 * R ** 6), surd(64 * R ** 6, 9), surd(64 * R ** 6, 81)]
          : [surd(R * R, 4), surd(R * R, 2), surd(3 * R * R, 4), surd(R * R, 9)];
    return {
      prompt:
        ask === 'volume'
          ? `A cube is inscribed in a sphere of radius ${R}, so all eight corners of the cube lie on the sphere. What is the volume of the cube?`
          : `A cube is inscribed in a sphere of radius ${R}, and a smaller sphere is inscribed in the cube, touching all six faces. What is the radius of the smaller sphere?`,
      ...five(ans, wrong, (t) =>
        4 + step(t) > 0
          ? ask === 'volume'
            ? surd(64 * R ** 6 * (4 + step(t)) ** 2, 27 * 16)
            : surd(R * R * (4 + step(t)) ** 2, 48)
          : null,
      ),
      params: { kind: 'cube-sphere', R, ask },
      hints: [
        `The sphere's diameter is the cube's space diagonal: if the edge is ${V('s')}, then ${V('s')}${M.sqrt(3)} = ${2 * R}, so ${V('s')} = ${F(2 * R, M.sqrt(3))}.`,
        ask === 'volume'
          ? `Volume = ${M.sup(V('s'), 3)} = ${F(M.sup(2 * R, 3), `3${M.sqrt(3)}`)}.`
          : `The smaller sphere's diameter is the edge ${V('s')}, so its radius is ${F(V('s'), 2)} = ${F(R, M.sqrt(3))}.`,
        `That is <b>${ans.h}</b>.`,
      ],
    };
  }
  A.skill<SolidP>({
    id: 'amc12.solids',
    title: 'Solid geometry',
    learn:
      p(
        `<b>A box with edges ${V('a')}, ${V('b')}, ${V('c')} has space diagonal ${M.sqrt(`${sq(V('a'))} + ${sq(V('b'))} + ${sq(V('c'))}`)}.</b> You rarely need the edges themselves: (${V('a')} + ${V('b')} + ${V('c')})² − 2(${V('ab')} + ${V('bc')} + ${V('ca')}) gives the sum of squares from the edge total and the surface area.`,
      ) +
      p(
        `<b>Cones and pyramids have volume ${F(1, 3)} · base · height; a sphere has volume ${F(4, 3)}π${M.sup(V('r'), 3)}.</b> Most problems reduce to a right triangle inside the solid: the slant height of a cone, half a diagonal of a pyramid's base, or the space diagonal of a cube inside a sphere.`,
      ) +
      p(
        `When a sector is rolled into a cone, its radius becomes the slant height and its arc becomes the circumference of the base. A sphere inside a cone shows up as the inscribed circle of the triangle you get by slicing through the axis.`,
      ) +
      example(
        'Example',
        `A sector with radius 10 and angle 216° rolls into a cone. Its arc is ${F(216, 360)} · 20π = 12π, so the base radius is 6, and the height is ${M.sqrt('100 − 36')} = 8. The volume is ${F(1, 3)}π · 36 · 8 = <b>96π</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['box', 'cone', 'pyramid']);
      if (kind === 'box') return solidBox(rng);
      if (kind === 'cone') return solidCone(rng);
      return solidPyramid(rng);
    },
    challenge(rng) {
      return rng.bool() ? solidConeSphere(rng) : solidCubeSphere(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'box') {
        // find whole-number edges that fit the data, then measure
        const want: number[] = [];
        for (let a = 1; a <= 40; a++)
          for (let b = a; b <= 40; b++)
            for (let c = b; c <= 40; c++) {
              const d = P.data!;
              const fits =
                P.sub === 'edges-area'
                  ? 4 * (a + b + c) === d[0] && 2 * (a * b + b * c + c * a) === d[1]
                  : P.sub === 'face-diag'
                    ? [a * a + b * b, b * b + c * c, a * a + c * c].sort((x, y) => x - y).join() ===
                      d
                        .slice()
                        .sort((x, y) => x - y)
                        .join()
                    : [a * b, b * c, a * c].sort((x, y) => x - y).join() ===
                      d
                        .slice()
                        .sort((x, y) => x - y)
                        .join();
              if (fits) want.push(P.sub === 'face-areas' ? a * b * c : Math.hypot(a, b, c));
            }
        if (!want.length) return 'no box fits';
        if (want.some((w) => Math.abs(w - want[0]!) > 1e-9)) return 'different boxes give different answers';
        return same(q, want[0]!, 1e-9);
      }
      if (P.kind === 'cone') {
        const arc = 2 * Math.PI * P.R! * (P.th! / 360),
          r = arc / (2 * Math.PI),
          h = Math.sqrt(P.R! ** 2 - r * r);
        return same(q, P.ask === 'height' ? h : (Math.PI * r * r * h) / 3, 1e-9);
      }
      if (P.kind === 'tetra') {
        // corners of a cube, scaled so the edges are a; volume from a determinant
        const k = P.a! / (2 * Math.SQRT2),
          pts = [
            [1, 1, 1],
            [1, -1, -1],
            [-1, 1, -1],
            [-1, -1, 1],
          ].map((u) => u.map((x) => x * k));
        const [o, u, w, z] = pts as [number[], number[], number[], number[]],
          d = [u, w, z].map((x) => x.map((t, i) => t - o[i]!)) as [number[], number[], number[]];
        const det =
          d[0][0]! * (d[1][1]! * d[2][2]! - d[1][2]! * d[2][1]!) -
          d[0][1]! * (d[1][0]! * d[2][2]! - d[1][2]! * d[2][0]!) +
          d[0][2]! * (d[1][0]! * d[2][1]! - d[1][1]! * d[2][0]!);
        return same(q, Math.abs(det) / 6, 1e-9);
      }
      const bisect = (f: (x: number) => number, lo: number, hi: number) => {
        for (let t = 0; t < 200; t++) {
          const mid = (lo + hi) / 2;
          if (f(lo) * f(mid) <= 0) hi = mid;
          else lo = mid;
        }
        return (lo + hi) / 2;
      };
      if (P.kind === 'pyramid') {
        // raise the apex until it is e from a corner (s/2, s/2, 0)
        const half = P.s! / 2;
        return same(
          q,
          bisect((h) => Math.hypot(half, half, h) - P.e!, 0, 100),
          1e-9,
        );
      }
      if (P.kind === 'cone-sphere') {
        // centre (0, t) on the axis, equally far from the base (t) and from the slant line through (r, 0) and (0, h)
        const r = P.r!,
          h = P.h!,
          dist = (t: number) => Math.abs(h * 0 + r * t - r * h) / Math.hypot(h, r);
        const t = bisect((x) => dist(x) - x, 0, h);
        return same(q, P.ask === 'radius' ? t : (4 / 3) * Math.PI * t ** 3, 1e-9);
      }
      // cube in a sphere: grow the cube until its corner reaches the sphere
      const s = bisect((x) => Math.hypot(x / 2, x / 2, x / 2) - P.R!, 0, 100);
      return same(q, P.ask === 'volume' ? s ** 3 : s / 2, 1e-9);
    },
  });

  type TriP = { kind: string; sides: number[]; ask?: string };
  /** integer triangles with integer area (sides up to 30), not right-angled */
  const HERON: [number, number, number][] = [];
  for (let a = 3; a <= 30; a++)
    for (let b = a; b <= 30; b++)
      for (let c = b + 1; c < a + b && c <= 30; c++) {
        const s16 = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c),
          r = Math.round(Math.sqrt(s16));
        if (r * r === s16 && r % 4 === 0 && a * a + b * b !== c * c && a !== b && b !== c && gcd(gcd(a, b), c) <= 2)
          HERON.push([a, b, c]);
      }
  const heronArea = (a: number, b: number, c: number) =>
    Math.round(Math.sqrt((a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c))) / 4;
  /** BC = a, CA = b, AB = c, with B at the origin and C on the x-axis */
  function trianglePoints(a: number, b: number, c: number) {
    const x = (a * a + c * c - b * b) / (2 * a),
      A: Cx = [x, Math.sqrt(c * c - x * x)],
      B: Cx = [0, 0],
      C: Cx = [a, 0],
      I: Cx = [(a * A[0] + b * B[0] + c * C[0]) / (a + b + c), (a * A[1] + b * B[1] + c * C[1]) / (a + b + c)],
      oy = ((a / 2 - A[0]) ** 2 + A[1] ** 2 - (a / 2) ** 2) / (2 * A[1]),
      O: Cx = [a / 2, oy];
    return { A, B, C, I, O };
  }
  const dist = (u: Cx, w: Cx) => Math.hypot(u[0] - w[0], u[1] - w[1]);
  const TRI_SAY: Record<string, string> = {
    area: 'area',
    r: 'inradius (the radius of its inscribed circle)',
    R: 'circumradius (the radius of the circle through its vertices)',
    h: 'altitude to its longest side',
  };
  function triHeron(rng: Rng): Question<TriP> {
    const [a, b, c] = rng.pick(HERON),
      ask = rng.pick(['area', 'r', 'R', 'h']),
      K = heronArea(a, b, c),
      per = a + b + c,
      vals: Record<string, Q> = { area: fq(K), r: fq(2 * K, per), R: fq(a * b * c, 4 * K), h: fq(2 * K, c) },
      ans = vals[ask]!;
    const wrong: Record<string, Q[]> = {
      area: [fq(2 * K), fq(K, 2), fq(a * b, 2), fq(b * c, 2)],
      r: [fq(K, per), fq(4 * K, per), vals.R!, fq(2 * K, c)],
      R: [fq(a * b * c, 2 * K), fq(a * b * c, 8 * K), vals.r!, fq(c, 2)],
      h: [fq(K, c), fq(2 * K, a), fq(2 * K, b), vals.r!],
    };
    return {
      prompt: `A triangle has sides of lengths ${M.list(rng.shuffle([a, b, c]).map((x) => N(x)))}. What is its ${TRI_SAY[ask]}?`,
      ...five(fr(ans), wrong[ask]!.map(fr), fracFill(ans, 0)),
      params: { kind: 'heron', sides: [a, b, c], ask },
      hints: [
        `Heron's formula: with semiperimeter ${V('s')} = ${qt(fq(per, 2))}, the area is ${M.sqrt(`${V('s')}(${V('s')} − ${a})(${V('s')} − ${b})(${V('s')} − ${c})`)}.`,
        `${qt(fq(per, 2))} · ${qt(fq(per - 2 * a, 2))} · ${qt(fq(per - 2 * b, 2))} · ${qt(fq(per - 2 * c, 2))} = ${N(K * K)} = ${sq(N(K))}, so the area is ${N(K)}.`,
        ...(ask === 'area'
          ? []
          : [
              ask === 'r'
                ? `Area = ${V('r')} · ${V('s')}, so ${V('r')} = ${F(K, qt(fq(per, 2)))}.`
                : ask === 'R'
                  ? `Area = ${F(V('abc'), `4${V('R')}`)}, so ${V('R')} = ${F(`${a} · ${b} · ${c}`, `4 · ${K}`)}.`
                  : `Area = ${F(1, 2)} · ${c} · ${V('h')}, so ${V('h')} = ${F(2 * K, c)}.`,
            ]),
        `${ask === 'area' ? 'The area is' : 'That is'} <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function triRightEuler(rng: Rng): Question<TriP> {
    const [l1, l2, l3] = rng.pick(TRIPLES),
      sc = rng.pick([1, 2, 2, 3]),
      a = l1 * sc,
      b = l2 * sc,
      c = l3 * sc,
      R: Q = fq(c, 2),
      r: Q = fq(a + b - c, 2),
      oi2 = qs(qm(R, R), qk(2, qm(R, r))),
      sum = qa(R, r),
      dif = qs(R, r);
    return {
      prompt: `A right triangle has legs ${a} and ${b}. What is the distance between the center of its inscribed circle and the center of its circumscribed circle?`,
      ...five(
        surd(oi2[0], oi2[1]),
        [
          surd(dif[0] ** 2, dif[1] ** 2),
          surd(sum[0] ** 2, sum[1] ** 2),
          surd(...qa(qm(R, R), qm(r, r))),
          surd(...qs(qm(R, R), qm(r, r))),
        ],
        (t) => (4 + step(t) > 0 ? surd(oi2[0] * (4 + step(t)) ** 2, oi2[1] * 16) : null),
      ),
      params: { kind: 'right-euler', sides: [a, b, c] },
      hints: [
        `The hypotenuse is ${c}. The circumcenter is its midpoint, so ${V('R')} = ${qt(R)}. The inradius of a right triangle is ${F(`${V('a')} + ${V('b')} − ${V('c')}`, 2)} = ${qt(r)}.`,
        `Put the right angle at the origin with the legs on the axes: the incenter is (${qt(r)}, ${qt(r)}) and the circumcenter is (${qt(fq(a, 2))}, ${qt(fq(b, 2))}).`,
        `Distance: ${M.sqrt(`(${qt(qs(fq(a, 2), r))})² + (${qt(qs(fq(b, 2), r))})²`)} = <b>${surd(oi2[0], oi2[1]).h}</b>.`,
      ],
    };
  }
  function triTangents(rng: Rng): Question<TriP> {
    let a: number, b: number, c: number;
    do [a, b, c] = [rng.int(3, 15), rng.int(3, 15), rng.int(3, 15)];
    while (a + b <= c || b + c <= a || a + c <= b || new Set([a, b, c]).size < 3);
    const ans = fq(a + c - b, 2);
    return {
      prompt: `In triangle ${tri('ABC')}, ${tri('AB')} = ${c}, ${tri('BC')} = ${a} and ${tri('CA')} = ${b}. The inscribed circle touches side ${tri('BC')} at ${V('D')}. What is ${tri('BD')}?`,
      ...five(fr(ans), [fq(a + b - c, 2), fq(b + c - a, 2), fq(a, 2), fq(a + b + c, 2)].map(fr), fracFill(ans, 0)),
      params: { kind: 'tangents', sides: [a, b, c] },
      hints: [
        `The two tangent segments from a vertex to the inscribed circle are equal. Call them ${V('x')} from ${V('B')}, ${V('y')} from ${V('C')}, and ${V('z')} from ${V('A')}.`,
        `Then ${V('x')} + ${V('y')} = ${a}, ${V('y')} + ${V('z')} = ${b} and ${V('z')} + ${V('x')} = ${c}. Adding the first and third and subtracting the second gives 2${V('x')} = ${a} + ${c} − ${b}.`,
        `${tri('BD')} = ${V('x')} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function triCenters(rng: Rng): Question<TriP> {
    const [a, b, c] = rng.pick(HERON),
      ask = rng.pick(['OI', 'AI']),
      K = heronArea(a, b, c),
      per = a + b + c,
      r = fq(2 * K, per),
      R = fq(a * b * c, 4 * K),
      sA = fq(b + c - a, 2);
    const ans2 = ask === 'OI' ? qs(qm(R, R), qk(2, qm(R, r))) : qa(qm(r, r), qm(sA, sA));
    const wrong =
      ask === 'OI'
        ? [qs(qm(R, R), qm(r, r)), qa(qm(R, R), qk(2, qm(R, r))), qm(qs(R, r), qs(R, r)), qs(qm(R, R), qk(4, qm(R, r)))]
        : [qa(qm(r, r), fq(per * per, 4)), qm(sA, sA), qs(qm(sA, sA), qm(r, r)), qm(qa(r, sA), qa(r, sA))];
    return {
      prompt: `Triangle ${tri('ABC')} has ${tri('BC')} = ${a}, ${tri('CA')} = ${b} and ${tri('AB')} = ${c}. Let ${V('I')} be the center of its inscribed circle${ask === 'OI' ? ` and ${V('O')} the center of its circumscribed circle. What is ${V('OI')}?` : `. What is ${V('AI')}?`}`,
      ...five(
        surd(ans2[0], ans2[1]),
        wrong.filter((w) => w[0] > 0).map((w) => surd(w[0], w[1])),
        (t) => (4 + step(t) > 0 ? surd(ans2[0] * (4 + step(t)) ** 2, ans2[1] * 16) : null),
      ),
      params: { kind: 'centers', sides: [a, b, c], ask },
      hints: [
        `Heron's formula gives area ${K}, so ${V('r')} = ${F(K, qt(fq(per, 2)))} = ${qt(r)} and ${V('R')} = ${F(V('abc'), `4 · ${K}`)} = ${qt(R)}.`,
        ask === 'OI'
          ? `Euler's formula: ${sq(V('OI'))} = ${sq(V('R'))} − 2${V('Rr')} = ${qt(qm(R, R))} − ${qt(qk(2, qm(R, r)))}.`
          : `The tangent from ${V('A')} to the inscribed circle has length ${V('s')} − ${a} = ${qt(sA)}, and it makes a right angle with the radius ${V('r')}. So ${sq(V('AI'))} = ${sq(`(${qt(sA)})`)} + ${sq(`(${qt(r)})`)}.`,
        `That gives <b>${surd(ans2[0], ans2[1]).h}</b>.`,
      ],
    };
  }
  A.skill<TriP>({
    id: 'amc12.triangle-radii',
    title: 'Inradius, circumradius and area',
    learn:
      p(
        `<b>Heron's formula: a triangle with sides ${V('a')}, ${V('b')}, ${V('c')} and semiperimeter ${V('s')} has area ${M.sqrt(`${V('s')}(${V('s')} − ${V('a')})(${V('s')} − ${V('b')})(${V('s')} − ${V('c')})`)}.</b> From the area you get the rest: <b>area = ${V('rs')} = ${F(V('abc'), `4${V('R')}`)}</b>, where ${V('r')} is the inradius and ${V('R')} the circumradius, and each altitude is twice the area over its side.`,
      ) +
      p(
        `The inscribed circle touches each side, and the two tangent segments from a vertex are equal. From vertex ${V('A')} they have length ${V('s')} − ${V('a')}. In a right triangle the circumcenter is the midpoint of the hypotenuse and the inradius is ${F(`${V('a')} + ${V('b')} − ${V('c')}`, 2)}.`,
      ) +
      p(
        `Euler's formula links the two centers: ${sq(V('OI'))} = ${sq(V('R'))} − 2${V('Rr')}. When in doubt, put the triangle on coordinates and compute.`,
      ) +
      example(
        'Example',
        `Sides 13, 14, 15: ${V('s')} = 21 and the area is ${M.sqrt('21 · 8 · 7 · 6')} = 84. So ${V('r')} = 84 ÷ 21 = 4 and ${V('R')} = ${F('13 · 14 · 15', '4 · 84')} = <b>${F(65, 8)}</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['heron', 'heron', 'right-euler', 'tangents']);
      if (kind === 'heron') return triHeron(rng);
      if (kind === 'right-euler') return triRightEuler(rng);
      return triTangents(rng);
    },
    challenge(rng) {
      return triCenters(rng);
    },
    verify(q) {
      const P = q.params,
        [a, b, c] = P.sides as [number, number, number];
      if (P.kind === 'right-euler') {
        // right angle at the origin, legs along the axes
        const pts = { A: [a, 0] as Cx, B: [0, b] as Cx, C: [0, 0] as Cx },
          per = a + b + c,
          I: Cx = [(b * pts.A[0] + a * pts.B[0] + c * 0) / per, (b * pts.A[1] + a * pts.B[1]) / per],
          O: Cx = [a / 2, b / 2];
        return same(q, dist(I, O), 1e-9);
      }
      const T = trianglePoints(a, b, c);
      if (P.kind === 'tangents') return same(q, T.I[0], 1e-9);
      if (P.kind === 'centers') return same(q, P.ask === 'OI' ? dist(T.O, T.I) : dist(T.A, T.I), 1e-9);
      const area = (a * T.A[1]) / 2;
      const want = { area, r: T.I[1], R: dist(T.O, T.B), h: (2 * area) / c }[P.ask as 'area'];
      return same(q, want, 1e-9);
    },
  });

  /* ---------- Unit 6: sequences and series ---------- */
  const an = (i: string | number) => M.sub(V('a'), typeof i === 'number' ? N(i) : i);
  type SerP = {
    kind: string;
    S?: Q;
    T?: Q;
    ask?: string;
    a?: number;
    b?: number;
    m?: number;
    x0?: number;
    d?: number;
    n?: number;
    p?: number;
    q?: number;
  };
  const GEO_R: Q[] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [-1, 2],
    [-1, 3],
    [1, 5],
    [2, 5],
    [3, 5],
  ];
  function serGeoSquares(rng: Rng): Question<SerP> {
    const a = rng.int(1, 9),
      r = rng.pick(GEO_R),
      S = qd([a, 1], qs(Q1, r)),
      T = qd([a * a, 1], qs(Q1, qm(r, r))),
      ask = rng.pick(['first', 'ratio']),
      S2 = qm(S, S),
      TS = qd(T, S);
    const ans = ask === 'first' ? fr([a, 1]) : fr(r);
    const wrong =
      ask === 'first'
        ? [TS, qd(qm(S, T), qa(S2, T)), qs(S2, T)[0] ? qd(qk(2, qm(S, T)), qs(S2, T)) : null, qs(S, TS)]
        : [neg(r), qs(Q1, r), qd(T, S2), qd(qs(S2, T), S2)];
    return {
      prompt: `An infinite geometric series has sum ${kq(S)}. The series formed by squaring each of its terms has sum ${kq(T)}. What is the ${ask === 'first' ? 'first term' : 'common ratio'} of the original series?`,
      ...five(
        ans,
        wrong.map((w) => (w ? fr(w) : null)),
        fracFill(ask === 'first' ? [a, 1] : r),
      ),
      params: { kind: 'geo', S, T, ask },
      hints: [
        `With first term ${V('a')} and ratio ${V('r')}: ${F(V('a'), `1 − ${V('r')}`)} = ${kq(S)}, and the squares form a geometric series with ratio ${sq(V('r'))}, so ${F(sq(V('a')), `1 − ${sq(V('r'))}`)} = ${kq(T)}.`,
        `Since 1 − ${sq(V('r'))} = (1 − ${V('r')})(1 + ${V('r')}), dividing the second by the first gives ${F(V('a'), `1 + ${V('r')}`)} = ${kq(TS)}. So ${V('a')} = ${S[1] === 1 ? qt(S) : `(${qt(S)})`}(1 − ${V('r')}) and ${V('a')} = ${TS[1] === 1 ? qt(TS) : `(${qt(TS)})`}(1 + ${V('r')}).`,
        `Setting these equal gives ${V('r')} = ${qt(r)}, and then ${V('a')} = ${qt(S)} · (1 − ${pq(r)}) = ${a}. The ${ask === 'first' ? 'first term' : 'ratio'} is <b>${ans.h}</b>.`,
      ],
    };
  }
  function serArithGeo(rng: Rng): Question<SerP> {
    let a: number, b: number;
    do {
      a = rng.int(1, 5);
      b = rng.int(-3, 5);
    } while (a + b <= 0);
    const m = rng.pick([2, 3, 4, 5, 6, 7, 9, 10]),
      kPart = fq(m, (m - 1) ** 2),
      gPart = fq(1, m - 1),
      ans = qa(qk(a, kPart), qk(b, gPart)),
      bPart = (g: string) => (b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 && g ? '' : Math.abs(b)}${g}` : '');
    return {
      prompt: `What is the value of the infinite sum below? The numerators go up by ${a} each time, and the denominators are powers of ${m}.${big(`${F(String(a + b), String(m))} + ${F(2 * a + b, sq(m))} + ${F(3 * a + b, M.sup(m, 3))} + ${F(4 * a + b, M.sup(m, 4))} + ⋯`)}`,
      ...five(
        fr(ans),
        [
          qa(qk(a, fq(1, (m - 1) ** 2)), qk(b, gPart)),
          qa(qk(a, kPart), qk(b, fq(m, m - 1))),
          qk(a + b, gPart),
          qa(qk(a, fq(m * m, (m - 1) ** 2)), qk(b, gPart)),
        ].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'arith-geo', a, b, m },
      hints: [
        `The ${V('k')}th term is ${F(`${coefStr(a)}${V('k')}${bPart('')}`, M.sup(m, V('k')))}. Split the sum: ${coefStr(a)}${V('S')}${bPart(V('G'))}, where ${V('S')} = ${F(1, m)} + ${F(2, sq(m))} + ${F(3, M.sup(m, 3))} + ⋯ and ${V('G')} = ${F(1, m)} + ${F(1, sq(m))} + ⋯ = ${F(1, m - 1)}.`,
        `Shift and subtract: ${V('S')} − ${F(V('S'), m)} = ${F(1, m)} + ${F(1, sq(m))} + ⋯ = ${F(1, m - 1)}, so ${V('S')} = ${F(m, sq(m - 1))}.`,
        `Total: ${a} · ${qt(kPart)}${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)} · ${qt(gPart)}` : ''} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function serTelescope(rng: Rng): Question<SerP> {
    const d = rng.pick([1, 1, 2, 3]),
      x0 = rng.int(1, 6),
      n = rng.int(6, 40),
      xl = x0 + (n - 1) * d,
      inv0 = fq(1, x0),
      ans = qk(1, qm(fq(1, d), qs(inv0, fq(1, xl + d)))),
      term = (x: number) => F(1, `${N(x)} · ${N(x + d)}`);
    return {
      prompt: `What is the value of the sum below? Each denominator is a product of two numbers ${d} apart, and each term starts where the last one ended.${big(`${term(x0)} + ${term(x0 + d)} + ${term(x0 + 2 * d)} + ⋯ + ${term(xl)}`)}`,
      ...five(
        fr(ans),
        [
          qs(inv0, fq(1, xl + d)),
          qm(fq(1, d), qs(inv0, fq(1, xl))),
          qm(fq(1, d), qs(inv0, fq(1, xl + 2 * d))),
          qm(fq(1, d), qa(inv0, fq(1, xl + d))),
        ].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'telescope', x0, d, n },
      hints: [
        `Split each term: ${F(1, `${V('x')}(${V('x')} + ${d})`)} = ${d === 1 ? '' : `${F(1, d)}(`}${F(1, V('x'))} − ${F(1, `${V('x')} + ${d}`)}${d === 1 ? '' : ')'}.`,
        `Added up, each −${F(1, `${V('x')} + ${d}`)} cancels the next term's ${F(1, `${V('x')} + ${d}`)}. Only ${F(1, x0)} and −${F(1, xl + d)} are left${d === 1 ? '' : `, times ${F(1, d)}`}.`,
        `${d === 1 ? '' : `${F(1, d)}(`}${F(1, x0)} − ${F(1, xl + d)}${d === 1 ? '' : ')'} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function serSquares(rng: Rng): Question<SerP> {
    const m = rng.pick([2, 3, 4, 5, 6, 7, 9, 10]),
      ans = fq(m * (m + 1), (m - 1) ** 3);
    return {
      prompt: `What is the value of the infinite sum below? The numerators are the perfect squares and the denominators are powers of ${m}.${big(`${F(1, m)} + ${F(4, sq(m))} + ${F(9, M.sup(m, 3))} + ${F(16, M.sup(m, 4))} + ${F(25, M.sup(m, 5))} + ⋯`)}`,
      ...five(
        fr(ans),
        [fq(m, (m - 1) ** 2), fq(m * m, (m - 1) ** 3), fq(m * (m + 1), (m - 1) ** 2), fq(m + 1, (m - 1) ** 3)].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'squares', m },
      hints: [
        `Call the sum ${V('S')}. Subtract ${F(V('S'), m)}, which is the same series moved one place right: the numerators become ${sq(V('k'))} − ${sq(`(${V('k')} − 1)`)} = 2${V('k')} − 1, so ${V('S')} − ${F(V('S'), m)} = ${F(1, m)} + ${F(3, sq(m))} + ${F(5, M.sup(m, 3))} + ⋯.`,
        `That is 2 · (${F(1, m)} + ${F(2, sq(m))} + ⋯) − (${F(1, m)} + ${F(1, sq(m))} + ⋯) = 2 · ${F(m, sq(m - 1))} − ${F(1, m - 1)} = ${F(m + 1, sq(m - 1))}.`,
        `So ${F(m - 1, m)}${V('S')} = ${F(m + 1, sq(m - 1))}, and ${V('S')} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  function serPairs(rng: Rng): Question<SerP> {
    const [p0, q0] = rng.pick<[number, number]>([
        [2, 2],
        [2, 3],
        [3, 2],
        [2, 4],
        [4, 2],
        [3, 3],
        [3, 4],
        [2, 5],
        [5, 2],
        [3, 5],
      ]),
      ans = fq(1, (q0 - 1) * (p0 * q0 - 1));
    return {
      prompt: `Add up ${F(1, `${M.sup(p0, V('a'))}${M.sup(q0, V('b'))}`)} over all pairs of positive integers (${V('a')}, ${V('b')}) with ${V('a')} &lt; ${V('b')}. What is the total?`,
      ...five(
        fr(ans),
        [
          fq(1, (p0 - 1) * (q0 - 1)),
          fq(q0, (q0 - 1) * (p0 * q0 - 1)),
          fq(1, (p0 - 1) * (p0 * q0 - 1)),
          fq(1, p0 * q0 - 1),
        ].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'pairs', p: p0, q: q0 },
      hints: [
        `Fix ${V('a')} and add over ${V('b')} = ${V('a')} + 1, ${V('a')} + 2, …: ${F(1, M.sup(q0, `${V('a')} + 1`))} + ${F(1, M.sup(q0, `${V('a')} + 2`))} + ⋯ = ${F(1, `${M.sup(q0, V('a'))} · ${q0 - 1}`)}.`.replace(
          ' · 1</span>',
          '</span>',
        ),
        `Now add ${F(1, `${q0 - 1} · ${M.sup(p0, V('a'))}${M.sup(q0, V('a'))}`)} = ${F(1, q0 - 1)} · ${F(1, M.sup(p0 * q0, V('a')))} over ${V('a')} = 1, 2, 3, …: the geometric series gives ${F(1, q0 - 1)} · ${F(1, p0 * q0 - 1)}.`,
        `The total is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  /** 1 + 1/2 + ⋯ + 1/n as a fraction */
  const harm = (n: number) => Array.from({ length: n }, (_, i) => fq(1, i + 1)).reduce(qa, [0, 1] as Q);
  function serTeleInf(rng: Rng): Question<SerP> {
    const d = rng.int(2, 6),
      ans = qm(harm(d), fq(1, d)),
      term = (k: number) => F(1, `${k} · ${k + d}`);
    return {
      prompt: `What is the value of the infinite sum below? Each denominator is a product of two numbers ${d} apart.${big(`${term(1)} + ${term(2)} + ${term(3)} + ${term(4)} + ⋯`)}`,
      ...five(
        fr(ans),
        [harm(d), qm(harm(d - 1), fq(1, d)), qm(harm(d + 1), fq(1, d)), fq(1, d)].map(fr),
        fracFill(ans, 0),
      ),
      params: { kind: 'tele-inf', d },
      hints: [
        `Split each term: ${F(1, `${V('k')}(${V('k')} + ${d})`)} = ${F(1, d)}(${F(1, V('k'))} − ${F(1, `${V('k')} + ${d}`)}).`,
        `In the sum, each −${F(1, `${V('k')} + ${d}`)} cancels a later +${F(1, `${V('k')} + ${d}`)}. Only the first ${d} positive pieces never cancel: ${Array.from({ length: d }, (_, i) => F(1, i + 1)).join(' + ')} = ${qt(harm(d))}.`,
        `The sum is ${F(1, d)} · ${qt(harm(d))} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  A.skill<SerP>({
    id: 'amc12.series',
    title: 'Infinite and telescoping series',
    learn:
      p(
        `<b>An infinite geometric series ${V('a')} + ${V('ar')} + ${V('a')}${sq(V('r'))} + ⋯ with −1 &lt; ${V('r')} &lt; 1 adds up to ${F(V('a'), `1 − ${V('r')}`)}.</b> Squaring every term gives another geometric series, with ratio ${sq(V('r'))}.`,
      ) +
      p(
        `Many other series come back to that one. When the numerators grow steadily (1, 2, 3, … or 1, 4, 9, …) over powers of ${V('m')}, call the sum ${V('S')} and subtract ${F(V('S'), V('m'))}: the shifted copy cancels the growth and leaves a simpler series. A sum over pairs can be done one variable at a time.`,
      ) +
      p(
        `<b>Telescoping: ${F(1, `${V('x')}(${V('x')} + ${V('d')})`)} = ${F(1, V('d'))}(${F(1, V('x'))} − ${F(1, `${V('x')} + ${V('d')}`)}).</b> In a sum of such terms, almost every piece cancels a neighbor, and only the ends survive.`,
      ) +
      example(
        'Example',
        `${V('S')} = ${F(1, 2)} + ${F(2, 4)} + ${F(3, 8)} + ⋯. Then ${V('S')} − ${F(V('S'), 2)} = ${F(1, 2)} + ${F(1, 4)} + ${F(1, 8)} + ⋯ = 1, so ${F(V('S'), 2)} = 1 and ${V('S')} = <b>2</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['geo', 'arith-geo', 'telescope']);
      if (kind === 'geo') return serGeoSquares(rng);
      if (kind === 'arith-geo') return serArithGeo(rng);
      return serTelescope(rng);
    },
    challenge(rng) {
      const kind = rng.pick(['squares', 'pairs', 'tele-inf']);
      if (kind === 'squares') return serSquares(rng);
      if (kind === 'pairs') return serPairs(rng);
      return serTeleInf(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'geo') {
        // rebuild the series from the claimed answer and add up its squares term by term
        const S = P.S![0] / P.S![1],
          T = P.T![0] / P.T![1],
          v = val(String(q.answer));
        const r = P.ask === 'first' ? 1 - v / S : v,
          a = S * (1 - r);
        if (!(Math.abs(r) < 1)) return 'that ratio does not give a series that adds up';
        let sum = 0;
        for (let k = 0, t = a * a; k < 3000; k++, t *= r * r) sum += t;
        return Math.abs(sum - T) < 1e-9 * Math.max(1, T) ? true : 'the squares do not add up to the given sum';
      }
      if (P.kind === 'telescope') {
        let s: Q = [0, 1];
        for (let i = 0; i < P.n!; i++) {
          const x = P.x0! + i * P.d!;
          s = qa(s, fq(1, x * (x + P.d!)));
        }
        return same(q, s[0] / s[1]);
      }
      if (P.kind === 'pairs') {
        let s = 0;
        for (let a = 1; a < 80; a++) for (let b = a + 1; b < 120; b++) s += 1 / (P.p! ** a * P.q! ** b);
        return same(q, s, 1e-9);
      }
      if (P.kind === 'tele-inf') {
        // add many terms, then the tail by the midpoint rule
        const d = P.d!,
          K = 200000;
        let s = 0;
        for (let k = 1; k <= K; k++) s += 1 / (k * (k + d));
        s += Math.log((K + 0.5 + d) / (K + 0.5)) / d;
        return same(q, s, 1e-9);
      }
      // the numerators come from the k-th term; add until the terms are negligible
      let s = 0;
      for (let k = 1; k < 400; k++) {
        const top = P.kind === 'squares' ? k * k : P.a! * k + P.b!;
        s += top / P.m! ** k;
      }
      return same(q, s, 1e-9);
    },
  });

  type RecP = {
    kind: string;
    a?: number;
    b?: number;
    n?: number;
    m?: number;
    c?: number;
    k?: number;
    x?: Q;
    ask?: string;
  };
  function recSix(rng: Rng): Question<RecP> {
    let a: number, b: number;
    do {
      a = rng.nz(-9, 9);
      b = rng.nz(-9, 9);
    } while (a === b || Math.abs(a) === Math.abs(b) || 2 * b === a || 2 * a === b);
    const n = rng.int(40, 999),
      ask = rng.pick(['term', 'sum']),
      seq = [a, b, b - a, -a, -b, a - b],
      ps = [0, a, a + b, 2 * b, 2 * b - a, b - a],
      r = n % 6,
      ans = ask === 'term' ? seq[(n - 1) % 6]! : ps[r]!;
    const wrong =
      ask === 'term'
        ? [seq[n % 6]!, seq[(n - 2) % 6]!, seq[(n - 1) % 3]!, -ans]
        : [ps[(r + 1) % 6]!, ps[(r + 5) % 6]!, seq[(n - 1) % 6]!, ps[(r + 3) % 6]!];
    return {
      prompt: `A sequence starts with ${an(1)} = ${N(a)} and ${an(2)} = ${N(b)}, and from then on each term is the one before it minus the one before that: ${an(V('n'))} = ${an(`${V('n')} − 1`)} − ${an(`${V('n')} − 2`)}. What is ${ask === 'term' ? an(n) : `the sum of the first ${n} terms`}?`,
      ...five(int(ans), wrong.map(int), intFill(ans)),
      params: { kind: 'six', a, b, n, ask },
      hints: [
        `Write out terms: ${[...seq, a, b].map((x) => N(x)).join(', ')}, … Once ${N(a)}, ${N(b)} comes back, everything repeats, every 6 terms.`,
        ask === 'term'
          ? `${n} = 6 × ${Math.floor(n / 6)} + ${r}, so ${an(n)} = ${an(r === 0 ? 6 : r)}.`
          : `Each block of 6 adds to 0. ${n} = 6 × ${Math.floor(n / 6)} + ${r}, so the sum is the sum of the first ${r} term${r === 1 ? '' : 's'}${r === 0 ? ', which is 0' : ''}.`,
        `That is <b>${N(ans)}</b>.`,
      ],
    };
  }
  const MOB_X: Q[] = [
    [2, 1],
    [3, 1],
    [4, 1],
    [5, 1],
    [-2, 1],
    [-3, 1],
    [1, 2],
    [1, 3],
    [2, 3],
    [-1, 2],
    [3, 2],
    [-1, 3],
  ];
  function recMobius(rng: Rng): Question<RecP> {
    const x = rng.pick(MOB_X),
      n = rng.int(20, 999),
      f = (t: Q) => qd(qa(Q1, t), qs(Q1, t)),
      seq = [x, f(x), f(f(x)), f(f(f(x)))],
      ans = seq[(n - 1) % 4]!,
      others = [1, 2, 3].map((i) => seq[(n - 1 + i) % 4]!);
    return {
      prompt: `A sequence has ${an(1)} = ${kq(x)} and ${an(`${V('n')} + 1`)} = ${F(`1 + ${an(V('n'))}`, `1 − ${an(V('n'))}`)} for every ${V('n')} ≥ 1. What is ${an(n)}?`,
      ...five(
        fr(ans),
        [...others, neg(ans), inv(ans)].map((w) => (w ? fr(w) : null)),
        fracFill(ans),
      ),
      params: { kind: 'mobius', x, n },
      hints: [
        `Work out a few terms: ${an(2)} = ${qt(seq[1]!)}, ${an(3)} = ${qt(seq[2]!)}, ${an(4)} = ${qt(seq[3]!)}, and then ${an(5)} = ${qt(f(seq[3]!))}, the same as ${an(1)}.`,
        `So the sequence repeats every 4 terms. ${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}, so ${an(n)} = ${an(((n - 1) % 4) + 1)}.`,
        `That is <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  const HARM_A: Q[] = [
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 1],
    [3, 1],
    [2, 3],
    [3, 2],
    [1, 4],
  ];
  function recHarmonic(rng: Rng): Question<RecP> {
    const x = rng.pick(HARM_A),
      c = rng.int(1, 5),
      n = rng.int(10, 300),
      at = (k: number) => qd(Q1, qa(inv(x)!, [k * c, 1])),
      ans = at(n - 1);
    return {
      prompt: `A sequence has ${an(1)} = ${kq(x)} and ${an(`${V('n')} + 1`)} = ${F(an(V('n')), `1 + ${c === 1 ? '' : c}${an(V('n'))}`)} for every ${V('n')} ≥ 1. What is ${an(n)}?`,
      ...five(fr(ans), [at(n), at(n - 2), qd(x, [1 + (n - 1) * c, 1]), fq(1, (n - 1) * c)].map(fr), (t) => {
        const k = n - 1 + 2 * step(t);
        return k > 0 ? fr(at(k)) : null;
      }),
      params: { kind: 'harmonic', x, c, n },
      hints: [
        `Flip both sides: ${F(1, an(`${V('n')} + 1`))} = ${F(`1 + ${c === 1 ? '' : c}${an(V('n'))}`, an(V('n')))} = ${F(1, an(V('n')))} + ${c}.`,
        `So the reciprocals start at ${qt(inv(x)!)} and go up by ${c} each step: ${F(1, an(n))} = ${qt(inv(x)!)} + ${n - 1} · ${c} = ${qt(inv(ans)!)}.`,
        `So ${an(n)} = <b>${F(ans[0], ans[1])}</b>.`,
      ],
    };
  }
  /** remainders of a Fibonacci-style sequence until the first two come back (the map is invertible, so they do) */
  function cycleMod(a: number, b: number, m: number): number[] {
    const out = [a % m, b % m];
    for (;;) {
      out.push((out[out.length - 1]! + out[out.length - 2]!) % m);
      const L = out.length;
      if (out[L - 2] === out[0] && out[L - 1] === out[1]) return out.slice(0, L - 2);
    }
  }
  function recFibMod(rng: Rng): Question<RecP> {
    const m = rng.pick([6, 7, 8, 9, 10, 11, 12]),
      a = rng.int(1, 9),
      b = rng.int(1, 9),
      n = rng.int(300, 9999),
      rems = cycleMod(a, b, m),
      P = rems.length,
      ans = rems[(n - 1) % P]!;
    return {
      prompt: `A sequence starts with ${an(1)} = ${a} and ${an(2)} = ${b}, and each later term is the sum of the two before it. What is the remainder when ${an(n)} is divided by ${m}?`,
      ...five(
        int(ans),
        [int(rems[n % P]!), int(rems[(n - 2) % P]!), int(rems[((n - 1) % m) % P]!), int(n % m)],
        resFill(ans, m),
      ),
      params: { kind: 'fibmod', a, b, n, m },
      hints: [
        `Only remainders matter, and each one comes from the two before it. The remainders when divided by ${m} go ${rems
          .slice(0, Math.min(P, 12))
          .concat(P <= 12 ? [rems[0]!, rems[1]!] : [])
          .join(', ')}${P > 12 ? ', …' : ''}, and the pair ${rems[0]}, ${rems[1]} first comes back after ${P} terms.`,
        `So the remainders repeat every ${P} terms. ${N(n)} = ${P} × ${N(Math.floor(n / P))} + ${n % P}, so ${an(n)} leaves the same remainder as ${an(((n - 1) % P) + 1)}.`,
        `The remainder is <b>${ans}</b>.`,
      ],
    };
  }
  function recAdditive(rng: Rng): Question<RecP> {
    const c = rng.int(1, 9),
      k = rng.int(1, 4),
      n = rng.int(10, 60),
      ans = n * c + (k * n * (n - 1)) / 2;
    const wrong = [
      n * c + (k * n * (n + 1)) / 2,
      (k * n * (n - 1)) / 2 + c,
      n * c + k * n * (n - 1),
      (n * n * k) % 2 === 0 ? n * c + (k * n * n) / 2 : null,
    ];
    return {
      prompt: `A sequence has ${an(1)} = ${c}, and ${an(`${V('m')} + ${V('n')}`)} = ${an(V('m'))} + ${an(V('n'))} + ${k === 1 ? '' : k}${V('mn')} for all positive integers ${V('m')} and ${V('n')}. What is ${an(n)}?`,
      ...five(
        int(ans),
        wrong.map((w) => (w === null ? null : int(w))),
        intFill(ans, k, 1),
      ),
      params: { kind: 'additive', c, k, n },
      hints: [
        `Put ${V('n')} = 1: ${an(`${V('m')} + 1`)} = ${an(V('m'))} + ${c} + ${k === 1 ? '' : k}${V('m')}. So going from ${an(V('m'))} to the next term adds ${c} + ${k === 1 ? '' : k}${V('m')}.`,
        `${an(n)} = ${an(1)} + (${c} + ${k}·1) + (${c} + ${k}·2) + ⋯ + (${c} + ${k}·${n - 1}) = ${n} · ${c} + ${k} · ${F(`${n - 1} · ${n}`, 2)}.`,
        `That is <b>${N(ans)}</b>.`,
      ],
    };
  }
  A.skill<RecP>({
    id: 'amc12.recursive-sequences',
    title: 'Recursive sequences',
    learn:
      p(
        `<b>When each term is built from earlier ones, write out the first several terms and look for a pattern.</b> Very often the sequence repeats. Once two neighboring terms come back, everything after repeats too, so ${an(V('N'))} depends only on the remainder of ${V('N')} divided by the period.`,
      ) +
      p(
        `Remainders always repeat: in a sequence where each term is the sum of the two before it, the next remainder depends only on the last two, and there are only so many pairs. Other recursions turn simple after a change of view: if ${an(`${V('n')} + 1`)} = ${F(an(V('n')), `1 + ${V('c')}${an(V('n'))}`)}, the reciprocals ${F(1, an(V('n')))} just go up by ${V('c')} each step.`,
      ) +
      p(
        `For a rule that holds for all ${V('m')} and ${V('n')}, try small values such as ${V('n')} = 1 to get a step-by-step rule, then add up the steps.`,
      ) +
      example(
        'Example',
        `${an(1)} = 2, ${an(2)} = 5, and ${an(V('n'))} = ${an(`${V('n')} − 1`)} − ${an(`${V('n')} − 2`)}: the terms go 2, 5, 3, −2, −5, −3, 2, 5, … repeating every 6. Since 100 = 6 × 16 + 4, ${an(100)} = ${an(4)} = <b>−2</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['six', 'mobius', 'harmonic']);
      if (kind === 'six') return recSix(rng);
      if (kind === 'mobius') return recMobius(rng);
      return recHarmonic(rng);
    },
    challenge(rng) {
      return rng.bool() ? recFibMod(rng) : recAdditive(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'six') {
        // run the rule term by term
        let x = P.a!,
          y = P.b!,
          sum = x + y;
        const terms = [x, y];
        for (let i = 3; i <= P.n!; i++) {
          [x, y] = [y, y - x];
          terms.push(y);
          sum += y;
        }
        return same(q, P.ask === 'term' ? terms[P.n! - 1]! : P.n === 1 ? P.a! : sum);
      }
      if (P.kind === 'mobius' || P.kind === 'harmonic') {
        let t = P.x!;
        for (let i = 1; i < P.n!; i++) t = P.kind === 'mobius' ? qd(qa(Q1, t), qs(Q1, t)) : qd(t, qa(Q1, qk(P.c!, t)));
        return same(q, t[0] / t[1]);
      }
      if (P.kind === 'fibmod') {
        // whole numbers, all the way up, in BigInt
        let x = BigInt(P.a!),
          y = BigInt(P.b!);
        for (let i = 3; i <= P.n!; i++) [x, y] = [y, x + y];
        return same(q, Number((P.n === 1 ? x : y) % BigInt(P.m!)));
      }
      // the rule for all m and n: fill in terms using every split m + n and check they agree
      const a = [0, P.c!];
      for (let s = 2; s <= P.n!; s++) {
        const vals = new Set<number>();
        for (let m = 1; m < s; m++) vals.add(a[m]! + a[s - m]! + P.k! * m * (s - m));
        if (vals.size !== 1) return 'the rule contradicts itself';
        a.push([...vals][0]!);
      }
      return same(q, a[P.n!]!);
    },
  });

  /* ---------- end of units ---------- */
})();
