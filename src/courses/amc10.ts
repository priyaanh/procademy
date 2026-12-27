/* AMC 10 practice. New problems in the style of the AMC 10, the 25-question, 75-minute multiple-choice contest
   for students in grade 10 and below: algebra, counting and probability, number theory, geometry, and sequences.
   Every problem is written here from scratch; none is taken from a contest. Each question has five choices, and
   numeric choices are listed from least to greatest, as on the real contest. verify() works each answer out a
   second way: by listing every case, simulating step by step, using BigInt, or substituting the chosen value back. */
import { ACADEMY as A } from '../core/content.ts';
import { M } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import type { Course } from '../core/types.ts';

type Frac = [number, number];
/** a√b with b square-free */
type Rad = [number, number];
type Picked<T> = { choices: string[]; answer: string; shown: string[]; vals: T[] };

(function () {
  const N = M.n,
    V = M.v,
    F = M.frac,
    gcd = M.gcd;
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
    'Pia',
    'Ravi',
    'Sara',
    'Theo',
    'Uma',
    'Wren',
    'Zoe',
  ];
  const p = (s: string) => `<p>${s}</p>`;
  const example = (title: string, body: string) =>
    `<div class="example"><div class="ex-title">${title}</div>${body}</div>`;
  const X = V('x'),
    Y = V('y');
  const key = (html: string) => A.normText(A.stripTags(html));
  const fr = (n: number, d: number): Frac => M.simp(n, d);
  const fx = (f: Frac) => F(f[0], f[1]);
  const fv = (f: Frac) => f[0] / f[1];
  const feq = (a: Frac, b: Frac) => a[0] * b[1] === b[0] * a[1];
  /** a√n simplified so the number under the root is square-free */
  const radSimp = (a: number, n: number): Rad => {
    let k = 1;
    for (let f = 2; f * f <= n; f++)
      while (n % (f * f) === 0) {
        n /= f * f;
        k *= f;
      }
    return [a * k, n];
  };
  const rad = ([a, b]: Rad) => (b === 1 ? N(a) : a === 1 ? M.sqrt(b) : N(a) + M.sqrt(b));
  const radVal = ([a, b]: Rad) => a * Math.sqrt(b);
  /** "n/d = " before a fraction answer when n/d still needs simplifying, so a hint shows the step */
  const step = (n: number, d: number) => {
    if (d < 0) [n, d] = [-n, -d];
    return gcd(n, d) === 1 ? '' : `${F(n, d, { raw: true })} = `;
  };
  /** a number to follow an operator: negatives in parentheses */
  const par = (x: number) => (x < 0 ? `(${N(x)})` : N(x));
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
    const go = (cur: number[], used: boolean[]) => {
      if (cur.length === n) {
        out.push(cur.slice());
        return;
      }
      for (let i = 0; i < n; i++)
        if (!used[i]) {
          used[i] = true;
          cur.push(i);
          go(cur, used);
          cur.pop();
          used[i] = false;
        }
    };
    go([], []);
    return out;
  }
  const popcount = (m: number) => {
    let c = 0;
    while (m) {
      c += m & 1;
      m >>= 1;
    }
    return c;
  };
  /** exact fraction sums with BigInt, for long sums whose denominators grow */
  type Big = [bigint, bigint];
  const bgcd = (a: bigint, b: bigint): bigint => {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b) [a, b] = [b, a % b];
    return a || 1n;
  };
  const bnorm = ([n, d]: Big): Big => {
    if (d < 0n) [n, d] = [-n, -d];
    const g = bgcd(n, d);
    return [n / g, d / g];
  };
  const badd = (a: Big, b: Big): Big => bnorm([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
  const bmul = (a: Big, b: Big): Big => bnorm([a[0] * b[0], a[1] * b[1]]);
  const bsame = (a: Big, f: Frac) => a[0] * BigInt(f[1]) === BigInt(f[0]) * a[1];

  /** Five answer choices, sorted from least to greatest as the AMC prints them. `wrong` lists likely mistakes,
      most likely first; nearby values from `fill(k)` fill a gap. Sorted choices would put the answer in the middle
      most of the time, so its spot (A to E) is picked first, evenly, and each side takes its own mistakes first and
      nearby values only when it runs out; a spot with no room moves to the nearest one that has room. */
  function five<T>(
    rng: Rng,
    right: T,
    wrong: (T | null)[],
    show: (v: T) => string,
    size: (v: T) => number,
    fill: (k: number) => T | null,
  ): Picked<T> {
    const r = size(right),
      keys = new Set([key(show(right))]),
      sizes: number[] = [r];
    const fresh = (v: T | null): v is T => {
      if (v == null || !Number.isFinite(size(v))) return false;
      const k = key(show(v));
      if (keys.has(k) || sizes.some((w) => Math.abs(w - size(v)) < 1e-12)) return false;
      keys.add(k);
      sizes.push(size(v));
      return true;
    };
    const below: T[] = [],
      above: T[] = [];
    for (const v of wrong) if (fresh(v)) (size(v) < r ? below : above).push(v);
    const nearBelow: T[] = [],
      nearAbove: T[] = [];
    for (let k = 1; k < 80 && (nearBelow.length < 4 || nearAbove.length < 4); k++)
      for (const v of [fill(k), fill(-k)]) if (fresh(v)) (size(v) < r ? nearBelow : nearAbove).push(v);
    nearBelow.sort((a, b) => size(b) - size(a));
    nearAbove.sort((a, b) => size(a) - size(b));
    const spot = rng.int(0, 4),
      fits = [0, 1, 2, 3, 4].filter(
        (nb) => nb <= below.length + nearBelow.length && 4 - nb <= above.length + nearAbove.length,
      );
    if (!fits.length) throw new Error('amc10: could not find five different choices');
    const nb = fits.reduce((best, x) => (Math.abs(x - spot) < Math.abs(best - spot) ? x : best));
    const side = (mistakes: T[], near: T[], k: number) => [
      ...mistakes.slice(0, k),
      ...near.slice(0, k - Math.min(k, mistakes.length)),
    ];
    const vals = [right, ...side(below, nearBelow, nb), ...side(above, nearAbove, 4 - nb)];
    vals.sort((a, b) => size(a) - size(b));
    const shown = vals.map(show);
    return { choices: shown, answer: show(right), shown, vals };
  }
  /** five whole-number choices; `min` is the least value that makes sense (a count can't be 0 or negative) */
  const ints = (rng: Rng, right: number, wrong: number[], min = 1, step = 1, show: (v: number) => string = N) =>
    five(
      rng,
      right,
      wrong.map((w) => (Number.isInteger(w) && w >= min ? w : null)),
      show,
      (v) => v,
      (k) => (right + k * step >= min ? right + k * step : null),
    );
  /** five fraction choices, each in lowest terms, kept between lo and hi (a probability stays in 0 to 1) */
  const fracs = (rng: Rng, right: Frac, wrong: (Frac | null)[], lo = -Infinity, hi = Infinity) => {
    const r = fr(right[0], right[1]);
    const ok = (f: Frac | null): Frac | null => {
      if (!f || f[1] === 0 || !Number.isInteger(f[0]) || !Number.isInteger(f[1])) return null;
      const s = fr(f[0], f[1]);
      return fv(s) >= lo && fv(s) <= hi && !(lo === 0 && s[0] === 0) ? s : null;
    };
    const fill = (k: number): Frac | null => {
      const j = Math.abs(k),
        h = (j + 1) >> 1;
      if (j % 2) return ok([r[0] + (k > 0 ? h : -h), r[1]]);
      return ok([r[0], r[1] + (k > 0 ? j / 2 : -j / 2)]);
    };
    return five(rng, r, wrong.map(ok), fx, fv, fill);
  };
  /** five choices of the form a√b */
  const rads = (rng: Rng, right: Rad, wrong: (Rad | null)[]) =>
    five(
      rng,
      right,
      wrong.map((w) => (w && w[0] > 0 && w[1] > 0 ? radSimp(w[0], w[1]) : null)),
      rad,
      radVal,
      (k) => (right[0] + k > 0 ? ([right[0] + k, right[1]] as Rad) : null),
    );
  /** the value behind the choice a learner picked (or a wrong one the tests hand in) */
  function chosen<T>(q: { answer: unknown; params: { shown: string[]; vals: T[] } }): T | null {
    const i = q.params.shown.indexOf(q.answer as string);
    return i < 0 ? null : q.params.vals[i]!;
  }
  /** builds the question; P carries the numbers verify() needs, plus the shown choices and their values */
  function ask<T, P extends object>(prompt: string, c: Picked<T>, hints: string[], params: P) {
    return {
      prompt,
      type: 'choice' as const,
      keepOrder: true,
      choices: c.choices,
      answer: c.answer,
      hints,
      params: { ...params, shown: c.shown, vals: c.vals },
    };
  }
  /** "true" when the learner's choice shows the value worked out again, else what it should be */
  const same = (q: { answer: unknown }, html: string) =>
    q.answer === html || `expected ${A.stripTags(html).replace(/\s+/g, ' ').trim()}`;

  const COURSE: Course = {
    id: 'amc-10',
    title: 'AMC 10',
    subject: 'High school',
    area: 'prep',
    added: '2026-12-22',
    grade: 10,
    icon: 'A10',
    hue: 235,
    blurb:
      'New practice problems in the style of the AMC 10, the 25-question, 75-minute multiple-choice contest for students in grade 10 and below that students take at schools across California and the country. Every problem here is written from scratch.',
    exam: {
      n: 25,
      minutes: 75,
      name: 'AMC 10',
      score: 'amc10',
      /* the real contest's mix, from the AMC 10A and 10B of 2022–2025 (200 problems): about 6 on geometry, 5 on
         number theory, 5 on counting and probability, 3 word problems, 2 on algebra, 2 on sequences, and statistics
         and logic. Each topic sits where it usually does, easiest first; a list takes turns from test to test, so the
         rarer topics come up about as often as they do on the real test. */
      blueprint: [
        'amc10.percents-ratios',
        ['amc10.rates-work', 'amc10.percents-ratios'],
        'amc10.word-equations',
        'amc10.divisors',
        'amc10.statistics',
        ['amc10.exponents', 'amc10.functions', 'amc10.inequalities', 'amc10.polygons'],
        'amc10.remainders',
        'amc10.triangles',
        'amc10.arrangements',
        ['amc10.recursive', 'amc10.telescoping'],
        ['amc10.diophantine', 'amc10.bases'],
        'amc10.logic',
        'amc10.probability',
        'amc10.quadratics',
        'amc10.similar-triangles',
        'amc10.arithmetic-geometric',
        'amc10.circles',
        'amc10.coordinates',
        ['amc10.polygons', 'amc10.solids'],
        ['amc10.arrangements', 'amc10.complements-overlaps'],
        ['amc10.divisors', 'amc10.digits-floor'],
        'amc10.circles',
        'amc10.remainders',
        ['amc10.probability', 'amc10.expected-value'],
        'amc10.geometric-probability',
      ],
      bands: [10, 20],
    },
    units: [
      {
        id: 'algebra',
        title: 'Algebra',
        blurb: 'Equations in word problems, quadratics and their roots, functions, exponents and radicals, and rates.',
        skills: ['amc10.word-equations', 'amc10.quadratics', 'amc10.functions', 'amc10.exponents', 'amc10.rates-work'],
      },
      {
        id: 'counting-probability',
        title: 'Counting and probability',
        blurb:
          'Arrangements and choices, complementary counting and overlaps, probability with lengths and areas, and expected value.',
        skills: [
          'amc10.arrangements',
          'amc10.complements-overlaps',
          'amc10.probability',
          'amc10.geometric-probability',
          'amc10.expected-value',
        ],
      },
      {
        id: 'number-theory',
        title: 'Number theory',
        blurb:
          'Divisors and their sums, remainders of powers, number bases, equations in whole numbers, and digits, repeating decimals and the floor function.',
        skills: ['amc10.divisors', 'amc10.remainders', 'amc10.bases', 'amc10.diophantine', 'amc10.digits-floor'],
      },
      {
        id: 'geometry',
        title: 'Geometry',
        blurb:
          'Triangle areas and special triangles, similar triangles, circles, coordinate geometry, polygons and their angles, and solids.',
        skills: [
          'amc10.triangles',
          'amc10.similar-triangles',
          'amc10.circles',
          'amc10.coordinates',
          'amc10.polygons',
          'amc10.solids',
        ],
      },
      {
        id: 'sequences',
        title: 'Sequences and series',
        blurb: 'Arithmetic and geometric sequences, telescoping sums and products, and recursive sequences.',
        skills: ['amc10.arithmetic-geometric', 'amc10.telescoping', 'amc10.recursive'],
      },
      {
        id: 'reasoning',
        title: 'Percents, data and logic',
        blurb:
          'Percents, ratios and mixtures, mean, median and mode, logic and strategy games, and inequalities with absolute values.',
        skills: ['amc10.percents-ratios', 'amc10.statistics', 'amc10.logic', 'amc10.inequalities'],
      },
    ],
  };
  A.course(COURSE);

  /** a skill's params: the numbers verify() reads, plus the choices shown and the value behind each */
  type Cq<P, T = number> = P & { shown: string[]; vals: T[] };

  /* ---------- Unit 1: algebra ---------- */
  type WordP =
    | { kind: 'ages'; k: number; m: number; t: number }
    | { kind: 'tickets'; n: number; r: number; a: number; c: number }
    | { kind: 'digits'; s: number; d: number }
    | { kind: 'shifted'; a: number; b: number; c: number };
  const times = (k: number) => (k === 2 ? 'twice' : `${k} times`);
  function agesQ(rng: Rng) {
    let k = 0,
      m = 0,
      y = 0,
      t = 0;
    do {
      k = rng.int(3, 6);
      m = rng.int(2, k - 1);
      y = rng.int(3, 14);
      t = (y * (k - m)) / (m - 1);
    } while (!Number.isInteger(t) || t < 2 || t > 30);
    const [a, b] = rng.sample(NAMES, 2) as [string, string];
    const sum = (k + 1) * y;
    const c = ints(rng, sum, [sum + 2 * t, k * y, sum + t, m * (y + t)]);
    return ask(
      `${a} is ${times(k)} as old as ${b}. In ${t} years, ${a} will be ${times(m)} as old as ${b}. What is the sum of their ages now?`,
      c,
      [
        `Let ${b} be ${Y} years old now, so ${a} is ${k}${Y}.`,
        `In ${t} years: ${k}${Y} + ${t} = ${m}(${Y} + ${t}), so ${k - m === 1 ? '' : k - m}${Y} = ${(m - 1) * t}.`,
        `${Y} = ${y}, so ${a} is ${k * y} and the sum is ${y} + ${k * y} = <b>${c.answer}</b>.`,
      ],
      { kind: 'ages' as const, k, m, t },
    );
  }
  function ticketsQ(rng: Rng) {
    let n = 0,
      a = 0,
      c = 0,
      x = 0;
    do {
      n = rng.int(6, 40) * 10;
      a = rng.int(7, 15);
      c = rng.int(3, a - 2);
      x = rng.int(Math.floor(n / 8), Math.floor(n / 2) - 3);
    } while (n - 2 * x < 4);
    const r = a * x + c * (n - x),
      ans = n - 2 * x;
    const ch = ints(rng, ans, [n - x, x, ans + 2, ans - 2]);
    return ask(
      `A school play sold ${N(n)} tickets for a total of ${M.money(r)}. Adult tickets cost ${M.money(a)} each and student tickets cost ${M.money(c)} each. How many more student tickets than adult tickets were sold?`,
      ch,
      [
        `Let ${X} be the number of adult tickets, so ${N(n)} − ${X} are student tickets.`,
        `${a}${X} + ${c}(${N(n)} − ${X}) = ${N(r)}, so ${a - c}${X} = ${N(r)} − ${N(c * n)} = ${N((a - c) * x)} and ${X} = ${x}.`,
        `Student tickets: ${N(n - x)}. The difference is ${N(n - x)} − ${x} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'tickets' as const, n, r, a, c },
    );
  }
  function digitsQ(rng: Rng) {
    const u = rng.int(1, 9);
    let w = rng.int(1, 9);
    while (w === u) w = rng.int(1, 9);
    const s = u + w,
      d = 9 * (w - u),
      ans = 10 * u + w;
    const two = (t: number, o: number) => (t >= 1 && t <= 9 && o >= 1 && o <= 9 ? 10 * t + o : NaN);
    const ch = ints(rng, ans, [10 * w + u, two(u + 1, w - 1), two(u - 1, w + 1), two(u + 1, w + 1)], 10);
    return ask(
      `The digits of a two-digit number add up to ${s}. When the digits are reversed, the new number is ${Math.abs(d)} ${d > 0 ? 'more' : 'less'} than the original number. What is the original number?`,
      ch,
      [
        `Write the number as 10${V('t')} + ${V('u')}. Reversed, it is 10${V('u')} + ${V('t')}, a change of 9(${V('u')} − ${V('t')}).`,
        `So ${V('u')} − ${V('t')} = ${N(d / 9)} and ${V('t')} + ${V('u')} = ${s}.`,
        `${V('t')} = ${u} and ${V('u')} = ${w}: the number is <b>${ch.answer}</b>.`,
      ],
      { kind: 'digits' as const, s, d },
    );
  }
  A.skill<Cq<WordP>>({
    id: 'amc10.word-equations',
    title: 'Equations in word problems',
    learn:
      p(
        `Many contest problems are a short story hiding one or two equations. <b>Name the unknown, turn each sentence into an equation, and solve.</b> Choose the unknown that makes the algebra simplest: for ages, the younger person's age now; for a two-digit number, its two digits.`,
      ) +
      p(
        `Read the question one more time before you pick a choice. A problem may ask for a sum, a difference, or someone's age later, and the value of ${X} is often listed among the wrong answers.`,
      ) +
      example(
        'Example',
        `A shop sold 50 shirts for $560, some at $10 and the rest at $12. If ${X} shirts cost $10, then 10${X} + 12(50 − ${X}) = 560, so 600 − 2${X} = 560 and ${X} = 20. That is 20 shirts at $10 and <b>30</b> at $12.`,
      ),
    make(rng) {
      return rng.pick([agesQ, ticketsQ, digitsQ])(rng);
    },
    challenge(rng) {
      const x = rng.int(1, 9),
        y = rng.int(1, 9),
        z = rng.int(1, 9);
      const a = x + y + x * y,
        b = y + z + y * z,
        c = z + x + z * x,
        s = x + y + z;
      const ch = ints(rng, s, [s + 3, s - 3, s + 1, s - 1]);
      return ask(
        `Positive integers ${X}, ${Y}, and ${V('z')} satisfy ${X} + ${Y} + ${X}${Y} = ${a}, ${Y} + ${V('z')} + ${Y}${V('z')} = ${b}, and ${V('z')} + ${X} + ${V('z')}${X} = ${c}. What is ${X} + ${Y} + ${V('z')}?`,
        ch,
        [
          `Add 1 to each equation: ${X} + ${Y} + ${X}${Y} + 1 = (${X} + 1)(${Y} + 1).`,
          `So (${X} + 1)(${Y} + 1) = ${a + 1}, (${Y} + 1)(${V('z')} + 1) = ${b + 1}, (${V('z')} + 1)(${X} + 1) = ${c + 1}.`,
          `Multiply all three and take the square root: (${X} + 1)(${Y} + 1)(${V('z')} + 1) = ${(x + 1) * (y + 1) * (z + 1)}. Divide by each pair: ${X} + 1 = ${x + 1}, ${Y} + 1 = ${y + 1}, ${V('z')} + 1 = ${z + 1}.`,
          `${X} + ${Y} + ${V('z')} = ${x} + ${y} + ${z} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'shifted' as const, a, b, c },
      );
    },
    verify(q) {
      const P = q.params;
      const found: number[] = [];
      if (P.kind === 'ages') {
        for (let b = 1; b <= 150; b++) if (P.k * b + P.t === P.m * (b + P.t)) found.push(b + P.k * b);
      } else if (P.kind === 'tickets') {
        for (let x = 0; x <= P.n; x++) if (P.a * x + P.c * (P.n - x) === P.r) found.push(P.n - 2 * x);
      } else if (P.kind === 'digits') {
        for (let v = 10; v <= 99; v++) {
          const t = Math.floor(v / 10),
            u = v % 10;
          if (u && t + u === P.s && 10 * u + t - v === P.d) found.push(v);
        }
      } else {
        for (let x = 1; x <= 40; x++)
          for (let y = 1; y <= 40; y++)
            for (let z = 1; z <= 40; z++)
              if (x + y + x * y === P.a && y + z + y * z === P.b && z + x + z * x === P.c) found.push(x + y + z);
      }
      if (found.length !== 1) return `found ${found.length} solutions`;
      return same(q, N(found[0]!));
    },
  });

  type QuadP =
    { kind: 'squares' | 'recip' | 'cubes' | 'ratio'; S: number; P: number } | { kind: 'differ'; c: number; d: number };
  const quadShow = (S: number, P: number) => `${M.poly([1, -S, P])} = 0`;
  function vietaPair(rng: Rng): [number, number] {
    let r = 0,
      s = 0;
    do {
      r = rng.nz(-9, 9);
      s = rng.nz(-9, 9);
    } while (r === s || r + s === 0);
    return [r, s];
  }
  function squaresQ(rng: Rng) {
    const [r, s] = vietaPair(rng),
      S = r + s,
      P = r * s,
      ans = r * r + s * s;
    const ch = ints(rng, ans, [S * S, S * S + 2 * P, S * S - P, ans + 2 * Math.abs(P)]);
    return ask(
      `Let ${V('r')} and ${V('s')} be the roots of ${quadShow(S, P)}. What is ${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)}?`,
      ch,
      [
        `By Vieta's formulas, ${V('r')} + ${V('s')} = ${N(S)} and ${V('r')}${V('s')} = ${N(P)}.`,
        `${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)} = (${V('r')} + ${V('s')})² − 2${V('r')}${V('s')} = ${N(S * S)} − 2 · ${par(P)}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
      { kind: 'squares' as const, S, P },
    );
  }
  function recipQ(rng: Rng) {
    const [r, s] = vietaPair(rng),
      S = r + s,
      P = r * s;
    const ch = fracs(rng, [S, P], [fr(P, S), fr(-S, P), fr(1, S), fr(S * S - 2 * P, P)]);
    return ask(
      `Let ${V('r')} and ${V('s')} be the roots of ${quadShow(S, P)}. What is ${F(1, V('r'))} + ${F(1, V('s'))}?`,
      ch,
      [
        `Combine over a common denominator: ${F(1, V('r'))} + ${F(1, V('s'))} = ${F(`${V('r')} + ${V('s')}`, `${V('r')}${V('s')}`)}.`,
        `By Vieta's formulas, ${V('r')} + ${V('s')} = ${N(S)} and ${V('r')}${V('s')} = ${N(P)}.`,
        `So the sum is ${F(V('r') + ' + ' + V('s'), V('r') + V('s'))} = ${step(S, P)}<b>${ch.answer}</b>.`,
      ],
      { kind: 'recip' as const, S, P },
    );
  }
  function differQ(rng: Rng) {
    const r = rng.int(1, 12),
      d = rng.int(1, 9),
      c = r * (r + d),
      k = 2 * r + d;
    const pairs: number[] = [];
    for (let u = 1; u * u <= c; u++) if (c % u === 0 && u !== r) pairs.push(u + c / u);
    pairs.sort((a, b) => Math.abs(a - k) - Math.abs(b - k));
    const ch = ints(rng, k, pairs.concat([2 * r, k + d]));
    return ask(
      `The roots of ${M.sup(X, 2)} − ${V('k')}${X} + ${c} = 0 are two positive integers that differ by ${d}. What is ${V('k')}?`,
      ch,
      [
        `The roots multiply to ${c} and add to ${V('k')}.`,
        `Look for a factor pair of ${c} that differs by ${d}: ${r} × ${r + d}.`,
        `So ${V('k')} = ${r} + ${r + d} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'differ' as const, c, d },
    );
  }
  function irrationalPair(rng: Rng): [number, number] {
    let S = 0,
      P = 0;
    do {
      S = rng.int(2, 8);
      P = rng.int(-6, Math.floor((S * S - 1) / 4));
    } while (P === 0 || isSquare(S * S - 4 * P));
    return [S, P];
  }
  A.skill<Cq<QuadP, number | Frac>>({
    id: 'amc10.quadratics',
    title: "Quadratics and Vieta's formulas",
    learn:
      p(
        `<b>For ${M.sup(X, 2)} + ${V('b')}${X} + ${V('c')} = 0, the two roots add to −${V('b')} and multiply to ${V('c')}</b> (Vieta's formulas). You can often answer a question about the roots without finding them.`,
      ) +
      p(
        `Rewrite what you're asked in terms of the sum and the product: ${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)} = (${V('r')} + ${V('s')})² − 2${V('r')}${V('s')}, ${F(1, V('r'))} + ${F(1, V('s'))} = ${F(`${V('r')} + ${V('s')}`, `${V('r')}${V('s')}`)}, and ${M.sup(V('r'), 3)} + ${M.sup(V('s'), 3)} = (${V('r')} + ${V('s')})³ − 3${V('r')}${V('s')}(${V('r')} + ${V('s')}).`,
      ) +
      example(
        'Example',
        `For ${M.poly([1, -5, 3])} = 0, the roots add to 5 and multiply to 3, so ${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)} = 25 − 6 = <b>19</b>, even though the roots themselves are messy square roots.`,
      ),
    make(rng) {
      return rng.pick([squaresQ, recipQ, differQ])(rng);
    },
    challenge(rng) {
      const [S, P] = irrationalPair(rng);
      if (rng.bool()) {
        const ans = S ** 3 - 3 * S * P;
        const ch = ints(rng, ans, [S ** 3 - 3 * P, S ** 3 + 3 * S * P, S ** 3 - S * P, S ** 3 - 2 * S * P], -Infinity);
        return ask(
          `Let ${V('r')} and ${V('s')} be the roots of ${quadShow(S, P)}. What is ${M.sup(V('r'), 3)} + ${M.sup(V('s'), 3)}?`,
          ch,
          [
            `The roots are not whole numbers, so use Vieta: ${V('r')} + ${V('s')} = ${S}, ${V('r')}${V('s')} = ${N(P)}.`,
            `(${V('r')} + ${V('s')})³ = ${M.sup(V('r'), 3)} + ${M.sup(V('s'), 3)} + 3${V('r')}${V('s')}(${V('r')} + ${V('s')}).`,
            `So ${M.sup(V('r'), 3)} + ${M.sup(V('s'), 3)} = ${S ** 3} − 3 · ${par(P)} · ${S} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'cubes' as const, S, P },
        );
      }
      const ch = fracs(
        rng,
        [S * S - 2 * P, P],
        [fr(S * S, P), fr(S * S + 2 * P, P), fr(P, S * S - 2 * P), fr(S * S - P, P)],
      );
      return ask(
        `Let ${V('r')} and ${V('s')} be the roots of ${quadShow(S, P)}. What is ${F(V('r'), V('s'))} + ${F(V('s'), V('r'))}?`,
        ch,
        [
          `Combine: ${F(V('r'), V('s'))} + ${F(V('s'), V('r'))} = ${F(`${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)}`, `${V('r')}${V('s')}`)}.`,
          `By Vieta, ${V('r')} + ${V('s')} = ${S} and ${V('r')}${V('s')} = ${N(P)}, so ${M.sup(V('r'), 2)} + ${M.sup(V('s'), 2)} = ${S * S} − 2 · ${par(P)} = ${S * S - 2 * P}.`,
          `The value is ${step(S * S - 2 * P, P)}<b>${ch.answer}</b>.`,
        ],
        { kind: 'ratio' as const, S, P },
      );
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'differ') {
        const ks: number[] = [];
        for (let k = 1; k <= 400; k++) {
          const disc = k * k - 4 * P.c;
          if (disc === P.d * P.d && (k - P.d) % 2 === 0 && k - P.d > 0) ks.push(k);
        }
        return ks.length === 1 ? same(q, N(ks[0]!)) : `found ${ks.length} values of k`;
      }
      if (P.kind === 'squares' || P.kind === 'recip') {
        // the whole-number roots, found by trying every candidate
        const roots: number[] = [];
        for (let t = -60; t <= 60; t++) if (t * t - P.S * t + P.P === 0) roots.push(t);
        if (roots.length !== 2) return `found ${roots.length} roots`;
        const [r, s] = roots as [number, number];
        if (P.kind === 'squares') return same(q, N(r * r + s * s));
        const [n1, d1] = fr(1, r),
          [n2, d2] = fr(1, s);
        return same(q, fx(fr(n1 * d2 + n2 * d1, d1 * d2)));
      }
      // irrational roots: the quadratic formula in floating point
      const root = Math.sqrt(P.S * P.S - 4 * P.P),
        r = (P.S + root) / 2,
        s = (P.S - root) / 2;
      const want = P.kind === 'cubes' ? r ** 3 + s ** 3 : r / s + s / r;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      const val = typeof got === 'number' ? got : fv(got);
      return Math.abs(val - want) < 1e-7 || `expected about ${want}`;
    },
  });

  type FnP =
    | { kind: 'double'; A: number; B: number; k: number }
    | { kind: 'triple'; A: number; B: number; k: number }
    | { kind: 'inverse'; a: number; b: number; c: number; k: number }
    | { kind: 'inside'; m: number; h: number; c: number; d: number; k: number }
    | { kind: 'swap'; a: number; c: number; k: number };
  const fOf = (x: string) => `${V('f')}(${x})`;
  function iteratedQ(rng: Rng, times3: boolean) {
    const a = times3 ? rng.int(2, 4) : rng.int(2, 5),
      b = rng.nz(-6, 6),
      k = rng.int(1, 6);
    const A2 = times3 ? a ** 3 : a * a,
      B = times3 ? b * (a * a + a + 1) : b * (a + 1),
      ans = a * k + b;
    const neg = times3 ? NaN : -a * k + B / (1 - a); // the slope −a also works when the y-intercept comes out whole
    const ch = ints(rng, ans, [neg, A2 * k + B, a * k + B, a * k - b], -Infinity);
    const lhs = times3 ? fOf(fOf(fOf(X))) : fOf(fOf(X));
    return ask(
      `A linear function ${V('f')} with positive slope satisfies ${lhs} = ${M.poly([A2, B])} for every real number ${X}. What is ${fOf(N(k))}?`,
      ch,
      [
        `Write ${fOf(X)} = ${V('m')}${X} + ${V('c')}. Then ${fOf(fOf(X))} = ${V('m')}(${V('m')}${X} + ${V('c')}) + ${V('c')} = ${M.sup(V('m'), 2)}${X} + (${V('m')} + 1)${V('c')}${times3 ? `, and one more step gives ${M.sup(V('m'), 3)}${X} + (${M.sup(V('m'), 2)} + ${V('m')} + 1)${V('c')}` : ''}.`,
        `Match the coefficients: ${M.sup(V('m'), times3 ? 3 : 2)} = ${A2}, so ${V('m')} = ${a}; then ${times3 ? a * a + a + 1 : a + 1}${V('c')} = ${N(B)}, so ${V('c')} = ${N(b)}.`,
        `${fOf(N(k))} = ${a} · ${k} ${M.signed(b)} = <b>${ch.answer}</b>.`,
      ],
      { kind: times3 ? ('triple' as const) : ('double' as const), A: A2, B, k },
    );
  }
  function inverseQ(rng: Rng) {
    let a = 0,
      b = 0,
      c = 0,
      k = 0;
    do {
      a = rng.nz(-5, 5);
      b = rng.nz(-9, 9);
      c = rng.nz(-6, 6);
      k = rng.nz(-6, 6);
    } while (b === a * c || k === a || k === -c);
    const ch = fracs(
      rng,
      [b - c * k, k - a],
      [fr(a * k + b, k + c), fr(c * k - b, k - a), fr(k + c, a * k + b), fr(b - c * k, k + a)],
    );
    const f = F(M.poly([a, b]), `${X} ${M.signed(c)}`);
    return ask(
      `Let ${fOf(X)} = ${f}. What is ${V('f')}<sup>−1</sup>(${N(k)})?`,
      ch,
      [
        `${V('f')}<sup>−1</sup>(${N(k)}) is the number ${X} with ${fOf(X)} = ${N(k)}.`,
        `${M.poly([a, b])} = ${N(k)}(${X} ${M.signed(c)}), so ${M.term(a - k, 'x')} = ${N(c * k - b)}.`,
        `${X} = ${step(c * k - b, a - k)}<b>${ch.answer}</b>.`,
      ],
      { kind: 'inverse' as const, a, b, c, k },
    );
  }
  function insideQ(rng: Rng) {
    const m = rng.int(2, 3),
      h = rng.nz(-4, 4),
      c = rng.int(-6, 6),
      d = rng.int(-9, 9),
      x0 = rng.nz(-5, 5),
      k = m * x0 + h;
    const g = (x: number) => x * x + c * x + d;
    const back = (k + h) / m;
    const ch = ints(rng, g(x0), [g(k), g(m * k + h), Number.isInteger(back) ? g(back) : NaN, g(x0 + 1)], -Infinity);
    return ask(
      `A function ${V('f')} satisfies ${fOf(M.poly([m, h]))} = ${M.poly([1, c, d])} for every real number ${X}. What is ${fOf(N(k))}?`,
      ch,
      [
        `Find the ${X} that makes the input equal ${N(k)}: ${M.poly([m, h])} = ${N(k)} when ${X} = ${N(x0)}.`,
        `Put ${X} = ${N(x0)} into the right side: ${par(x0)}² ${M.signed(c)} · ${par(x0)} ${M.signed(d)}.`,
        `${fOf(N(k))} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'inside' as const, m, h, c, d, k },
    );
  }
  function swapQ(rng: Rng) {
    const c = rng.pick([2, 3, -2, -3]),
      a = rng.int(1, 9),
      k = rng.int(2, 5);
    const den = k * (1 - c * c);
    const ch = fracs(
      rng,
      [a * (k * k - c), den],
      [fr(-a * (k * k - c), den), fr(a * (1 - c * k * k), den), fr(a * (k * k + c), den), [a * k, 1]],
    );
    return ask(
      `A function ${V('f')} satisfies ${fOf(X)} ${c > 0 ? '+' : '−'} ${Math.abs(c)}${fOf(F(1, X))} = ${M.term(a, 'x')} for every nonzero ${X}. What is ${fOf(N(k))}?`,
      ch,
      [
        `Use the equation twice, with ${X} = ${k} and with ${X} = ${F(1, k)}.`,
        `${fOf(N(k))} ${M.signed(c)}${fOf(F(1, k))} = ${a * k} and ${fOf(F(1, k))} ${M.signed(c)}${fOf(N(k))} = ${F(a, k)}.`,
        `Multiply the second by ${N(c)} and subtract it from the first: ${N(1 - c * c)} · ${fOf(N(k))} = ${a * k} ${c > 0 ? '−' : '+'} ${F(Math.abs(c) * a, k)}.`,
        `${fOf(N(k))} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'swap' as const, a, c, k },
    );
  }
  A.skill<Cq<FnP, number | Frac>>({
    id: 'amc10.functions',
    title: 'Functions: composition and inverses',
    learn:
      p(
        `<b>To compose, work from the inside out:</b> ${fOf(`${V('g')}(${X})`)} means find ${V('g')}(${X}) first, then put it into ${V('f')}. <b>To find ${V('f')}<sup>−1</sup>(${V('k')}), solve ${fOf(X)} = ${V('k')}</b> for ${X}; you never need the whole inverse function.`,
      ) +
      p(
        `When a function is described only by an equation, choose inputs that make the equation useful. If ${fOf(`2${X} + 1`)} is known, the ${X} that makes 2${X} + 1 equal your input does the job. If ${fOf(X)} is linear, write it as ${V('m')}${X} + ${V('c')} and match coefficients.`,
      ) +
      example(
        'Example',
        `If ${fOf(fOf(X))} = 4${X} + 9 and ${V('f')} is linear with positive slope, write ${fOf(X)} = ${V('m')}${X} + ${V('c')}. Then ${M.sup(V('m'), 2)} = 4 and (${V('m')} + 1)${V('c')} = 9, so ${V('m')} = 2, ${V('c')} = 3, and ${fOf('5')} = <b>13</b>.`,
      ),
    make(rng) {
      return rng.pick([(r: Rng) => iteratedQ(r, false), inverseQ, insideQ])(rng);
    },
    challenge(rng) {
      return rng.bool() ? iteratedQ(rng, true) : swapQ(rng);
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'double' || P.kind === 'triple') {
        // every whole-number slope and intercept that fits
        const fits: number[] = [];
        for (let m = 1; m <= 20; m++)
          for (let c = -300; c <= 300; c++) {
            const lead = P.kind === 'double' ? m * m : m ** 3,
              tail = P.kind === 'double' ? (m + 1) * c : (m * m + m + 1) * c;
            if (lead === P.A && tail === P.B) fits.push(m * P.k + c);
          }
        return fits.length === 1 ? same(q, N(fits[0]!)) : `found ${fits.length} functions`;
      }
      if (P.kind === 'inside') {
        // expand f(t) = ((t − h)/m)² + c(t − h)/m + d and evaluate at t = k
        const u = P.k - P.h,
          top = u * u + P.c * P.m * u + P.d * P.m * P.m;
        return (typeof got === 'number' && got * P.m * P.m === top) || 'does not match f expanded';
      }
      if (typeof got === 'number') return 'expected a fraction choice';
      const [n, d] = got;
      if (P.kind === 'inverse') {
        // put the chosen value back into f: (a·n/d + b) / (n/d + c) should be k
        const bottom = n + P.c * d;
        return (bottom !== 0 && P.a * n + P.b * d === P.k * bottom) || 'f(choice) is not k';
      }
      // f(k) = n/d; the equation at x = k gives f(1/k); the equation at x = 1/k must then hold
      const inv: Frac = fr(P.a * P.k * d - n, P.c * d);
      return feq([inv[0] * d + P.c * n * inv[1], inv[1] * d], [P.a, P.k]) || 'the equation at 1/x fails';
    },
  });

  type ExpP =
    | { kind: 'bases'; b1: number; b2: number; a: number; b: number }
    | { kind: 'digits'; fs: [number, number][] }
    | { kind: 'radicals'; ns: [number, number, number] }
    | { kind: 'chain'; bs: number[] };
  const BASES: readonly [number, number, number][] = [
    [2, 2, 3],
    [3, 2, 3],
    [2, 3, 4],
    [5, 2, 3],
    [2, 1, 3],
    [3, 1, 2],
    [2, 2, 5],
    [3, 1, 3],
    [2, 4, 3],
  ];
  const expo = (x: number) => (x === 0 ? '' : ` ${M.signed(x)}`);
  function basesQ(rng: Rng) {
    const [pr, e1, e2] = rng.pick(BASES);
    let x = 0,
      a = 0,
      b = 0;
    do {
      x = rng.int(-4, 12);
      a = rng.int(1, 6);
      b = x - (e1 * (x + a)) / e2;
    } while (!Number.isInteger(b) || b === 0);
    const b1 = pr ** e1,
      b2 = pr ** e2;
    const flip = (e2 * b - e1 * a) / (e2 - e1);
    const ch = ints(rng, x, [e1 * a + e2 * b, -x, flip, x + a], -Infinity);
    const ex1 = e1 === 1 ? `${X}${expo(a)}` : `${e1}(${X}${expo(a)})`,
      ex2 = e2 === 1 ? `${X}${expo(-b)}` : `${e2}(${X}${expo(-b)})`;
    return ask(
      `What value of ${X} satisfies ${M.sup(b1, `${X}${expo(a)}`)} = ${M.sup(b2, `${X}${expo(-b)}`)}?`,
      ch,
      [
        `Write both sides as powers of ${pr}: ${[b1, b2]
          .filter((v) => v !== pr)
          .map((v) => `${v} = ${M.sup(pr, v === b1 ? e1 : e2)}`)
          .join(' and ')}.`,
        `Then ${M.sup(pr, ex1)} = ${M.sup(pr, ex2)}, so ${ex1} = ${ex2}.`,
        `Solve: ${e2 - e1 === 1 ? '' : `${M.term(e2 - e1, 'x')} = ${N(e1 * a + e2 * b)}, so `}${X} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'bases' as const, b1, b2, a, b },
    );
  }
  /** digits of 2^e2 · 5^e5, worked out by pairing each 2 with a 5 */
  function digitsQ2(rng: Rng, extra: number) {
    const zeros = rng.int(8, 30),
      twos = rng.bool();
    const left = twos ? rng.int(3, 15) : rng.int(2, 9);
    const e2 = twos ? zeros + left : zeros,
      e5 = twos ? zeros : zeros + left;
    const rest = (twos ? 2 ** left : 5 ** left) * extra,
      ans = zeros + String(rest).length;
    // show the 2s as 2, 4 or 8 (and the 5s as 5 or 25) when the exponent allows it
    const b2 = e2 % 3 === 0 && rng.bool() ? 8 : e2 % 2 === 0 && rng.bool() ? 4 : 2,
      b5 = e5 % 2 === 0 && rng.bool() ? 25 : 5;
    const k2 = b2 === 8 ? 3 : b2 === 4 ? 2 : 1,
      k5 = b5 === 25 ? 2 : 1;
    const fs: [number, number][] = [
      [b2, e2 / k2],
      [b5, e5 / k5],
    ];
    if (extra > 1) fs.push([extra, 1]);
    const ch = ints(rng, ans, [zeros, Math.max(e2, e5), ans - 1, ans + 1]);
    const shown = fs.map(([b, e]) => (e === 1 ? N(b) : M.sup(b, e))).join(' · ');
    return ask(
      `How many digits does the number ${shown} have when it is written out in base ten?`,
      ch,
      [
        `Rewrite it with only 2s and 5s: ${M.sup(2, e2)} · ${M.sup(5, e5)}${extra > 1 ? ` · ${extra}` : ''}.`,
        `Pair each 2 with a 5 to make a 10: that is ${N(rest)} × ${M.sup(10, zeros)}.`,
        `${N(rest)} has ${String(rest).length} digits, followed by ${zeros} zeros: <b>${ch.answer}</b> digits.`,
      ],
      { kind: 'digits' as const, fs },
    );
  }
  function radicalsQ(rng: Rng) {
    const m = rng.pick([2, 3, 5, 6, 7]);
    let k: number[] = [];
    do k = rng.sample([1, 2, 3, 4, 5, 6, 7], 3);
    while (k[0]! + k[1]! - k[2]! < 1);
    const [k1, k2, k3] = k as [number, number, number];
    const ns: [number, number, number] = [k1 * k1 * m, k2 * k2 * m, k3 * k3 * m];
    const ans: Rad = [k1 + k2 - k3, m];
    const ch = rads(rng, ans, [
      ns[0] + ns[1] - ns[2] > 0 ? [1, ns[0] + ns[1] - ns[2]] : null,
      [k1 + k2 + k3, m],
      [k1 - k2 + k3, m],
    ]);
    return ask(
      `What is ${M.sqrt(ns[0])} + ${M.sqrt(ns[1])} − ${M.sqrt(ns[2])}?`,
      ch,
      [
        `Take the largest perfect square out of each root: ${M.sqrt(ns[0])} = ${rad([k1, m])}, ${M.sqrt(ns[1])} = ${rad([k2, m])}, ${M.sqrt(ns[2])} = ${rad([k3, m])}.`,
        `Now they are like terms: ${k1} + ${k2} − ${k3} = ${k1 + k2 - k3}.`,
        `The value is <b>${ch.answer}</b>.`,
      ],
      { kind: 'radicals' as const, ns },
    );
  }
  const PRIME_POW: Record<number, [number, number]> = {
    2: [2, 1],
    4: [2, 2],
    8: [2, 3],
    16: [2, 4],
    32: [2, 5],
    3: [3, 1],
    9: [3, 2],
    27: [3, 3],
    81: [3, 4],
    5: [5, 1],
    25: [5, 2],
    125: [5, 3],
  };
  function chainQ(rng: Rng) {
    const pr = rng.pick([2, 3, 5]);
    const pows = Object.keys(PRIME_POW)
      .map(Number)
      .filter((b) => PRIME_POW[b]![0] === pr);
    let first = 0,
      last = 0;
    do [first, last] = rng.sample(pows, 2) as [number, number];
    while (first === last);
    const mids = rng.sample(
      [6, 7, 10, 11, 12, 13, 14, 15].filter((v) => v % pr !== 0),
      2,
    ) as [number, number];
    const bs = [first, mids[0], mids[1], last];
    const ea = PRIME_POW[first]![1],
      ed = PRIME_POW[last]![1];
    const ch = fracs(rng, [ed, ea], [fr(ea, ed), [ed, 1], [ed + ea, ea], fr(ed * ea, 1)], 0);
    return ask(
      `Suppose ${M.sup(bs[0]!, X)} = ${bs[1]}, ${M.sup(bs[1]!, Y)} = ${bs[2]}, and ${M.sup(bs[2]!, V('z'))} = ${bs[3]}. What is ${X}${Y}${V('z')}?`,
      ch,
      [
        `Substitute each equation into the next: ${bs[3]} = ${M.sup(bs[2]!, V('z'))} = (${M.sup(bs[1]!, Y)})<sup>${V('z')}</sup> = ((${M.sup(bs[0]!, X)})<sup>${Y}</sup>)<sup>${V('z')}</sup>.`,
        `So ${M.sup(bs[0]!, `${X}${Y}${V('z')}`)} = ${bs[3]}. The middle numbers drop out.`,
        `${bs[0]} = ${M.sup(pr, ea)} and ${bs[3]} = ${M.sup(pr, ed)}, so ${ea === 1 ? '' : ea}${X}${Y}${V('z')} = ${ed} and ${X}${Y}${V('z')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'chain' as const, bs },
    );
  }
  A.skill<Cq<ExpP, number | Rad | Frac>>({
    id: 'amc10.exponents',
    title: 'Exponents and radicals',
    learn:
      p(
        `<b>To solve an exponential equation, write both sides as powers of the same base, then set the exponents equal.</b> Since 8 = 2³ and 4 = 2², the equation ${M.sup(8, X)} = ${M.sup(4, `${X} + 1`)} becomes 3${X} = 2(${X} + 1), so ${X} = 2.`,
      ) +
      p(
        `Pairs of 2s and 5s make 10s, which only add zeros: ${M.sup(2, 12)} · ${M.sup(5, 10)} = 4 × ${M.sup(10, 10)}, an 11-digit number. To add square roots, <b>take out the largest perfect square</b> first, so the roots become like terms.`,
      ) +
      example(
        'Example',
        `${M.sqrt(72)} + ${M.sqrt(32)} − ${M.sqrt(18)} = ${rad([6, 2])} + ${rad([4, 2])} − ${rad([3, 2])} = <b>${rad([7, 2])}</b>. Adding under the root instead, ${M.sqrt(86)}, is a common mistake.`,
      ),
    make(rng) {
      return rng.pick([basesQ, (r: Rng) => digitsQ2(r, 1), radicalsQ])(rng);
    },
    challenge(rng) {
      return rng.bool() ? chainQ(rng) : digitsQ2(rng, rng.pick([3, 7, 9, 11, 13]));
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'bases') {
        if (typeof got !== 'number') return 'expected a number';
        // the two sides as exact BigInt powers, moving negative exponents across
        const u = got + P.a,
          w = got - P.b,
          B1 = BigInt(P.b1),
          B2 = BigInt(P.b2);
        const lhs = B1 ** BigInt(Math.max(u, 0)) * B2 ** BigInt(Math.max(-w, 0)),
          rhs = B2 ** BigInt(Math.max(w, 0)) * B1 ** BigInt(Math.max(-u, 0));
        return lhs === rhs || 'the two sides differ';
      }
      if (P.kind === 'digits') {
        const n = P.fs.reduce((s, [b, e]) => s * BigInt(b) ** BigInt(e), 1n);
        return same(q, N(n.toString().length));
      }
      if (P.kind === 'radicals') {
        const want = Math.sqrt(P.ns[0]) + Math.sqrt(P.ns[1]) - Math.sqrt(P.ns[2]);
        return (Array.isArray(got) && Math.abs(radVal(got as Rad) - want) < 1e-9) || `expected about ${want}`;
      }
      // x, y and z one at a time, from logarithms
      const [b0, b1, b2, b3] = P.bs as [number, number, number, number];
      const want = (Math.log(b1) / Math.log(b0)) * (Math.log(b2) / Math.log(b1)) * (Math.log(b3) / Math.log(b2));
      return (Array.isArray(got) && Math.abs(fv(got as Frac) - want) < 1e-9) || `expected about ${want}`;
    },
  });

  type RateP =
    | { kind: 'work'; a: number; b: number; t: number }
    | { kind: 'trip'; u: number; v: number; T: number }
    | { kind: 'chase'; a: number; b: number; t: number }
    | { kind: 'trio'; x: number; y: number; z: number }
    | { kind: 'river'; D: number; t1: number; t2: number };
  function workQ(rng: Rng) {
    let a = 0,
      b = 0,
      t = 0,
      ans = 0;
    do {
      a = rng.int(3, 12);
      b = rng.int(3, 12);
      t = rng.int(1, 3);
      ans = 60 * (b - (t * b) / a - t);
    } while (a === b || !Number.isInteger(ans) || ans < 10);
    const [n1, n2] = rng.sample(NAMES, 2) as [string, string];
    const ch = ints(rng, ans, [60 * b - (60 * t * b) / a, 60 * (b - t), 60 * (a - t - (t * a) / b)]);
    const done = fr(t * (a + b), a * b),
      left = fr(a * b - t * (a + b), a * b);
    return ask(
      `Working alone, ${n1} can paint a fence in ${a} hours, and ${n2} can paint the same fence in ${b} hours. They paint together for ${M.plural(t, 'hour')}, and then ${n1} leaves. How many more minutes does ${n2} need to finish the fence?`,
      ch,
      [
        `Each hour, ${n1} paints ${F(1, a)} of the fence and ${n2} paints ${F(1, b)}.`,
        `In ${M.plural(t, 'hour')} together they paint ${t} × (${F(1, a)} + ${F(1, b)}) = ${fx(done)}, leaving ${fx(left)}.`,
        `${n2} needs ${fx(left)} × ${b} hours = <b>${ch.answer}</b> minutes.`,
      ],
      { kind: 'work' as const, a, b, t },
    );
  }
  function tripQ(rng: Rng) {
    let u = 0,
      v = 0,
      d = 0,
      T = 0;
    do {
      v = rng.int(2, 6);
      u = rng.pick([8, 9, 10, 12, 15, 18, 20]);
      d = rng.int(2, 10);
      T = (60 * d * (u + v)) / (u * v);
    } while (!Number.isInteger(T));
    const who = rng.pick(NAMES);
    const ch = ints(rng, d, [2 * d, ((u + v) * T) / 240, ((u + v) * T) / 120, d + 1]);
    return ask(
      `${who} rides a bike to the library at ${u} miles per hour and walks home along the same route at ${v} miles per hour. The round trip takes ${T} minutes, not counting time spent at the library. How many miles is it from home to the library?`,
      ch,
      [
        `Time is distance divided by speed. With ${V('d')} miles each way, the trip takes ${F(V('d'), u)} + ${F(V('d'), v)} hours.`,
        `${F(V('d'), u)} + ${F(V('d'), v)} = ${F(T, 60)}, so ${V('d')} · ${fx(fr(u + v, u * v))} = ${fx(fr(T, 60))}.`,
        `${V('d')} = <b>${ch.answer}</b>. (Averaging the two speeds doesn't work: more time is spent at the slower speed.)`,
      ],
      { kind: 'trip' as const, u, v, T },
    );
  }
  function chaseQ(rng: Rng) {
    let a = 0,
      b = 0,
      t = 0,
      m = 0;
    do {
      a = rng.int(3, 5);
      b = rng.int(8, 16);
      t = rng.int(2, 8) * 5;
      m = (a * t) / (b - a);
    } while (!Number.isInteger(m));
    const [n1, n2] = rng.sample(NAMES, 2) as [string, string];
    const ch = ints(rng, m, [m + t, t, (a * t) / (a + b), (b * t) / a]);
    return ask(
      `${n1} leaves home walking at ${a} miles per hour. ${t} minutes later, ${n2} leaves the same place on a bike and follows the same path at ${b} miles per hour. How many minutes after ${n2} leaves does ${n2} catch up with ${n1}?`,
      ch,
      [
        `When ${n2} starts, ${n1} is ${a} × ${F(t, 60)} = ${fx(fr(a * t, 60))} miles ahead.`,
        `${n2} gains ${b} − ${a} = ${b - a} miles per hour.`,
        `Time to close the gap: ${fx(fr(a * t, 60))} ÷ ${b - a} = ${fx(fr(m, 60))} hours, which is <b>${ch.answer}</b> minutes.`,
      ],
      { kind: 'chase' as const, a, b, t },
    );
  }
  /** pair times (in hours) that come from three different whole-number rates, worked out once */
  let TRIO: [number, number, number][] | null = null;
  function trios(): [number, number, number][] {
    if (TRIO) return TRIO;
    const seen = new Set<string>(),
      out: [number, number, number][] = [];
    for (const L of [12, 24, 30, 36, 60, 72])
      for (let ra = 1; ra <= 20; ra++)
        for (let rb = ra + 1; rb <= 20; rb++)
          for (let rc = rb + 1; rc <= 20; rc++) {
            const t: [number, number, number] = [L / (ra + rb), L / (rb + rc), L / (ra + rc)];
            if (!t.every((v) => Number.isInteger(v)) || (ra + rb + rc) % L === 0) continue;
            const k = t.join(',');
            if (!seen.has(k)) {
              seen.add(k);
              out.push(t);
            }
          }
    TRIO = out;
    return out;
  }
  function trioQ(rng: Rng) {
    const [x, y, z] = rng.pick(trios());
    const [n1, n2, n3] = rng.sample(NAMES, 3) as [string, string, string];
    const s = x * y + y * z + z * x;
    const ch = fracs(
      rng,
      [2 * x * y * z, s],
      [fr(x * y * z, s), fr(3 * x * y * z, s), fr(x + y + z, 6), fr(x + y + z, 3)],
      0,
    );
    return ask(
      `${n1} and ${n2} together can rake a yard in ${M.plural(x, 'hour')}. ${n2} and ${n3} together need ${M.plural(y, 'hour')}, and ${n1} and ${n3} together need ${M.plural(z, 'hour')}. How many hours would all three need, working together?`,
      ch,
      [
        `Add the three pair rates: ${F(1, x)} + ${F(1, y)} + ${F(1, z)} = ${fx(fr(s, x * y * z))} of the yard per hour.`,
        `That sum counts each person twice, so all three together rake ${fx(fr(s, 2 * x * y * z))} of the yard per hour.`,
        `Time = 1 ÷ ${fx(fr(s, 2 * x * y * z))} = <b>${ch.answer}</b> hours.`,
      ],
      { kind: 'trio' as const, x, y, z },
    );
  }
  function riverQ(rng: Rng) {
    let t1 = 0,
      t2 = 0;
    do {
      t1 = rng.int(2, 8);
      t2 = rng.int(1, t1 - 1);
    } while ((120 * t1 * t2) % (t1 + t2) !== 0);
    const D = rng.int(2, 9) * t1 * t2,
      ans = (120 * t1 * t2) / (t1 + t2);
    const ch = ints(rng, ans, [30 * (t1 + t2), 60 * t2, 60 * (t1 - t2), ans + 30]);
    return ask(
      `A boat travels ${D} miles up a river in ${M.plural(t1, 'hour')} and returns the same ${D} miles downstream in ${M.plural(t2, 'hour')}. The current and the boat's own speed stay the same. How many minutes would the boat need to travel ${D} miles on still water?`,
      ch,
      [
        `Upstream speed: ${D} ÷ ${t1} = ${N(D / t1)} mph. Downstream speed: ${D} ÷ ${t2} = ${N(D / t2)} mph.`,
        `The current adds to one and subtracts from the other, so the boat's own speed is their average: ${fx(fr(D * (t1 + t2), 2 * t1 * t2))} mph.`,
        `Time = ${D} ÷ ${fx(fr(D * (t1 + t2), 2 * t1 * t2))} hours = <b>${ch.answer}</b> minutes.`,
      ],
      { kind: 'river' as const, D, t1, t2 },
    );
  }
  A.skill<Cq<RateP, number | Frac>>({
    id: 'amc10.rates-work',
    title: 'Rates, work and motion',
    learn:
      p(
        `<b>Rates add, times don't.</b> If a job takes ${V('a')} hours, the worker does ${F(1, V('a'))} of it each hour; two workers together do ${F(1, V('a'))} + ${F(1, V('b'))} per hour. For motion, distance = rate × time, and two people moving toward each other (or one chasing the other) close the gap at the sum (or difference) of their speeds.`,
      ) +
      p(
        `Average speed is total distance over total time, not the average of the speeds. Keep units straight: change minutes to hours (or the other way) before you divide.`,
      ) +
      example(
        'Example',
        `Pipe A fills a tank in 3 hours and pipe B in 6 hours. Together they fill ${F(1, 3)} + ${F(1, 6)} = ${F(1, 2)} of the tank each hour, so the tank is full in <b>2 hours</b>, not the 4.5 hours an average would suggest.`,
      ),
    make(rng) {
      return rng.pick([workQ, tripQ, chaseQ])(rng);
    },
    challenge(rng) {
      return rng.bool() ? trioQ(rng) : riverQ(rng);
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'work') {
        // minute by minute, with the fence split into 60ab equal parts: one partner does b parts a minute, the other a
        const job = 60 * P.a * P.b;
        let done = 60 * P.t * (P.a + P.b),
          mins = 0;
        while (done < job) {
          done += P.a;
          mins++;
        }
        return (done === job && got === mins) || `expected ${mins} minutes`;
      }
      if (P.kind === 'trip')
        return (typeof got === 'number' && 60 * got * (P.u + P.v) === P.T * P.u * P.v) || 'times do not add up';
      if (P.kind === 'chase') {
        // positions in sixtieths of a mile, minute by minute
        let k = P.t;
        while (P.b * (k - P.t) < P.a * k) k++;
        return (P.b * (k - P.t) === P.a * k && got === k - P.t) || `expected ${k - P.t}`;
      }
      if (P.kind === 'river') {
        // each speed in miles per hour, then the boat's own speed as the midpoint
        const up = fr(P.D, P.t1),
          down = fr(P.D, P.t2),
          own = fr(up[0] * down[1] + down[0] * up[1], 2 * up[1] * down[1]);
        return (typeof got === 'number' && got * own[0] === 60 * P.D * own[1]) || 'wrong still-water time';
      }
      // each person's own rate from the three pair rates, then 1 ÷ their sum
      const rx = fr(1, P.x),
        ry = fr(1, P.y),
        rz = fr(1, P.z);
      const half = (a: Frac, b: Frac, c: Frac): Big =>
        bmul(badd(badd([BigInt(a[0]), BigInt(a[1])], [BigInt(b[0]), BigInt(b[1])]), [-BigInt(c[0]), BigInt(c[1])]), [
          1n,
          2n,
        ]);
      const ra = half(rx, rz, ry),
        rb = half(rx, ry, rz),
        rc = half(ry, rz, rx);
      if ([ra, rb, rc].some((r) => r[0] <= 0n)) return 'a rate is not positive';
      const total = badd(badd(ra, rb), rc);
      return (Array.isArray(got) && bsame([total[1], total[0]], got as Frac)) || 'wrong combined time';
    },
  });

  /* ---------- Unit 2: counting and probability ---------- */
  type ArrP =
    | { kind: 'committee'; boys: number; girls: number; k: number; j: number }
    | { kind: 'letters'; word: string }
    | { kind: 'row'; n: number; together: boolean }
    | { kind: 'stars'; total: number; kids: number; least: number }
    | { kind: 'round'; n: number };
  function committeeQ(rng: Rng) {
    const boys = rng.int(4, 7),
      girls = rng.int(4, 7),
      j0 = rng.chance(0.5),
      k = j0 ? rng.int(3, Math.min(5, boys - 1, girls - 1)) : rng.int(3, 5),
      j = j0 ? 0 : rng.int(1, k - 1);
    const all = choose(boys + girls, k);
    if (j === 0) {
      const ans = all - choose(boys, k) - choose(girls, k);
      const ch = ints(rng, ans, [boys * girls * choose(boys + girls - 2, k - 2), all - choose(boys, k), all, ans - 1]);
      return ask(
        `A club has ${boys} boys and ${girls} girls. In how many ways can a committee of ${k} members be chosen if it must include at least one boy and at least one girl?`,
        ch,
        [
          `Count every committee, then take away the ones that break the rule: C(${boys + girls}, ${k}) = ${N(all)}.`,
          `All boys: C(${boys}, ${k}) = ${choose(boys, k)}. All girls: C(${girls}, ${k}) = ${choose(girls, k)}.`,
          `${N(all)} − ${choose(boys, k)} − ${choose(girls, k)} = <b>${ch.answer}</b>. (Picking one boy and one girl first, then any others, counts some committees more than once.)`,
        ],
        { kind: 'committee' as const, boys, girls, k, j },
      );
    }
    const ans = choose(girls, j) * choose(boys, k - j);
    const ch = ints(rng, ans, [
      choose(girls, j) + choose(boys, k - j),
      choose(girls, j) * choose(boys + girls - j, k - j),
      all,
      ans * 2,
    ]);
    return ask(
      `A club has ${boys} boys and ${girls} girls. In how many ways can a committee of ${k} members be chosen if it must include exactly ${M.plural(j, 'girl')}?`,
      ch,
      [
        `Choose the girls and the boys separately, then multiply.`,
        `Girls: C(${girls}, ${j}) = ${choose(girls, j)}. Boys: C(${boys}, ${k - j}) = ${choose(boys, k - j)}.`,
        `${choose(girls, j)} × ${choose(boys, k - j)} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'committee' as const, boys, girls, k, j },
    );
  }
  function lettersQ(rng: Rng) {
    let counts: number[] = [];
    do counts = Array.from({ length: rng.int(3, 4) }, () => rng.int(1, 3));
    while (counts.reduce((s, c) => s + c, 0) < 6 || counts.reduce((s, c) => s + c, 0) > 8 || Math.max(...counts) < 2);
    const letters = rng.sample(['A', 'E', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T'], counts.length);
    const word = rng.shuffle(letters.flatMap((l, i) => Array(counts[i]!).fill(l) as string[])).join('');
    const n = word.length,
      den = counts.reduce((s, c) => s * fact(c), 1),
      ans = fact(n) / den,
      big = Math.max(...counts);
    const ch = ints(rng, ans, [fact(n) / fact(big), fact(n) / counts.reduce((s, c) => s * c, 1), ans * 2, ans / 2]);
    const reps = letters.map((l, i) => [l, counts[i]!] as const).filter(([, c]) => c > 1);
    return ask(
      `How many different strings of letters can be made by rearranging all ${n} letters of ${word}?`,
      ch,
      [
        `If all ${n} letters were different, there would be ${n}! = ${N(fact(n))} orders.`,
        `Swapping equal letters gives the same string, so divide by ${reps.map(([l, c]) => `${c}! for the ${l}s`).join(', ')}.`,
        `${N(fact(n))} ÷ ${den} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'letters' as const, word },
    );
  }
  function rowQ(rng: Rng) {
    const n = rng.int(5, 7),
      together = rng.bool(),
      [a, b] = rng.sample(NAMES, 2) as [string, string];
    const ans = together ? 2 * fact(n - 1) : fact(n) - 2 * fact(n - 1);
    const wrong = together
      ? [fact(n - 1), 2 * fact(n - 2), fact(n) - 2 * fact(n - 1)]
      : [fact(n) - fact(n - 1), 2 * fact(n - 1), fact(n) - 2 * fact(n - 2)];
    const ch = ints(rng, ans, wrong);
    return ask(
      `${Word(n)} friends, including ${a} and ${b}, line up in a row for a photo. In how many orders can they stand if ${a} and ${b} ${together ? 'must stand next to each other' : 'refuse to stand next to each other'}?`,
      ch,
      [
        `Glue ${a} and ${b} into one block: then ${n - 1} things are lined up in ${n - 1}! = ${N(fact(n - 1))} ways, and the block itself can be in 2 orders.`,
        together
          ? `That gives 2 × ${N(fact(n - 1))} orders with them together.`
          : `So ${N(2 * fact(n - 1))} orders have them together. Subtract from all ${n}! = ${N(fact(n))} orders.`,
        `The answer is <b>${ch.answer}</b>.`,
      ],
      { kind: 'row' as const, n, together },
    );
  }
  const Word = (n: number) =>
    ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || N(n);
  A.skill<Cq<ArrP>>({
    id: 'amc10.arrangements',
    title: 'Permutations and combinations',
    learn:
      p(
        `<b>Order matters: multiply the choices for each place. Order doesn't matter: divide by the number of ways to order what you picked.</b> That is why there are 5 × 4 × 3 = 60 ways to give out gold, silver and bronze among 5 runners, but only 60 ÷ 3! = 10 ways to choose a team of 3.`,
      ) +
      p(
        `Handle a restriction first. People who must be together can be glued into one block (then multiply by the block's own orders). Repeated letters overcount, so divide by the factorial of each repeat. Identical objects shared out among people use "stars and bars": ${V('n')} objects among ${V('k')} people in C(${V('n')} + ${V('k')} − 1, ${V('k')} − 1) ways.`,
      ) +
      example(
        'Example',
        `The letters of LEVEL: 5! = 120 orders if all were different, but the two Ls and the two Es can swap without changing the string, so there are 120 ÷ (2! × 2!) = <b>30</b> different strings.`,
      ),
    make(rng) {
      return rng.pick([committeeQ, lettersQ, rowQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        const kids = rng.int(3, 5),
          least = rng.int(1, 3),
          total = kids * least + rng.int(4, 10);
        const free = total - kids * least,
          ans = choose(free + kids - 1, kids - 1);
        const ch = ints(rng, ans, [
          choose(total + kids - 1, kids - 1),
          choose(free + kids - 1, kids),
          choose(free + kids - 2, kids - 1),
          choose(total - 1, kids - 1),
        ]);
        return ask(
          `In how many ways can ${total} identical marbles be shared among ${kids} children so that each child gets at least ${M.plural(least, 'marble')}?`,
          ch,
          [
            `First give each child ${least}: that uses ${kids * least}, leaving ${free} marbles to share freely.`,
            `Stars and bars: ${free} identical marbles among ${kids} children is C(${free} + ${kids - 1}, ${kids - 1}).`,
            `C(${free + kids - 1}, ${kids - 1}) = <b>${ch.answer}</b>.`,
          ],
          { kind: 'stars' as const, total, kids, least },
        );
      }
      const n = rng.int(6, 8),
        [a, b] = rng.sample(NAMES, 2) as [string, string],
        ans = 2 * fact(n - 2);
      const ch = ints(rng, ans, [2 * fact(n - 1), fact(n - 1), fact(n - 2), fact(n - 1) - 2 * fact(n - 2)]);
      return ask(
        `${Word(n)} people, including ${a} and ${b}, sit around a round table. Seatings that are rotations of each other count as the same. In how many seatings are ${a} and ${b} next to each other?`,
        ch,
        [
          `Seat ${a} first; because rotations are the same, where ${a} sits doesn't matter.`,
          `${b} must take one of the 2 seats beside ${a}. The other ${n - 2} people fill the remaining seats in ${n - 2}! = ${N(fact(n - 2))} ways.`,
          `2 × ${N(fact(n - 2))} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'round' as const, n },
      );
    },
    verify(q) {
      const P = q.params;
      let count = 0;
      if (P.kind === 'committee') {
        // every subset of the club, boys first
        const T = P.boys + P.girls;
        for (let m = 0; m < 1 << T; m++) {
          if (popcount(m) !== P.k) continue;
          const g = popcount(m >> P.boys);
          if (P.j === 0 ? g > 0 && g < P.k : g === P.j) count++;
        }
      } else if (P.kind === 'letters') {
        // place letters one at a time from what is left
        const left: Record<string, number> = {};
        for (const c of P.word) left[c] = (left[c] || 0) + 1;
        const go = (k: number): number => {
          if (k === 0) return 1;
          let s = 0;
          for (const c of Object.keys(left))
            if (left[c]! > 0) {
              left[c]!--;
              s += go(k - 1);
              left[c]!++;
            }
          return s;
        };
        count = go(P.word.length);
      } else if (P.kind === 'row') {
        for (const o of perms(P.n)) {
          const next = Math.abs(o.indexOf(0) - o.indexOf(1)) === 1;
          if (next === P.together) count++;
        }
      } else if (P.kind === 'stars') {
        const go = (kids: number, left: number): number => {
          if (kids === 1) return left >= P.least ? 1 : 0;
          let s = 0;
          for (let g = P.least; g <= left; g++) s += go(kids - 1, left - g);
          return s;
        };
        count = go(P.kids, P.total);
      } else {
        // fix person 0 in seat 0 (rotations are the same) and try every order of the rest
        for (const o of perms(P.n - 1)) {
          const seat = [0].concat(o.map((v) => v + 1)),
            at = seat.indexOf(1);
          if (at === 1 || at === P.n - 1) count++;
        }
      }
      return same(q, N(count));
    },
  });

  type CompP =
    | { kind: 'neither'; n: number; a: number; b: number }
    | { kind: 'digits'; len: number; rule: 'seven' | 'repeat' | 'even' }
    | { kind: 'venn'; total: number; sets: [number, number, number]; pairs: [number, number, number]; all: number }
    | { kind: 'exactly-one' | 'none-of-three'; n: number; d: [number, number, number] };
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  function neitherQ(rng: Rng) {
    let a = 0,
      b = 0;
    do [a, b] = rng.sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15], 2) as [number, number];
    while (a % b === 0 || b % a === 0);
    const n = rng.int(10, 99) * 10 + rng.int(0, 9),
      fa = Math.floor(n / a),
      fb = Math.floor(n / b),
      fl = Math.floor(n / lcm(a, b)),
      ans = n - fa - fb + fl;
    const ch = ints(rng, ans, [n - fa - fb, n - fa - fb + Math.floor(n / (a * b)), fa + fb - fl, ans + 1]);
    return ask(
      `How many integers from 1 to ${N(n)}, inclusive, are divisible by neither ${a} nor ${b}?`,
      ch,
      [
        `Count the ones divisible by ${a} or ${b}, then subtract from ${N(n)}.`,
        `Multiples of ${a}: ${fa}. Multiples of ${b}: ${fb}. Multiples of both, that is of ${lcm(a, b)}: ${fl}. So ${fa} + ${fb} − ${fl} = ${fa + fb - fl} are divisible by at least one.`,
        `${N(n)} − ${fa + fb - fl} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'neither' as const, n, a, b },
    );
  }
  function digitRuleQ(rng: Rng) {
    const len = rng.int(3, 4),
      rule = rng.pick(['seven', 'repeat', 'even'] as const);
    const total = 9 * 10 ** (len - 1);
    const none = {
      seven: 8 * 9 ** (len - 1),
      repeat: [9, 9, 8, 7].slice(0, len).reduce((s, v) => s * v, 1),
      even: 5 ** len,
    }[rule];
    const ans = total - none;
    const wrong = {
      seven: [total - 9 ** len, 10 ** len - 9 ** len, len * 9 * 10 ** (len - 2)],
      repeat: [
        total - [10, 9, 8, 7].slice(0, len).reduce((s, v) => s * v, 1),
        total - [9, 8, 7, 6].slice(0, len).reduce((s, v) => s * v, 1),
        10 ** len - 10 * 9 * 8 * (len === 4 ? 7 : 1),
      ],
      even: [total - 4 * 5 ** (len - 1), 10 ** len - 5 ** len, total / 2],
    }[rule];
    const say = {
      seven: 'have at least one digit equal to 7',
      repeat: 'have at least two digits that are the same',
      even: 'have at least one even digit',
    }[rule];
    const why = {
      seven: `With no 7: the first digit has 8 choices (not 0 or 7) and each other digit 9, so 8 × ${M.sup(9, len - 1)} = ${N(none)}.`,
      repeat: `With all digits different: ${[9, 9, 8, 7].slice(0, len).join(' × ')} = ${N(none)} (the first digit can't be 0).`,
      even: `With every digit odd: 5 choices for each place, so ${M.sup(5, len)} = ${N(none)}.`,
    }[rule];
    const ch = ints(rng, ans, wrong);
    return ask(
      `How many ${len}-digit positive integers ${say}?`,
      ch,
      [
        `Count the opposite and subtract. There are ${N(total)} ${len}-digit numbers in all.`,
        why,
        `${N(total)} − ${N(none)} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'digits' as const, len, rule },
    );
  }
  function vennQ(rng: Rng) {
    const only = [rng.int(4, 20), rng.int(4, 20), rng.int(4, 20)],
      two = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)],
      all = rng.int(1, 6),
      none = rng.int(2, 15);
    // two = [AB only, BC only, AC only]
    const sets: [number, number, number] = [
      only[0]! + two[0]! + two[2]! + all,
      only[1]! + two[0]! + two[1]! + all,
      only[2]! + two[1]! + two[2]! + all,
    ];
    const pairs: [number, number, number] = [two[0]! + all, two[1]! + all, two[2]! + all];
    const total = only.reduce((s, v) => s + v, 0) + two.reduce((s, v) => s + v, 0) + all + none;
    const [c1, c2, c3] = rng.sample(['chess', 'band', 'robotics', 'drama', 'soccer', 'debate'], 3);
    const sum1 = sets[0] + sets[1] + sets[2],
      sum2 = pairs[0] + pairs[1] + pairs[2];
    const ch = ints(rng, none, [none + all, none - 2 * all, total - sum1 + sum2 - all, none + 1], 0);
    return ask(
      `Of the ${total} students in a grade, ${sets[0]} are in ${c1}, ${sets[1]} are in ${c2}, and ${sets[2]} are in ${c3}. Also, ${pairs[0]} are in both ${c1} and ${c2}, ${pairs[1]} are in both ${c2} and ${c3}, ${pairs[2]} are in both ${c1} and ${c3}, and ${all} are in all three. How many students are in none of the three?`,
      ch,
      [
        `Inclusion–exclusion: in at least one = (sum of singles) − (sum of pairs) + (all three).`,
        `${sum1} − ${sum2} + ${all} = ${sum1 - sum2 + all}.`,
        `${total} − ${sum1 - sum2 + all} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'venn' as const, total, sets, pairs, all },
    );
  }
  function threeQ(rng: Rng) {
    const exactly = rng.bool();
    const d = (
      exactly
        ? rng.pick([
            [2, 3, 5],
            [3, 4, 5],
            [2, 5, 7],
            [3, 5, 7],
            [4, 5, 9],
          ])
        : rng.pick([
            [4, 6, 10],
            [6, 10, 15],
            [4, 6, 9],
            [6, 8, 10],
            [6, 9, 15],
          ])
    ) as [number, number, number];
    const n = rng.int(20, 99) * 10;
    const fl = (k: number) => Math.floor(n / k);
    const S1 = fl(d[0]) + fl(d[1]) + fl(d[2]),
      S2 = fl(lcm(d[0], d[1])) + fl(lcm(d[1], d[2])) + fl(lcm(d[0], d[2])),
      S3 = fl(lcm(lcm(d[0], d[1]), d[2]));
    const S2p = fl(d[0] * d[1]) + fl(d[1] * d[2]) + fl(d[0] * d[2]),
      S3p = fl(d[0] * d[1] * d[2]);
    const ans = exactly ? S1 - 2 * S2 + 3 * S3 : n - S1 + S2 - S3;
    const wrong = exactly
      ? [S1 - S2 + S3, S1 - 2 * S2 + S3, S1 - S2]
      : [n - S1 + S2p - S3p, n - S1 + S2, n - S1 + S2 + S3];
    const ch = ints(rng, ans, wrong);
    return ask(
      `How many integers from 1 to ${N(n)}, inclusive, are divisible by ${exactly ? 'exactly one' : 'none'} of ${d[0]}, ${d[1]}, and ${d[2]}?`,
      ch,
      [
        `Singles: ${fl(d[0])} + ${fl(d[1])} + ${fl(d[2])} = ${S1}. Pairs use least common multiples (${lcm(d[0], d[1])}, ${lcm(d[1], d[2])}, ${lcm(d[0], d[2])}): ${S2}. All three (multiples of ${lcm(lcm(d[0], d[1]), d[2])}): ${S3}.`,
        exactly
          ? `A number in exactly two of the sets is counted 2 times in the singles and once in the pairs. One in all three is counted 3 times in the singles, 3 times in the pairs, and once in the triple. So exactly one = singles − 2 × pairs + 3 × triple: ${S1} − ${2 * S2} + ${3 * S3}.`
          : `In at least one: ${S1} − ${S2} + ${S3} = ${S1 - S2 + S3}. Subtract from ${N(n)}.`,
        `The count is <b>${ch.answer}</b>.`,
      ],
      { kind: exactly ? ('exactly-one' as const) : ('none-of-three' as const), n, d },
    );
  }
  A.skill<Cq<CompP>>({
    id: 'amc10.complements-overlaps',
    title: 'Complementary counting and inclusion–exclusion',
    learn:
      p(
        `<b>When "at least one" is hard to count, count "none" and subtract from the total.</b> Four-digit numbers with at least one 7 are easier as 9,000 minus the ones with no 7 at all.`,
      ) +
      p(
        `<b>Inclusion–exclusion</b> counts overlapping groups: |${V('A')} or ${V('B')}| = |${V('A')}| + |${V('B')}| − |${V('A')} and ${V('B')}|. With three groups, add the singles, subtract the pairs, and add back the triple. For divisibility, "divisible by both 4 and 6" means divisible by their least common multiple, 12, not by 24.`,
      ) +
      example(
        'Example',
        `From 1 to 100, there are 50 multiples of 2 and 33 multiples of 3, and 16 multiples of 6 were counted twice. So 50 + 33 − 16 = 67 are divisible by 2 or 3, and <b>33</b> are divisible by neither.`,
      ),
    make(rng) {
      return rng.pick([neitherQ, digitRuleQ, vennQ])(rng);
    },
    challenge(rng) {
      return threeQ(rng);
    },
    verify(q) {
      const P = q.params;
      let count = 0;
      if (P.kind === 'neither') {
        for (let v = 1; v <= P.n; v++) if (v % P.a && v % P.b) count++;
      } else if (P.kind === 'digits') {
        for (let v = 10 ** (P.len - 1); v < 10 ** P.len; v++) {
          const ds = String(v).split('').map(Number);
          if (
            P.rule === 'seven'
              ? ds.includes(7)
              : P.rule === 'repeat'
                ? new Set(ds).size < ds.length
                : ds.some((x) => x % 2 === 0)
          )
            count++;
        }
      } else if (P.kind === 'venn') {
        // rebuild every region of the diagram from the inside out
        const [AB, BC, AC] = P.pairs,
          abc = P.all,
          ab = AB - abc,
          bc = BC - abc,
          ac = AC - abc;
        const a = P.sets[0] - ab - ac - abc,
          b = P.sets[1] - ab - bc - abc,
          c = P.sets[2] - bc - ac - abc;
        if ([a, b, c, ab, bc, ac].some((r) => r < 0)) return 'a region is negative';
        count = P.total - (a + b + c + ab + bc + ac + abc);
      } else {
        for (let v = 1; v <= P.n; v++) {
          const hits = P.d.filter((k) => v % k === 0).length;
          if (P.kind === 'exactly-one' ? hits === 1 : hits === 0) count++;
        }
      }
      return same(q, N(count));
    },
  });

  type ProbP =
    | { kind: 'marbles'; c: [number, number, number]; ask: 'same' | 'different' | 'red' }
    | { kind: 'dice'; k: number }
    | { kind: 'sum3'; s: number }
    | { kind: 'pairs'; n: number; k: number }
    | { kind: 'no-hh'; n: number }
    | { kind: 'turns'; w: number; players: number };
  function marblesQ(rng: Rng) {
    const c: [number, number, number] = [rng.int(2, 6), rng.int(2, 6), rng.int(2, 6)],
      [r, b, g] = c,
      T = r + b + g,
      ask2 = rng.pick(['same', 'different', 'red'] as const);
    const base = `A bag holds ${r} red, ${b} blue, and ${g} green marbles.`;
    if (ask2 === 'same') {
      const num = choose(r, 2) + choose(b, 2) + choose(g, 2);
      const ch = fracs(
        rng,
        [num, choose(T, 2)],
        [fr(r * r + b * b + g * g, T * T), fr(num, T * T), fr(choose(r, 2) + choose(b, 2), choose(T, 2)), [1, 3]],
        0,
        1,
      );
      return ask(
        `${base} Two marbles are drawn at random without replacement. What is the probability that they are the same color?`,
        ch,
        [
          `There are C(${T}, 2) = ${choose(T, 2)} equally likely pairs.`,
          `Same color: C(${r}, 2) + C(${b}, 2) + C(${g}, 2) = ${choose(r, 2)} + ${choose(b, 2)} + ${choose(g, 2)} = ${num}.`,
          `${step(num, choose(T, 2)) || `${F(num, choose(T, 2), { raw: true })} = `}<b>${ch.answer}</b>.`,
        ],
        { kind: 'marbles' as const, c, ask: ask2 },
      );
    }
    if (ask2 === 'different') {
      const ch = fracs(
        rng,
        [r * b * g, choose(T, 3)],
        [fr(6 * r * b * g, T ** 3), fr(r * b * g, T * (T - 1) * (T - 2)), fr(r * b * g, T ** 3)],
        0,
        1,
      );
      return ask(
        `${base} Three marbles are drawn at random without replacement. What is the probability that there is one marble of each color?`,
        ch,
        [
          `There are C(${T}, 3) = ${choose(T, 3)} equally likely groups of three.`,
          `One of each color: ${r} × ${b} × ${g} = ${r * b * g} groups.`,
          `${step(r * b * g, choose(T, 3))}<b>${ch.answer}</b>.`,
        ],
        { kind: 'marbles' as const, c, ask: ask2 },
      );
    }
    const none = choose(T - r, 2);
    const ch = fracs(
      rng,
      [choose(T, 2) - none, choose(T, 2)],
      [fr(2 * r, T), fr(choose(r, 2), choose(T, 2)), fr(T * T - (T - r) ** 2, T * T), fr(r, T)],
      0,
      1,
    );
    return ask(
      `${base} Two marbles are drawn at random without replacement. What is the probability that at least one of them is red?`,
      ch,
      [
        `Find the chance of no red at all: both marbles come from the ${T - r} that aren't red, C(${T - r}, 2) = ${none} of the C(${T}, 2) = ${choose(T, 2)} pairs.`,
        `So the chance of at least one red is 1 − ${F(none, choose(T, 2), { raw: true })}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
      { kind: 'marbles' as const, c, ask: ask2 },
    );
  }
  const DICE_MULT: Record<number, [number, string]> = {
    2: [27, 'The product is odd only when both dice are odd: 3 × 3 = 9 of the 36 outcomes. So 36 − 9 = 27 are even.'],
    3: [20, 'The product misses 3 only when neither die shows 3 or 6: 4 × 4 = 16 outcomes. So 36 − 16 = 20 work.'],
    4: [
      15,
      'Either both dice are even (3 × 3 = 9 outcomes), or one die shows 4 and the other is odd (2 × 3 = 6 outcomes): 15 in all.',
    ],
    5: [11, 'The product misses 5 only when neither die shows 5: 5 × 5 = 25 outcomes. So 36 − 25 = 11 work.'],
    6: [
      15,
      'It needs a factor 2 and a factor 3. No even die: 9 outcomes; no 3 or 6: 16; neither: 4. So 36 − 9 − 16 + 4 = 15 work.',
    ],
  };
  function diceQ(rng: Rng) {
    if (rng.bool()) {
      const k = rng.int(2, 6),
        [hit, why] = DICE_MULT[k]!;
      const ch = fracs(rng, [hit, 36], [fr(1, k), fr(2, k), fr(2 * k - 1, k * k), fr(hit + 1, 36)], 0, 1);
      return ask(
        `Two fair six-sided dice are rolled. What is the probability that the product of the two numbers rolled is a multiple of ${k}?`,
        ch,
        [`There are 6 × 6 = 36 equally likely outcomes.`, why, `${F(hit, 36, { raw: true })} = <b>${ch.answer}</b>.`],
        { kind: 'dice' as const, k },
      );
    }
    const s = rng.int(5, 16);
    let count = 0,
      multisets = 0;
    for (let j = 0; 6 * j <= s - 3; j++) count += (j % 2 ? -1 : 1) * choose(3, j) * choose(s - 6 * j - 1, 2);
    for (let a = 1; a <= 6; a++)
      for (let b = a; b <= 6; b++) for (let c = b; c <= 6; c++) if (a + b + c === s) multisets++;
    const ch = fracs(
      rng,
      [count, 216],
      [fr(choose(s - 1, 2), 216), fr(multisets, 56), fr(1, 16), fr(multisets, 216)],
      0,
      1,
    );
    return ask(
      `Three fair six-sided dice are rolled. What is the probability that the sum of the three numbers is ${s}?`,
      ch,
      [
        `There are ${M.sup(6, 3)} = 216 equally likely ordered outcomes. Count ordered triples, not just sets of numbers.`,
        `Ordered triples of numbers from 1 to 6 adding to ${s}: ${count}. (List the sets of numbers, then count the orders of each.)`,
        `${step(count, 216)}<b>${ch.answer}</b>.`,
      ],
      { kind: 'sum3' as const, s },
    );
  }
  function pairsQ(rng: Rng) {
    const n = rng.int(8, 15),
      k = rng.int(3, 5);
    const cnt: number[] = Array.from({ length: k }, (_, r) => Math.floor((n - r) / k) + (r === 0 ? 0 : 1));
    let good = choose(cnt[0]!, 2);
    for (let r = 1; r < k - r; r++) good += cnt[r]! * cnt[k - r]!;
    if (k % 2 === 0) good += choose(cnt[k / 2]!, 2);
    const all = choose(n, 2);
    const ch = fracs(rng, [good, all], [fr(1, k), fr(good, n * n), fr(good, n * (n - 1)), fr(good + 1, all)], 0, 1);
    return ask(
      `Two different numbers are chosen at random from the integers 1 through ${n}. What is the probability that their sum is divisible by ${k}?`,
      ch,
      [
        `Sort the numbers by their remainder when divided by ${k}: ${cnt.map((c, r) => `remainder ${r}: ${c}`).join(', ')}.`,
        `The sum is divisible by ${k} when the remainders add to 0 or ${k}. That gives ${good} of the C(${n}, 2) = ${all} pairs.`,
        `${step(good, all) || `${F(good, all, { raw: true })} = `}<b>${ch.answer}</b>.`,
      ],
      { kind: 'pairs' as const, n, k },
    );
  }
  const fib = (n: number) => {
    let a = 1,
      b = 1;
    for (let i = 2; i < n; i++) [a, b] = [b, a + b];
    return n <= 2 ? 1 : b;
  };
  function noHHQ(rng: Rng) {
    const n = rng.int(6, 10),
      good = fib(n + 2),
      all = 2 ** n;
    const ch = fracs(
      rng,
      [good, all],
      [fr(n + 1, all), fr(fib(n + 1), all), fr(fib(n + 3), all), fr(1 + n + choose(n - 1, 2), all)],
      0,
      1,
    );
    return ask(
      `A fair coin is flipped ${n} times. What is the probability that heads never appears on two flips in a row?`,
      ch,
      [
        `Let ${M.sub(V('a'), V('n'))} count the strings of ${V('n')} flips with no two heads in a row. A good string ends in T (after any good string one shorter) or in TH (after any good string two shorter).`,
        `So ${M.sub(V('a'), V('n'))} = ${M.sub(V('a'), `${V('n')} − 1`)} + ${M.sub(V('a'), `${V('n')} − 2`)}, starting 2, 3, 5, 8, …; for ${n} flips that is ${good}.`,
        `${good} out of ${M.sup(2, n)} = ${N(all)}: ${step(good, all)}<b>${ch.answer}</b>.`,
      ],
      { kind: 'no-hh' as const, n },
    );
  }
  function turnsQ(rng: Rng) {
    const w = rng.int(1, 3),
      players = rng.int(2, 3),
      names = rng.sample(NAMES, players);
    const num = w * 6 ** (players - 1),
      den = 6 ** players - (6 - w) ** players;
    const ch = fracs(rng, [num, den], [fr(1, players), fr(w, 6), fr(num * (6 - w), 6 * den), fr(1, 2)], 0, 1);
    const target = { 1: 'a 6', 2: 'a 5 or a 6', 3: 'a number greater than 3' }[w as 1 | 2 | 3];
    return ask(
      `${M.list(names)} take turns rolling a fair six-sided die, in that order, starting with ${names[0]}. The first person to roll ${target} wins. What is the probability that ${names[0]} wins?`,
      ch,
      [
        `${names[0]} wins on the first roll with probability ${F(w, 6)}. If ${players === 2 ? 'both' : 'all three'} miss (probability ${M.sup(`(${F(6 - w, 6)})`, players)}), the game starts over.`,
        `So ${V('P')} = ${F(w, 6)} + ${M.sup(`(${F(6 - w, 6)})`, players)}${V('P')}, which gives ${V('P')} = ${F(w, 6)} ÷ (1 − ${M.sup(`(${F(6 - w, 6)})`, players)}).`,
        `${V('P')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'turns' as const, w, players },
    );
  }
  A.skill<Cq<ProbP, Frac>>({
    id: 'amc10.probability',
    title: 'Probability',
    learn:
      p(
        `<b>Probability = favorable outcomes ÷ total outcomes, when every outcome is equally likely.</b> Make sure they really are: with dice, (1, 2) and (2, 1) are different outcomes, so count ordered results out of 36 or 216.`,
      ) +
      p(
        `"At least one" is usually easier through the complement: 1 − P(none). Without replacement, the second draw depends on the first, so count groups with combinations. For a game that can repeat, write an equation: the chance of winning equals the chance of winning now plus the chance the game starts over times the same chance.`,
      ) +
      example(
        'Example',
        `A bag has 3 red and 5 blue marbles; two are drawn without replacement. No red happens in C(5, 2) = 10 of the C(8, 2) = 28 pairs, so at least one red has probability 1 − ${F(10, 28)} = <b>${F(9, 14)}</b>.`,
      ),
    make(rng) {
      return rng.pick([marblesQ, diceQ, pairsQ])(rng);
    },
    challenge(rng) {
      return rng.bool() ? noHHQ(rng) : turnsQ(rng);
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'turns') {
        // add up the chance of winning in round 1, 2, 3, …
        const p1 = P.w / 6,
          miss = ((6 - P.w) / 6) ** P.players;
        let total = 0,
          carry = 1;
        for (let r = 0; r < 400; r++) {
          total += carry * p1;
          carry *= miss;
        }
        return Math.abs(fv(got) - total) < 1e-9 || `expected about ${total}`;
      }
      let hit = 0,
        all = 0;
      const tally = (ok: boolean) => {
        all++;
        if (ok) hit++;
      };
      if (P.kind === 'marbles') {
        const T = P.c[0] + P.c[1] + P.c[2],
          col = (i: number) => (i < P.c[0] ? 0 : i < P.c[0] + P.c[1] ? 1 : 2);
        for (let i = 0; i < T; i++)
          for (let j = 0; j < T; j++) {
            if (j === i) continue;
            if (P.ask === 'different') {
              for (let k = 0; k < T; k++) {
                if (k === i || k === j) continue;
                all++;
                if (new Set([col(i), col(j), col(k)]).size === 3) hit++;
              }
            } else {
              all++;
              if (P.ask === 'same' ? col(i) === col(j) : col(i) === 0 || col(j) === 0) hit++;
            }
          }
      } else if (P.kind === 'dice') {
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) tally((a * b) % P.k === 0);
      } else if (P.kind === 'sum3') {
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) tally(a + b + c === P.s);
      } else if (P.kind === 'pairs') {
        for (let a = 1; a <= P.n; a++) for (let b = a + 1; b <= P.n; b++) tally((a + b) % P.k === 0);
      } else {
        for (let m = 0; m < 1 << P.n; m++) tally((m & (m >> 1)) === 0);
      }
      return same(q, fx(fr(hit, all)));
    },
  });

  type GeoProbP =
    | { kind: 'below'; a: number; b: number; c: number }
    | { kind: 'meet'; a: number; b: number; w: number }
    | { kind: 'bus'; a: number; w: number };
  /** twice the area under a piecewise-linear f on [0, a], exact when every corner of f is listed in `cuts` */
  function twiceArea(a: number, f: (x: number) => number, cuts: number[]): number {
    const xs = [...new Set([0, a, ...cuts.filter((x) => x > 0 && x < a)])].sort((p1, p2) => p1 - p2);
    let s = 0;
    for (let i = 0; i + 1 < xs.length; i++) s += (xs[i + 1]! - xs[i]!) * (f(xs[i]!) + f(xs[i + 1]!));
    return s;
  }
  const sq0 = (x: number) => (x > 0 ? x * x : 0);
  function belowQ(rng: Rng) {
    const a = rng.int(2, 8),
      b = rng.int(2, 8),
      c = rng.int(2, a + b - 1);
    const twice = c * c - sq0(c - a) - sq0(c - b);
    const ch = fracs(
      rng,
      [twice, 2 * a * b],
      [fr(c * c, 2 * a * b), fr(c, a + b), fr(2 * a * b - twice, 2 * a * b), fr(c * c - sq0(c - a), 2 * a * b)],
      0,
      1,
    );
    const cut = c > a || c > b;
    return ask(
      `A point (${X}, ${Y}) is chosen at random from inside the rectangle with vertices (0, 0), (${a}, 0), (${a}, ${b}), and (0, ${b}). What is the probability that ${X} + ${Y} &lt; ${c}?`,
      ch,
      [
        `The points with ${X} + ${Y} &lt; ${c} lie below the line from (${c}, 0) to (0, ${c}). The probability is that area divided by the rectangle's area, ${a * b}.`,
        cut
          ? `The triangle under the line has area ${F(c * c, 2)}, but it sticks out of the rectangle; cut off the corner triangles${c > a ? ` past ${X} = ${a} (area ${F(sq0(c - a), 2)})` : ''}${c > a && c > b ? ' and' : ''}${c > b ? ` above ${Y} = ${b} (area ${F(sq0(c - b), 2)})` : ''}. That leaves ${F(twice, 2)}.`
          : `The region is a right triangle with legs ${c} and ${c}, area ${F(c * c, 2)}, and it fits inside the rectangle.`,
        `${F(twice, 2)} ÷ ${a * b} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'below' as const, a, b, c },
    );
  }
  function meetQ(rng: Rng) {
    const a = rng.pick([20, 30, 40, 60]),
      w = rng.pick([5, 10, 15, 20].filter((v) => v < a));
    const ch = fracs(
      rng,
      [2 * a * w - w * w, a * a],
      [fr(w, a), fr(2 * w, a), fr((a - w) ** 2, a * a), fr(w * w, a * a)],
      0,
      1,
    );
    const [n1, n2] = rng.sample(NAMES, 2) as [string, string];
    return ask(
      `${n1} and ${n2} agree to meet at a park. Each arrives at a random time between 4:00 and ${a === 60 ? '5:00' : `4:${a}`}, and each waits ${w} minutes for the other before leaving. What is the probability that they meet?`,
      ch,
      [
        `Plot ${n1}'s arrival as ${X} and ${n2}'s as ${Y}, in minutes after 4:00: a ${a} by ${a} square. They meet when |${X} − ${Y}| ≤ ${w}.`,
        `The points where they miss form two corner triangles, each with legs ${a - w}, together ${(a - w) ** 2} square units.`,
        `1 − ${F((a - w) ** 2, a * a, { raw: true })} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'meet' as const, a, b: a, w },
    );
  }
  function busQ(rng: Rng) {
    const a = rng.pick([20, 30, 40, 60]),
      w = rng.pick([5, 10, 15].filter((v) => v < a)),
      who = rng.pick(NAMES);
    const ch = fracs(
      rng,
      [2 * a * w - w * w, 2 * a * a],
      [fr(w, a), fr(2 * a * w - w * w, a * a), fr(w, 2 * a), fr((a - w) ** 2, 2 * a * a)],
      0,
      1,
    );
    return ask(
      `A shuttle arrives at a stop at a random time between 9:00 and ${a === 60 ? '10:00' : `9:${a}`}, waits ${w} minutes, and then leaves. ${who} arrives at the stop at a random time in the same window. What is the probability that ${who} catches the shuttle?`,
      ch,
      [
        `Let the shuttle arrive ${X} minutes after 9:00 and ${who} ${Y} minutes after 9:00, a point in a ${a} by ${a} square. ${who} catches it when ${X} ≤ ${Y} ≤ ${X} + ${w}.`,
        `${who} is too early when ${Y} &lt; ${X}: half the square, area ${F(a * a, 2)}. ${who} is too late when ${Y} &gt; ${X} + ${w}: a triangle with legs ${a - w}, area ${F((a - w) ** 2, 2)}.`,
        `What is left has area ${a * a} − ${F(a * a, 2)} − ${F((a - w) ** 2, 2)} = ${F(2 * a * w - w * w, 2)}, out of ${a * a}: <b>${ch.answer}</b>.`,
      ],
      { kind: 'bus' as const, a, w },
    );
  }
  A.skill<Cq<GeoProbP, Frac>>({
    id: 'amc10.geometric-probability',
    title: 'Geometric probability',
    learn:
      p(
        `When a number is chosen at random from an interval, or a point from a region, every part of the same size is equally likely. <b>Probability = favorable length (or area) ÷ total length (or area).</b>`,
      ) +
      p(
        `Two random times become one random point (${X}, ${Y}) in a rectangle. Turn the condition into a region: |${X} − ${Y}| ≤ 10 is a band around the diagonal, ${X} + ${Y} &lt; 5 is the part below a line. The leftover pieces are often triangles, which are easier to measure than the region itself.`,
      ) +
      example(
        'Example',
        `Two friends arrive at random times between noon and 1:00 and each waits 15 minutes. In the 60 by 60 square, they miss each other in two corner triangles with legs 45, total area 45² = 2,025. So they meet with probability 1 − ${F(2025, 3600, { raw: true })} = <b>${F(7, 16)}</b>.`,
      ),
    make(rng) {
      return rng.pick([belowQ, meetQ, busQ])(rng);
    },
    challenge(rng) {
      // two different windows: the band |x − y| ≤ w clipped by a rectangle that isn't a square
      let a = 0,
        b = 0,
        w = 0;
      do {
        a = rng.pick([20, 30, 40, 50, 60]);
        b = rng.pick([20, 30, 40, 50, 60]);
        w = rng.pick([5, 10, 15, 20, 25]);
      } while (a >= b || w >= a);
      // the corner triangle above y = x + w, and the region below y = x − w
      const up = sq0(b - w) - sq0(b - w - a),
        down = sq0(a - w);
      const twice = 2 * a * b - up - down;
      const [n1, n2] = rng.sample(NAMES, 2) as [string, string];
      const ch = fracs(
        rng,
        [twice, 2 * a * b],
        [fr(2 * a * w - w * w, a * a), fr(2 * w, b), fr(2 * a * b - twice, 2 * a * b), fr(2 * a * b - up, 2 * a * b)],
        0,
        1,
      );
      return ask(
        `${n1} arrives at a café at a random time between 0 and ${a} minutes after noon, and ${n2} arrives at a random time between 0 and ${b} minutes after noon. Each waits ${w} minutes for the other and then leaves. What is the probability that they meet?`,
        ch,
        [
          `Plot (${X}, ${Y}) = (${n1}'s time, ${n2}'s time) in the ${a} by ${b} rectangle, area ${N(a * b)}. They meet when |${X} − ${Y}| ≤ ${w}.`,
          `They miss above the line ${Y} = ${X} + ${w}: ${b - w > a ? `a trapezoid of area ${F(up, 2)}` : `a triangle with legs ${b - w}, area ${F(up, 2)}`}. They miss below ${Y} = ${X} − ${w}: a triangle with legs ${a - w}, area ${F(down, 2)}.`,
          `${N(a * b)} − ${F(up, 2)} − ${F(down, 2)} = ${F(twice, 2)}, so the probability is <b>${ch.answer}</b>.`,
        ],
        { kind: 'meet' as const, a, b, w },
      );
    },
    verify(q) {
      const P = q.params;
      let twice: number, total: number;
      if (P.kind === 'below') {
        twice = twiceArea(P.a, (x) => Math.min(P.b, Math.max(0, P.c - x)), [P.c - P.b, P.c]);
        total = 2 * P.a * P.b;
      } else if (P.kind === 'meet') {
        // for each x, the length of the y-values within w of x
        twice = twiceArea(P.a, (x) => Math.max(0, Math.min(P.b, x + P.w) - Math.max(0, x - P.w)), [
          P.w,
          P.b - P.w,
          P.b + P.w,
        ]);
        total = 2 * P.a * P.b;
      } else {
        twice = twiceArea(P.a, (x) => Math.max(0, Math.min(P.a, x + P.w) - x), [P.a - P.w]);
        total = 2 * P.a * P.a;
      }
      return same(q, fx(fr(twice, total)));
    },
  });

  type EvP =
    | { kind: 'spinner'; faces: number[] }
    | { kind: 'draws'; r: number; b: number; k: number }
    | { kind: 'flips'; n: number; ask: 'hh' | 'runs' }
    | { kind: 'distinct'; k: number; rolls: number }
    | { kind: 'max'; k: number; rolls: number };
  function spinnerQ(rng: Rng) {
    const n = rng.int(4, 5),
      faces = rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12], n).sort((x, y) => x - y),
      who = rng.pick(NAMES);
    const top = faces.reduce((s, v, i) => s + v * (2 * i + 1), 0),
      sum = faces.reduce((s, v) => s + v, 0),
      big = faces[n - 1]!;
    const noRepeat = faces.reduce((s, v, i) => s + v * 2 * i, 0);
    const ch = fracs(rng, [top, n * n], [fr(sum, n), [big, 1], fr(noRepeat, n * (n - 1)), fr(sum + n * big, 2 * n)], 0);
    return ask(
      `A spinner has ${n} equal sections labeled ${M.list(faces.map((v) => N(v)))}. ${who} spins it twice and records the larger of the two numbers (or that number, if both spins land on the same section). What is the expected value of the number recorded?`,
      ch,
      [
        `The larger number is the ${V('i')}th smallest label when both spins are at most that label but not both below it: probability ${F(`${M.sup(V('i'), 2)} − (${V('i')} − 1)²`, n * n)} = ${F(`2${V('i')} − 1`, n * n)}.`,
        `So the labels from smallest to largest have probabilities ${faces.map((_, i) => F(2 * i + 1, n * n, { raw: true })).join(', ')}.`,
        `Expected value: ${F(faces.map((v, i) => `${2 * i + 1} · ${v}`).join(' + '), n * n)} = ${step(top, n * n)}<b>${ch.answer}</b>.`,
      ],
      { kind: 'spinner' as const, faces },
    );
  }
  function drawsQ(rng: Rng) {
    const r = rng.int(3, 7),
      b = rng.int(3, 13 - r),
      k = rng.int(2, 5);
    const ch = fracs(rng, [k * r, r + b], [fr(r, r + b), fr(k * r, b), fr(k, 2), fr(k * (r - 1), r + b - 1)], 0);
    return ask(
      `A box holds ${r} red and ${b} blue tiles. ${Word(k)} tiles are drawn at random without replacement. What is the expected number of red tiles drawn?`,
      ch,
      [
        `Use linearity of expectation: add the chance that each draw is red.`,
        `Each single draw, first or last, is equally likely to be any of the ${r + b} tiles, so it is red with probability ${F(r, r + b)}, even without replacement.`,
        `${k} × ${F(r, r + b)} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'draws' as const, r, b, k },
    );
  }
  function flipsQ(rng: Rng) {
    const n = rng.int(5, 12),
      hh = rng.bool();
    const ch = hh
      ? fracs(rng, [n - 1, 4], [fr(n, 4), fr(n - 1, 2), fr(n - 2, 4), fr(n - 1, 8)], 0)
      : fracs(rng, [n + 1, 2], [fr(n, 2), fr(n - 1, 2), fr(n + 2, 2), fr(n + 1, 4)], 0);
    return ask(
      hh
        ? `A fair coin is flipped ${n} times. A "double" is a pair of back-to-back flips that are both heads; for example, HHHT has two doubles. What is the expected number of doubles?`
        : `A fair coin is flipped ${n} times. A "run" is a longest block of back-to-back flips that are all the same; for example, HHTHH has three runs. What is the expected number of runs?`,
      ch,
      hh
        ? [
            `There are ${n - 1} back-to-back pairs of flips: flips 1 and 2, flips 2 and 3, and so on.`,
            `Each pair is a double with probability ${F(1, 4)}. By linearity, add these up, even though the pairs overlap.`,
            `${n - 1} × ${F(1, 4)} = <b>${ch.answer}</b>.`,
          ]
        : [
            `Every run after the first starts at a flip that differs from the flip before it.`,
            `Each of the ${n - 1} flips after the first differs from the previous one with probability ${F(1, 2)}.`,
            `1 + ${n - 1} × ${F(1, 2)} = <b>${ch.answer}</b>.`,
          ],
      { kind: 'flips' as const, n, ask: hh ? ('hh' as const) : ('runs' as const) },
    );
  }
  A.skill<Cq<EvP, Frac>>({
    id: 'amc10.expected-value',
    title: 'Expected value',
    learn:
      p(
        `The expected value is the long-run average: <b>multiply each outcome by its probability and add.</b> A fair die averages (1 + 2 + … + 6) ÷ 6 = 3.5.`,
      ) +
      p(
        `<b>Linearity of expectation</b> is the contest shortcut: the expected value of a sum is the sum of the expected values, even when the parts depend on each other. To find an expected count, add the probability of each thing being counted: each draw being red, each pair of flips being two heads, each face showing up.`,
      ) +
      example(
        'Example',
        `Roll a die 4 times. Each face fails to appear with probability (${F(5, 6)})⁴ = ${F(625, 1296)}, so it appears with probability ${F(671, 1296)}. Six faces give an expected <b>${F(671, 216)}</b> different faces, about 3.1.`,
      ),
    make(rng) {
      return rng.pick([spinnerQ, drawsQ, flipsQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        const k = rng.int(4, 8),
          rolls = k <= 6 ? rng.int(3, 4) : 3;
        const top = k ** rolls - (k - 1) ** rolls,
          den = k ** (rolls - 1);
        const ch = fracs(
          rng,
          [top, den],
          [
            fr(top, k ** rolls),
            fr(rolls * k - choose(rolls, 2), k),
            [rolls, 1],
            fr(k * (k - 1) ** (rolls - 1), k ** (rolls - 1)),
          ],
          0,
        );
        return ask(
          `A fair ${k}-sided die with faces 1 through ${k} is rolled ${rolls} times. What is the expected number of different numbers that appear?`,
          ch,
          [
            `By linearity, add up, over the ${k} faces, the chance that each face appears at least once.`,
            `One face is missed by all ${rolls} rolls with probability ${M.sup(`(${F(k - 1, k)})`, rolls)}, so it appears with probability 1 − ${F((k - 1) ** rolls, k ** rolls)} = ${fx(fr(top, k ** rolls))}.`,
            `${k} × ${fx(fr(top, k ** rolls))} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'distinct' as const, k, rolls },
        );
      }
      const k = rng.int(4, 10),
        rolls = rng.int(2, 3);
      let top = 0;
      for (let i = 1; i <= k; i++) top += i * (i ** rolls - (i - 1) ** rolls);
      const den = k ** rolls;
      const ch = fracs(
        rng,
        [top, den],
        [fr(k + 1, 2), fr(rolls * (k + 1), rolls + 1), fr(3 * k + 1, 4), fr(top + k, den)],
        0,
      );
      return ask(
        `A fair ${k}-sided die with faces 1 through ${k} is rolled ${rolls === 2 ? 'twice' : 'three times'}. What is the expected value of the largest number rolled?`,
        ch,
        [
          `The largest roll is at most ${V('i')} with probability ${M.sup(`(${F(V('i'), k)})`, rolls)}, so it equals ${V('i')} with probability ${F(`${M.sup(V('i'), rolls)} − ${M.sup(`(${V('i')} − 1)`, rolls)}`, M.sup(k, rolls))}.`,
          `Add ${V('i')} times that probability for ${V('i')} = 1 to ${k}: ${F(top, den, { raw: true })}.`,
          `The expected largest roll is <b>${ch.answer}</b>.`,
        ],
        { kind: 'max' as const, k, rolls },
      );
    },
    verify(q) {
      const P = q.params;
      let total = 0,
        all = 0;
      const add = (v: number) => {
        all++;
        total += v;
      };
      if (P.kind === 'spinner') {
        for (const x of P.faces) for (const y of P.faces) add(Math.max(x, y));
      } else if (P.kind === 'draws') {
        // every set of k tiles, reds first
        const T = P.r + P.b;
        for (let m = 0; m < 1 << T; m++) if (popcount(m) === P.k) add(popcount(m & ((1 << P.r) - 1)));
      } else if (P.kind === 'flips') {
        for (let m = 0; m < 1 << P.n; m++) {
          all++;
          for (let i = 0; i + 1 < P.n; i++) {
            const a = (m >> i) & 1,
              b = (m >> (i + 1)) & 1;
            if (P.ask === 'hh' ? a && b : a !== b) total++;
          }
          if (P.ask === 'runs') total++;
        }
      } else {
        // every sequence of rolls
        const seq = Array(P.rolls).fill(1) as number[];
        for (;;) {
          all++;
          total += P.kind === 'distinct' ? new Set(seq).size : Math.max(...seq);
          let i = 0;
          while (i < P.rolls && seq[i] === P.k) seq[i++] = 1;
          if (i === P.rolls) break;
          seq[i]!++;
        }
      }
      return same(q, fx(fr(total, all)));
    },
  });

  /* ---------- Unit 3: number theory ---------- */
  type DivP =
    | { kind: 'count' | 'squares' | 'even' | 'odd-sum' | 'sum'; n: number }
    | { kind: 'smallest'; k: number }
    | { kind: 'square-new'; n: number };
  function factor(n: number): [number, number][] {
    const out: [number, number][] = [];
    for (let p2 = 2; p2 * p2 <= n; p2++)
      if (n % p2 === 0) {
        let e = 0;
        while (n % p2 === 0) {
          n /= p2;
          e++;
        }
        out.push([p2, e]);
      }
    if (n > 1) out.push([n, 1]);
    return out;
  }
  const showFactors = (fs: [number, number][]) => fs.map(([pr, e]) => (e === 1 ? N(pr) : M.sup(pr, e))).join(' · ');
  /** a number made of two or three small primes, with 2 among them when `even` */
  function smooth(rng: Rng, even: boolean, max: number): number {
    let n = 0;
    do {
      const ps = even
        ? [2].concat(rng.sample([3, 5, 7, 11], rng.int(1, 2)))
        : rng.sample([2, 3, 5, 7, 11], rng.int(2, 3));
      n = ps.reduce((s, pr) => s * pr ** rng.int(1, 4), 1);
    } while (n > max || n < 60);
    return n;
  }
  function divCountQ(rng: Rng) {
    const sq = rng.bool(),
      n = smooth(rng, false, sq ? 200000 : 50000),
      fs = factor(n);
    const tau = fs.reduce((s, [, e]) => s * (e + 1), 1),
      sqs = fs.reduce((s, [, e]) => s * (Math.floor(e / 2) + 1), 1);
    const ans = sq ? sqs : tau;
    const wrong = sq
      ? [
          fs.reduce((s, [, e]) => s * Math.ceil(e / 2), 1),
          fs.reduce((s, [, e]) => s * Math.max(1, Math.floor(e / 2)), 1),
          sqs + 1,
          Math.floor(tau / 2),
        ]
      : [fs.reduce((s, [, e]) => s * e, 1), fs.reduce((s, [, e]) => s + e + 1, 0), tau - 2, tau + fs.length];
    const ch = ints(rng, ans, wrong);
    return ask(
      sq
        ? `How many positive divisors of ${N(n)} are perfect squares?`
        : `How many positive divisors does ${N(n)} have?`,
      ch,
      [
        `Factor it: ${N(n)} = ${showFactors(fs)}.`,
        sq
          ? `A square divisor uses an even power of each prime: ${fs.map(([pr, e]) => `${Math.floor(e / 2) + 1} choice${Math.floor(e / 2) ? 's' : ''} for ${pr}`).join(', ')}.`
          : `A divisor picks a power of each prime from 0 up to its exponent: ${fs.map(([, e]) => e + 1).join(' × ')}.`,
        `That gives <b>${ch.answer}</b>.`,
      ],
      { kind: sq ? ('squares' as const) : ('count' as const), n },
    );
  }
  const sigma = (fs: [number, number][]) => fs.reduce((s, [pr, e]) => s * ((pr ** (e + 1) - 1) / (pr - 1)), 1);
  function divEvenQ(rng: Rng) {
    const odd = rng.bool(),
      n = smooth(rng, true, odd ? 20000 : 100000),
      fs = factor(n),
      e2 = fs[0]![1],
      rest = fs.slice(1);
    const tau = fs.reduce((s, [, e]) => s * (e + 1), 1),
      tauOdd = rest.reduce((s, [, e]) => s * (e + 1), 1);
    if (odd) {
      const ans = sigma(rest);
      const ch = ints(rng, ans, [sigma(fs) - ans, ans - 1, sigma(fs), ans + n / 2 ** e2]);
      return ask(
        `What is the sum of all the odd positive divisors of ${N(n)}?`,
        ch,
        [
          `Factor it: ${N(n)} = ${showFactors(fs)}. The odd divisors are exactly the divisors of ${N(n / 2 ** e2)} = ${showFactors(rest)}.`,
          `The sum of divisors multiplies: ${rest.map(([pr, e]) => `(${Array.from({ length: e + 1 }, (_, i) => N(pr ** i)).join(' + ')})`).join(' × ')}.`,
          `That is <b>${ch.answer}</b>.`,
        ],
        { kind: 'odd-sum' as const, n },
      );
    }
    const ans = e2 * tauOdd;
    const ch = ints(rng, ans, [tau, tau - 1, Math.floor(tau / 2), (e2 - 1) * tauOdd]);
    return ask(
      `How many positive divisors of ${N(n)} are even?`,
      ch,
      [
        `Factor it: ${N(n)} = ${showFactors(fs)}.`,
        `An even divisor has at least one 2: the power of 2 is 1 to ${e2} (${e2} choices), and the other primes as usual: ${tauOdd} choices.`,
        `${e2} × ${tauOdd} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'even' as const, n },
    );
  }
  function divSumQ(rng: Rng) {
    const n = smooth(rng, false, 3000),
      fs = factor(n),
      ans = sigma(fs);
    const ch = ints(rng, ans, [ans - n, ans - 1, fs.reduce((s, [pr, e]) => s * (1 + pr ** e), 1), 2 * n]);
    return ask(
      `What is the sum of all the positive divisors of ${N(n)}?`,
      ch,
      [
        `Factor it: ${N(n)} = ${showFactors(fs)}.`,
        `Each divisor is one term of the product ${fs.map(([pr, e]) => `(${Array.from({ length: e + 1 }, (_, i) => N(pr ** i)).join(' + ')})`).join(' × ')}, so the sum is that product.`,
        `${fs.map(([pr, e]) => N((pr ** (e + 1) - 1) / (pr - 1))).join(' × ')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'sum' as const, n },
    );
  }
  /** the smallest number with exactly k divisors, from the ways to write k as a product of (exponent + 1)s */
  function smallestWith(k: number): { best: number; others: number[] } {
    const PR = [2, 3, 5, 7, 11, 13];
    const vals: number[] = [];
    const go = (left: number, maxF: number, idx: number, acc: number) => {
      if (left === 1) return vals.push(acc);
      for (let f = Math.min(left, maxF); f >= 2; f--)
        if (left % f === 0 && idx < PR.length) go(left / f, f, idx + 1, acc * PR[idx]! ** (f - 1));
    };
    go(k, k, 0, 1);
    const sorted = [...new Set(vals)].filter((v) => v <= 1e9).sort((a, b) => a - b);
    return { best: sorted[0]!, others: sorted.slice(1) };
  }
  const tauOf = (n: number) => {
    let c = 0;
    for (let d = 1; d * d <= n; d++) if (n % d === 0) c += d * d === n ? 1 : 2;
    return c;
  };
  A.skill<Cq<DivP>>({
    id: 'amc10.divisors',
    title: 'Counting divisors and their sums',
    learn:
      p(
        `Start by factoring into primes. <b>If ${V('n')} = ${M.sup(V('p'), V('a'))} · ${M.sup(V('q'), V('b'))} · …, then ${V('n')} has (${V('a')} + 1)(${V('b')} + 1)… positive divisors</b>, because a divisor chooses a power of each prime from 0 up to its exponent.`,
      ) +
      p(
        `The same idea counts special divisors: even ones need at least one 2, square ones need even exponents. The <b>sum</b> of the divisors is the product (1 + ${V('p')} + … + ${M.sup(V('p'), V('a'))})(1 + ${V('q')} + … + ${M.sup(V('q'), V('b'))})…, since multiplying it out lists every divisor once.`,
      ) +
      example(
        'Example',
        `72 = ${M.sup(2, 3)} · ${M.sup(3, 2)}, so it has 4 × 3 = <b>12</b> divisors, and their sum is (1 + 2 + 4 + 8)(1 + 3 + 9) = 15 × 13 = 195. Its square divisors are 1, 4, 9 and 36: 2 × 2 = 4 of them.`,
      ),
    make(rng) {
      return rng.pick([divCountQ, divEvenQ, divSumQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        const k = rng.pick([6, 8, 10, 12, 14, 16, 18, 20, 24, 30]);
        const { best, others } = smallestWith(k);
        let next = best + 1;
        while (tauOf(next) !== k) next++;
        const ch = ints(rng, best, [next, ...others.slice(0, 2), 2 ** (k - 1)]);
        return ask(
          `What is the smallest positive integer that has exactly ${k} positive divisors?`,
          ch,
          [
            `If ${V('n')} = ${M.sup(V('p'), V('a'))} · ${M.sup(V('q'), V('b'))} · …, then (${V('a')} + 1)(${V('b')} + 1)… = ${k}. List the ways to write ${k} as such a product.`,
            `For each way, put the largest exponents on the smallest primes. The candidates include ${[best, ...others.slice(0, 3)].map((v) => `${N(v)} = ${showFactors(factor(v))}`).join(', ')}.`,
            `The smallest is <b>${ch.answer}</b>.`,
          ],
          { kind: 'smallest' as const, k },
        );
      }
      let n = 0;
      do n = 2 ** rng.int(1, 4) * 3 ** rng.int(1, 3) * (rng.bool() ? 5 : 1);
      while (n > 3000);
      const fs = factor(n),
        t1 = fs.reduce((s, [, e]) => s * (e + 1), 1),
        t2 = fs.reduce((s, [, e]) => s * (2 * e + 1), 1);
      const ch = ints(rng, t2 - t1, [t2, (t2 - 1) / 2, t1 * t1 - t1, t2 - t1 - 1]);
      return ask(
        `How many positive divisors of ${M.sup(N(n), 2)} are not divisors of ${N(n)}?`,
        ch,
        [
          `${N(n)} = ${showFactors(fs)}, so ${M.sup(N(n), 2)} = ${showFactors(fs.map(([pr, e]) => [pr, 2 * e]))}.`,
          `${M.sup(N(n), 2)} has ${fs.map(([, e]) => 2 * e + 1).join(' × ')} = ${t2} divisors, and ${N(n)} has ${fs.map(([, e]) => e + 1).join(' × ')} = ${t1}. Every divisor of ${N(n)} also divides ${M.sup(N(n), 2)}.`,
          `${t2} − ${t1} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'square-new' as const, n },
      );
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'smallest') {
        let v = 1;
        while (tauOf(v) !== P.k) v++;
        return same(q, N(v));
      }
      // list the divisors by trial division
      const target = P.kind === 'square-new' ? P.n * P.n : P.n;
      const ds: number[] = [];
      for (let d = 1; d * d <= target; d++) if (target % d === 0) ds.push(d, target / d);
      const divs = [...new Set(ds)];
      const pickers: Record<string, (d: number) => boolean> = {
        count: () => true,
        squares: (d) => isSquare(d),
        even: (d) => d % 2 === 0,
        'odd-sum': (d) => d % 2 === 1,
        sum: () => true,
        'square-new': (d) => P.n % d !== 0,
      };
      const kept = divs.filter(pickers[P.kind]!);
      const val = P.kind === 'sum' || P.kind === 'odd-sum' ? kept.reduce((s, d) => s + d, 0) : kept.length;
      return same(q, N(val));
    },
  });

  type ModP =
    | { kind: 'power'; a: number; n: number; m: number }
    | { kind: 'last2'; a: number; n: number }
    | { kind: 'crt'; m1: number; r1: number; m2: number; r2: number; lim: number; ask: 'above' | 'count' }
    | { kind: 'sum'; a: number; n: number; m: number }
    | { kind: 'tower'; a: number; b: number; c: number; m: number };
  /** five whole-number choices that all lie between lo and hi (a remainder is less than the divisor) */
  const within = (rng: Rng, right: number, wrong: number[], lo: number, hi: number, show: (v: number) => string = N) =>
    five(
      rng,
      right,
      wrong.map((w) => (Number.isInteger(w) && w >= lo && w <= hi ? w : null)),
      show,
      (v) => v,
      (k) => (right + k >= lo && right + k <= hi ? right + k : null),
    );
  /** the powers a¹, a², … mod m until they repeat (gcd(a, m) = 1, so they repeat from the start) */
  const cycle = (a: number, m: number) => {
    const seq = [a % m];
    while (seq[seq.length - 1] !== 1 % m) seq.push((seq[seq.length - 1]! * a) % m);
    return seq;
  };
  /** a^n mod m read off the cycle */
  const viaCycle = (a: number, n: number, m: number) => {
    const c = cycle(a, m);
    return c[(((n - 1) % c.length) + c.length) % c.length]!;
  };
  const bpow = (a: bigint, e: bigint, m: bigint) => {
    let r = 1n % m;
    a %= m;
    while (e > 0n) {
      if (e & 1n) r = (r * a) % m;
      a = (a * a) % m;
      e >>= 1n;
    }
    return r;
  };
  const coprimeTo = (rng: Rng, m: number, lo: number, hi: number) => {
    let a = 0;
    do a = rng.int(lo, hi);
    while (gcd(a, m) !== 1 || a % m === 1 || a % m === 0);
    return a;
  };
  function powerQ(rng: Rng) {
    const m = rng.pick([5, 7, 9, 11, 13]),
      a = coprimeTo(rng, m, 2, 15),
      n = rng.int(50, 2026),
      c = cycle(a, m),
      r = n % c.length,
      ans = viaCycle(a, n, m);
    const ch = within(
      rng,
      ans,
      [n % m, viaCycle(a, n - 1, m), viaCycle(a, n + 1, m), ((a % m) * (n % m)) % m],
      0,
      m - 1,
    );
    return ask(
      `What is the remainder when ${M.sup(a, n)} is divided by ${m}?`,
      ch,
      [
        `List the remainders of the powers of ${a} when divided by ${m}: ${c.join(', ')}, and then they repeat. The cycle has length ${c.length}.`,
        `${n} = ${c.length} × ${Math.floor(n / c.length)} + ${r}, so ${M.sup(a, n)} has the same remainder as ${M.sup(a, r || c.length)}.`,
        `The remainder is <b>${ch.answer}</b>.`,
      ],
      { kind: 'power' as const, a, n, m },
    );
  }
  function last2Q(rng: Rng) {
    const a = rng.pick([3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29, 31]),
      n = rng.int(20, 999),
      c = cycle(a, 100),
      ans = viaCycle(a, n, 100);
    const two = (v: number) => String(v).padStart(2, '0');
    const ch = within(
      rng,
      ans,
      [viaCycle(a, n % 10 || 10, 100), viaCycle(a, n - 1, 100), viaCycle(a, n + 1, 100), (ans + 50) % 100],
      0,
      99,
      two,
    );
    return ask(
      `What are the last two digits of ${M.sup(a, n)}?`,
      ch,
      [
        `The last two digits are the remainder on division by 100, so keep only the last two digits at every step.`,
        `Powers of ${a} end in ${c.slice(0, 6).map(two).join(', ')}${c.length > 6 ? ', …' : ''}; they return to 01 after ${c.length} steps.`,
        `${n} leaves remainder ${n % c.length} when divided by ${c.length}, so the last two digits are <b>${ch.answer}</b>.`,
      ],
      { kind: 'last2' as const, a, n },
    );
  }
  function crtQ(rng: Rng) {
    let m1 = 0,
      m2 = 0;
    do [m1, m2] = rng.sample([3, 4, 5, 7, 8, 9, 11], 2) as [number, number];
    while (gcd(m1, m2) !== 1);
    const r1 = rng.int(1, m1 - 1),
      r2 = rng.int(1, m2 - 1),
      L = m1 * m2;
    let x0 = r1;
    while (x0 % m2 !== r2) x0 += m1;
    const above = rng.bool();
    const lim = above ? rng.int(100, 999) : rng.int(200, 999);
    const say = (verb: string) =>
      `${verb} a remainder of ${r1} when divided by ${m1} and a remainder of ${r2} when divided by ${m2}`;
    if (above) {
      let x = x0;
      while (x <= lim) x += L;
      const ch = ints(rng, x, [x + m1, x - m1 > lim ? x - m1 : NaN, x + m2, x - m2 > lim ? x - m2 : NaN, x0]);
      return ask(
        `What is the smallest integer greater than ${lim} that ${say('leaves')}?`,
        ch,
        [
          `Try ${r1}, ${r1 + m1}, ${r1 + 2 * m1}, … (remainder ${r1} on division by ${m1}) until one also leaves ${r2} on division by ${m2}: ${x0}.`,
          `All such numbers differ by multiples of ${m1} × ${m2} = ${L}: ${x0}, ${x0 + L}, ${x0 + 2 * L}, …`,
          `The first one above ${lim} is <b>${ch.answer}</b>.`,
        ],
        { kind: 'crt' as const, m1, r1, m2, r2, lim, ask: 'above' as const },
      );
    }
    const ans = Math.floor((lim - x0) / L) + 1;
    const ch = ints(rng, ans, [Math.floor(lim / L), Math.floor(lim / L) + 1, ans + 1, ans - 1]);
    return ask(
      `How many positive integers less than or equal to ${lim} ${say('leave')}?`,
      ch,
      [
        `The smallest such number is ${x0}; check: ${x0} = ${m1} × ${Math.floor(x0 / m1)} + ${r1} and ${m2} × ${Math.floor(x0 / m2)} + ${r2}.`,
        `The rest come every ${m1} × ${m2} = ${L}: ${x0}, ${x0 + L}, ${x0 + 2 * L}, …, up to ${lim}.`,
        `That is ⌊(${lim} − ${x0}) ÷ ${L}⌋ + 1 = <b>${ch.answer}</b>.`,
      ],
      { kind: 'crt' as const, m1, r1, m2, r2, lim, ask: 'count' as const },
    );
  }
  A.skill<Cq<ModP>>({
    id: 'amc10.remainders',
    title: 'Remainders of powers and modular arithmetic',
    learn:
      p(
        `<b>Remainders can be added and multiplied as you go:</b> to find the remainder of a product, multiply the remainders and reduce again. So the remainders of ${M.sup(V('a'), 1)}, ${M.sup(V('a'), 2)}, ${M.sup(V('a'), 3)}, … are found one step at a time, and they always fall into a repeating cycle.`,
      ) +
      p(
        `<b>Find the cycle, then divide the exponent by its length.</b> For the last two digits, work with remainders on division by 100. When a number must leave given remainders for two divisors with no common factor, the answers repeat every (product of the divisors).`,
      ) +
      example(
        'Example',
        `The remainder of ${M.sup(3, 100)} divided by 7: powers of 3 leave 3, 2, 6, 4, 5, 1, then repeat, a cycle of 6. Since 100 = 6 × 16 + 4, the remainder is the 4th in the cycle, <b>4</b>.`,
      ),
    make(rng) {
      return rng.pick([powerQ, last2Q, crtQ])(rng);
    },
    challenge(rng) {
      const m = rng.pick([7, 11, 13]);
      if (rng.bool()) {
        const a = coprimeTo(rng, m, 2, 12),
          n = rng.int(30, 200),
          c = cycle(a, m),
          L = c.length;
        const C = c.reduce((s, v) => s + v, 0),
          head = c.slice(0, n % L).reduce((s, v) => s + v, 0),
          ans = (Math.floor(n / L) * C + head) % m;
        const ch = within(rng, ans, [n % m, C % m, (Math.floor(n / L) * C) % m, (ans + a) % m], 0, m - 1);
        return ask(
          `What is the remainder when ${a} + ${M.sup(a, 2)} + ${M.sup(a, 3)} + ⋯ + ${M.sup(a, n)} is divided by ${m}?`,
          ch,
          [
            `The powers of ${a} leave remainders ${c.join(', ')}, repeating every ${L}. One full cycle adds to ${C}.`,
            `${n} terms make ${Math.floor(n / L)} full cycles and ${n % L} more term${n % L === 1 ? '' : 's'}: ${Math.floor(n / L)} × ${C} + ${head} = ${Math.floor(n / L) * C + head}.`,
            `Divide by ${m}: the remainder is <b>${ch.answer}</b>.`,
          ],
          { kind: 'sum' as const, a, n, m },
        );
      }
      const a = coprimeTo(rng, m, 2, 12),
        b = rng.int(2, 9),
        c = rng.int(2, 5);
      const e = Number(BigInt(b) ** BigInt(c) % BigInt(m - 1)),
        ans = viaCycle(a, e || m - 1, m);
      const ch = within(
        rng,
        ans,
        [viaCycle(a, b * c, m), viaCycle(a, c ** b, m), viaCycle(a, b ** c % m || m, m), viaCycle(a, e + 1, m)],
        0,
        m - 1,
      );
      return ask(
        `What is the remainder when ${a}<sup>${M.sup(b, c)}</sup> is divided by ${m}?`,
        ch,
        [
          `Because ${m} is prime and doesn't divide ${a}, ${M.sup(a, m - 1)} leaves remainder 1 (Fermat's little theorem). So only the exponent's remainder on division by ${m - 1} matters.`,
          `${M.sup(b, c)} = ${N(b ** c)}, which leaves remainder ${e} on division by ${m - 1}.`,
          `${M.sup(a, e || m - 1)} leaves remainder <b>${ch.answer}</b> when divided by ${m}.`,
        ],
        { kind: 'tower' as const, a, b, c, m },
      );
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'power') return same(q, N(Number(bpow(BigInt(P.a), BigInt(P.n), BigInt(P.m)))));
      if (P.kind === 'last2') return same(q, String(Number(bpow(BigInt(P.a), BigInt(P.n), 100n))).padStart(2, '0'));
      if (P.kind === 'tower') return same(q, N(Number(bpow(BigInt(P.a), BigInt(P.b) ** BigInt(P.c), BigInt(P.m)))));
      if (P.kind === 'sum') {
        let v = 1,
          s = 0;
        for (let i = 1; i <= P.n; i++) {
          v = (v * P.a) % P.m;
          s = (s + v) % P.m;
        }
        return same(q, N(s));
      }
      const fits: number[] = [];
      for (let x = 1; x <= 3000 && fits.length < 400; x++) if (x % P.m1 === P.r1 && x % P.m2 === P.r2) fits.push(x);
      if (P.ask === 'above') return same(q, N(fits.find((x) => x > P.lim)!));
      return same(q, N(fits.filter((x) => x <= P.lim).length));
    },
  });

  type BaseP =
    | { kind: 'digit-sum'; n: number; b: number }
    | { kind: 'find-base'; x: number[]; y: number[] }
    | { kind: 'ends'; n: number; d: number; hi: number }
    | { kind: 'reversed'; m: number; k: number };
  /** the digits of n in base b, most significant first, by repeated division */
  const toBase = (n: number, b: number) => {
    const ds: number[] = [];
    do {
      ds.unshift(n % b);
      n = Math.floor(n / b);
    } while (n > 0);
    return ds;
  };
  const fromBase = (ds: number[], b: number) => ds.reduce((s, d) => s * b + d, 0);
  const numeral = (ds: number[], b: number | string) => M.sub(ds.join(''), b);
  const digitSum = (n: number, b: number) => toBase(n, b).reduce((s, d) => s + d, 0);
  function digitSumQ(rng: Rng) {
    const n = rng.int(200, 3000),
      b = rng.int(3, 9);
    // the digits from the largest power of b down
    let pw = 1;
    while (pw * b <= n) pw *= b;
    const ds: number[] = [];
    for (let left = n; pw >= 1; pw = Math.floor(pw / b)) {
      ds.push(Math.floor(left / pw));
      left %= pw;
    }
    const ans = ds.reduce((s, d) => s + d, 0);
    const ch = ints(rng, ans, [digitSum(n, 10), digitSum(n, b + 1), b > 3 ? digitSum(n, b - 1) : NaN, ans + 1]);
    return ask(
      `When ${N(n)} is written in base ${b}, what is the sum of its digits?`,
      ch,
      [
        `The largest power of ${b} that is at most ${N(n)} is ${M.sup(b, ds.length - 1)} = ${N(b ** (ds.length - 1))}.`,
        `Take out as many of each power as you can, from the largest down: ${N(n)} = ${numeral(ds, b)}.`,
        `${ds.join(' + ')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'digit-sum' as const, n, b },
    );
  }
  /** bases from 2 to 40 in which (x in base b)² = (y in base b) holds with every digit allowed */
  const squareBases = (x: number[], y: number[]) => {
    const out: number[] = [];
    for (let b = 2; b <= 40; b++) if (Math.max(...x, ...y) < b && fromBase(x, b) ** 2 === fromBase(y, b)) out.push(b);
    return out;
  };
  function findBaseQ(rng: Rng) {
    let b = 0,
      x: number[] = [],
      y: number[] = [];
    do {
      b = rng.int(5, 12);
      x = [rng.int(1, Math.min(b - 1, 9)), rng.int(0, Math.min(b - 1, 9))];
      y = toBase(fromBase(x, b) ** 2, b);
    } while (Math.max(...y) > 9 || y.length < 3 || squareBases(x, y).length !== 1);
    const ch = ints(rng, b, [b + 1, b - 1, b + 2, 10], 2);
    const B = V('b');
    return ask(
      `In a certain base ${B}, it is true that ${numeral(x, B)} × ${numeral(x, B)} = ${numeral(y, B)}. What is ${B}?`,
      ch,
      [
        `Write both sides as polynomials in ${B}: ${numeral(x, B)} = ${M.poly(x, 'b')} and ${numeral(y, B)} = ${M.poly(y, 'b')}.`,
        `So (${M.poly(x, 'b')})² = ${M.poly(y, 'b')}. Try bases larger than the biggest digit, ${Math.max(...x, ...y)}.`,
        `${B} = ${b}: ${fromBase(x, b)}² = ${fromBase(y, b)}. The base is <b>${ch.answer}</b>.`,
      ],
      { kind: 'find-base' as const, x, y },
    );
  }
  function endsQ(rng: Rng) {
    let n = 0,
      d = 0,
      hi = 0,
      good: number[] = [];
    do {
      n = rng.int(200, 999);
      d = rng.int(1, 4);
      hi = rng.int(12, 30);
      good = [];
      for (let b = d + 1; b <= hi; b++) if ((n - d) % b === 0) good.push(b);
    } while (good.length < 2);
    let any = 0;
    for (let b = 2; b <= hi; b++) if ((n - d) % b === 0) any++;
    const ch = ints(rng, good.length, [any, tauOf(n - d), good.length + 1, good.length - 1], 0);
    return ask(
      `For how many bases ${V('b')} with 2 ≤ ${V('b')} ≤ ${hi} does the base-${V('b')} numeral for ${n} end in the digit ${d}?`,
      ch,
      [
        `The last digit in base ${V('b')} is the remainder when you divide by ${V('b')}. A digit ${d} also needs ${V('b')} &gt; ${d}.`,
        `So ${V('b')} must divide ${n} − ${d} = ${n - d}, with ${d} &lt; ${V('b')} ≤ ${hi}: ${M.list(good.map((v) => N(v)))}.`,
        `That is <b>${ch.answer}</b> bases.`,
      ],
      { kind: 'ends' as const, n, d, hi },
    );
  }
  /** base pairs (m, k) where exactly one number is a two-digit numeral in base m and its reverse in base k */
  let REVERSED: [number, number, number][] | null = null;
  function reversedPairs(): [number, number, number][] {
    if (REVERSED) return REVERSED;
    const out: [number, number, number][] = [];
    for (let m = 4; m <= 12; m++)
      for (let k = m + 1; k <= 16; k++) {
        const hits: number[] = [];
        for (let p2 = 1; p2 < m; p2++)
          for (let q2 = 1; q2 < m; q2++) if (p2 * m + q2 === q2 * k + p2 && p2 !== q2) hits.push(p2 * m + q2);
        if (hits.length === 1) out.push([m, k, hits[0]!]);
      }
    REVERSED = out;
    return out;
  }
  A.skill<Cq<BaseP>>({
    id: 'amc10.bases',
    title: 'Number bases',
    learn:
      p(
        `<b>In base ${V('b')}, the places are worth 1, ${V('b')}, ${M.sup(V('b'), 2)}, ${M.sup(V('b'), 3)}, …</b> and every digit is less than ${V('b')}. So ${numeral([2, 0, 3], 5)} means 2 × 25 + 0 × 5 + 3 = 53.`,
      ) +
      p(
        `To write a number in base ${V('b')}, take out the largest power of ${V('b')} as many times as you can, then the next power, and so on (or divide by ${V('b')} again and again and read the remainders from the bottom up). The last digit is the remainder on division by ${V('b')}. When the base is unknown, write each numeral as a polynomial in ${V('b')} and solve.`,
      ) +
      example(
        'Example',
        `Find ${V('b')} if ${numeral([1, 3], V('b'))} × 3 = ${numeral([4, 2], V('b'))}. As polynomials, 3(${V('b')} + 3) = 4${V('b')} + 2, so 3${V('b')} + 9 = 4${V('b')} + 2 and ${V('b')} = <b>7</b>. Check: 10 × 3 = 30 = 4 × 7 + 2.`,
      ),
    make(rng) {
      return rng.pick([digitSumQ, findBaseQ, endsQ])(rng);
    },
    challenge(rng) {
      const [m, k, n] = rng.pick(reversedPairs());
      const [p2, q2] = toBase(n, m) as [number, number];
      const ch = ints(rng, n, [q2 * m + p2, p2 * k + q2, 10 * p2 + q2, 10 * q2 + p2]);
      return ask(
        `A positive integer has two digits when it is written in base ${m}. When it is written in base ${k}, it has the same two digits in the opposite order. What is the number in base ten?`,
        ch,
        [
          `Call the digits ${V('p')} and ${V('q')}: ${m}${V('p')} + ${V('q')} = ${k}${V('q')} + ${V('p')}, with 1 ≤ ${V('p')}, ${V('q')} ≤ ${m - 1}.`,
          `So ${m - 1}${V('p')} = ${k - 1}${V('q')}. Since both digits are less than ${m}, the only choice is ${V('p')} = ${p2}, ${V('q')} = ${q2}.`,
          `The number is ${m} × ${p2} + ${q2} = <b>${ch.answer}</b>. Check: in base ${k} it is ${numeral([q2, p2], k)}.`,
        ],
        { kind: 'reversed' as const, m, k },
      );
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'digit-sum') return same(q, N(digitSum(P.n, P.b)));
      if (P.kind === 'find-base') {
        const bs = squareBases(P.x, P.y);
        return bs.length === 1 ? same(q, N(bs[0]!)) : `found ${bs.length} bases`;
      }
      if (P.kind === 'ends') {
        let c = 0;
        for (let b = 2; b <= P.hi; b++) if (toBase(P.n, b).at(-1) === P.d) c++;
        return same(q, N(c));
      }
      // every number with two digits in base m: is its base-k numeral the reverse?
      const hits: number[] = [];
      for (let n = P.m; n < P.m * P.m; n++) {
        const a = toBase(n, P.m),
          b = toBase(n, P.k);
        if (b.length === 2 && a[0] === b[1] && a[1] === b[0] && a[0] !== a[1]) hits.push(n);
      }
      return hits.length === 1 ? same(q, N(hits[0]!)) : `found ${hits.length} numbers`;
    },
  });

  type DioP =
    | { kind: 'ways'; a: number; b: number; n: number }
    | { kind: 'largest'; a: number; b: number }
    | { kind: 'gcd-lcm'; g: number; l: number }
    | { kind: 'three'; c: [number, number, number]; n: number };
  function waysQ(rng: Rng) {
    let a = 0,
      b = 0,
      n = 0,
      sols: number[] = [];
    do {
      [a, b] = rng.sample([3, 4, 5, 6, 7, 8, 9, 10, 12, 15], 2).sort((x, y) => x - y) as [number, number];
      n = rng.int(40, 200);
      sols = [];
      for (let y = 0; y * b <= n; y++) if ((n - y * b) % a === 0) sols.push(y);
    } while (sols.length < 2);
    const step2 = a / gcd(a, b);
    const pos = sols.filter((y) => y > 0 && n - y * b > 0).length;
    const ch = ints(rng, sols.length, [pos, Math.floor(n / (a * b)), sols.length + 1, sols.length - 1], 0);
    const y0 = sols[0]!;
    return ask(
      `A machine sells tokens in packs of ${a} and packs of ${b}. In how many different ways can you buy exactly ${n} tokens? (Buying none of one size is allowed, and only the number of packs of each size matters.)`,
      ch,
      [
        `Solve ${a}${X} + ${b}${Y} = ${n} in whole numbers. The smallest ${Y} that works is ${y0} (then ${X} = ${(n - y0 * b) / a}).`,
        `Adding ${step2} packs of ${b} and removing ${b / gcd(a, b)} packs of ${a} keeps the total the same, so ${Y} = ${sols
          .slice(0, 4)
          .map((v) => N(v))
          .join(', ')}${sols.length > 4 ? ', …' : ''}, as long as ${X} stays at least 0.`,
        `That gives <b>${ch.answer}</b> ways.`,
      ],
      { kind: 'ways' as const, a, b, n },
    );
  }
  function largestQ(rng: Rng) {
    let a = 0,
      b = 0;
    do [a, b] = rng.sample([3, 4, 5, 6, 7, 8, 9, 10, 11, 13], 2).sort((x, y) => x - y) as [number, number];
    while (gcd(a, b) !== 1);
    const ans = a * b - a - b;
    const ch = ints(rng, ans, [a * b - a, a * b - b, ((a - 1) * (b - 1)) / 2, a * b]);
    return ask(
      `In a game, you can score ${a} points or ${b} points on each play. What is the largest total score that is impossible to reach?`,
      ch,
      [
        `Since ${a} and ${b} have no common factor, every large enough total can be made. For two such scores the largest impossible total is ${V('a')}${V('b')} − ${V('a')} − ${V('b')}.`,
        `Check: ${ans} − ${b}${V('k')} is never a multiple of ${a} for ${V('k')} = 0, 1, …, while ${ans + 1} through ${ans + a} can all be made, and adding ${a}s reaches everything above.`,
        `${a} × ${b} − ${a} − ${b} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'largest' as const, a, b },
    );
  }
  function gcdLcmQ(rng: Rng) {
    const g = rng.int(2, 12),
      ps = rng.sample([2, 3, 5, 7], rng.int(2, 3)),
      parts = ps.map((pr) => pr ** rng.int(1, 2)),
      u = parts.reduce((s, v) => s * v, 1),
      l = g * u;
    // each prime power goes wholly to one of the two numbers
    const sums: number[] = [];
    for (let mask = 0; mask < 1 << parts.length; mask++) {
      const s = parts.reduce((acc, v, i) => ((mask >> i) & 1 ? acc * v : acc), 1);
      sums.push(g * (s + u / s));
    }
    const best = Math.min(...sums),
      others = [...new Set(sums)].filter((v) => v !== best).sort((x, y) => x - y);
    const ch = ints(rng, best, [...others, g + l, 2 * g * Math.round(Math.sqrt(u))]);
    return ask(
      `Two positive integers have greatest common divisor ${g} and least common multiple ${N(l)}. What is the smallest possible value of their sum?`,
      ch,
      [
        `Write the numbers as ${g}${V('s')} and ${g}${V('t')} with ${V('s')} and ${V('t')} sharing no factor. Then ${g}${V('s')}${V('t')} = ${N(l)}, so ${V('s')}${V('t')} = ${u} = ${parts.join(' · ')}.`,
        `Each prime power must go entirely to ${V('s')} or to ${V('t')}. To make the sum small, make ${V('s')} and ${V('t')} as close as possible.`,
        `The smallest sum is <b>${ch.answer}</b>.`,
      ],
      { kind: 'gcd-lcm' as const, g, l },
    );
  }
  A.skill<Cq<DioP>>({
    id: 'amc10.diophantine',
    title: 'Linear Diophantine equations and GCD',
    learn:
      p(
        `An equation like 4${X} + 7${Y} = 50 in whole numbers is a <b>linear Diophantine equation</b>. <b>Find one solution, then step: adding ${V('b')}/${V('g')} to ${X} and subtracting ${V('a')}/${V('g')} from ${Y} keeps the total</b>, where ${V('g')} = gcd(${V('a')}, ${V('b')}). Count the steps that keep both numbers in range.`,
      ) +
      p(
        `There is a solution only when gcd(${V('a')}, ${V('b')}) divides the right side. When ${V('a')} and ${V('b')} share no factor, every total above ${V('a')}${V('b')} − ${V('a')} − ${V('b')} can be made. For two numbers with gcd ${V('g')} and lcm ${V('L')}, their product is ${V('g')}${V('L')}.`,
      ) +
      example(
        'Example',
        `Solve 4${X} + 7${Y} = 50 with ${X}, ${Y} ≥ 0. ${Y} = 2 gives ${X} = 9. Stepping ${Y} up by 4 and ${X} down by 7 gives ${Y} = 6, ${X} = 2. The next step makes ${X} negative, so there are <b>2</b> solutions.`,
      ),
    make(rng) {
      return rng.pick([waysQ, largestQ, gcdLcmQ])(rng);
    },
    challenge(rng) {
      let c: [number, number, number],
        n = 0,
        count = 0,
        nonneg = 0;
      do {
        c = rng.sample([2, 3, 4, 5, 6, 7, 9], 3).sort((x, y) => x - y) as [number, number, number];
        n = rng.int(30, 70);
        count = 0;
        nonneg = 0;
        for (let z = 0; z * c[2] <= n; z++)
          for (let y = 0; y * c[1] + z * c[2] <= n; y++) {
            const r = n - y * c[1] - z * c[2];
            if (r % c[0] === 0) {
              nonneg++;
              if (r > 0 && y > 0 && z > 0) count++;
            }
          }
      } while (count < 3);
      const ch = ints(rng, count, [nonneg, count + 1, count - 1, count + 2]);
      return ask(
        `How many ordered triples of positive integers (${X}, ${Y}, ${V('z')}) satisfy ${c[0]}${X} + ${c[1]}${Y} + ${c[2]}${V('z')} = ${n}?`,
        ch,
        [
          `Fix ${V('z')} (it can be 1 up to ${Math.floor((n - c[0] - c[1]) / c[2])}) and count the solutions of ${c[0]}${X} + ${c[1]}${Y} = ${n} − ${c[2]}${V('z')} with ${X}, ${Y} ≥ 1.`,
          `For each value of ${V('z')}, find one ${Y} that makes the rest divisible by ${c[0]}, then step ${Y} by ${c[0] / gcd(c[0], c[1])}.`,
          `Adding the counts over every ${V('z')} gives <b>${ch.answer}</b>.`,
        ],
        { kind: 'three' as const, c, n },
      );
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'ways') {
        let c = 0;
        for (let x = 0; x * P.a <= P.n; x++)
          for (let y = 0; x * P.a + y * P.b <= P.n; y++) if (x * P.a + y * P.b === P.n) c++;
        return same(q, N(c));
      }
      if (P.kind === 'largest') {
        // mark every reachable total, then find the largest gap
        const top = P.a * P.b + P.a + P.b,
          ok = [true];
        for (let t = 1; t <= top; t++) ok[t] = (t >= P.a && ok[t - P.a]!) || (t >= P.b && ok[t - P.b]!);
        let last = -1;
        for (let t = 1; t <= top; t++) if (!ok[t]) last = t;
        return same(q, N(last));
      }
      if (P.kind === 'gcd-lcm') {
        let best = Infinity;
        for (let x = P.g; x <= P.l; x += P.g) {
          if (P.l % x) continue;
          const y = (P.g * P.l) / x;
          if (Number.isInteger(y) && gcd(x, y) === P.g && (x / P.g) * y === P.l) best = Math.min(best, x + y);
        }
        return same(q, N(best));
      }
      let c = 0;
      for (let x = 1; x * P.c[0] < P.n; x++)
        for (let y = 1; x * P.c[0] + y * P.c[1] < P.n; y++) {
          const r = P.n - x * P.c[0] - y * P.c[1];
          if (r > 0 && r % P.c[2] === 0) c++;
        }
      return same(q, N(c));
    },
  });

  /* ---------- Unit 4: geometry ---------- */
  const TRIPLES: readonly [number, number, number][] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [20, 21, 29],
  ];
  /** triangles with whole-number sides and area (none of them right triangles): a, b, c, area */
  const HERON: readonly [number, number, number, number][] = [
    [13, 14, 15, 84],
    [5, 5, 6, 12],
    [5, 5, 8, 12],
    [10, 13, 13, 60],
    [9, 10, 17, 36],
    [11, 13, 20, 66],
    [7, 15, 20, 42],
    [13, 20, 21, 126],
    [12, 17, 25, 90],
    [10, 17, 21, 84],
    [13, 13, 24, 60],
    [4, 13, 15, 24],
    [3, 25, 26, 36],
  ];
  /** 16 × (area)², straight from the three sides */
  const area16 = (a: number, b: number, c: number) => {
    const [A2, B2, C2] = [BigInt(a * a), BigInt(b * b), BigInt(c * c)];
    return 2n * A2 * B2 + 2n * B2 * C2 + 2n * C2 * A2 - A2 * A2 - B2 * B2 - C2 * C2;
  };
  const big = (f: Frac): Big => [BigInt(f[0]), BigInt(f[1])];
  type TriP =
    | { kind: 'heron'; s: [number, number, number]; ask: 'area' | 'altitude' }
    | { kind: 'regular'; side: number; shape: 'triangle' | 'hexagon' }
    | { kind: 'hyp'; a: number; b: number; ask: 'altitude' | 'segment' }
    | { kind: 'inradius' | 'circumradius'; s: [number, number, number] };
  function heronQ(rng: Rng) {
    const [a0, b0, c0, A0] = rng.pick(HERON),
      k = c0 <= 15 && rng.bool() ? 2 : 1;
    const [a, b, c] = [a0 * k, b0 * k, c0 * k],
      A = A0 * k * k,
      s = (a + b + c) / 2;
    const heron = `Heron's formula: ${V('s')} = (${a} + ${b} + ${c}) ÷ 2 = ${s}, and the area is ${M.sqrt(`${s} · ${s - a} · ${s - b} · ${s - c}`)} = ${M.sqrt(N(s * (s - a) * (s - b) * (s - c)))} = ${N(A)}.`;
    if (rng.bool()) {
      const ch = ints(rng, A, [(a * b) / 2, 2 * A, k > 1 ? A0 * k : NaN, (b * c) / 2]);
      return ask(
        `A triangle has side lengths ${a}, ${b}, and ${c}. What is its area?`,
        ch,
        [
          `It isn't a right triangle (${a}² + ${b}² ≠ ${c}²), so ½ × leg × leg won't work.`,
          heron,
          `The area is <b>${ch.answer}</b>.`,
        ],
        { kind: 'heron' as const, s: [a, b, c] as [number, number, number], ask: 'area' as const },
      );
    }
    const ch = fracs(rng, [2 * A, c], [fr(A, c), fr(2 * A, a), fr(2 * A, b), fr(A, s)], 0);
    return ask(
      `A triangle has side lengths ${a}, ${b}, and ${c}. What is the length of the altitude to the side of length ${c}?`,
      ch,
      [
        heron,
        `Area = ½ × base × height, so with base ${c}: height = 2 × ${N(A)} ÷ ${c}.`,
        `The altitude is <b>${ch.answer}</b>.`,
      ],
      { kind: 'heron' as const, s: [a, b, c] as [number, number, number], ask: 'altitude' as const },
    );
  }
  function regularQ(rng: Rng) {
    const t = rng.int(1, 6),
      side = 2 * t,
      hex = rng.bool();
    const ch = hex
      ? rads(
          rng,
          [6 * t * t, 3],
          [
            [3 * t * t, 3],
            [12 * t * t, 3],
            [6 * t * t, 2],
            [4 * t * t, 3],
          ],
        )
      : rads(
          rng,
          [t * t, 3],
          [
            [2 * t * t, 3],
            [4 * t * t, 3],
            [t * t, 2],
            [t * t * 2, 1],
          ],
        );
    return ask(
      hex
        ? `A regular hexagon has perimeter ${12 * t}. What is its area?`
        : `An equilateral triangle has perimeter ${6 * t}. What is its area?`,
      ch,
      [
        `Each side is ${side}.`,
        `An equilateral triangle with side ${V('s')} has height ${F(M.sqrt(3), 2)}${V('s')} and area ${F(M.sqrt(3), 4)}${M.sup(V('s'), 2)}${hex ? `; a regular hexagon is 6 of them` : ''}.`,
        `${hex ? '6 × ' : ''}${F(M.sqrt(3), 4)} × ${side * side} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'regular' as const, side, shape: hex ? ('hexagon' as const) : ('triangle' as const) },
    );
  }
  function hypQ(rng: Rng) {
    const [a0, b0, c0] = rng.pick(TRIPLES),
      k = c0 <= 13 ? rng.int(1, 3) : 1;
    const [a, b, c] = [a0 * k, b0 * k, c0 * k];
    if (rng.bool()) {
      const ch = fracs(rng, [a * b, c], [fr(a + b, 2), fr(c, 2), fr(a * b, 2 * c), fr(b * b, c)], 0);
      return ask(
        `A right triangle has legs of length ${a} and ${b}. What is the length of the altitude to the hypotenuse?`,
        ch,
        [
          `The hypotenuse is ${M.sqrt(`${a}² + ${b}²`)} = ${c}.`,
          `Find the area two ways: ½ × ${a} × ${b} = ½ × ${c} × ${V('h')}.`,
          `${V('h')} = ${a * b} ÷ ${c} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'hyp' as const, a, b, ask: 'altitude' as const },
      );
    }
    const ch = fracs(rng, [a * a, c], [fr(b * b, c), fr(a, 2), fr(a * b, c), fr(c, 2)], 0);
    return ask(
      `A right triangle has legs of length ${a} and ${b}. The altitude to the hypotenuse divides the hypotenuse into two pieces. How long is the shorter piece?`,
      ch,
      [
        `The hypotenuse is ${c}. The altitude makes two smaller triangles similar to the whole one.`,
        `The shorter piece ${V('x')} sits next to the shorter leg: ${F(V('x'), a)} = ${F(a, c)}, so ${V('x')} = ${a}² ÷ ${c}.`,
        `${V('x')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'hyp' as const, a, b, ask: 'segment' as const },
    );
  }
  A.skill<Cq<TriP, number | Frac | Rad>>({
    id: 'amc10.triangles',
    title: 'Triangle areas and special right triangles',
    learn:
      p(
        `Know the area tools: ½ × base × height; <b>Heron's formula</b>, area = ${M.sqrt(`${V('s')}(${V('s')} − ${V('a')})(${V('s')} − ${V('b')})(${V('s')} − ${V('c')})`)} with ${V('s')} half the perimeter; and the equilateral triangle, area ${F(M.sqrt(3), 4)}${M.sup(V('s'), 2)}.`,
      ) +
      p(
        `<b>Finding the area two ways</b> gives lengths: once you know a triangle's area, any altitude is 2 × area ÷ its base. In a 30-60-90 triangle the sides are in the ratio 1 : ${M.sqrt(3)} : 2, and in a 45-45-90 triangle 1 : 1 : ${M.sqrt(2)}.`,
      ) +
      example(
        'Example',
        `For sides 13, 14, 15: ${V('s')} = 21, and the area is ${M.sqrt('21 · 8 · 7 · 6')} = ${M.sqrt('7056')} = 84. The altitude to the side of length 14 is 2 × 84 ÷ 14 = <b>12</b>.`,
      ),
    make(rng) {
      return rng.pick([heronQ, regularQ, hypQ])(rng);
    },
    challenge(rng) {
      const [a, b, c, A] = rng.pick(HERON),
        s = (a + b + c) / 2;
      if (rng.bool()) {
        const ch = fracs(rng, [A, s], [fr(A, 2 * s), fr(2 * A, s), fr(a * b * c, 4 * A), fr(A, c)], 0);
        return ask(
          `A triangle has side lengths ${a}, ${b}, and ${c}. What is the radius of the circle inscribed in it?`,
          ch,
          [
            `Heron's formula gives the area: ${V('s')} = ${s}, area = ${M.sqrt(`${s} · ${s - a} · ${s - b} · ${s - c}`)} = ${A}.`,
            `Cut the triangle into three triangles from the incenter, each with height ${V('r')}: area = ${V('r')} × ${V('s')}.`,
            `${V('r')} = ${A} ÷ ${s} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'inradius' as const, s: [a, b, c] as [number, number, number] },
        );
      }
      const ch = fracs(rng, [a * b * c, 4 * A], [fr(a * b * c, 2 * A), fr(A, s), fr(c, 2), fr(a * b * c, 8 * A)], 0);
      return ask(
        `A triangle has side lengths ${a}, ${b}, and ${c}. What is the radius of the circle that passes through all three vertices?`,
        ch,
        [
          `Heron's formula gives the area: ${V('s')} = ${s}, area = ${A}.`,
          `For any triangle, area = ${F(`${V('a')}${V('b')}${V('c')}`, `4${V('R')}`)}, where ${V('R')} is the circumradius.`,
          `${V('R')} = ${a} · ${b} · ${c} ÷ (4 × ${A}) = <b>${ch.answer}</b>.`,
        ],
        { kind: 'circumradius' as const, s: [a, b, c] as [number, number, number] },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'regular') {
        // Heron's formula in floating point, once per equilateral triangle
        const h = P.side * 1.5,
          tri = Math.sqrt(h * (h - P.side) ** 3);
        const want = P.shape === 'hexagon' ? 6 * tri : tri;
        return (Array.isArray(got) && Math.abs(radVal(got as Rad) - want) < 1e-7) || `expected about ${want}`;
      }
      if (P.kind === 'heron' && P.ask === 'area') {
        const [a, b, c] = P.s;
        return (typeof got === 'number' && 16n * BigInt(got) ** 2n === area16(a, b, c)) || 'does not match the sides';
      }
      if (typeof got === 'number' || got.length !== 2) return 'expected a fraction';
      const [n, d] = big(got as Frac);
      if (P.kind === 'heron') {
        const c = BigInt(P.s[2]);
        return 4n * c * c * n * n === area16(...P.s) * d * d || 'altitude does not match the area';
      }
      if (P.kind === 'hyp') {
        const a = BigInt(P.a),
          b = BigInt(P.b);
        if (P.ask === 'altitude')
          return n * n * (a * a + b * b) === a * a * b * b * d * d || 'not the distance to the hypotenuse';
        // the foot of the perpendicular from the right angle, then its distance to the vertex (a, 0)
        const den = a * a + b * b,
          fx2 = a * b * b,
          fy = a * a * b;
        return ((a * den - fx2) ** 2n + fy * fy) * d * d === n * n * den * den || 'not the piece of the hypotenuse';
      }
      // coordinates: A = (0, 0), B = (c, 0), C = (x, y) with |AC| = b and |BC| = a
      const [a, b, c] = P.s.map(BigInt) as [bigint, bigint, bigint];
      const X2 = b * b + c * c - a * a,
        y2: Big = bnorm([4n * b * b * c * c - X2 * X2, 4n * c * c]);
      if (P.kind === 'inradius') {
        // the incenter's height is c·y / (a + b + c)
        const r2 = bmul(bmul(y2, [c * c, 1n]), [1n, (a + b + c) ** 2n]);
        return r2[0] * d * d === n * n * r2[1] || 'not the incenter height';
      }
      // the circumcenter is (c/2, y0) with y0 = (b² − c·x) / (2y); R² = c²/4 + y0²
      const top = a * a + b * b - c * c;
      const y0sq = bmul([top * top, 16n], [y2[1], y2[0]]);
      const R2 = badd([c * c, 4n], y0sq);
      return R2[0] * d * d === n * n * R2[1] || 'not the circumradius';
    },
  });

  type SimP =
    | { kind: 'trapezoid'; m: number; n: number; T: number }
    | { kind: 'corner-square'; a: number; b: number }
    | { kind: 'split'; p: number; q: number; ask: 'altitude' | 'leg' }
    | { kind: 'poles'; a: number; b: number; d: number }
    | { kind: 'hyp-square'; a: number; b: number; c: number };
  /** triangle ABC with DE parallel to BC, D on AB at the fraction t from A */
  function parallelFig(t: number, m: number, n: number) {
    const A0: [number, number] = [110, 15],
      B0: [number, number] = [20, 165],
      C0: [number, number] = [210, 165];
    const at = (P: [number, number], Q: [number, number]) =>
      [P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])] as [number, number];
    const D = at(A0, B0),
      E = at(A0, C0);
    const f = (v: number) => v.toFixed(1);
    const lab = (P: [number, number], s: string, dx: number, dy: number) =>
      `<text x="${f(P[0] + dx)}" y="${f(P[1] + dy)}" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">${s}</text>`;
    const num = (P: [number, number], Q: [number, number], s: string) =>
      `<text x="${f((P[0] + Q[0]) / 2 - 12)}" y="${f((P[1] + Q[1]) / 2 + 4)}" font-size="11" text-anchor="end" fill="currentColor">${s}</text>`;
    const g =
      `<polygon points="${A0} ${B0} ${C0}" fill="none" stroke="currentColor" stroke-width="1.6"/>` +
      `<line x1="${f(D[0])}" y1="${f(D[1])}" x2="${f(E[0])}" y2="${f(E[1])}" stroke="var(--primary, currentColor)" stroke-width="1.8"/>` +
      lab(A0, 'A', 0, -3) +
      lab(B0, 'B', -8, 6) +
      lab(C0, 'C', 8, 6) +
      lab(D, 'D', -10, 2) +
      lab(E, 'E', 10, 2) +
      num(A0, D, N(m)) +
      num(D, B0, N(n));
    return `<svg class="figure" viewBox="-10 0 250 185" width="250" height="185" role="img" aria-label="triangle ABC with segment DE parallel to BC; AD is ${m} and DB is ${n}">${g}</svg>`;
  }
  function trapezoidQ(rng: Rng) {
    let m = 0,
      n = 0;
    do {
      m = rng.int(1, 6);
      n = rng.int(1, 6);
    } while (gcd(m, n) !== 1);
    const L = m + n,
      T = L * L * rng.int(1, 4),
      small = (T * m * m) / (L * L),
      ans = T - small;
    const ch = ints(rng, ans, [(T * n) / L, small, T - (T * m) / L, (T * n * n) / (L * L)]);
    return ask(
      `In triangle ${V('ABC')}, point ${V('D')} lies on ${V('AB')} and point ${V('E')} lies on ${V('AC')} so that ${V('DE')} is parallel to ${V('BC')}, with ${V('AD')} = ${m} and ${V('DB')} = ${n}. The area of triangle ${V('ABC')} is ${N(T)}. What is the area of the trapezoid ${V('DECB')}?${parallelFig(m / L, m, n)}`,
      ch,
      [
        `Triangle ${V('ADE')} is similar to triangle ${V('ABC')} with scale factor ${V('AD')} ÷ ${V('AB')} = ${F(m, L, { raw: true })}.`,
        `Areas scale by the square of the scale factor: area of ${V('ADE')} = ${N(T)} × ${F(m * m, L * L, { raw: true })} = ${N(small)}.`,
        `The trapezoid is the rest: ${N(T)} − ${N(small)} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'trapezoid' as const, m, n, T },
    );
  }
  function cornerSquareQ(rng: Rng) {
    let a = 0,
      b = 0;
    do {
      a = rng.int(3, 15);
      b = rng.int(3, 15);
    } while (a === b || (a * b) % (a + b) === 0);
    const ch = fracs(
      rng,
      [a * b, a + b],
      [fr(a + b, 4), fr(a * b, 2 * (a + b)), fr(Math.min(a, b), 2), fr(a * b, a + b + 1)],
      0,
    );
    return ask(
      `A right triangle has legs of length ${a} and ${b}. A square sits inside it with one corner at the right angle, two sides along the legs, and the opposite corner on the hypotenuse. What is the side length of the square?`,
      ch,
      [
        `Put the right angle at (0, 0) with the legs on the axes. The hypotenuse is the line ${F(X, a)} + ${F(Y, b)} = 1.`,
        `The square's far corner is (${V('s')}, ${V('s')}), so ${F(V('s'), a)} + ${F(V('s'), b)} = 1, giving ${V('s')} · ${F(a + b, a * b, { raw: true })} = 1.`,
        `${V('s')} = ${F(a * b, a + b, { raw: true })} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'corner-square' as const, a, b },
    );
  }
  function splitQ(rng: Rng) {
    const [a, b, c] = rng.pick(TRIPLES.slice(0, 3)),
      k = rng.int(1, 3),
      p2 = a * a * k,
      q2 = b * b * k,
      leg = rng.bool();
    const ans = leg ? a * c * k : a * b * k;
    const ch = leg
      ? ints(rng, ans, [a * b * k, (p2 + q2) / 2, p2 + q2, b * c * k])
      : ints(rng, ans, [(p2 + q2) / 2, q2 - p2, Math.round(Math.sqrt(p2 * p2 + q2 * q2)), a * c * k]);
    return ask(
      `In a right triangle, the altitude from the right angle divides the hypotenuse into pieces of length ${N(p2)} and ${N(q2)}. What is the length of ${leg ? 'the shorter leg' : 'that altitude'}?`,
      ch,
      [
        `The altitude splits the triangle into two triangles similar to each other and to the whole triangle.`,
        leg
          ? `The shorter leg ${V('x')} is next to the piece ${N(p2)}: ${F(V('x'), N(p2))} = ${F(N(p2 + q2), V('x'))}, so ${M.sup(V('x'), 2)} = ${N(p2)} × ${N(p2 + q2)} = ${N(ans * ans)}.`
          : `From the similar triangles, ${F(V('h'), N(p2))} = ${F(N(q2), V('h'))}, so ${M.sup(V('h'), 2)} = ${N(p2)} × ${N(q2)} = ${N(ans * ans)}.`,
        `The length is <b>${ch.answer}</b>.`,
      ],
      { kind: 'split' as const, p: p2, q: q2, ask: leg ? ('leg' as const) : ('altitude' as const) },
    );
  }
  /** solves a1·x + b1·y = c1, a2·x + b2·y = c2 exactly (Cramer's rule); null when the lines are parallel */
  const solve2 = (a1: number, b1: number, c1: number, a2: number, b2: number, c2: number): [Frac, Frac] | null => {
    const det = a1 * b2 - a2 * b1;
    return det === 0 ? null : [fr(c1 * b2 - c2 * b1, det), fr(a1 * c2 - a2 * c1, det)];
  };
  A.skill<Cq<SimP, number | Frac>>({
    id: 'amc10.similar-triangles',
    title: 'Similar triangles',
    learn:
      p(
        `Triangles with the same angles are <b>similar</b>: their sides are in proportion. A line parallel to one side of a triangle cuts off a smaller similar triangle, and the altitude from the right angle of a right triangle splits it into two triangles similar to the whole.`,
      ) +
      p(
        `<b>If the scale factor is ${V('k')}, lengths multiply by ${V('k')} and areas by ${M.sup(V('k'), 2)}.</b> Set up proportions by matching corresponding sides, and look for a coordinate setup when a shape (a square, a crossing wire) touches several sides.`,
      ) +
      example(
        'Example',
        `In triangle ABC with area 50, DE is parallel to BC and AD : DB = 3 : 2. Triangle ADE has scale factor ${F(3, 5)}, so its area is 50 × ${F(9, 25)} = 18, and trapezoid DECB has area 50 − 18 = <b>32</b>.`,
      ),
    make(rng) {
      return rng.pick([trapezoidQ, cornerSquareQ, splitQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        let a = 0,
          b = 0;
        do {
          a = rng.int(3, 20);
          b = rng.int(3, 20);
        } while (a === b || (a * b) % (a + b) === 0);
        const d = rng.int(5, 30);
        const ch = fracs(
          rng,
          [a * b, a + b],
          [fr(a + b, 2), fr(a * b, 2 * (a + b)), fr(Math.abs(a - b), 2), fr(a * b, a + b + d)],
          0,
        );
        return ask(
          `Two vertical poles of heights ${a} and ${b} stand ${d} apart on flat ground. A wire runs from the top of each pole to the bottom of the other. How high above the ground do the wires cross?`,
          ch,
          [
            `Let the wires cross at height ${V('h')}, a distance ${V('x')} from the first pole. Similar triangles with each pole give ${F(V('h'), b)} = ${F(V('x'), d)} and ${F(V('h'), a)} = ${F(`${d} − ${V('x')}`, d)}.`,
            `Add them: ${F(V('h'), a)} + ${F(V('h'), b)} = 1, so the distance ${d} drops out.`,
            `${V('h')} = ${F(`${a} · ${b}`, `${a} + ${b}`)} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'poles' as const, a, b, d },
        );
      }
      const [a0, b0, c0] = rng.pick(TRIPLES),
        k = c0 <= 13 ? rng.int(1, 2) : 1,
        [a, b, c] = [a0 * k, b0 * k, c0 * k];
      const ch = fracs(
        rng,
        [a * b * c, c * c + a * b],
        [fr(a * b, a + b), fr(a * b, c), fr(a * b * c, c * c + 2 * a * b), fr(c, 3)],
        0,
      );
      return ask(
        `A right triangle has legs ${a} and ${b}. A square is placed inside it with one side on the hypotenuse and its other two corners on the legs. What is the side length of the square?`,
        ch,
        [
          `The hypotenuse is ${c}, and the altitude to it is ${a} · ${b} ÷ ${c} = ${fx(fr(a * b, c))}.`,
          `The triangle above the square (between the square and the right angle) is similar to the whole triangle, with the square's side as its base and height ${fx(fr(a * b, c))} − ${V('s')}: ${F(V('s'), c)} = ${F(`${fx(fr(a * b, c))} − ${V('s')}`, fx(fr(a * b, c)))}.`,
          `Solve: ${V('s')} = ${F(`${a} · ${b} · ${c}`, `${c}² + ${a} · ${b}`)} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'hyp-square' as const, a, b, c },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'trapezoid') {
        // coordinates scaled by L = m + n: B(0, 0), C(L, 0), A(0, 2T·L); D and E sit n/L of the way up
        const L = P.m + P.n,
          pts: [number, number][] = [
            [0, 0],
            [L, 0],
            [P.m, 2 * P.T * P.n],
            [0, 2 * P.T * P.n],
          ];
        let twice = 0;
        for (let i = 0; i < 4; i++) {
          const [x1, y1] = pts[i]!,
            [x2, y2] = pts[(i + 1) % 4]!;
          twice += x1 * y2 - x2 * y1;
        }
        return (typeof got === 'number' && got * 2 * L * L === Math.abs(twice)) || 'does not match the shoelace area';
      }
      if (P.kind === 'split') {
        if (typeof got !== 'number') return 'expected a number';
        // hypotenuse from (−p, 0) to (q, 0), foot at the origin; the apex (0, y) must make a right angle
        const y2 = P.ask === 'altitude' ? got * got : got * got - P.p * P.p;
        return (y2 > 0 && y2 === P.p * P.q) || 'the angle at the apex is not right';
      }
      if (typeof got === 'number') return 'expected a fraction';
      const [n, d] = got;
      if (P.kind === 'corner-square') return n * (P.a + P.b) === d * P.a * P.b || 'the corner is not on the hypotenuse';
      if (P.kind === 'poles') {
        // wire 1 from (0, a) to (d, 0): a·x + d·y = a·d; wire 2 from (0, 0) to (d, b): b·x − d·y = 0
        const hit = solve2(P.a, P.d, P.a * P.d, P.b, -P.d, 0);
        return (hit != null && feq(hit[1], [n, d])) || 'not where the wires cross';
      }
      // right angle at the origin, legs on the axes; the square's base corners on the legs are (ta, 0) and (0, tb)
      // with t = s/c, and its far corner (ta + s·b/c, s·a/c) must lie on the hypotenuse x/a + y/b = 1
      const s: Big = [BigInt(n), BigInt(d)],
        [a, b, c] = [BigInt(P.a), BigInt(P.b), BigInt(P.c)];
      const xFar = badd(bmul(s, [a, c]), bmul(s, [b, c])),
        yFar = bmul(s, [a, c]);
      const onLine = badd(bmul(xFar, [1n, a]), bmul(yFar, [1n, b]));
      return (onLine[0] === 1n && onLine[1] === 1n) || 'the far corner is not on the hypotenuse';
    },
  });

  type CircP =
    | { kind: 'chords'; a1: number; a2: number; D: number; between: boolean }
    | { kind: 'secant'; x: number; y: number; t: number; ask: 'tangent' | 'chord' }
    | { kind: 'angle'; big: number; small: number; inside: boolean }
    | { kind: 'belt'; r1: number; r2: number }
    | { kind: 'incircle'; a: number; b: number; c: number };
  /** radii with two ways to split r² into two squares: [r, [half-chord, distance], …] */
  const CHORD_R: readonly [number, [number, number][]][] = [
    [
      5,
      [
        [3, 4],
        [4, 3],
      ],
    ],
    [
      10,
      [
        [6, 8],
        [8, 6],
      ],
    ],
    [
      13,
      [
        [5, 12],
        [12, 5],
      ],
    ],
    [
      15,
      [
        [9, 12],
        [12, 9],
      ],
    ],
    [
      17,
      [
        [8, 15],
        [15, 8],
      ],
    ],
    [
      25,
      [
        [7, 24],
        [24, 7],
        [15, 20],
        [20, 15],
      ],
    ],
    [
      26,
      [
        [10, 24],
        [24, 10],
      ],
    ],
    [
      29,
      [
        [20, 21],
        [21, 20],
      ],
    ],
  ];
  function chordsQ(rng: Rng) {
    const [r, reps] = rng.pick(CHORD_R);
    const [[a1, d1], [a2, d2]] = rng.sample(reps, 2) as [[number, number], [number, number]];
    const between = rng.bool(),
      D = between ? d1 + d2 : Math.abs(d1 - d2);
    const ch = ints(rng, r, [Math.max(a1, a2), 2 * Math.min(a1, a2), r + 2, r - 2]);
    return ask(
      `Two parallel chords of a circle have lengths ${2 * a1} and ${2 * a2}, and the distance between them is ${D}. The center of the circle lies ${between ? 'between the two chords' : 'outside the strip between the two chords'}. What is the radius of the circle?`,
      ch,
      [
        `The perpendicular from the center bisects each chord. If the center is ${V('u')} from the first chord and ${V('w')} from the second, then ${M.sup(V('r'), 2)} = ${a1}² + ${M.sup(V('u'), 2)} = ${a2}² + ${M.sup(V('w'), 2)}.`,
        `Also ${between ? `${V('u')} + ${V('w')}` : `|${V('u')} − ${V('w')}|`} = ${D}. Solving gives ${V('u')} = ${d1} and ${V('w')} = ${d2}.`,
        `${M.sup(V('r'), 2)} = ${a1}² + ${d1}² = ${r * r}, so the radius is <b>${ch.answer}</b>.`,
      ],
      { kind: 'chords' as const, a1, a2, D, between },
    );
  }
  function secantQ(rng: Rng) {
    let u = 0,
      v = 0;
    do {
      u = rng.int(1, 3);
      v = rng.int(u + 1, 5);
    } while (gcd(u, v) !== 1);
    const k = rng.int(1, 4),
      x = k * u * u,
      y = k * v * v,
      t = k * u * v,
      tangent = rng.bool();
    if (tangent) {
      const ch = ints(rng, t, [(x + y) / 2, y - x, x + y, t + 1]);
      return ask(
        `From a point ${V('P')} outside a circle, a secant meets the circle at ${V('A')} and ${V('B')}, with ${V('PA')} = ${x} and ${V('PB')} = ${y}. A tangent from ${V('P')} touches the circle at ${V('T')}. What is ${V('PT')}?`,
        ch,
        [
          `Power of a point: ${M.sup(V('PT'), 2)} = ${V('PA')} · ${V('PB')}.`,
          `${M.sup(V('PT'), 2)} = ${x} × ${y} = ${N(t * t)}.`,
          `${V('PT')} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'secant' as const, x, y, t, ask: 'tangent' as const },
      );
    }
    const ch = ints(rng, y - x, [y, t - x, t, y + x]);
    return ask(
      `From a point ${V('P')} outside a circle, a tangent touches the circle at ${V('T')}, and ${V('PT')} = ${t}. A secant from ${V('P')} meets the circle first at ${V('A')} and then at ${V('B')}, with ${V('PA')} = ${x}. What is the length of the chord ${V('AB')}?`,
      ch,
      [
        `Power of a point: ${V('PA')} · ${V('PB')} = ${M.sup(V('PT'), 2)} = ${t * t}.`,
        `So ${V('PB')} = ${t * t} ÷ ${x} = ${y}.`,
        `${V('AB')} = ${V('PB')} − ${V('PA')} = ${y} − ${x} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'secant' as const, x, y, t, ask: 'chord' as const },
    );
  }
  function angleQ(rng: Rng) {
    const inside = rng.bool();
    let big = 0,
      small = 0;
    do {
      big = rng.int(10, 75) * 2;
      small = rng.int(5, 60) * 2;
    } while (big + small > 280 || big - small < 20);
    const ans = inside ? (big + small) / 2 : (big - small) / 2;
    const deg = (v: number) => M.deg(v);
    const ch = inside
      ? within(rng, ans, [big + small, (big - small) / 2, big, 180 - ans], 1, 179, deg)
      : within(rng, ans, [big - small, (big + small) / 2, small, 180 - big], 1, 179, deg);
    return ask(
      inside
        ? `Chords ${V('AC')} and ${V('BD')} of a circle cross at a point ${V('E')} inside the circle. Arc ${V('AB')} (the one not containing ${V('C')} or ${V('D')}) measures ${deg(big)}, and arc ${V('CD')} (not containing ${V('A')} or ${V('B')}) measures ${deg(small)}. What is the measure of angle ${V('AEB')}?`
        : `From a point ${V('P')} outside a circle, two secants are drawn. One meets the circle at ${V('A')} and then ${V('B')}; the other meets it at ${V('D')} and then ${V('C')}. The arc ${V('BC')} farther from ${V('P')} measures ${deg(big)}, and the arc ${V('AD')} nearer to ${V('P')} measures ${deg(small)}. What is the measure of angle ${V('APD')}?`,
      ch,
      inside
        ? [
            `An angle formed by two chords crossing inside a circle is half the sum of the arcs it and its vertical angle cut off.`,
            `Angle ${V('AEB')} = ½(${deg(big)} + ${deg(small)}).`,
            `That is <b>${ch.answer}</b>.`,
          ]
        : [
            `An angle formed by two secants from outside the circle is half the difference of the far arc and the near arc.`,
            `Angle ${V('APD')} = ½(${deg(big)} − ${deg(small)}).`,
            `That is <b>${ch.answer}</b>.`,
          ],
      { kind: 'angle' as const, big, small, inside },
    );
  }
  const chordFig = `<svg class="figure" viewBox="0 0 200 170" width="200" height="170" role="img" aria-label="circle with center O, a chord AB, and the perpendicular from O to the midpoint M of AB"><circle cx="100" cy="85" r="70" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="44" y1="127" x2="156" y2="127" stroke="currentColor" stroke-width="1.6"/><line x1="100" y1="85" x2="100" y2="127" stroke="var(--primary, currentColor)" stroke-width="1.6" stroke-dasharray="4 3"/><line x1="100" y1="85" x2="156" y2="127" stroke="currentColor" stroke-width="1.2"/><circle cx="100" cy="85" r="2.5" fill="currentColor"/><text x="100" y="78" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">O</text><text x="38" y="141" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">A</text><text x="162" y="141" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">B</text><text x="100" y="143" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">M</text><text x="134" y="100" font-size="11" font-style="italic" fill="currentColor">r</text></svg>`;
  /** the angle at the corner, in degrees, between the rays to u and to v (floating point) */
  const angleAt = (corner: [number, number], u: [number, number], v: [number, number]) => {
    const a = [u[0] - corner[0], u[1] - corner[1]],
      b = [v[0] - corner[0], v[1] - corner[1]];
    const cos = (a[0]! * b[0]! + a[1]! * b[1]!) / (Math.hypot(a[0]!, a[1]!) * Math.hypot(b[0]!, b[1]!));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  /** where line PQ meets line RS (floating point) */
  const meet = (
    P: [number, number],
    Q: [number, number],
    R: [number, number],
    S: [number, number],
  ): [number, number] => {
    const d = (P[0] - Q[0]) * (R[1] - S[1]) - (P[1] - Q[1]) * (R[0] - S[0]);
    const t = ((P[0] - R[0]) * (R[1] - S[1]) - (P[1] - R[1]) * (R[0] - S[0])) / d;
    return [P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])];
  };
  const onCircle = (deg: number): [number, number] => [
    Math.cos((deg * Math.PI) / 180),
    Math.sin((deg * Math.PI) / 180),
  ];
  A.skill<Cq<CircP>>({
    id: 'amc10.circles',
    title: 'Circles: chords, tangents and angles',
    learn:
      p(
        `<b>The perpendicular from the center to a chord bisects it</b>, so a radius, half a chord, and the distance to the chord form a right triangle. A tangent is perpendicular to the radius at the point where it touches.`,
      ) +
      chordFig +
      p(
        `<b>Power of a point:</b> from an outside point ${V('P')}, (tangent length)² = ${V('PA')} · ${V('PB')} for any secant through ${V('A')} and ${V('B')}. An inscribed angle is half its arc; two chords crossing inside make an angle equal to half the sum of the arcs, and two secants from outside make half the difference.`,
      ) +
      example(
        'Example',
        `A chord of length 24 is 5 away from the center. Half the chord is 12, so the radius is ${M.sqrt('12² + 5²')} = <b>13</b>. From a point 3 outside this circle, a secant through the center has pieces 3 and 3 + 26 = 29, so a tangent from that point has length ${M.sqrt('3 · 29')} = ${M.sqrt(87)}.`,
      ),
    make(rng) {
      return rng.pick([chordsQ, secantQ, angleQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        let m = 0,
          n = 0;
        do {
          m = rng.int(1, 4);
          n = rng.int(1, 5);
        } while (m >= n);
        const k = rng.int(1, 3),
          r1 = k * m * m,
          r2 = k * n * n,
          ans = 2 * k * m * n;
        const ch = ints(rng, ans, [r1 + r2, r2 - r1, k * m * n, 2 * (r1 + r2) - ans]);
        return ask(
          `Two circles with radii ${r1} and ${r2} touch each other, and both rest on a straight line, touching it at points ${V('A')} and ${V('B')}. What is the distance ${V('AB')}?`,
          ch,
          [
            `The centers are ${r1} + ${r2} = ${r1 + r2} apart, and their heights above the line differ by ${r2} − ${r1} = ${r2 - r1}.`,
            `${V('AB')} is the horizontal distance between the centers: ${M.sqrt(`${r1 + r2}² − ${r2 - r1}²`)} = ${M.sqrt(N(ans * ans))}.`,
            `${V('AB')} = <b>${ch.answer}</b> (in general, 2${M.sqrt(`${M.sub(V('r'), 1)}${M.sub(V('r'), 2)}`)}).`,
          ],
          { kind: 'belt' as const, r1, r2 },
        );
      }
      const [a0, b0, c0] = rng.pick(TRIPLES),
        k = c0 <= 17 ? rng.int(1, 3) : 1,
        [a, b, c] = [a0 * k, b0 * k, c0 * k],
        r = (a + b - c) / 2;
      const ch = ints(rng, r, [(a + b + c) / 2, c / 2, (a * b) / c, (a * b) / (a + b + c)]);
      return ask(
        `A circle is inscribed in a right triangle with legs ${a} and ${b}. What is the radius of the circle?`,
        ch,
        [
          `The hypotenuse is ${c}. The two tangent segments from each corner are equal; from the right-angle corner they are each ${V('r')} long.`,
          `So the legs are (${V('r')} + ${V('p')}) and (${V('r')} + ${V('q')}) where ${V('p')} + ${V('q')} = ${c}: ${a} + ${b} = 2${V('r')} + ${c}.`,
          `${V('r')} = (${a} + ${b} − ${c}) ÷ 2 = <b>${ch.answer}</b>.`,
        ],
        { kind: 'incircle' as const, a, b, c },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'chords') {
        // every whole-number radius whose two distances fit
        const fits: number[] = [];
        for (let r = 1; r <= 100; r++) {
          const u2 = r * r - P.a1 * P.a1,
            w2 = r * r - P.a2 * P.a2;
          if (!isSquare(u2) || !isSquare(w2)) continue;
          const u = Math.sqrt(u2),
            w = Math.sqrt(w2);
          if ((P.between ? u + w : Math.abs(u - w)) === P.D) fits.push(r);
        }
        return fits.length === 1 ? got === fits[0] || `expected ${fits[0]}` : `found ${fits.length} radii`;
      }
      if (P.kind === 'secant') {
        // P at the origin, the secant along the x-axis, the center at ((x + y)/2, 3); everything times 4 stays whole
        const y = P.ask === 'tangent' ? P.y : P.x + got,
          R2x4 = (y - P.x) ** 2 + 36,
          PO2x4 = (P.x + y) ** 2 + 36,
          t = P.ask === 'tangent' ? got : P.t;
        return 4 * t * t === PO2x4 - R2x4 || 'tangent length does not match';
      }
      if (P.kind === 'angle') {
        // put the four points on the unit circle and measure the angle
        const gap = (360 - P.big - P.small) / 2;
        if (P.inside) {
          const A0 = onCircle(0),
            B0 = onCircle(P.big),
            C0 = onCircle(P.big + gap),
            D0 = onCircle(P.big + gap + P.small);
          const E = meet(A0, C0, B0, D0);
          return Math.abs(angleAt(E, A0, B0) - got) < 1e-6 || 'measured angle differs';
        }
        // around the circle: A, D (near arc), C, B (far arc)
        const A0 = onCircle(0),
          D0 = onCircle(P.small),
          C0 = onCircle(P.small + gap),
          B0 = onCircle(P.small + gap + P.big);
        const Pt = meet(A0, B0, D0, C0);
        return Math.abs(angleAt(Pt, A0, D0) - got) < 1e-6 || 'measured angle differs';
      }
      if (P.kind === 'belt')
        return got * got + (P.r2 - P.r1) ** 2 === (P.r1 + P.r2) ** 2 || 'centers are not r1 + r2 apart';
      // the center (r, r) must lie inside the triangle (below the hypotenuse b·x + a·y = a·b) and be r away from it
      return (got > 0 && P.a * P.b - (P.b * got + P.a * got) === got * P.c) || 'not tangent to the hypotenuse';
    },
  });

  type CoordP =
    | { kind: 'lines'; m1: number; b1: number; m2: number; b2: number }
    | { kind: 'equidistant'; A: [number, number]; B: [number, number] }
    | { kind: 'river'; A: [number, number]; B: [number, number] }
    | { kind: 'three'; L: [number, number][] };
  const line = (m: number, b: number) => `${Y} = ${M.poly([m, b])}`;
  /** twice the signed area of a polygon with fraction coordinates, exactly */
  const shoelace2 = (pts: [Frac, Frac][]): Big => {
    let s: Big = [0n, 1n];
    pts.forEach(([x1, y1], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length]!;
      s = badd(s, badd(bmul(big(x1), big(y2)), bmul(big(x2), big(y1)).map((v, j) => (j ? v : -v)) as Big));
    });
    return s;
  };
  function linesQ(rng: Rng) {
    const h = rng.int(-4, 4),
      k = rng.int(2, 8),
      m1 = rng.int(1, 4),
      m2 = -rng.int(1, 4);
    const b1 = k - m1 * h,
      b2 = k - m2 * h;
    const base = fr(k * (m1 - m2), -m1 * m2),
      area = fr(base[0] * k, base[1] * 2);
    const ch = fracs(
      rng,
      area,
      [fr(area[0] * 2, area[1]), fr(k * Math.abs(b1 - b2), 2), fr(k * k, 2), fr(base[0], base[1] * 2)],
      0,
    );
    return ask(
      `What is the area of the triangle bounded by the lines ${line(m1, b1)}, ${line(m2, b2)}, and the ${X}-axis?`,
      ch,
      [
        `The lines meet where ${M.poly([m1, b1])} = ${M.poly([m2, b2])}: ${X} = ${h}, ${Y} = ${k}. That is the top vertex, at height ${k}.`,
        `The ${X}-intercepts are ${fx(fr(-b1, m1))} and ${fx(fr(-b2, m2))}, so the base is ${fx(base)}.`,
        `Area = ½ × ${fx(base)} × ${k} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'lines' as const, m1, b1, m2, b2 },
    );
  }
  function equidistantQ(rng: Rng) {
    let A2: [number, number], B2: [number, number];
    do {
      A2 = [rng.int(-6, 6), rng.int(1, 8)];
      B2 = [rng.int(-6, 6), rng.int(-8, 8)];
    } while (A2[0] === B2[0] || B2[1] === 0);
    const [x1, y1] = A2,
      [x2, y2] = B2,
      num = x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1,
      den = 2 * (x2 - x1);
    const ch = fracs(rng, [num, den], [fr(x1 + x2, 2), fr(-num, den), fr(num, x2 - x1), fr(num + 2 * (x2 - x1), den)]);
    return ask(
      `The point (${V('a')}, 0) on the ${X}-axis is the same distance from ${M.pt(x1, y1)} as from ${M.pt(x2, y2)}. What is ${V('a')}?`,
      ch,
      [
        `Set the squared distances equal: (${V('a')} ${M.signed(-x1)})² + ${par(y1)}² = (${V('a')} ${M.signed(-x2)})² + ${par(y2)}².`,
        `The ${M.sup(V('a'), 2)} terms cancel: ${M.term(-2 * x1, 'a')} ${M.signed(x1 * x1 + y1 * y1)} = ${M.term(-2 * x2, 'a')} ${M.signed(x2 * x2 + y2 * y2)}, so ${M.term(den, 'a')} = ${N(num)}.`,
        `${V('a')} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'equidistant' as const, A: A2, B: B2 },
    );
  }
  function riverQ2(rng: Rng) {
    const [p0, q0] = rng.pick(TRIPLES.slice(0, 3)),
      k = rng.int(1, 2),
      swap = rng.bool(),
      dx = (swap ? q0 : p0) * k,
      tot = (swap ? p0 : q0) * k;
    const y1 = rng.int(1, tot - 1),
      y2 = tot - y1,
      x1 = rng.int(-5, 5),
      x2 = x1 + dx * (rng.bool() ? 1 : -1),
      L = Math.hypot(dx, tot);
    const who = rng.pick(NAMES);
    const ch = rads(
      rng,
      [L, 1],
      [
        [1, dx * dx + (y2 - y1) ** 2],
        [y1 + y2 + dx, 1],
        [1, dx * dx + y1 * y1 + y2 * y2],
      ],
    );
    return ask(
      `${who} walks from ${M.pt(x1, y1)} to a straight river along the ${X}-axis, fills a bucket, and then walks to ${M.pt(x2, y2)}. What is the shortest possible total distance?`,
      ch,
      [
        `Reflect the end point across the ${X}-axis to ${M.pt(x2, -y2)}. Any path to the river and then to ${M.pt(x2, y2)} has the same length as the path to the river and then to the reflection.`,
        `The shortest such path is a straight line from ${M.pt(x1, y1)} to ${M.pt(x2, -y2)}: ${M.sqrt(`${dx}² + ${tot}²`)}.`,
        `The distance is <b>${ch.answer}</b>.`,
      ],
      { kind: 'river' as const, A: [x1, y1] as [number, number], B: [x2, y2] as [number, number] },
    );
  }
  A.skill<Cq<CoordP, Frac | Rad>>({
    id: 'amc10.coordinates',
    title: 'Coordinate geometry',
    learn:
      p(
        `Coordinates turn geometry into algebra. The distance from (${M.sub(V('x'), 1)}, ${M.sub(V('y'), 1)}) to (${M.sub(V('x'), 2)}, ${M.sub(V('y'), 2)}) is ${M.sqrt(`(${M.sub(V('x'), 2)} − ${M.sub(V('x'), 1)})² + (${M.sub(V('y'), 2)} − ${M.sub(V('y'), 1)})²`)}, and two lines meet where their equations agree.`,
      ) +
      p(
        `For an area, find the vertices first, then use ½ × base × height when a side lies on an axis, or the <b>shoelace formula</b>: area = ½ |${M.sub(V('x'), 1)}${M.sub(V('y'), 2)} − ${M.sub(V('x'), 2)}${M.sub(V('y'), 1)} + ${M.sub(V('x'), 2)}${M.sub(V('y'), 3)} − ${M.sub(V('x'), 3)}${M.sub(V('y'), 2)} + …|. <b>For a shortest path that must touch a line, reflect across the line</b> and draw a straight segment.`,
      ) +
      example(
        'Example',
        `The lines ${line(2, 4)} and ${line(-1, 7)} meet at (1, 6) and cross the ${X}-axis at −2 and 7. The triangle they make with the ${X}-axis has base 9 and height 6, so its area is <b>27</b>.`,
      ),
    make(rng) {
      return rng.pick([linesQ, equidistantQ, riverQ2])(rng);
    },
    challenge(rng) {
      // three lines with whole-number slopes and intercepts, meeting at three whole-number points
      let V1: [number, number], V2: [number, number], V3: [number, number], L: [number, number][];
      for (;;) {
        V1 = [rng.int(-4, 4), rng.int(-4, 4)];
        const m12 = rng.nz(-3, 3),
          m13 = rng.nz(-3, 3),
          d2 = rng.nz(-5, 5),
          d3 = rng.nz(-5, 5);
        V2 = [V1[0] + d2, V1[1] + m12 * d2];
        V3 = [V1[0] + d3, V1[1] + m13 * d3];
        if (d2 === d3 || m12 === m13) continue;
        const m23 = (V3[1] - V2[1]) / (V3[0] - V2[0]);
        if (!Number.isInteger(m23) || m23 === m12 || m23 === m13) continue;
        L = [
          [m12, V1[1] - m12 * V1[0]],
          [m13, V1[1] - m13 * V1[0]],
          [m23, V2[1] - m23 * V2[0]],
        ];
        break;
      }
      const twice = Math.abs((V2[0] - V1[0]) * (V3[1] - V1[1]) - (V3[0] - V1[0]) * (V2[1] - V1[1]));
      const ch = fracs(rng, [twice, 2], [[twice, 1], fr(twice, 4), fr(twice + 2, 2), fr(twice - 2, 2)], 0);
      return ask(
        `What is the area of the triangle whose sides lie on the lines ${line(...L[0]!)}, ${line(...L[1]!)}, and ${line(...L[2]!)}?`,
        ch,
        [
          `Find each pair's crossing point: ${M.pt(...V1)}, ${M.pt(...V2)}, and ${M.pt(...V3)}.`,
          `Shoelace: ½ |(${N(V2[0] - V1[0])})(${N(V3[1] - V1[1])}) − (${N(V3[0] - V1[0])})(${N(V2[1] - V1[1])})| = ½ × ${twice}.`,
          `The area is <b>${ch.answer}</b>.`,
        ],
        { kind: 'three' as const, L },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'river') {
        // shrink the interval around the best touching point on the river
        const [x1, y1] = P.A,
          [x2, y2] = P.B,
          len = (t: number) => Math.hypot(t - x1, y1) + Math.hypot(t - x2, y2);
        let lo = Math.min(x1, x2) - 50,
          hi = Math.max(x1, x2) + 50;
        for (let i = 0; i < 200; i++) {
          const m1 = lo + (hi - lo) / 3,
            m2 = hi - (hi - lo) / 3;
          if (len(m1) < len(m2)) hi = m2;
          else lo = m1;
        }
        return Math.abs(radVal(got as Rad) - len((lo + hi) / 2)) < 1e-6 || 'not the shortest path';
      }
      const [n, d] = got as Frac;
      if (P.kind === 'equidistant') {
        const [[x1, y1], [x2, y2]] = [P.A, P.B];
        return (n - x1 * d) ** 2 + y1 * y1 * d * d === (n - x2 * d) ** 2 + y2 * y2 * d * d || 'distances differ';
      }
      if (P.kind === 'lines') {
        // the vertices from the equations, then the shoelace formula
        const top = solve2(-P.m1, 1, P.b1, -P.m2, 1, P.b2)!;
        const pts: [Frac, Frac][] = [[fr(-P.b1, P.m1), [0, 1]], [fr(-P.b2, P.m2), [0, 1]], top];
        const s = shoelace2(pts);
        return (s[0] < 0n ? -s[0] : s[0]) * BigInt(d) === 2n * BigInt(n) * s[1] || 'shoelace area differs';
      }
      // Heron's formula on the three crossing points, in floating point
      const [l1, l2, l3] = P.L as [[number, number], [number, number], [number, number]];
      const cross = (u: [number, number], w: [number, number]) => {
        const x = (w[1] - u[1]) / (u[0] - w[0]);
        return [x, u[0] * x + u[1]] as [number, number];
      };
      const [p1, p2, p3] = [cross(l1, l2), cross(l1, l3), cross(l2, l3)];
      const a = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]),
        b = Math.hypot(p2[0] - p3[0], p2[1] - p3[1]),
        c = Math.hypot(p1[0] - p3[0], p1[1] - p3[1]),
        s = (a + b + c) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
      return Math.abs(fv([n, d]) - area) < 1e-6 || `expected about ${area}`;
    },
  });

  /* ---------- Unit 5: sequences and series ---------- */
  const fadd = (a: Frac, b: Frac): Frac => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  const fmul = (a: Frac, b: Frac): Frac => fr(a[0] * b[0], a[1] * b[1]);
  const fdiv = (a: Frac, b: Frac): Frac => fr(a[0] * b[1], a[1] * b[0]);
  type ArGeoP =
    | { kind: 'arith'; i: number; ti: number; j: number; tj: number; n: number; sum: boolean }
    | { kind: 'geo'; i: number; ti: number; j: number; tj: number; n: number }
    | { kind: 'mixed'; m: number; k: number }
    | { kind: 'infinite'; S: Frac; T: Frac };
  function arithQ(rng: Rng) {
    const a1 = rng.int(-20, 20),
      d = rng.nz(-6, 6),
      i = rng.int(2, 8),
      j = i + rng.int(2, 7),
      sum = rng.bool(),
      n = sum ? rng.int(10, 40) : rng.int(20, 60);
    const t = (k: number) => a1 + (k - 1) * d;
    const S = (k: number) => (k * (2 * a1 + (k - 1) * d)) / 2;
    const [ti, tj] = [t(i), t(j)];
    const ans = sum ? S(n) : t(n);
    const wrong = sum
      ? [n * t(n), S(n - 1), S(n + 1), (n * (a1 + t(n + 1))) / 2]
      : [a1 + n * d, t(n) + d, t(n) - d, a1 + (n - 1) * (tj - ti)];
    const ch = ints(rng, ans, wrong, -Infinity);
    return ask(
      `In an arithmetic sequence, the ${M.ordinal(i)} term is ${N(ti)} and the ${M.ordinal(j)} term is ${N(tj)}. What is ${sum ? `the sum of the first ${n} terms` : `the ${M.ordinal(n)} term`}?`,
      ch,
      [
        `From term ${i} to term ${j} is ${j - i} steps of the common difference: ${V('d')} = (${N(tj)} − ${par(ti)}) ÷ ${j - i} = ${N(d)}.`,
        `The first term is ${N(ti)} − ${i - 1} × ${par(d)} = ${N(a1)}${sum ? `, and the ${M.ordinal(n)} term is ${N(a1)} + ${n - 1} × ${par(d)} = ${N(t(n))}` : ''}.`,
        sum
          ? `Sum = ${n} × (first + last) ÷ 2 = ${n} × (${N(a1)} + ${par(t(n))}) ÷ 2 = <b>${ch.answer}</b>.`
          : `The ${M.ordinal(n)} term is ${N(a1)} + ${n - 1} × ${par(d)} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'arith' as const, i, ti, j, tj, n, sum },
    );
  }
  function geoQ(rng: Rng) {
    let a1 = 0,
      r = 0,
      i = 0,
      j = 0,
      n = 0;
    do {
      a1 = rng.nz(-5, 5);
      r = rng.pick([2, 3, -2, -3, 4]);
      i = rng.int(1, 4);
      j = i + rng.pick([1, 3]);
      n = j + rng.int(1, 4);
    } while (Math.abs(a1 * r ** (n - 1)) > 2e6);
    const t = (k: number) => a1 * r ** (k - 1);
    const ch = ints(rng, t(n), [t(n + 1), t(n - 1), -t(n), t(j) * r ** (n - j - 1)], -Infinity);
    return ask(
      `In a geometric sequence, the ${M.ordinal(i)} term is ${N(t(i))} and the ${M.ordinal(j)} term is ${N(t(j))}. What is the ${M.ordinal(n)} term?`,
      ch,
      [
        `From term ${i} to term ${j} you multiply by the ratio ${j - i} time${j - i > 1 ? 's' : ''}: ${j - i > 1 ? M.sup(V('r'), j - i) : V('r')} = ${N(t(j))} ÷ ${par(t(i))} = ${N(r ** (j - i))}, so ${V('r')} = ${N(r)}.`,
        `From term ${j} to term ${n} is ${n - j} more step${n - j > 1 ? 's' : ''}: ${N(t(j))} × ${par(r)}${n - j > 1 ? `<sup>${n - j}</sup>` : ''}.`,
        `The ${M.ordinal(n)} term is <b>${ch.answer}</b>.`,
      ],
      { kind: 'geo' as const, i, ti: t(i), j, tj: t(j), n },
    );
  }
  function mixedQ(rng: Rng) {
    let m = 0,
      d = 0,
      k = 0;
    do {
      m = rng.int(4, 24);
      d = rng.int(1, m - 1);
      k = (m * m) / (m - d) - m - d;
    } while (!Number.isInteger(k) || k < 1 || k > 60);
    const ch = ints(rng, m + d, [m + d + k, m - d, m, m + 2 * d]);
    return ask(
      `Three numbers ${V('a')} &lt; ${V('b')} &lt; ${V('c')} form an arithmetic sequence and add up to ${3 * m}. If ${V('c')} is increased by ${k}, the three numbers form a geometric sequence. What is ${V('c')}?`,
      ch,
      [
        `The middle term of an arithmetic sequence is the average: ${V('b')} = ${3 * m} ÷ 3 = ${m}. Write ${V('a')} = ${m} − ${V('d')} and ${V('c')} = ${m} + ${V('d')}.`,
        `Geometric means ${M.sup(V('b'), 2)} = ${V('a')}(${V('c')} + ${k}): ${m * m} = (${m} − ${V('d')})(${m + k} + ${V('d')}). Try values of ${V('d')} from 1 up: ${V('d')} = ${d}.`,
        `${V('c')} = ${m} + ${d} = <b>${ch.answer}</b>.`,
      ],
      { kind: 'mixed' as const, m, k },
    );
  }
  A.skill<Cq<ArGeoP, number | Frac>>({
    id: 'amc10.arithmetic-geometric',
    title: 'Arithmetic and geometric sequences',
    learn:
      p(
        `<b>An arithmetic sequence adds the same difference ${V('d')} each time</b>: the ${V('n')}th term is ${M.sub(V('a'), 1)} + (${V('n')} − 1)${V('d')}, and the sum of the first ${V('n')} terms is ${V('n')} × (first + last) ÷ 2. <b>A geometric sequence multiplies by the same ratio ${V('r')}</b>: the ${V('n')}th term is ${M.sub(V('a'), 1)}${M.sup(V('r'), `${V('n')} − 1`)}.`,
      ) +
      p(
        `Two known terms give the rest: the gap between them is a whole number of steps. In a three-term arithmetic sequence the middle term is the average of the other two; in a geometric one its square is their product. An infinite geometric series with |${V('r')}| &lt; 1 adds up to ${F(M.sub(V('a'), 1), `1 − ${V('r')}`)}.`,
      ) +
      example(
        'Example',
        `If the 3rd term of an arithmetic sequence is 11 and the 8th is 31, then 5 steps add 20, so ${V('d')} = 4. The first term is 11 − 8 = 3, and the 20th term is 3 + 19 × 4 = <b>79</b>.`,
      ),
    make(rng) {
      return rng.pick([arithQ, geoQ, mixedQ])(rng);
    },
    challenge(rng) {
      let p2 = 0,
        q2 = 0;
      do {
        q2 = rng.int(2, 5);
        p2 = rng.nz(1 - q2, q2 - 1);
      } while (gcd(p2, q2) !== 1);
      const a = rng.int(1, 12),
        S = fr(a * q2, q2 - p2),
        T = fr(a * a * q2 * q2, q2 * q2 - p2 * p2);
      const ch = fracs(rng, [a, 1], [fdiv(T, S), [2 * a, 1], fmul(S, [1, 2]), fadd(S, [-a, 1])], 0);
      return ask(
        `An infinite geometric series has sum ${fx(S)}. The series formed by squaring each of its terms has sum ${fx(T)}. What is the first term of the original series?`,
        ch,
        [
          `With first term ${V('a')} and ratio ${V('r')}: ${F(V('a'), `1 − ${V('r')}`)} = ${fx(S)} and ${F(M.sup(V('a'), 2), `1 − ${M.sup(V('r'), 2)}`)} = ${fx(T)}.`,
          `Divide the second by the first: ${F(V('a'), `1 + ${V('r')}`)} = ${fx(fdiv(T, S))}. Now you know ${V('a')} over (1 − ${V('r')}) and over (1 + ${V('r')}).`,
          `Solving gives ${V('r')} = ${fx(fr(p2, q2))} and ${V('a')} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'infinite' as const, S, T },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'infinite') {
        // put the first term back: r = 1 − a/S, then the squares must add up to T
        const a: Frac = typeof got === 'number' ? [got, 1] : got;
        const r = fadd([1, 1], fmul(fdiv(a, P.S), [-1, 1]));
        if (Math.abs(fv(r)) >= 1) return 'ratio is not between −1 and 1';
        return feq(fdiv(fmul(a, a), fadd([1, 1], fmul(fmul(r, r), [-1, 1]))), P.T) || 'squares do not add up';
      }
      if (P.kind === 'mixed') {
        const cs: number[] = [];
        for (let a = -100; a <= 100; a++)
          for (let d = 1; d <= 100; d++) {
            const b = a + d,
              c = a + 2 * d;
            if (a + b + c === 3 * P.m && b * b === a * (c + P.k)) cs.push(c);
          }
        return cs.length === 1 ? same(q, N(cs[0]!)) : `found ${cs.length} sequences`;
      }
      if (P.kind === 'arith') {
        // search for the first term and difference, then add the terms one by one
        const fits: number[] = [];
        for (let a = -300; a <= 300; a++)
          for (let d = -50; d <= 50; d++)
            if (a + (P.i - 1) * d === P.ti && a + (P.j - 1) * d === P.tj) {
              let s = 0,
                term = a;
              for (let k = 1; k <= P.n; k++) {
                if (k > 1) term += d;
                s += term;
              }
              fits.push(P.sum ? s : term);
            }
        return fits.length === 1 ? same(q, N(fits[0]!)) : `found ${fits.length} sequences`;
      }
      const fits: number[] = [];
      for (let r = -10; r <= 10; r++) {
        if (r === 0 || P.ti % r ** (P.i - 1) !== 0) continue;
        let term = P.ti / r ** (P.i - 1),
          at = 0;
        const seq: number[] = [];
        for (let k = 1; k <= Math.max(P.j, P.n); k++) {
          if (k > 1) term *= r;
          seq[k] = term;
          at = k;
        }
        if (at && seq[P.j] === P.tj) fits.push(seq[P.n]!);
      }
      return fits.length === 1 ? same(q, N(fits[0]!)) : `found ${fits.length} sequences`;
    },
  });

  type TeleP =
    | { kind: 'partial'; m: number; n: number; gap: number }
    | { kind: 'product'; m: number; n: number; form: 'plus' | 'square' }
    | { kind: 'alternating'; n: number; squares: boolean }
    | { kind: 'roots'; a: number; b: number }
    | { kind: 'cubic'; n: number };
  function partialQ(rng: Rng) {
    const m = rng.int(1, 5),
      n = rng.int(10, 60),
      gap = rng.int(1, 2);
    const term = (k: number) => F(1, `${k} · ${k + gap}`);
    const one = (k: number): Frac => [1, k];
    const ans =
      gap === 1
        ? fadd(one(m), [-1, n + 1])
        : fmul([1, 2], fadd(fadd(one(m), one(m + 1)), fadd([-1, n + 1], [-1, n + 2])));
    const wrong: Frac[] =
      gap === 1
        ? [fr(n + 1 - m, m * n), fadd(one(m), [-1, n]), one(m), fadd(one(m + 1), [-1, n + 1])]
        : [
            fmul(ans, [2, 1]),
            fmul([1, 2], fadd(one(m), [-1, n + 2])),
            fmul([1, 2], fadd(one(m), [-1, n + 1])),
            fadd(one(m), [-1, n + 2]),
          ];
    const ch = fracs(rng, ans, wrong, 0);
    return ask(
      `What is the value of ${term(m)} + ${term(m + 1)} + ${term(m + 2)} + ⋯ + ${term(n)}?`,
      ch,
      [
        gap === 1
          ? `Split each term: ${F(1, `${V('k')}(${V('k')} + 1)`)} = ${F(1, V('k'))} − ${F(1, `${V('k')} + 1`)}.`
          : `Split each term: ${F(1, `${V('k')}(${V('k')} + 2)`)} = ½(${F(1, V('k'))} − ${F(1, `${V('k')} + 2`)}).`,
        gap === 1
          ? `Almost everything cancels, leaving ${F(1, m)} − ${F(1, n + 1)}.`
          : `The middle terms cancel, leaving ½(${F(1, m)} + ${F(1, m + 1)} − ${F(1, n + 1)} − ${F(1, n + 2)}).`,
        `The sum is <b>${ch.answer}</b>.`,
      ],
      { kind: 'partial' as const, m, n, gap },
    );
  }
  function productQ(rng: Rng) {
    const plus = rng.bool(),
      m = plus ? rng.int(2, 6) : 2,
      n = rng.int(12, 99);
    const factor = (k: number) => `(1 ${plus ? '+' : '−'} ${F(1, plus ? k : `${k}²`)})`;
    const ans: Frac = plus ? fr(n + 1, m) : fr(n + 1, 2 * n);
    const wrong: Frac[] = plus
      ? [fr(n, m), fr(n + 1, m + 1), fr(n + 2, m), fr(n, m - 1)]
      : [fr(n, 2 * (n + 1)), fr(n + 1, n), fr(n - 1, 2 * n), [1, 2]];
    const ch = fracs(rng, ans, wrong, 0);
    return ask(
      `What is the value of the product ${factor(m)}${factor(m + 1)}${factor(m + 2)} ⋯ ${factor(n)}?`,
      ch,
      plus
        ? [
            `Write each factor as one fraction: 1 + ${F(1, V('k'))} = ${F(`${V('k')} + 1`, V('k'))}.`,
            `The product is ${F(m + 1, m)} · ${F(m + 2, m + 1)} · ${F(m + 3, m + 2)} ⋯ ${F(n + 1, n)}: each numerator cancels the next denominator.`,
            `What's left is ${step(n + 1, m)}<b>${ch.answer}</b>.`,
          ]
        : [
            `Factor each term: 1 − ${F(1, `${V('k')}²`)} = ${F(`${V('k')} − 1`, V('k'))} · ${F(`${V('k')} + 1`, V('k'))}.`,
            `The first fractions multiply to ${F(1, n)} and the second ones to ${F(n + 1, 2)}, since each chain cancels.`,
            `${F(1, n)} × ${F(n + 1, 2)} = <b>${ch.answer}</b>.`,
          ],
      { kind: 'product' as const, m, n, form: plus ? ('plus' as const) : ('square' as const) },
    );
  }
  function alternatingQ(rng: Rng) {
    const n = rng.int(20, 150),
      squares = rng.bool(),
      sgn = n % 2 ? 1 : -1;
    const ans = squares ? (sgn * n * (n + 1)) / 2 : n % 2 ? (n + 1) / 2 : -n / 2;
    const show = (k: number) => (squares ? `${k}²` : N(k));
    const wrong = squares
      ? [-ans, (n * (n + 1)) / 2 - sgn * n, sgn * n * n, ans + sgn * n]
      : [-ans, ans + sgn, sgn * n, ans - sgn];
    const ch = ints(rng, ans, wrong, -Infinity);
    return ask(
      `What is the value of ${show(1)} − ${show(2)} + ${show(3)} − ${show(4)} + ⋯ ${sgn > 0 ? '+' : '−'} ${show(n)}?`,
      ch,
      squares
        ? [
            `Pair the terms: (${V('k')} + 1)² − ${M.sup(V('k'), 2)} = 2${V('k')} + 1, which is ${V('k')} + (${V('k')} + 1).`,
            `So each pair adds up its two bases, and the whole thing is ${sgn > 0 ? '' : '−'}(1 + 2 + ⋯ + ${n})${sgn > 0 ? '' : ''} = ${sgn > 0 ? '' : '−'}${n} × ${n + 1} ÷ 2.`,
            `The value is <b>${ch.answer}</b>.`,
          ]
        : [
            `Pair the terms: (1 − 2) + (3 − 4) + ⋯, each pair is −1.`,
            n % 2
              ? `There are ${(n - 1) / 2} pairs before the last term ${n}: −${(n - 1) / 2} + ${n}.`
              : `There are ${n / 2} pairs, each −1.`,
            `The value is <b>${ch.answer}</b>.`,
          ],
      { kind: 'alternating' as const, n, squares },
    );
  }
  A.skill<Cq<TeleP, number | Frac>>({
    id: 'amc10.telescoping',
    title: 'Sums and telescoping',
    learn:
      p(
        `<b>A telescoping sum is one where each term splits into a difference, so neighboring pieces cancel</b> and only the ends survive. The classic split is ${F(1, `${V('k')}(${V('k')} + 1)`)} = ${F(1, V('k'))} − ${F(1, `${V('k')} + 1`)}; products telescope too, when each numerator cancels the next denominator.`,
      ) +
      p(
        `Write out the first two or three terms and the last one, cross out what cancels, and keep track of exactly which pieces are left at each end. For alternating sums, pair neighboring terms first.`,
      ) +
      example(
        'Example',
        `${F(1, '1 · 2')} + ${F(1, '2 · 3')} + ⋯ + ${F(1, '9 · 10')} = (1 − ${F(1, 2)}) + (${F(1, 2)} − ${F(1, 3)}) + ⋯ + (${F(1, 9)} − ${F(1, 10)}) = 1 − ${F(1, 10)} = <b>${F(9, 10)}</b>.`,
      ),
    make(rng) {
      return rng.pick([partialQ, productQ, alternatingQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        const a = rng.int(1, 5),
          b = rng.int(a + 2, 15),
          ans = b - a;
        const ch = ints(rng, ans, [ans + 1, ans - 1, b + a, b * b - a * a], 1);
        const term = (k: number) => F(1, `${M.sqrt(k)} + ${M.sqrt(k + 1)}`);
        return ask(
          `What is the value of ${term(a * a)} + ${term(a * a + 1)} + ⋯ + ${term(b * b - 1)}?`,
          ch,
          [
            `Rationalize each term: multiply top and bottom by ${M.sqrt(`${V('k')} + 1`)} − ${M.sqrt(V('k'))}. The bottom becomes (${V('k')} + 1) − ${V('k')} = 1.`,
            `So each term is ${M.sqrt(`${V('k')} + 1`)} − ${M.sqrt(V('k'))}, and the sum telescopes to ${M.sqrt(b * b)} − ${M.sqrt(a * a)}.`,
            `${b} − ${a} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'roots' as const, a, b },
        );
      }
      const n = rng.int(8, 40);
      const ans = fr(n * (n + 3), 4 * (n + 1) * (n + 2));
      const ch = fracs(
        rng,
        ans,
        [[1, 4], fr(n * (n + 3), 2 * (n + 1) * (n + 2)), fr(n, 2 * (n + 2)), fr(n * (n + 3), 4 * (n + 2) * (n + 3))],
        0,
      );
      const term = (k: number) => F(1, `${k} · ${k + 1} · ${k + 2}`);
      return ask(
        `What is the value of ${term(1)} + ${term(2)} + ${term(3)} + ⋯ + ${term(n)}?`,
        ch,
        [
          `Split each term: ${F(1, `${V('k')}(${V('k')} + 1)(${V('k')} + 2)`)} = ½(${F(1, `${V('k')}(${V('k')} + 1)`)} − ${F(1, `(${V('k')} + 1)(${V('k')} + 2)`)}).`,
          `The sum telescopes to ½(${F(1, '1 · 2')} − ${F(1, `${n + 1} · ${n + 2}`)}).`,
          `That is <b>${ch.answer}</b>.`,
        ],
        { kind: 'cubic' as const, n },
      );
    },
    verify(q) {
      const P = q.params;
      const got = chosen(q);
      if (got == null) return 'not one of the choices';
      if (P.kind === 'alternating') {
        let s = 0;
        for (let k = 1; k <= P.n; k++) s += (k % 2 ? 1 : -1) * (P.squares ? k * k : k);
        return got === s || `expected ${s}`;
      }
      if (P.kind === 'roots') {
        let s = 0;
        for (let k = P.a * P.a; k < P.b * P.b; k++) s += 1 / (Math.sqrt(k) + Math.sqrt(k + 1));
        return (typeof got === 'number' && Math.abs(got - s) < 1e-6) || `expected about ${s}`;
      }
      if (typeof got === 'number') return 'expected a fraction';
      // add or multiply the terms one at a time, exactly
      let acc: Big = P.kind === 'product' ? [1n, 1n] : [0n, 1n];
      if (P.kind === 'partial') for (let k = P.m; k <= P.n; k++) acc = badd(acc, [1n, BigInt(k * (k + P.gap))]);
      else if (P.kind === 'cubic') for (let k = 1; k <= P.n; k++) acc = badd(acc, [1n, BigInt(k * (k + 1) * (k + 2))]);
      else
        for (let k = P.m; k <= P.n; k++)
          acc = bmul(acc, P.form === 'plus' ? [BigInt(k + 1), BigInt(k)] : [BigInt(k * k - 1), BigInt(k * k)]);
      return bsame(acc, got) || 'the terms add up differently';
    },
  });

  type RecP =
    | { kind: 'period'; a: number; b: number; n: number; sum: boolean }
    | { kind: 'fib'; i: number; ti: number; j: number; tj: number; n: number }
    | { kind: 'halve'; start: number; add: number; n: number }
    | { kind: 'linear'; s: number; r: number; c: number; n: number }
    | { kind: 'plus-k'; s: number; m: number; n: number };
  function periodQ(rng: Rng) {
    let a = 0,
      b = 0;
    do {
      a = rng.nz(-9, 9);
      b = rng.nz(-9, 9);
    } while (a === b || a === -b);
    const cyc = [a, b, b - a, -a, -b, a - b],
      n = rng.int(50, 2026),
      sum = rng.bool();
    const term = (k: number) => cyc[(((k - 1) % 6) + 6) % 6]!;
    const part = (k: number) => cyc.slice(0, k % 6).reduce((s, v) => s + v, 0);
    const ans = sum ? part(n) : term(n);
    const wrong = sum ? [part(n - 1), part(n + 1), part(n + 2), -ans] : [term(n - 1), term(n + 1), -ans, term(n + 2)];
    const ch = ints(rng, ans, wrong, -Infinity);
    return ask(
      `A sequence has ${M.sub(V('a'), 1)} = ${N(a)}, ${M.sub(V('a'), 2)} = ${N(b)}, and ${M.sub(V('a'), V('n'))} = ${M.sub(V('a'), `${V('n')} − 1`)} − ${M.sub(V('a'), `${V('n')} − 2`)} for ${V('n')} ≥ 3. What is ${sum ? `the sum of the first ${N(n)} terms` : M.sub(V('a'), N(n))}?`,
      ch,
      [
        `Write out terms: ${cyc.map((v) => N(v)).join(', ')}, ${N(a)}, ${N(b)}, … The sequence repeats every 6 terms${sum ? ', and each block of 6 adds to 0' : ''}.`,
        `${N(n)} = 6 × ${Math.floor(n / 6)} + ${n % 6}, so ${sum ? (n % 6 === 0 ? 'the full blocks are everything' : n % 6 === 1 ? 'the sum is just the first term' : `the sum is the sum of the first ${n % 6} terms`) : `${M.sub(V('a'), N(n))} = ${M.sub(V('a'), ((n - 1) % 6) + 1)}`}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
      { kind: 'period' as const, a, b, n, sum },
    );
  }
  function fibQ(rng: Rng) {
    const a1 = rng.int(1, 9),
      a2 = rng.int(1, 9),
      seq = [0, a1, a2];
    for (let k = 3; k <= 14; k++) seq.push(seq[k - 1]! + seq[k - 2]!);
    const i = rng.int(3, 5),
      j = i + rng.int(2, 4),
      n = rng.bool() ? 1 : j + rng.int(1, 3);
    const ch = ints(
      rng,
      seq[n]!,
      n === 1 ? [a2, a2 - a1, a1 + 1, seq[3]!] : [seq[n - 1]!, seq[n + 1]!, seq[n]! + a1, seq[n - 1]! + seq[n - 3]!],
      -Infinity,
    );
    return ask(
      `Each term of a sequence after the second is the sum of the two terms before it. The ${M.ordinal(i)} term is ${seq[i]} and the ${M.ordinal(j)} term is ${seq[j]}. What is the ${M.ordinal(n)} term?`,
      ch,
      [
        `Call the ${M.ordinal(i)} and ${M.ordinal(i + 1)} terms ${seq[i]} and ${V('x')}. Then the next terms are ${seq[i]} + ${V('x')}, ${seq[i]} + 2${V('x')}, 2 · ${seq[i]} + 3${V('x')}, …`,
        `Matching the ${M.ordinal(j)} term gives ${V('x')} = ${seq[i + 1]}.`,
        n === 1
          ? `Work backward (each term is the next one minus the one after): the first term is <b>${ch.answer}</b>.`
          : `Keep adding forward to the ${M.ordinal(n)} term: <b>${ch.answer}</b>.`,
      ],
      { kind: 'fib' as const, i, ti: seq[i]!, j, tj: seq[j]!, n },
    );
  }
  function halveQ(rng: Rng) {
    const add = rng.pick([3, 5, 7, 9, 11]),
      start = rng.int(20, 99),
      n = rng.int(40, 400);
    // terms until one repeats, then read the n-th term off the cycle
    const terms = [start],
      at = new Map([[start, 0]]);
    for (;;) {
      const t = terms[terms.length - 1]!,
        nx = t % 2 ? t + add : t / 2;
      if (at.has(nx)) break;
      at.set(nx, terms.length);
      terms.push(nx);
    }
    const last = terms[terms.length - 1]!,
      first = at.get(last % 2 ? last + add : last / 2)!,
      len = terms.length - first;
    const nth = (k: number) => (k - 1 < terms.length ? terms[k - 1]! : terms[first + ((k - 1 - first) % len)]!);
    const ch = ints(rng, nth(n), [nth(n - 1), nth(n + 1), nth(n + 2), nth(n + 3)]);
    return ask(
      `A sequence starts with ${start}. After that, each term is half the previous term if the previous term is even, and the previous term plus ${add} if it is odd. What is the ${M.ordinal(n)} term?`,
      ch,
      [
        `Write out terms: ${terms.slice(0, Math.min(terms.length, 12)).join(', ')}${terms.length > 12 ? ', …' : '.'}`,
        `From term ${first + 1} on, the terms repeat in a cycle of length ${len}: ${terms.slice(first).join(', ')}.`,
        `Find where term ${n} falls in the cycle: <b>${ch.answer}</b>.`,
      ],
      { kind: 'halve' as const, start, add, n },
    );
  }
  A.skill<Cq<RecP>>({
    id: 'amc10.recursive',
    title: 'Recursive sequences and patterns',
    learn:
      p(
        `A recursive sequence gives each term from the ones before it. <b>Write out the first several terms and look for a pattern</b>: many contest sequences repeat in a cycle, so the ${V('n')}th term depends only on the remainder when ${V('n')} is divided by the cycle length.`,
      ) +
      p(
        `When a rule adds a growing amount, such as ${M.sub(V('a'), `${V('n')} + 1`)} = ${M.sub(V('a'), V('n'))} + 2${V('n')}, add up the increases. When two terms are known but not the start, name the unknown term and write the others in terms of it.`,
      ) +
      example(
        'Example',
        `If ${M.sub(V('a'), 1)} = 2, ${M.sub(V('a'), 2)} = 5 and ${M.sub(V('a'), V('n'))} = ${M.sub(V('a'), `${V('n')} − 1`)} − ${M.sub(V('a'), `${V('n')} − 2`)}, the terms are 2, 5, 3, −2, −5, −3, 2, 5, … with cycle length 6. Since 100 = 6 × 16 + 4, ${M.sub(V('a'), 100)} = ${M.sub(V('a'), 4)} = <b>−2</b>.`,
      ),
    make(rng) {
      return rng.pick([periodQ, fibQ, halveQ])(rng);
    },
    challenge(rng) {
      if (rng.bool()) {
        const r = rng.int(2, 3),
          c = rng.nz(-5, 5),
          s = rng.int(1, 9),
          n = rng.int(8, r === 2 ? 16 : 12);
        const close = (k: number) => ((s * (r - 1) + c) * r ** (k - 1) - c) / (r - 1);
        const ch = ints(
          rng,
          close(n),
          [
            s * r ** (n - 1) + c * (n - 1),
            close(n + 1),
            close(n - 1),
            ((s * (r - 1) + c) * r ** n - c) / (r - 1) - close(n),
          ],
          -Infinity,
        );
        return ask(
          `A sequence has ${M.sub(V('a'), 1)} = ${s} and ${M.sub(V('a'), V('n'))} = ${r}${M.sub(V('a'), `${V('n')} − 1`)} ${M.signed(c)} for ${V('n')} ≥ 2. What is ${M.sub(V('a'), n)}?`,
          ch,
          [
            `Find the number that the rule leaves alone: ${V('L')} = ${r}${V('L')} ${M.signed(c)} gives ${V('L')} = ${fx(fr(-c, r - 1))}.`,
            `The distance from ${V('L')} multiplies by ${r} each step: ${M.sub(V('a'), V('n'))} − ${V('L')} = (${s} − ${par(fv(fr(-c, r - 1)))}) · ${M.sup(r, `${V('n')} − 1`)}.`,
            `${M.sub(V('a'), n)} = ${fx(fr(s * (r - 1) + c, r - 1))} · ${M.sup(r, n - 1)} ${M.signed(-fv(fr(-c, r - 1)))} = <b>${ch.answer}</b>.`,
          ],
          { kind: 'linear' as const, s, r, c, n },
        );
      }
      const s = rng.int(1, 20),
        m = rng.int(1, 3),
        n = rng.int(50, 200),
        ans = s + (m * n * (n - 1)) / 2;
      const ch = ints(rng, ans, [
        s + (m * n * (n + 1)) / 2,
        s + (m * (n - 1) * (n - 2)) / 2,
        s + m * n * n,
        s + m * (n - 1),
      ]);
      return ask(
        `A sequence has ${M.sub(V('a'), 1)} = ${s} and ${M.sub(V('a'), `${V('n')} + 1`)} = ${M.sub(V('a'), V('n'))} + ${m === 1 ? '' : m}${V('n')} for ${V('n')} ≥ 1. What is ${M.sub(V('a'), n)}?`,
        ch,
        [
          `Going from ${M.sub(V('a'), 1)} to ${M.sub(V('a'), n)} adds ${m === 1 ? '' : `${m} × `}(1 + 2 + ⋯ + ${n - 1}).`,
          `1 + 2 + ⋯ + ${n - 1} = ${n - 1} × ${n} ÷ 2 = ${N(((n - 1) * n) / 2)}.`,
          `${M.sub(V('a'), n)} = ${s} + ${m === 1 ? '' : `${m} × `}${N(((n - 1) * n) / 2)} = <b>${ch.answer}</b>.`,
        ],
        { kind: 'plus-k' as const, s, m, n },
      );
    },
    verify(q) {
      const P = q.params;
      // run the rule directly, term by term
      let val: number;
      if (P.kind === 'period') {
        const t = [P.a, P.b];
        for (let k = 2; k < P.n; k++) t.push(t[k - 1]! - t[k - 2]!);
        val = P.sum ? t.slice(0, P.n).reduce((s, v) => s + v, 0) : t[P.n - 1]!;
      } else if (P.kind === 'fib') {
        const fits: number[] = [];
        for (let x = -100; x <= 100; x++)
          for (let y = -100; y <= 100; y++) {
            const t = [0, x, y];
            for (let k = 3; k <= Math.max(P.j, P.n); k++) t.push(t[k - 1]! + t[k - 2]!);
            if (t[P.i] === P.ti && t[P.j] === P.tj) fits.push(t[P.n]!);
          }
        if (fits.length !== 1) return `found ${fits.length} sequences`;
        val = fits[0]!;
      } else if (P.kind === 'halve') {
        let t = P.start;
        for (let k = 2; k <= P.n; k++) t = t % 2 ? t + P.add : t / 2;
        val = t;
      } else if (P.kind === 'linear') {
        let t = P.s;
        for (let k = 2; k <= P.n; k++) t = P.r * t + P.c;
        val = t;
      } else {
        let t = P.s;
        for (let k = 1; k < P.n; k++) t += P.m * k;
        val = t;
      }
      return same(q, N(val));
    },
  });

  /* ---------- Percents, ratios and mixtures (the AMC 10's first questions, which need care more than an
     equation) ---------- */
  type PctP =
    | { kind: 'chain'; a: number; b: number }
    | { kind: 'restore'; a: number; b: number }
    | { kind: 'sale'; d: number; t: number; paid: number }
    | { kind: 'mix'; x: number; a: number; b: number; c: number }
    | { kind: 'ratio'; a: number; b: number; k: number; c: number; d: number; join: boolean };
  const pct = (v: number) => M.pct(v);
  /** the whole numbers from a to b */
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  function pctChainQ(rng: Rng) {
    let a = 0,
      b = 0;
    do {
      a = rng.pick([10, 20, 25, 30, 40, 50, 60]);
      b = rng.pick([10, 20, 25, 30, 40, 50]);
    } while (((100 + a) * (100 - b)) % 100 !== 0 || a === b);
    const f = ((100 + a) * (100 - b)) / 100,
      thing = rng.pick(['bike', 'concert ticket', 'pair of shoes', 'video game']);
    const c = ints(rng, f, [100 + a - b, 100 - b, 100 + a - b - 1, 100 - a + b, f + 5], 1, 1, pct);
    return ask(
      `The price of a ${thing} is raised by ${a}%. Later, the new price is lowered by ${b}%. The final price is what percent of the original price?`,
      c,
      [
        `Each change multiplies the price: raising by ${a}% multiplies by ${N((100 + a) / 100)}, and lowering by ${b}% multiplies by ${N((100 - b) / 100)}.`,
        `The ${b}% comes off the higher price, so the two changes do not cancel to ${100 + a - b}%.`,
        `${N((100 + a) / 100)} × ${N((100 - b) / 100)} = ${N(f / 100)}, which is <b>${c.answer}</b> of the original.`,
      ],
      { kind: 'chain' as const, a, b },
    );
  }
  function saleQ(rng: Rng) {
    let d = 0,
      t = 0,
      o = 0;
    do {
      d = rng.pick([10, 15, 20, 25, 30, 40]);
      t = rng.pick([5, 6, 8, 10]);
      o = 4 * rng.int(5, 60);
    } while ((o * (100 - d) * (100 + t)) % 100 !== 0 || d === t);
    const paid = (o * (100 - d) * (100 + t)) / 10000,
      name = rng.pick(NAMES),
      thing = rng.pick(['jacket', 'backpack', 'skateboard', 'tennis racket']);
    const c = ints(
      rng,
      o,
      [Math.round((paid * (100 + d - t)) / 100), Math.round((paid * 100) / (100 - d + t)), Math.round(paid), o + 4],
      1,
      1,
      M.money,
    );
    return ask(
      `A ${thing} is on sale for ${d}% off its original price, and then a ${t}% sales tax is added to the sale price. ${name} pays ${M.money(paid)} in all. What was the original price?`,
      c,
      [
        `Work forward from the original price ${V('p')}: the sale price is ${N((100 - d) / 100)}${V('p')}, and with tax it is ${N((100 - d) / 100)} × ${N((100 + t) / 100)}${V('p')} = ${N(((100 - d) * (100 + t)) / 10000)}${V('p')}.`,
        `Adding back ${d}% and taking off ${t}% of ${M.money(paid)} does not undo it: the percents were taken of different amounts.`,
        `${V('p')} = ${M.money(paid)} ÷ ${N(((100 - d) * (100 + t)) / 10000)} = <b>${c.answer}</b>.`,
      ],
      { kind: 'sale' as const, d, t, paid },
    );
  }
  function mixQ(rng: Rng, hard: boolean) {
    let a = 0,
      b = 0,
      cc = 0,
      x = 0,
      y = 0;
    do {
      a = rng.pick([10, 15, 20, 25, 30, 40]);
      b = rng.pick([50, 60, 70, 75, 80, 90]);
      cc = 5 * rng.int(Math.ceil((a + 5) / 5), Math.floor((b - 5) / 5));
      x = hard ? rng.int(12, 60) : rng.int(2, 20);
      y = (x * (cc - a)) / (b - cc);
    } while (!Number.isInteger(y) || y < 1 || y > (hard ? 120 : 40) || y === x);
    const what = rng.pick(['juice', 'salt', 'sugar']),
      drink = what === 'juice' ? 'fruit drink' : 'solution';
    const c = ints(rng, y, [(x * (cc - a)) / (b - a), (x * (b - cc)) / (cc - a), x, y + 1, y - 1]);
    return ask(
      `How many liters of a ${drink} that is ${b}% ${what} must be mixed with ${x} liters of a ${drink} that is ${a}% ${what} to make a ${drink} that is ${cc}% ${what}?`,
      c,
      [
        `Count the ${what} itself. If ${V('y')} liters are added, the mixture has ${N(a / 100)} × ${x} + ${N(b / 100)}${V('y')} liters of ${what} in ${x} + ${V('y')} liters.`,
        `Set that equal to ${cc}% of the mixture: ${a} × ${x} + ${b}${V('y')} = ${cc}(${x} + ${V('y')}), so ${b - cc}${V('y')} = ${(cc - a) * x}.`,
        `${V('y')} = ${(cc - a) * x} ÷ ${b - cc} = <b>${c.answer}</b> liters.`,
      ],
      { kind: 'mix' as const, x, a, b, c: cc },
    );
  }
  function ratioQ(rng: Rng, hard: boolean) {
    let a = 0,
      b = 0,
      cc = 0,
      d = 0,
      k = 0,
      m = 0;
    const join = hard ? rng.bool() : false;
    do {
      a = rng.int(2, 7);
      b = rng.int(2, 7);
      cc = rng.int(1, 7);
      d = rng.int(2, 8);
      k = rng.int(2, hard ? 24 : 12);
      // k boys leave: (am − k) : bm = c : d; or k girls join: am : (bm + k) = c : d
      m = join ? (cc * k) / (d * a - cc * b) : (d * k) / (d * a - cc * b);
    } while (gcd(a, b) > 1 || gcd(cc, d) > 1 || cc * b >= d * a || !Number.isInteger(m) || m < 2 || (a + b) * m > 200);
    const total = (a + b) * m;
    const c = ints(rng, total, [a * m, b * m, total + k, (a + b) * k, total - k]);
    return ask(
      `At a school club, the ratio of boys to girls is ${a} : ${b}. ${join ? `Then ${k} more girls join the club` : `Then ${k} boys leave the club`}, and the ratio of boys to girls becomes ${cc} : ${d}. How many students were in the club at first?`,
      c,
      [
        `Say there were ${a}${V('m')} boys and ${b}${V('m')} girls at first, for some whole number ${V('m')}.`,
        join
          ? `After the change, ${a}${V('m')} : (${b}${V('m')} + ${k}) = ${cc} : ${d}, so ${d * a}${V('m')} = ${cc * b}${V('m')} + ${cc * k} and ${V('m')} = ${m}.`
          : `After the change, (${a}${V('m')} − ${k}) : ${b}${V('m')} = ${cc} : ${d}, so ${d * a}${V('m')} − ${d * k} = ${cc * b}${V('m')} and ${V('m')} = ${m}.`,
        `At first there were ${a * m} + ${b * m} = <b>${c.answer}</b> students.`,
      ],
      { kind: 'ratio' as const, a, b, k, c: cc, d, join },
    );
  }
  function restoreQ(rng: Rng) {
    let a = 0,
      b = 0,
      r = 0;
    do {
      a = rng.pick([10, 20, 25, 30, 40, 50, 60]);
      b = rng.pick([20, 25, 30, 40, 50, 60]);
      const f = (100 + a) * (100 - b);
      r = (100 * (10000 - f)) / f;
    } while (!Number.isInteger(r) || r <= 0);
    const f = ((100 + a) * (100 - b)) / 100;
    const c = ints(
      rng,
      r,
      [b - a, 100 - f, b, r + 5, r - 5].map((v) => Math.round(v)),
      1,
      1,
      pct,
    );
    return ask(
      `A store raises the price of a coat by ${a}%. A month later, it lowers the new price by ${b}%. By what percent must the store now raise the price to bring it back to the original price?`,
      c,
      [
        `Start with a price of $100. After both changes it is $100 × ${N((100 + a) / 100)} × ${N((100 - b) / 100)} = ${M.money(f)}.`,
        `To get back to $100 the price must go up by ${M.money(100 - f)}, and that is a percent of ${M.money(f)}, not of $100.`,
        `${N(100 - f)} ÷ ${N(f)} = ${N(r / 100)}, a raise of <b>${c.answer}</b>.`,
      ],
      { kind: 'restore' as const, a, b },
    );
  }
  A.skill<Cq<PctP>>({
    id: 'amc10.percents-ratios',
    title: 'Percents, ratios and mixtures',
    learn:
      p(
        `<b>A percent change multiplies.</b> Raising a price by 20% multiplies it by 1.2, and lowering it by 25% multiplies it by 0.75, so the two together multiply by 1.2 × 0.75 = 0.9: the price ends 10% lower, not 5% lower. To undo a change, divide by the same multiplier rather than adding the percent back.`,
      ) +
      p(
        `For a mixture, keep track of the amount of the pure ingredient on its own: the salt in a salt water mix adds up, while the percents do not. For a ratio that changes, give each group ${V('a')}${V('m')} and ${V('b')}${V('m')} for one unknown ${V('m')}, then write the new ratio as an equation.`,
      ) +
      example(
        'Example',
        `A price goes up 25% and then down 20%. The multiplier is 1.25 × 0.8 = 1, so the price is back where it started: <b>100%</b> of the original, even though 25 − 20 = 5.`,
      ),
    make(rng) {
      const kind = rng.pick(['chain', 'sale', 'mix', 'ratio'] as const);
      return kind === 'chain'
        ? pctChainQ(rng)
        : kind === 'sale'
          ? saleQ(rng)
          : kind === 'mix'
            ? mixQ(rng, false)
            : ratioQ(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['restore', 'mix', 'ratio'] as const);
      return kind === 'restore' ? restoreQ(rng) : kind === 'mix' ? mixQ(rng, true) : ratioQ(rng, true);
    },
    verify(q) {
      const P = q.params;
      const found: number[] = [];
      if (P.kind === 'chain') {
        // follow a price of $80 in cents through both changes
        const end = (8000 * (100 + P.a) * (100 - P.b)) / 10000;
        return same(q, pct((end / 8000) * 100));
      }
      if (P.kind === 'restore') {
        for (let r = 1; r <= 500; r++) if ((100 + P.a) * (100 - P.b) * (100 + r) === 1000000) found.push(r);
        return found.length === 1 ? same(q, pct(found[0]!)) : `found ${found.length} raises`;
      }
      if (P.kind === 'sale') {
        for (let o = 1; o <= 2000; o++) if (o * (100 - P.d) * (100 + P.t) === Math.round(P.paid * 10000)) found.push(o);
        return found.length === 1 ? same(q, M.money(found[0]!)) : `found ${found.length} prices`;
      }
      if (P.kind === 'mix') {
        for (let y = 1; y <= 1000; y++) if (P.a * P.x + P.b * y === P.c * (P.x + y)) found.push(y);
        return found.length === 1 ? same(q, N(found[0]!)) : `found ${found.length} amounts`;
      }
      for (let m = 1; m <= 500; m++) {
        const boys = P.a * m,
          girls = P.b * m;
        const [nb, ng] = P.join ? [boys, girls + P.k] : [boys - P.k, girls];
        if (nb * P.d === ng * P.c) found.push(boys + girls);
      }
      return found.length === 1 ? same(q, N(found[0]!)) : `found ${found.length} clubs`;
    },
  });

  /* ---------- Mean, median and mode ---------- */
  type StatP =
    | { kind: 'append'; a: number; b: number; d: number; e: number; askMean: boolean }
    | { kind: 'classes'; m1: number; m2: number; a: number; b: number }
    | { kind: 'mmm'; n: number; mode: number; med: number; mean: number };
  function appendQ(rng: Rng, askMean: boolean) {
    let n = 0,
      mu = 0,
      d = 0,
      e = 0,
      a = 0,
      b = 0;
    do {
      n = rng.int(3, 14);
      mu = rng.int(6, 40);
      d = rng.int(1, 4);
      e = rng.int(1, 4);
      a = mu + d * (n + 1);
      b = mu - e * (n + 1);
    } while (b < 1 || d === e);
    const right = askMean ? mu : n;
    const wrong = askMean
      ? [a - d * n, b + e * n, (a + b) / 2, mu + 1, mu - 1]
      : [n + 1, (a - b) / (d + e), n - 1, (a - b) / (d + e) + 1];
    const c = ints(rng, right, wrong);
    return ask(
      `When the number ${a} is added to a list of numbers, the mean of the list goes up by ${d}. When instead the number ${b} is added to the original list, the mean goes down by ${e}. ${askMean ? 'What is the mean of the original list?' : 'How many numbers are in the original list?'}`,
      c,
      [
        `Let the list have ${V('n')} numbers with mean ${V('m')}. A new number shifts the mean by (new number − ${V('m')}) ÷ (${V('n')} + 1).`,
        `So ${a} − ${V('m')} = ${d === 1 ? '' : d}(${V('n')} + 1) and ${V('m')} − ${b} = ${e === 1 ? '' : e}(${V('n')} + 1). Adding them: ${a - b} = ${d + e}(${V('n')} + 1), so ${V('n')} + 1 = ${n + 1}.`,
        askMean ? `Then ${V('m')} = ${a} − ${d} × ${n + 1} = <b>${c.answer}</b>.` : `${V('n')} = <b>${c.answer}</b>.`,
      ],
      { kind: 'append' as const, a, b, d, e, askMean },
    );
  }
  function classesQ(rng: Rng) {
    let m1 = 0,
      m2 = 0,
      a = 0,
      b = 0;
    do {
      m1 = rng.int(70, 96);
      m2 = rng.int(60, 92);
      a = rng.int(1, 5);
      b = rng.int(1, 5);
    } while (m1 <= m2 || a === b || gcd(a, b) > 1);
    const right = fr(a * m1 + b * m2, a + b);
    const c = fracs(rng, right, [fr(m1 + m2, 2), fr(b * m1 + a * m2, a + b), fr(a * m1 + b * m2, a + b + 1)], m2, m1);
    return ask(
      `The mean score of the students in the morning class was ${m1}, and the mean score of the students in the afternoon class was ${m2}. The ratio of the number of students in the morning class to the number in the afternoon class is ${a} : ${b}. What is the mean score of all the students together?`,
      c,
      [
        `Say the morning class has ${a === 1 ? '' : a}${V('k')} students and the afternoon class has ${b === 1 ? '' : b}${V('k')}.`,
        `Their scores add up to ${m1} × ${a === 1 ? '' : a}${V('k')} + ${m2} × ${b === 1 ? '' : b}${V('k')} = ${a * m1 + b * m2}${V('k')}, over ${a + b}${V('k')} students. The bigger class counts for more, so it is not (${m1} + ${m2}) ÷ 2.`,
        `${step(a * m1 + b * m2, a + b)}<b>${c.answer}</b>.`,
      ],
      { kind: 'classes' as const, m1, m2, a, b },
    );
  }
  /** the largest a list's largest number can be, for n positive whole numbers with this unique mode, median and
      mean (n odd), or NaN when no list fits; `unique` false drops the rule that the mode is unique */
  function mmmBest(n: number, mode: number, med: number, mean: number, unique = true) {
    const S = n * mean,
      mid = (n - 1) / 2,
      xs: number[] = [];
    let best = NaN,
      list: number[] = [];
    const go = (i: number, lo: number, sum: number) => {
      if (i === n - 1) {
        const last = S - sum;
        if (last < lo) return;
        xs.push(last);
        const count = new Map<number, number>();
        for (const v of xs) count.set(v, (count.get(v) || 0) + 1);
        const top = count.get(mode) || 0;
        const ok = unique
          ? [...count].every(([v, k]) => v === mode || k < top)
          : top > 0 && [...count].every(([, k]) => k <= top);
        if (ok && !(last <= best)) {
          best = last;
          list = [...xs];
        }
        xs.pop();
        return;
      }
      if (i === mid && lo > med) return;
      for (let v = i === mid ? med : lo; v <= (i <= mid ? med : med + n); v++) {
        if (sum + v * (n - i) > S) break;
        xs.push(v);
        go(i + 1, v, sum + v);
        xs.pop();
      }
    };
    go(0, 1, 0);
    return { best, list };
  }
  function mmmQ(rng: Rng, n: number) {
    let mode = 0,
      med = 0,
      mean = 0,
      best = NaN;
    do {
      med = rng.int(5, 12);
      mode = rng.int(Math.max(1, med - 5), med);
      mean = med + rng.int(1, n === 5 ? 6 : 4);
      best = mmmBest(n, mode, med, mean).best;
    } while (!(best > med + 2));
    const { list } = mmmBest(n, mode, med, mean),
      loose = mmmBest(n, mode, med, mean, false).best;
    const c = ints(rng, best, [loose, n * mean - mode * (n - 1), best - 1, best + 2, n * mean - med * (n - 1)]);
    return ask(
      `A list of ${n} positive integers has a unique mode of ${mode}, a median of ${med}, and a mean of ${mean}. What is the largest possible value of the greatest number in the list?`,
      c,
      [
        `The numbers add up to ${n} × ${mean} = ${n * mean}. To make the greatest one as large as possible, make all the others as small as the rules allow.`,
        `The middle number is ${med}. The mode ${mode} must appear more often than any other number, so no number above the median can repeat as often as ${mode} does.`,
        `The smallest list that follows every rule is ${list.slice(0, -1).join(', ')} and then ${n * mean} − ${list.slice(0, -1).reduce((s, v) => s + v, 0)} = <b>${c.answer}</b>.`,
      ],
      { kind: 'mmm' as const, n, mode, med, mean },
    );
  }
  A.skill<Cq<StatP, number | Frac>>({
    id: 'amc10.statistics',
    title: 'Mean, median and mode',
    learn:
      p(
        `<b>Work with the total, not the mean.</b> A list of ${V('n')} numbers with mean ${V('m')} adds up to ${V('n')}${V('m')}, and adding one number ${V('x')} changes the mean by (${V('x')} − ${V('m')}) ÷ (${V('n')} + 1). Two groups' combined mean weights each group by its size, so it is the plain average of the two means only when the groups are the same size.`,
      ) +
      p(
        `The median is the middle number once the list is in order, and the mode is the number that appears most often. To make one number as large as possible, keep the total fixed and make every other number as small as the median and mode allow.`,
      ) +
      example(
        'Example',
        `Five positive integers have unique mode 3, median 4 and mean 6, so they add up to 30. The smallest start is 3, 3, 4, then 5 (a second 4 would tie the mode), which leaves 30 − 15 = <b>15</b> for the greatest.`,
      ),
    make(rng) {
      const kind = rng.pick(['append', 'classes', 'mmm'] as const);
      return kind === 'append' ? appendQ(rng, rng.bool()) : kind === 'classes' ? classesQ(rng) : mmmQ(rng, 5);
    },
    challenge(rng) {
      return rng.bool() ? mmmQ(rng, 7) : appendQ(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'append') {
        const fits: number[] = [];
        for (let n = 1; n <= 300; n++) {
          const mu = P.a - P.d * (n + 1);
          // add each number in turn to n copies of the mean and check how the mean moves
          if ((n * mu + P.a) / (n + 1) === mu + P.d && (n * mu + P.b) / (n + 1) === mu - P.e)
            fits.push(P.askMean ? mu : n);
        }
        return fits.length === 1 ? same(q, N(fits[0]!)) : `found ${fits.length} lists`;
      }
      if (P.kind === 'classes') {
        // a real roster: 3 students for each part of the ratio
        const scores = [...Array(3 * P.a).fill(P.m1), ...Array(3 * P.b).fill(P.m2)] as number[];
        const total = scores.reduce((s, v) => s + v, 0);
        const v = chosen(q) as Frac | null;
        return v && v[0] * scores.length === total * v[1] ? true : `expected ${total}/${scores.length}`;
      }
      // every list of positive integers in order, with the last number set by the total
      const S = P.n * P.mean;
      let best = -1;
      const xs: number[] = [];
      const fits = (all: number[]) => {
        if (all[(P.n - 1) / 2] !== P.med) return false;
        const k = (v: number) => all.filter((w) => w === v).length;
        return all.every((v) => v === P.mode || k(v) < k(P.mode));
      };
      const go = (i: number, lo: number, sum: number) => {
        if (i === P.n - 2) {
          // a larger second-to-last value only shrinks the last, so stop at the first list that fits
          for (let v = lo; S - sum - v >= v; v++)
            if (fits([...xs, v, S - sum - v])) {
              best = Math.max(best, S - sum - v);
              break;
            }
          return;
        }
        for (let v = lo; sum + v * (P.n - i) <= S; v++) {
          xs.push(v);
          go(i + 1, v, sum + v);
          xs.pop();
        }
      };
      go(0, 1, 0);
      return best > 0 ? same(q, N(best)) : 'no list fits';
    },
  });

  /* ---------- Logic and strategy ---------- */
  type LogicP =
    | { kind: 'draws'; n: number; pts: number[] }
    | { kind: 'circle'; n: number; most: boolean; says: 'both' | 'one' }
    | { kind: 'stones'; moves: number[]; top: number };
  const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'.split(
    ' ',
  );
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  function soccerDrawsQ(rng: Rng, n: number) {
    const pts = Array.from({ length: n }, () => 0);
    let draws = 0;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const r = rng.int(0, 2);
        if (r === 1) {
          pts[i] = pts[i]! + 1;
          pts[j] = pts[j]! + 1;
          draws++;
        } else pts[r ? i : j] = pts[r ? i : j]! + 3;
      }
    pts.sort((x, y) => y - x);
    const games = (n * (n - 1)) / 2,
      total = pts.reduce((s, v) => s + v, 0);
    const c = ints(rng, draws, [games - draws, total - 2 * games, Math.floor(total / 3), draws + 1, draws - 1], 0);
    return ask(
      `${cap(WORDS[n]!)} soccer teams each play every other team once. A win earns 3 points, a draw earns 1 point for each team, and a loss earns 0 points. At the end, the teams have ${M.list(pts.map(String))} points. How many of the games ended in a draw?`,
      c,
      [
        `There are ${n} × ${n - 1} ÷ 2 = ${games} games. A game with a winner hands out 3 points; a draw hands out only 1 + 1 = 2.`,
        `If every game had a winner there would be 3 × ${games} = ${3 * games} points. There are ${total}, so ${M.plural(3 * games - total, 'point is', 'points are')} missing, one for each draw.`,
        `So <b>${c.answer}</b> ${draws === 1 ? 'game' : 'games'} ended in a draw.`,
      ],
      { kind: 'draws' as const, n, pts },
    );
  }
  /** fewest or most truth-tellers around a table of n, by trying every seating */
  function circleCount(n: number, says: 'both' | 'one', most: boolean) {
    let best = most ? -1 : n + 1;
    for (let mask = 0; mask < 1 << n; mask++) {
      const liar = (i: number) => (mask >> (((i % n) + n) % n)) & 1;
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        const liars = liar(i - 1) + liar(i + 1),
          claim = says === 'both' ? liars === 2 : liars === 1;
        if (claim === !!liar(i)) ok = false;
      }
      if (ok) {
        const t = n - popcount(mask);
        best = most ? Math.max(best, t) : Math.min(best, t);
      }
    }
    return best;
  }
  function circleQ(rng: Rng, hard: boolean) {
    const says = hard ? rng.pick(['both', 'one'] as const) : 'both',
      // with "exactly one", a table of liars always works, so only the most is a question
      most = says === 'one' ? true : rng.bool();
    let n = 0,
      right = 0;
    do {
      n = hard ? rng.int(9, 15) : rng.int(6, 12);
      right = says === 'both' ? (most ? Math.floor(n / 2) : Math.ceil(n / 3)) : circleCount(n, says, most);
    } while (right < 1 || right > n);
    const c = ints(rng, right, [
      Math.floor(n / 3),
      Math.ceil(n / 2),
      most ? Math.ceil(n / 3) : Math.floor(n / 2),
      n - right,
      right + 1,
    ]);
    const quote = says === 'both' ? '“Both of my neighbors are liars.”' : '“Exactly one of my neighbors is a liar.”';
    return ask(
      `${cap(WORDS[n]!)} people sit around a round table. Each of them is either a truth-teller, who always tells the truth, or a liar, who always lies. Every one of them says, ${quote} What is the ${most ? 'greatest' : 'least'} possible number of truth-tellers at the table?`,
      c,
      says === 'both'
        ? [
            'A truth-teller has a liar on each side. A liar’s sentence is false, so a liar sits next to at least one truth-teller.',
            most
              ? 'Truth-tellers can never sit side by side, so at most every other seat holds one.'
              : 'Two truth-tellers never sit together, and every liar needs a truth-teller beside it, so between one truth-teller and the next sit one or two liars.',
            most
              ? `With ${n} seats, at most ${Math.floor(n / 2)} truth-tellers fit, and alternating seats${n % 2 ? ` (with two liars side by side once, since ${n} is odd)` : ''} works: <b>${c.answer}</b>.`
              : `So each truth-teller with the liars after it fills at most 3 seats, and ${n} seats need at least <b>${c.answer}</b> truth-tellers.`,
          ]
        : [
            'A truth-teller has exactly one liar beside it. A liar’s sentence is false, so its two neighbors are both liars or both truth-tellers.',
            'Try short repeating patterns around the table, such as truth-teller, truth-teller, liar, and check every seat, including where the pattern wraps around.',
            `Checking every seating of ${n} people, the ${most ? 'greatest' : 'least'} number of truth-tellers is <b>${c.answer}</b>.`,
          ],
      { kind: 'circle' as const, n, most, says },
    );
  }
  /** wins[k]: the player to move with k stones left can force a win (taking the last stone wins) */
  function winning(moves: number[], top: number) {
    const win: boolean[] = [];
    for (let k = 0; k <= top; k++) win.push(moves.some((m) => m <= k && !win[k - m]));
    return win;
  }
  function stonesQ(rng: Rng, hard: boolean) {
    const moves = hard
        ? rng.pick([
            [1, 3, 4],
            [1, 4],
            [2, 3],
            [1, 3],
            [2, 5],
            [1, 2, 4],
          ])
        : range(1, rng.int(2, 5)),
      top = rng.int(20, hard ? 60 : 50);
    const win = winning(moves, top),
      count = win.slice(1).filter(Boolean).length,
      k = moves[moves.length - 1]!,
      lose = range(1, top).filter((s) => !win[s]),
      period = range(1, 12).find((pd) => range(pd, top).every((s) => win[s] === win[s - pd]))!;
    const c = ints(rng, count, [
      top - count,
      top - Math.floor(top / k),
      top - Math.ceil(top / (k + 1)),
      count + 1,
      count - 1,
    ]);
    const takes = M.list(moves.map(String), 'or');
    return ask(
      `Two players take turns removing stones from a pile. On each turn a player removes ${takes} stones, and a player who cannot move loses; the player who takes the last stone wins. For how many starting piles of 1 to ${top} stones can the first player always win, however the other player plays?`,
      c,
      [
        `Call a pile losing if the player about to move loses with best play. 0 stones is losing; a pile is winning exactly when some move leaves a losing pile.`,
        `Working up from 0, the losing piles are ${lose.slice(0, 5).join(', ')}${lose.length > 5 ? ', …' : ''}: they repeat every ${period} stones.`,
        `Of the piles 1 to ${top}, ${top - count} are losing, so the first player wins from <b>${c.answer}</b> of them.`,
      ],
      { kind: 'stones' as const, moves, top },
    );
  }
  A.skill<Cq<LogicP>>({
    id: 'amc10.logic',
    title: 'Logic and strategy',
    learn:
      p(
        `<b>Count what every step gives out.</b> In a soccer round robin every game gives out 3 points if someone wins and only 2 if it is a draw, so the total points tell you the number of draws. In a truth-teller and liar puzzle, write what each person's sentence means if it is true and if it is false, then see which seatings fit.`,
      ) +
      p(
        `For a game where players take turns, work backward from the end: a position is losing for the player to move when every move leaves a winning position for the other player, and winning when at least one move leaves a losing one. Losing positions usually repeat in a pattern.`,
      ) +
      example(
        'Example',
        `Players take 1, 2 or 3 stones; taking the last stone wins. Piles of 4, 8, 12, … are losing: whatever you take, the other player takes enough to make 4. Of piles 1 to 20, five are losing, so the first player wins from <b>15</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['draws', 'circle', 'stones'] as const);
      return kind === 'draws' ? soccerDrawsQ(rng, 4) : kind === 'circle' ? circleQ(rng, false) : stonesQ(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['draws', 'circle', 'stones'] as const);
      return kind === 'draws' ? soccerDrawsQ(rng, 5) : kind === 'circle' ? circleQ(rng, true) : stonesQ(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'draws') {
        // every result of every game: keep the tournaments that give these points
        const n = P.n,
          pairs: [number, number][] = [];
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
        const want = P.pts.join(','),
          found = new Set<number>();
        for (let code = 0; code < 3 ** pairs.length; code++) {
          const pts = Array.from({ length: n }, () => 0);
          let c = code,
            draws = 0;
          for (const [i, j] of pairs) {
            const r = c % 3;
            c = Math.floor(c / 3);
            if (r === 0) pts[i] = pts[i]! + 3;
            else if (r === 2) pts[j] = pts[j]! + 3;
            else {
              pts[i] = pts[i]! + 1;
              pts[j] = pts[j]! + 1;
              draws++;
            }
          }
          if (pts.sort((x, y) => y - x).join(',') === want) found.add(draws);
        }
        return found.size === 1 ? same(q, N([...found][0]!)) : `found ${found.size} answers`;
      }
      if (P.kind === 'circle') {
        // seat the table one person at a time, as a string of T and L
        let best = P.most ? -1 : P.n + 1;
        const seat = (s: string) => {
          if (s.length === P.n) {
            const fits = [...s].every((who, i) => {
              const left = s[(i + P.n - 1) % P.n],
                right = s[(i + 1) % P.n],
                liars = (left === 'L' ? 1 : 0) + (right === 'L' ? 1 : 0);
              const claim = P.says === 'both' ? liars === 2 : liars === 1;
              return claim === (who === 'T');
            });
            if (fits) {
              const t = [...s].filter((c) => c === 'T').length;
              best = P.most ? Math.max(best, t) : Math.min(best, t);
            }
            return;
          }
          seat(s + 'T');
          seat(s + 'L');
        };
        seat('');
        return same(q, N(best));
      }
      // play every game out with memory, from the top down
      const memo = new Map<number, boolean>();
      const wins = (k: number): boolean => {
        if (!memo.has(k))
          memo.set(
            k,
            P.moves.some((m) => m <= k && !wins(k - m)),
          );
        return memo.get(k)!;
      };
      return same(q, N(range(1, P.top).filter(wins).length));
    },
  });

  /* ---------- Inequalities and absolute value ---------- */
  type IneqP =
    | { kind: 'abs2'; a: number; b: number; c: number }
    | { kind: 'abs3'; pts: number[]; c: number }
    | { kind: 'absmin'; pts: number[] }
    | { kind: 'pi'; p: number; q: number; r: number }
    | { kind: 'diamond'; n: number };
  const absX = (a: number) => (a === 0 ? `|${X}|` : `|${X} ${a > 0 ? '−' : '+'} ${Math.abs(a)}|`);
  function abs2Q(rng: Rng) {
    const a = rng.int(-12, 10),
      b = a + rng.int(2, 12),
      c = rng.int(b - a + 1, b - a + 16);
    const lo = Math.ceil((a + b - c) / 2),
      hi = Math.floor((a + b + c) / 2),
      count = hi - lo + 1;
    const ch = ints(rng, count, [c + 1, c, b - a + 1, 2 * c + 1, count - 1]);
    return ask(
      `How many integers ${X} satisfy ${absX(a)} + ${absX(b)} ≤ ${c}?`,
      ch,
      [
        `${absX(a)} + ${absX(b)} is the total distance from ${X} to ${N(a)} and to ${N(b)} on the number line.`,
        `Between ${N(a)} and ${N(b)} the total is always ${b - a}. Outside, it grows by 2 for each step away, so ${X} can go ${N((c - (b - a)) / 2)} past either end: from ${N((a + b - c) / 2)} to ${N((a + b + c) / 2)}.`,
        `The integers from ${N(lo)} to ${N(hi)}: <b>${ch.answer}</b> of them.`,
      ],
      { kind: 'abs2' as const, a, b, c },
    );
  }
  function abs3Q(rng: Rng) {
    let pts: number[] = [],
      c = 0,
      S = 0;
    do {
      pts = rng.sample(range(-15, 15), 3).sort((x, y) => x - y);
      S = pts[0]! + pts[1]! + pts[2]!;
      // past both outer points: far enough that the ends lie on the outer pieces
      c = pts[2]! - pts[0]! + rng.int(4, 30);
    } while (3 * pts[0]! - S + c < 0 || -(3 * pts[2]!) + S + c < 0);
    const lo = Math.ceil((S - c) / 3),
      hi = Math.floor((S + c) / 3),
      count = hi - lo + 1;
    const ch = ints(rng, count, [Math.floor((2 * c) / 3) + 1, c + 1, Math.floor(c / 2) * 2 + 1, count + 1, count - 1]);
    return ask(
      `How many integers ${X} satisfy ${absX(pts[0]!)} + ${absX(pts[1]!)} + ${absX(pts[2]!)} ≤ ${c}?`,
      ch,
      [
        `The left side is the total distance from ${X} to ${N(pts[0]!)}, ${N(pts[1]!)} and ${N(pts[2]!)}. It is smallest at the middle point, ${N(pts[1]!)}, where it is ${pts[2]! - pts[0]!}.`,
        `To the left of ${N(pts[0]!)} it equals ${N(S)} − 3${X}, and to the right of ${N(pts[2]!)} it equals 3${X} − ${par(S)}. Setting each equal to ${c} gives ${X} from ${N(M.round((S - c) / 3, 2))} to ${N(M.round((S + c) / 3, 2))}.`,
        `The integers from ${N(lo)} to ${N(hi)}: <b>${ch.answer}</b> of them.`,
      ],
      { kind: 'abs3' as const, pts, c },
    );
  }
  function absminQ(rng: Rng, k: number) {
    const pts = rng.sample(range(-12, 20), k).sort((x, y) => x - y);
    const f = (x: number) => pts.reduce((s, v) => s + Math.abs(x - v), 0),
      med = pts[Math.floor((k - 1) / 2)]!,
      right = f(med),
      mean = Math.round(pts.reduce((s, v) => s + v, 0) / k);
    const c = ints(rng, right, [f(mean), pts[k - 1]! - pts[0]!, f(0), right + 2, right - 1], 0);
    return ask(
      `What is the least possible value of ${pts.map(absX).join(' + ')} for a real number ${X}?`,
      c,
      [
        `Each term is the distance from ${X} to one of the points ${M.list(pts.map((v) => N(v)))} on the number line.`,
        `Moving ${X} toward the side with more points lowers the total, so the least total is at the middle point${k % 2 ? '' : 's'}: ${k % 2 ? `${X} = ${N(med)}` : `any ${X} from ${N(pts[k / 2 - 1]!)} to ${N(pts[k / 2]!)}`}, not at the mean.`,
        `At ${X} = ${N(med)} the total is ${pts.map((v) => Math.abs(med - v)).join(' + ')} = <b>${c.answer}</b>.`,
      ],
      { kind: 'absmin' as const, pts },
    );
  }
  function piQ(rng: Rng) {
    let pp = 0,
      qq = 0,
      r = 0,
      lo = 0,
      hi = 0;
    const near = (v: number) => Math.abs(v - Math.round(v)) < 1e-3;
    do {
      pp = rng.int(2, 5);
      qq = rng.int(-9, 9);
      r = rng.int(2, 9);
      lo = (-r * Math.PI - qq) / pp;
      hi = (r * Math.PI - qq) / pp;
    } while (qq === 0 || near(lo) || near(hi));
    const count = Math.floor(hi) - Math.ceil(lo) + 1,
      with3 = Math.floor((3 * r - qq) / pp) - Math.ceil((-3 * r - qq) / pp) + 1;
    const c = ints(rng, count, [with3, 2 * Math.floor((r * Math.PI) / pp) + 1, count + 1, count - 1]);
    return ask(
      `How many integers ${X} satisfy |${pp}${X} ${qq > 0 ? '+' : '−'} ${Math.abs(qq)}| ≤ ${r}π?`,
      c,
      [
        `The inequality means −${r}π ≤ ${pp}${X} ${qq > 0 ? '+' : '−'} ${Math.abs(qq)} ≤ ${r}π. Use π ≈ 3.1416, not 3: ${r}π ≈ ${N(M.round(r * Math.PI, 2))}.`,
        `So ${N(M.round(lo, 2))} ≤ ${X} ≤ ${N(M.round(hi, 2))}, roughly.`,
        `The integers from ${N(Math.ceil(lo))} to ${N(Math.floor(hi))}: <b>${c.answer}</b> of them.`,
      ],
      { kind: 'pi' as const, p: pp, q: qq, r },
    );
  }
  function diamondQ(rng: Rng) {
    const n = rng.int(3, 15),
      right = 2 * n * n + 2 * n + 1;
    const c = ints(rng, right, [(2 * n + 1) ** 2, 2 * n * n + 1, 4 * n + 1, 2 * n * n - 2 * n + 1, right + 4 * n]);
    return ask(
      `How many points (${X}, ${Y}) with integer coordinates satisfy |${X}| + |${Y}| ≤ ${n}?`,
      c,
      [
        `The points make a diamond. Count row by row: in the row ${Y} = ${V('k')}, ${X} runs from −(${n} − |${V('k')}|) to ${n} − |${V('k')}|, which is 2(${n} − |${V('k')}|) + 1 points.`,
        `The middle row has ${2 * n + 1} points, and each row above and below has 2 fewer: ${2 * n + 1}, ${2 * n - 1}, …, 3, 1 on each side.`,
        `${2 * n + 1} + 2(1 + 3 + ⋯ + ${2 * n - 1}) = ${2 * n + 1} + 2 × ${n * n} = <b>${c.answer}</b>.`,
      ],
      { kind: 'diamond' as const, n },
    );
  }
  A.skill<Cq<IneqP>>({
    id: 'amc10.inequalities',
    title: 'Inequalities and absolute value',
    learn:
      p(
        `<b>Read |${X} − ${V('a')}| as a distance:</b> how far ${X} is from ${V('a')} on the number line. A sum of absolute values is a total distance to several points. It is smallest at the middle point (the median), and it grows steadily as ${X} moves out past the end points.`,
      ) +
      p(
        `To solve |${V('a')}${X} + ${V('b')}| ≤ ${V('c')}, write it as −${V('c')} ≤ ${V('a')}${X} + ${V('b')} ≤ ${V('c')} and solve both sides at once. When the bound has π in it, use π ≈ 3.14: rounding π to 3 can lose an integer at each end.`,
      ) +
      example(
        'Example',
        `|${X} − 1| + |${X} − 5| ≤ 8. Between 1 and 5 the total is 4; it reaches 8 two steps past either end, at ${X} = −1 and ${X} = 7. The integers from −1 to 7 make <b>9</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['abs2', 'absmin', 'pi'] as const);
      return kind === 'abs2' ? abs2Q(rng) : kind === 'absmin' ? absminQ(rng, rng.int(3, 4)) : piQ(rng);
    },
    challenge(rng) {
      const kind = rng.pick(['abs3', 'absmin', 'diamond'] as const);
      return kind === 'abs3' ? abs3Q(rng) : kind === 'absmin' ? absminQ(rng, rng.int(5, 6)) : diamondQ(rng);
    },
    verify(q) {
      const P = q.params;
      let count = 0;
      if (P.kind === 'abs2') {
        for (let x = -100; x <= 100; x++) if (Math.abs(x - P.a) + Math.abs(x - P.b) <= P.c) count++;
        return same(q, N(count));
      }
      if (P.kind === 'abs3') {
        for (let x = -200; x <= 200; x++) if (P.pts.reduce((s, v) => s + Math.abs(x - v), 0) <= P.c) count++;
        return same(q, N(count));
      }
      if (P.kind === 'absmin') {
        // the total is made of straight pieces, so its least value is at one of the points; scan finely to be sure
        let least = Infinity;
        for (let x = -40; x <= 40; x += 0.25)
          least = Math.min(
            least,
            P.pts.reduce((s, v) => s + Math.abs(x - v), 0),
          );
        return same(q, N(least));
      }
      if (P.kind === 'pi') {
        for (let x = -100; x <= 100; x++) if (Math.abs(P.p * x + P.q) <= P.r * Math.PI) count++;
        return same(q, N(count));
      }
      for (let x = -P.n; x <= P.n; x++) for (let y = -P.n; y <= P.n; y++) if (Math.abs(x) + Math.abs(y) <= P.n) count++;
      return same(q, N(count));
    },
  });

  /* ---------- Polygons and angles ---------- */
  type PolyP =
    | { kind: 'diagonals'; k: number }
    | { kind: 'inscribed'; n: number; at: [number, number, number] }
    | { kind: 'missing'; sum: number }
    | { kind: 'two'; n: number; m: number };
  const LETTERS = 'ABCDEFGHIJKLMNOPQRST';
  const GON: Record<number, string> = {
    3: 'equilateral triangle',
    4: 'square',
    5: 'pentagon',
    6: 'hexagon',
    7: 'heptagon',
    8: 'octagon',
    9: 'nonagon',
    10: 'decagon',
    12: 'dodecagon',
  };
  const gonName = (n: number) => (n <= 4 ? GON[n]! : `regular ${GON[n] ?? `${n}-gon`}`);
  const interior = (n: number) => (180 * (n - 2)) / n;
  const deg = (v: number) => M.deg(v);
  /** a figure, drawn in the page's text color */
  const fig = (w: number, h: number, label: string, body: string) =>
    `<svg class="figure" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
  const lbl = (x: number, y: number, s: string) =>
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">${s}</text>`;
  function diagonalsQ(rng: Rng) {
    // k + 1 divides 180, so every angle is a whole number of degrees
    const k = rng.pick([2, 3, 4, 5, 8, 9]),
      n = 2 * (k + 1),
      right = (n * (n - 3)) / 2;
    const c = ints(rng, right, [(n * (n - 1)) / 2, n * (n - 3), n - 3, ((n - 1) * (n - 2)) / 2, right + n]);
    return ask(
      `Each interior angle of a regular polygon is ${k} times as large as each of its exterior angles. How many diagonals does the polygon have?`,
      c,
      [
        `An interior angle and the exterior angle beside it make a straight line, 180°. So the exterior angle is 180° ÷ ${k + 1} = ${deg(180 / (k + 1))}.`,
        `The exterior angles of any polygon add up to 360°, so it has 360 ÷ ${N(180 / (k + 1))} = ${n} sides.`,
        `Each of the ${n} corners joins to ${n - 3} others by a diagonal (not itself or its two neighbors), and each diagonal is counted twice: ${n} × ${n - 3} ÷ 2 = <b>${c.answer}</b>.`,
      ],
      { kind: 'diagonals' as const, k },
    );
  }
  function inscribedQ(rng: Rng, hard: boolean) {
    let n = 0,
      at: [number, number, number] = [0, 0, 0],
      arc = 0;
    do {
      n = rng.pick(hard ? [9, 10, 12, 15, 18, 20] : [5, 6, 8, 9, 10, 12]);
      at = rng.sample(range(0, n - 1), 3) as [number, number, number];
      const [i, j, k] = at,
        ccw = (k - i + n) % n,
        inside = (j - i + n) % n < ccw;
      arc = inside ? n - ccw : ccw;
    } while ((180 * arc) % n !== 0 || arc === 0);
    const name = LETTERS.slice(0, n),
      right = (180 * arc) / n,
      [i, j, k] = at;
    const c = ints(
      rng,
      right,
      [interior(n), (360 * arc) / n, 180 - right, right + 180 / n, right - 180 / n].map((v) =>
        Number.isInteger(v) ? v : NaN,
      ),
      1,
      1,
      deg,
    );
    const said = `∠${name[i]}${name[j]}${name[k]}`;
    return ask(
      `${name} is a ${gonName(n)}. What is the degree measure of ${said}?`,
      c,
      [
        `All the corners of a regular polygon lie on one circle, and each of the ${n} sides cuts off an arc of 360° ÷ ${n} = ${deg(360 / n)}.`,
        `${said} is an inscribed angle: it is half the arc from ${name[i]} to ${name[k]} that does not pass through ${name[j]}. That arc spans ${arc} ${arc === 1 ? 'side' : 'sides'}, ${deg((360 * arc) / n)}.`,
        `Half of ${deg((360 * arc) / n)} is <b>${c.answer}</b>.`,
      ],
      { kind: 'inscribed' as const, n, at },
    );
  }
  function missingQ(rng: Rng) {
    const n = rng.int(5, 14),
      x = rng.int(25, 175),
      sum = 180 * (n - 2) - x;
    const c = ints(rng, x, [180 - x, sum % 180, 360 - x, x - 180 + 360 / n, x + 180].map(Math.round), 1, 1, deg);
    return ask(
      `The interior angles of a convex polygon add up to ${N(sum)}° when one of the angles is left out. What is the measure of the angle that was left out?`,
      c,
      [
        `A polygon with ${V('n')} sides has interior angles that add up to 180(${V('n')} − 2)°, a multiple of 180.`,
        `In a convex polygon every angle is less than 180°, so the full sum is the first multiple of 180 above ${N(sum)}: 180 × ${n - 2} = ${N(180 * (n - 2))}, for ${n} sides.`,
        `${N(180 * (n - 2))} − ${N(sum)} = <b>${c.answer}</b>.`,
      ],
      { kind: 'missing' as const, sum },
    );
  }
  /** the corners of a regular n-gon on side AB = (0, 0)–(1, 0), on the upper side (up) or the lower one */
  function gonCorners(n: number, up: boolean): [number, number][] {
    const pts: [number, number][] = [
      [0, 0],
      [1, 0],
    ];
    let dir = 0;
    for (let t = 2; t < n; t++) {
      dir += ((up ? 1 : -1) * 2 * Math.PI) / n;
      const [x, y] = pts[t - 1]!;
      pts.push([x + Math.cos(dir), y + Math.sin(dir)]);
    }
    return pts;
  }
  function twoQ(rng: Rng) {
    const pairs: [number, number][] = [
      [6, 4],
      [5, 4],
      [5, 6],
      [12, 4],
      [10, 5],
      [9, 4],
      [12, 3],
      [10, 4],
      [9, 6],
      [6, 5],
    ];
    const [n, m] = rng.pick(pairs),
      apex = 360 - interior(n) - interior(m),
      right = (180 - apex) / 2;
    // letters: the n-gon is A, B, C, …; the m-gon is A, B, then the letters after the n-gon's
    const big = LETTERS.slice(0, n),
      small = 'AB' + LETTERS.slice(n, n + m - 2),
      X = big[n - 1]!,
      Y = small[m - 1]!;
    const c = ints(
      rng,
      right,
      [apex, 180 - apex, Math.abs(interior(n) - interior(m)), 180 - right, right + 15],
      1,
      1,
      deg,
    );
    // the figure: both polygons, scaled to fit, with the triangle AXY dashed
    const P = gonCorners(n, true),
      Q = gonCorners(m, false),
      all = [...P, ...Q],
      xs = all.map(([x]) => x),
      ys = all.map(([, y]) => y),
      W = 230,
      pad = 22,
      s = Math.min(
        (W - 2 * pad) / (Math.max(...xs) - Math.min(...xs)),
        (W - 2 * pad) / (Math.max(...ys) - Math.min(...ys)),
      ),
      H = Math.round((Math.max(...ys) - Math.min(...ys)) * s + 2 * pad),
      at = ([x, y]: [number, number]): [number, number] => [
        pad + (x - Math.min(...xs)) * s,
        pad + (Math.max(...ys) - y) * s,
      ],
      path = (pts: [number, number][]) =>
        pts
          .map(at)
          .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(' '),
      center = (pts: [number, number][]) =>
        at([pts.reduce((t, [x]) => t + x, 0) / pts.length, pts.reduce((t, [, y]) => t + y, 0) / pts.length]),
      label = (pt: [number, number], from: [number, number], ch: string) => {
        const [x, y] = at(pt),
          d = Math.hypot(x - from[0], y - from[1]) || 1;
        return lbl(x + ((x - from[0]) / d) * 12, y + ((y - from[1]) / d) * 12 + 4, ch);
      };
    const cp = center(P),
      cq = center(Q),
      [ax, ay] = at(P[0]!),
      [xx, xy] = at(P[n - 1]!),
      [yx, yy] = at(Q[m - 1]!);
    const body =
      `<polygon points="${path(P)}" fill="var(--primary)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.6"/>` +
      `<polygon points="${path(Q)}" fill="var(--primary)" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6"/>` +
      `<line x1="${xx.toFixed(1)}" y1="${xy.toFixed(1)}" x2="${yx.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 3"/>` +
      P.map((pt, t) => label(pt, t < 2 ? [(cp[0] + cq[0]) / 2, (cp[1] + cq[1]) / 2] : cp, big[t]!)).join('') +
      Q.slice(2)
        .map((pt, t) => label(pt, cq, small[t + 2]!))
        .join('') +
      `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.5" fill="currentColor"/>`;
    return ask(
      `A ${gonName(n)} ${big} and a ${gonName(m)} ${small} are drawn on opposite sides of their shared side AB, as shown. What is the degree measure of ∠A${X}${Y}?${fig(W, H, `A ${gonName(n)} ${big} and a ${gonName(m)} ${small} sharing side AB, with a dashed segment from ${X} to ${Y}.`, body)}`,
      c,
      [
        `Around point A the angles make 360°: the ${gonName(n)}'s angle ${deg(interior(n))}, the ${gonName(m)}'s angle ${deg(interior(m))}, and ∠${X}A${Y}. So ∠${X}A${Y} = ${deg(apex)}.`,
        `A${X} and A${Y} are both sides of the polygons, so both equal AB: triangle A${X}${Y} is isosceles.`,
        `Its two base angles are each (180° − ${deg(apex)}) ÷ 2 = <b>${c.answer}</b>.`,
      ],
      { kind: 'two' as const, n, m },
    );
  }
  A.skill<Cq<PolyP>>({
    id: 'amc10.polygons',
    title: 'Polygons and angles',
    learn:
      p(
        `<b>Use the angle facts every polygon shares.</b> The interior angles of an ${V('n')}-sided polygon add up to 180(${V('n')} − 2)°, and the exterior angles always add up to 360°, so each exterior angle of a regular ${V('n')}-gon is 360° ÷ ${V('n')}. An interior angle and its exterior angle make 180°. A polygon with ${V('n')} corners has ${V('n')}(${V('n')} − 3) ÷ 2 diagonals.`,
      ) +
      p(
        `The corners of a regular polygon all lie on one circle, so an angle formed by three of its corners is an inscribed angle: half the arc it cuts off. When two shapes share a side, equal sides often make an isosceles triangle, whose base angles are equal.`,
      ) +
      example(
        'Example',
        `In a regular hexagon ABCDEF, each side cuts off 60° of the circle. ∠ACE cuts off the arc from A to E through F, two sides or 120°, so ∠ACE = <b>60°</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['diagonals', 'inscribed', 'missing'] as const);
      return kind === 'diagonals' ? diagonalsQ(rng) : kind === 'inscribed' ? inscribedQ(rng, false) : missingQ(rng);
    },
    challenge(rng) {
      return rng.bool() ? twoQ(rng) : inscribedQ(rng, true);
    },
    verify(q) {
      const P = q.params;
      const ang = (a: [number, number], o: [number, number], b: [number, number]) => {
        const u = [a[0] - o[0], a[1] - o[1]],
          v = [b[0] - o[0], b[1] - o[1]];
        return (
          (Math.acos((u[0]! * v[0]! + u[1]! * v[1]!) / (Math.hypot(u[0]!, u[1]!) * Math.hypot(v[0]!, v[1]!))) * 180) /
          Math.PI
        );
      };
      if (P.kind === 'diagonals') {
        for (let n = 3; n <= 200; n++)
          if ((n - 2) * 180 === P.k * 360) {
            let count = 0;
            for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) count++;
            return same(q, N(count));
          }
        return 'no polygon fits';
      }
      if (P.kind === 'inscribed') {
        // the corners on a unit circle, and the angle between the two segments
        const pt = (t: number): [number, number] => [
          Math.cos((2 * Math.PI * t) / P.n),
          Math.sin((2 * Math.PI * t) / P.n),
        ];
        return same(q, deg(M.round(ang(pt(P.at[0]), pt(P.at[1]), pt(P.at[2])), 6)));
      }
      if (P.kind === 'missing') {
        for (let n = 3; n <= 100; n++) {
          const x = 180 * (n - 2) - P.sum;
          if (x > 0 && x < 180) return same(q, deg(x));
        }
        return 'no polygon fits';
      }
      // build both polygons in coordinates and measure the angle at the n-gon's corner
      const big = gonCorners(P.n, true),
        small = gonCorners(P.m, false);
      return same(q, deg(M.round(ang(big[0]!, big[P.n - 1]!, small[P.m - 1]!), 6)));
    },
  });

  /* ---------- Boxes, cylinders, cones and spheres ---------- */
  type SolidP =
    | { kind: 'faces'; xy: number; yz: number; zx: number }
    | { kind: 'diag'; edges: number; area: number }
    | { kind: 'sphere'; r: number; R: number }
    | { kind: 'cone'; p: number; q: number; v: number };
  /** boxes whose space diagonal is a whole number: a, b, c and the diagonal */
  const BOXES: [number, number, number, number][] = [
    [1, 2, 2, 3],
    [2, 3, 6, 7],
    [1, 4, 8, 9],
    [4, 4, 7, 9],
    [2, 6, 9, 11],
    [6, 6, 7, 11],
    [3, 4, 12, 13],
    [2, 10, 11, 15],
    [1, 12, 12, 17],
    [8, 9, 12, 17],
    [6, 10, 15, 19],
    [4, 5, 20, 21],
    [4, 8, 19, 21],
    [12, 15, 16, 25],
  ];
  function facesQ(rng: Rng) {
    let a = 0,
      b = 0,
      cc = 0;
    do {
      a = rng.int(2, 12);
      b = rng.int(2, 12);
      cc = rng.int(2, 12);
    } while (a === b || b === cc || a === cc);
    const xy = a * b,
      yz = b * cc,
      zx = cc * a,
      right = a * b * cc;
    const c = ints(rng, right, [xy + yz + zx, 2 * (xy + yz + zx), 2 * right, right + xy, Math.round(right / 2)]);
    return ask(
      `The three faces of a rectangular box that meet at one corner have areas ${xy}, ${yz} and ${zx} square centimeters. What is the volume of the box, in cubic centimeters?`,
      c,
      [
        `Call the edges ${X}, ${Y} and ${V('z')}. Then ${X}${Y} = ${xy}, ${Y}${V('z')} = ${yz} and ${V('z')}${X} = ${zx}.`,
        `Multiply the three: (${X}${Y}${V('z')})² = ${xy} × ${yz} × ${zx} = ${N(right * right)}.`,
        `The volume ${X}${Y}${V('z')} is the square root: <b>${c.answer}</b>.`,
      ],
      { kind: 'faces' as const, xy, yz, zx },
    );
  }
  function diagQ(rng: Rng, hard: boolean) {
    const [a, b, cc, d] = rng.pick(hard ? BOXES.slice(6) : BOXES.slice(0, 8)),
      edges = 4 * (a + b + cc),
      area = 2 * (a * b + b * cc + cc * a);
    const c = ints(rng, d, [a + b + cc, Math.round(Math.sqrt(area)), d + 1, d - 1, Math.round(Math.sqrt(area / 2))]);
    return ask(
      `A rectangular box has a total edge length of ${edges} (all 12 edges added together) and a surface area of ${area}. How long is its space diagonal, the segment between opposite corners?`,
      c,
      [
        `Call the edges ${X}, ${Y} and ${V('z')}. Then 4(${X} + ${Y} + ${V('z')}) = ${edges} and 2(${X}${Y} + ${Y}${V('z')} + ${V('z')}${X}) = ${area}. The diagonal is √(${X}² + ${Y}² + ${V('z')}²).`,
        `(${X} + ${Y} + ${V('z')})² = ${X}² + ${Y}² + ${V('z')}² + 2(${X}${Y} + ${Y}${V('z')} + ${V('z')}${X}), so ${X}² + ${Y}² + ${V('z')}² = ${a + b + cc}² − ${area} = ${d * d}.`,
        `The diagonal is √${d * d} = <b>${c.answer}</b>. There is no need to find the edges themselves.`,
      ],
      { kind: 'diag' as const, edges, area },
    );
  }
  function sphereQ(rng: Rng) {
    const r = rng.int(1, 6),
      R = rng.int(r + 1, 12),
      right = fr(4 * r * r * r, 3 * R * R);
    const c = fracs(
      rng,
      right,
      [fr(4 * r * r * r, R * R), fr(r * r * r, R * R), fr(4 * r * r, 3 * R), fr(2 * r * r * r, 3 * R * R)],
      0,
      2 * r,
    );
    return ask(
      `A cylindrical glass with an inside radius of ${R} cm holds some water. A solid metal ball with a radius of ${r} cm is dropped in; it sinks to the bottom, and the water still covers it. By how many centimeters does the water level rise?`,
      c,
      [
        `The water rises by exactly the ball's volume: ${F(4, 3)}π × ${r}³ = ${F(4 * r * r * r, 3)}π cubic centimeters.`,
        `That volume fills a cylinder of radius ${R} to a height ${V('h')}: π × ${R}² × ${V('h')} = ${R * R}π${V('h')}.`,
        `${V('h')} = ${F(4 * r * r * r, 3)} ÷ ${R * R} = ${step(4 * r * r * r, 3 * R * R)}<b>${c.answer}</b> cm.`,
      ],
      { kind: 'sphere' as const, r, R },
    );
  }
  function coneQ(rng: Rng) {
    let pp = 0,
      qq = 0,
      full = 0;
    do {
      pp = rng.int(1, 4);
      qq = rng.int(pp + 1, 5);
      full = qq ** 3 * rng.int(1, 8);
    } while (gcd(pp, qq) > 1 || full > 1000);
    const v = (full * pp ** 3) / qq ** 3;
    const c = ints(
      rng,
      full,
      [(v * qq) / pp, (v * qq * qq) / (pp * pp), v * qq, full + v, full - v].map((x) =>
        Number.isInteger(x) ? x : NaN,
      ),
    );
    return ask(
      `A paper cup is shaped like a cone with its point at the bottom. When water fills the cup to ${F(pp, qq)} of its height, the water's volume is ${N(v)} milliliters. How many milliliters does the cup hold when it is full?`,
      c,
      [
        `The water forms a smaller cone, similar to the whole cup, with every length ${F(pp, qq)} as long.`,
        `Volumes of similar solids go as the cube of the scale: the water is (${F(pp, qq)})³ = ${F(pp ** 3, qq ** 3)} of the full cup, not ${F(pp, qq)}.`,
        `The full cup holds ${N(v)} × ${F(qq ** 3, pp ** 3)} = <b>${c.answer}</b> milliliters.`,
      ],
      { kind: 'cone' as const, p: pp, q: qq, v },
    );
  }
  A.skill<Cq<SolidP, number | Frac>>({
    id: 'amc10.solids',
    title: 'Boxes, cylinders, cones and spheres',
    learn:
      p(
        `<b>Know the volumes, then look for a shortcut.</b> A box is ${V('l')}${V('w')}${V('h')}, a cylinder is π${V('r')}²${V('h')}, a cone is ${F(1, 3)}π${V('r')}²${V('h')}, and a ball is ${F(4, 3)}π${V('r')}³. A box's space diagonal is √(${X}² + ${Y}² + ${V('z')}²), and the square of the sum of its edges gives it without finding each edge.`,
      ) +
      p(
        `A solid that sinks in water raises the water by its own volume. Similar solids have volumes in the ratio of the cube of their scale: water filling a cone-shaped cup to half its height fills only (½)³ = ${F(1, 8)} of the cup.`,
      ) +
      example(
        'Example',
        `A box's faces have areas 6, 10 and 15. Multiplying, (${X}${Y}${V('z')})² = 6 × 10 × 15 = 900, so the volume is √900 = <b>30</b>: the edges are 2, 3 and 5.`,
      ),
    make(rng) {
      const kind = rng.pick(['faces', 'diag', 'sphere'] as const);
      return kind === 'faces' ? facesQ(rng) : kind === 'diag' ? diagQ(rng, false) : sphereQ(rng);
    },
    challenge(rng) {
      const kind = rng.pick(['cone', 'diag', 'sphere'] as const);
      return kind === 'cone' ? coneQ(rng) : kind === 'diag' ? diagQ(rng, true) : sphereQ(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'faces') {
        for (let a = 1; a <= 60; a++)
          for (let b = 1; b <= 60; b++)
            if (a * b === P.xy && P.yz % b === 0 && (P.yz / b) * a === P.zx) return same(q, N(a * b * (P.yz / b)));
        return 'no box fits';
      }
      if (P.kind === 'diag') {
        // find the box itself and measure its diagonal
        for (let a = 1; a <= P.edges / 4; a++)
          for (let b = a; b <= P.edges / 4; b++) {
            const c = P.edges / 4 - a - b;
            if (c >= b && 2 * (a * b + b * c + c * a) === P.area) return same(q, N(Math.sqrt(a * a + b * b + c * c)));
          }
        return 'no box fits';
      }
      if (P.kind === 'sphere') {
        // the chosen rise, put back: the water added must equal the ball
        const v = chosen(q) as Frac | null;
        return v && 3 * P.R * P.R * v[0] === 4 * P.r ** 3 * v[1] ? true : 'the volumes do not match';
      }
      // add up thin slices of the cone (each slice's area grows as the square of its height), once up to the
      // water line and once up to the rim
      const slices = (top: number) => {
        let total = 0;
        for (let t = 0; t < 2000; t++) {
          const y = ((t + 0.5) / 2000) * top;
          total += (y * y * top) / 2000;
        }
        return total;
      };
      return same(q, N(Math.round((P.v * slices(1)) / slices(P.p / P.q))));
    },
  });

  /* ---------- Digits, decimals and the floor function ---------- */
  type DigitP =
    | { kind: 'digitsum'; n: number; k: number }
    | { kind: 'length'; a: number; b: number; c: number }
    | { kind: 'floorsqrt'; top: number }
    | { kind: 'repeat'; num: number; den: number; pos: number; sum: boolean };
  const dsum = (s: string) => [...s].reduce((t, ch) => t + Number(ch), 0);
  function digitsumQ(rng: Rng, hard: boolean) {
    const n = rng.int(hard ? 30 : 10, hard ? 60 : 30),
      k = rng.int(hard ? 100 : 11, hard ? 9999 : 999),
      value = (10n ** BigInt(n) - BigInt(k)).toString(),
      right = dsum(value);
    const c = ints(rng, right, [9 * n - dsum(String(k)), 9 * n, 9 * (n - String(k).length), right + 9, right - 9]);
    return ask(
      `What is the sum of the digits of 10${`<sup>${n}</sup>`} − ${N(k)}?`,
      c,
      [
        `Try small cases: 10<sup>5</sup> − ${N(k)} = ${N(100000 - k)}. The answer is a long run of 9s followed by a few other digits.`,
        `10<sup>${n}</sup> − ${N(k)} ends in the ${String(k).length} digits of 10<sup>${String(k).length}</sup> − ${N(k)} = ${String(10 ** String(k).length - k).padStart(String(k).length, '0')}, with ${n - String(k).length} nines before them.`,
        `The digit sum is 9 × ${n - String(k).length} + ${dsum(String(10 ** String(k).length - k))} = <b>${c.answer}</b>.`,
      ],
      { kind: 'digitsum' as const, n, k },
    );
  }
  function lengthQ(rng: Rng) {
    const a = rng.int(8, 40),
      extra = rng.int(1, 6),
      b = a + extra,
      cc = rng.pick([1, 3, 7, 9]),
      head = 5 ** extra * cc,
      right = a + String(head).length;
    const c = ints(rng, right, [a + b, b + 1, a + extra, right + 1, right - 1]);
    return ask(
      `How many digits does ${cc === 1 ? '' : `${cc} · `}2<sup>${a}</sup> · 5<sup>${b}</sup> have when it is written out in full?`,
      c,
      [
        `Pair each 2 with a 5 to make a 10: 2<sup>${a}</sup> · 5<sup>${b}</sup> = 5<sup>${extra}</sup> · 10<sup>${a}</sup>.`,
        `So the number is ${cc === 1 ? '' : `${cc} · `}5<sup>${extra}</sup> = ${N(head)} followed by ${a} zeros.`,
        `${String(head).length} + ${a} = <b>${c.answer}</b> digits.`,
      ],
      { kind: 'length' as const, a, b, c: cc },
    );
  }
  function floorsqrtQ(rng: Rng, hard: boolean) {
    const top = rng.int(hard ? 150 : 30, hard ? 500 : 120),
      m = Math.floor(Math.sqrt(top));
    let right = 0;
    for (let j = 1; j < m; j++) right += j * (2 * j + 1);
    right += m * (top - m * m + 1);
    const c = ints(rng, right, [
      m * top,
      right - m * (top - m * m + 1),
      right + m,
      right - m,
      Math.round((top * (top + 1)) / 2 / m),
    ]);
    return ask(
      `What is the value of ⌊√1⌋ + ⌊√2⌋ + ⌊√3⌋ + ⋯ + ⌊√${top}⌋? Here ⌊${X}⌋ is the greatest integer less than or equal to ${X}.`,
      c,
      [
        `⌊√${V('k')}⌋ = ${V('j')} exactly when ${V('j')}² ≤ ${V('k')} < (${V('j')} + 1)², which is 2${V('j')} + 1 values of ${V('k')}.`,
        `So the terms are three 1s, five 2s, seven 3s, and so on up to ${m - 1}, and then the last block: ⌊√${V('k')}⌋ = ${m} for ${V('k')} = ${m * m} to ${top}, ${top - m * m + 1} terms.`,
        `${range(1, Math.min(m - 1, 3))
          .map((j) => `${j} × ${2 * j + 1}`)
          .join(' + ')}${m - 1 > 3 ? ' + ⋯' : ''} + ${m} × ${top - m * m + 1} = <b>${c.answer}</b>.`,
      ],
      { kind: 'floorsqrt' as const, top },
    );
  }
  /** the repeating block of num/den (den has no factor 2 or 5, and num < den) */
  function block(num: number, den: number) {
    const digits: number[] = [];
    let r = num;
    do {
      r *= 10;
      digits.push(Math.floor(r / den));
      r %= den;
    } while (r !== num);
    return digits;
  }
  function repeatQ(rng: Rng, sum: boolean) {
    let den = 0,
      num = 0;
    do {
      den = rng.pick([7, 13, 27, 37, 41, 11]);
      num = rng.int(1, den - 1);
    } while (gcd(num, den) > 1);
    const digs = block(num, den),
      len = digs.length,
      pos = rng.int(sum ? 30 : 20, sum ? 120 : 200),
      at = (pos - 1) % len,
      full = Math.floor(pos / len),
      blockSum = digs.reduce((t, d) => t + d, 0),
      right = sum ? full * blockSum + digs.slice(0, pos % len).reduce((t, d) => t + d, 0) : digs[at]!;
    const wrong = sum
      ? [
          Math.round((pos * blockSum) / len),
          full * blockSum,
          right + digs[0]!,
          right - digs[len - 1]!,
          (full + 1) * blockSum,
        ]
      : [digs[pos % len]!, digs[(at + len - 1) % len]!, digs[(at + 2) % len]!, digs[(pos % 10) % len]!, 0, 9];
    const c = ints(rng, right, wrong, 0);
    return ask(
      sum
        ? `What is the sum of the first ${pos} digits after the decimal point in the decimal form of ${F(num, den)}?`
        : `What is the ${M.ordinal(pos)} digit after the decimal point in the decimal form of ${F(num, den)}?`,
      c,
      [
        `${F(num, den)} = 0.${digs.join('')}${digs.join('')}…: the block ${digs.join('')} of ${len} digits repeats forever.`,
        sum
          ? `${pos} = ${len} × ${full} + ${pos % len}, so the first ${pos} digits are ${full} whole blocks (each adding to ${blockSum}) and then ${pos % len === 0 ? 'nothing more' : `the first ${pos % len} ${pos % len === 1 ? 'digit' : 'digits'} of the block`}.`
          : `${pos} = ${len} × ${Math.floor((pos - 1) / len)} + ${at + 1}, so the ${M.ordinal(pos)} digit is the same as digit number ${at + 1} of the block.`,
        sum
          ? `${full} × ${blockSum}${pos % len ? ` + ${digs.slice(0, pos % len).join(' + ')}` : ''} = <b>${c.answer}</b>.`
          : `Digit number ${at + 1} of ${digs.join('')} is <b>${c.answer}</b>.`,
      ],
      { kind: 'repeat' as const, num, den, pos, sum },
    );
  }
  A.skill<Cq<DigitP>>({
    id: 'amc10.digits-floor',
    title: 'Digits, decimals and the floor function',
    learn:
      p(
        `<b>Find the pattern in a small case first.</b> 10<sup>5</sup> − 37 = 99963: a power of 10 minus a small number is a run of 9s and then a few other digits. A product of 2s and 5s is a power of 10: pair them up, and what is left over shows how many digits the number has.`,
      ) +
      p(
        `A fraction whose bottom has no factor 2 or 5 has a decimal that repeats in blocks from the start: divide the position by the block's length and use the remainder. ⌊${X}⌋, the floor of ${X}, is the greatest integer that is at most ${X}; in a sum of floors, group the terms that share the same value.`,
      ) +
      example(
        'Example',
        `${F(3, 7)} = 0.428571428571…, a block of 6 digits. The 100th digit: 100 = 6 × 16 + 4, so it is the 4th digit of 428571, which is <b>5</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['digitsum', 'length', 'floorsqrt', 'repeat'] as const);
      return kind === 'digitsum'
        ? digitsumQ(rng, false)
        : kind === 'length'
          ? lengthQ(rng)
          : kind === 'floorsqrt'
            ? floorsqrtQ(rng, false)
            : repeatQ(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['digitsum', 'floorsqrt', 'repeat'] as const);
      return kind === 'digitsum'
        ? digitsumQ(rng, true)
        : kind === 'floorsqrt'
          ? floorsqrtQ(rng, true)
          : repeatQ(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'digitsum') {
        // subtract by hand, digit by digit with borrowing
        const top = ('1' + '0'.repeat(P.n)).split('').map(Number),
          low = String(P.k)
            .padStart(P.n + 1, '0')
            .split('')
            .map(Number);
        let borrow = 0,
          total = 0;
        for (let i = P.n; i >= 0; i--) {
          let d = top[i]! - low[i]! - borrow;
          borrow = d < 0 ? 1 : 0;
          if (d < 0) d += 10;
          total += d;
        }
        return same(q, N(total));
      }
      if (P.kind === 'length')
        return same(q, N((BigInt(P.c) * 2n ** BigInt(P.a) * 5n ** BigInt(P.b)).toString().length));
      if (P.kind === 'floorsqrt') {
        let total = 0;
        for (let k = 1; k <= P.top; k++) {
          let r = 0;
          while ((r + 1) * (r + 1) <= k) r++;
          total += r;
        }
        return same(q, N(total));
      }
      // long division, one digit at a time, out to the position asked
      let r = P.num,
        digit = 0,
        total = 0;
      for (let i = 1; i <= P.pos; i++) {
        r *= 10;
        digit = Math.floor(r / P.den);
        r %= P.den;
        total += digit;
      }
      return same(q, N(P.sum ? total : digit));
    },
  });
})();
