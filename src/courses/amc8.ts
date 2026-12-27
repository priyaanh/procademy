/* AMC 8. New practice problems in the style of the AMC 8, the 25-question, 40-minute multiple-choice contest for
   students in grade 8 and below: number sense, counting and probability, number theory, algebra and geometry.
   Every problem is written here from scratch; none is taken from a contest. Each question has five choices, with
   numbers listed from least to greatest as on the real test; the wrong choices are mostly the answers common slips
   give, topped up with nearby numbers. verify() works each answer out the long way: by listing every case,
   simulating step by step, multiplying out with BigInt, or measuring the figure with coordinates. */
import { ACADEMY as A } from '../core/content.ts';
import { M } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import type { Course, Question } from '../core/types.ts';

type Q2 = [number, number];
type Item = { v: number; s: string };
type Choice = { type: 'choice'; answer: string; choices: string[]; keepOrder: true };
type Fmt = (x: number) => string;
type FiveOpts = { fmt?: Fmt; min?: number; max?: number; step?: number; int?: boolean };
type Said = { answer: unknown };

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
  /** 'is' for one, 'are' for any other count: "1 is in all three", "3 are in all three" */
  const isAre = (n: number) => (n === 1 ? 'is' : 'are');
  const example = (title: string, body: string) =>
    `<div class="example"><div class="ex-title">${title}</div>${body}</div>`;
  const big = (s: string) => `<div class="big">${s}</div>`;
  const gcd = M.gcd;
  const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  const money = M.money;
  const pc: Fmt = (x) => N(x) + '%';
  const deg: Fmt = (x) => N(x) + '°';
  const usd: Fmt = (x) => '$' + N(x, { places: 2, fixed: true });
  const piF: Fmt = (k) => (k === 1 ? 'π' : N(k) + 'π');
  const sup2 = (x: number | string) => M.sup(x, 2);
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const fact = (n: number) => {
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const choose = (n: number, k: number) => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let t = 1; t <= k; t++) r = (r * (n - k + t)) / t;
    return Math.round(r);
  };
  /** every ordering of a list (for brute-force checks) */
  function perms<T>(a: T[]): T[][] {
    if (a.length <= 1) return [a.slice()];
    const out: T[][] = [];
    a.forEach((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).forEach((r) => out.push([x].concat(r))));
    return out;
  }
  const dsum = (x: number | bigint | string) =>
    String(x)
      .split('')
      .reduce((t, c) => t + (Number(c) || 0), 0);
  const isPrime = (n: number) => {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  };
  /** the number of positive divisors, counted in pairs up to the square root */
  const tau = (n: number) => {
    let c = 0;
    for (let d = 1; d * d <= n; d++) if (n % d === 0) c += d * d === n ? 1 : 2;
    return c;
  };
  /** the whole square root of n, found by counting up; null when n is not a perfect square */
  const isqrt = (n: number) => {
    let r = 0;
    while ((r + 1) * (r + 1) <= n) r++;
    return r * r === n ? r : null;
  };
  const rmul = (x: Q2, y: Q2): Q2 => M.simp(x[0] * y[0], x[1] * y[1]);
  const radd = (x: Q2, y: Q2): Q2 => M.simp(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
  const key = (html: string) => A.normText(A.stripTags(html));

  /**
   * Five choices in increasing order: the right one and four wrong ones. Sorted choices would put the answer in the
   * middle most of the time, so its spot (A to E) is picked first, evenly; then each side is filled with the
   * mistakes on that side, in the order given, and topped up with nearby values from fill() only when a side runs
   * out of mistakes. A spot with no room (a count can't go below 1) moves to the nearest one that has room.
   */
  function pick5(
    rng: Rng,
    right: Item,
    wrongs: Item[],
    fill: (t: number) => Item | null,
    ok: (it: Item) => boolean,
  ): Choice {
    const keys = new Set([key(right.s)]),
      vals = new Set([M.round(right.v, 9)]),
      fresh = (it: Item | null): it is Item =>
        !!it && Number.isFinite(it.v) && ok(it) && !keys.has(key(it.s)) && !vals.has(M.round(it.v, 9)),
      take = (it: Item) => {
        keys.add(key(it.s));
        vals.add(M.round(it.v, 9));
        return it;
      };
    const below: Item[] = [],
      above: Item[] = [];
    for (const it of wrongs) if (fresh(it)) (it.v < right.v ? below : above).push(take(it));
    // nearby values on each side, nearest first, for a side with too few mistakes
    const nearBelow: Item[] = [],
      nearAbove: Item[] = [];
    for (let t = 1; t <= 600 && (nearBelow.length < 4 || nearAbove.length < 4); t++) {
      const it = fill(t);
      if (!fresh(it)) continue;
      const side = it.v < right.v ? nearBelow : nearAbove;
      if (side.length < 4) side.push(take(it));
    }
    nearBelow.sort((a, b) => b.v - a.v);
    nearAbove.sort((a, b) => a.v - b.v);
    const spot = rng.int(0, 4),
      fits = [0, 1, 2, 3, 4].filter(
        (nb) => nb <= below.length + nearBelow.length && 4 - nb <= above.length + nearAbove.length,
      );
    if (!fits.length) throw new Error('could not find five different choices for ' + right.s);
    const nb = fits.reduce((best, x) => (Math.abs(x - spot) < Math.abs(best - spot) ? x : best));
    const side = (mistakes: Item[], near: Item[], k: number) => [
      ...mistakes.slice(0, k),
      ...near.slice(0, k - Math.min(k, mistakes.length)),
    ];
    const out = [right, ...side(below, nearBelow, nb), ...side(above, nearAbove, 4 - nb)];
    out.sort((a, b) => a.v - b.v);
    return { type: 'choice', answer: right.s, choices: out.map((it) => it.s), keepOrder: true };
  }
  /** five numeric choices: the answer, the slips (whole numbers only when the answer is whole), then near values */
  function five(rng: Rng, right: number, wrongs: number[], o: FiveOpts = {}): Choice {
    const fmt = o.fmt || N,
      int = o.int ?? Number.isInteger(right),
      lo = o.min ?? (right > 0 ? (int ? 1 : 1e-9) : right === 0 ? 0 : -Infinity),
      hi = o.max ?? Infinity,
      step =
        o.step ||
        (int ? Math.max(1, Math.round(Math.abs(right) / 12)) : Math.max(0.5, M.round(Math.abs(right) / 12, 1)));
    const item = (x: number): Item => ({ v: x, s: fmt(x) });
    return pick5(
      rng,
      item(right),
      wrongs.map(item),
      (t) =>
        t <= 300
          ? item(M.round(right + rng.sign() * step * rng.int(1, 1 + Math.floor(t / 5)), 6))
          : item(M.round(right + (t % 2 ? 1 : -1) * step * Math.ceil((t - 300) / 2), 6)), // then every step in turn
      (it) => it.v >= lo && it.v <= hi && (!int || Number.isInteger(it.v)),
    );
  }
  /** five fraction choices, all drawn with M.frac, strictly between lo and hi */
  function fiveF(rng: Rng, right: Q2, wrongs: Q2[], o: { lo?: number; hi?: number } = {}): Choice {
    const lo = o.lo ?? 0,
      hi = o.hi ?? Infinity;
    const item = ([a, b]: Q2): Item | null => (b > 0 && a >= 0 ? { v: a / b, s: F(a, b) } : null);
    const [rn, rd] = M.simp(right[0], right[1]);
    return pick5(
      rng,
      item([rn, rd])!,
      wrongs.map(item).filter((x): x is Item => !!x),
      (t) => {
        // near fractions; after a while also with bigger denominators (2/3 becomes 4/6, then 5/6 or 4/7)
        const m = rng.int(1, 1 + Math.min(4, Math.floor(t / 40))),
          k = rng.int(1, 3) * rng.sign();
        return rng.bool() ? item([rn * m + k, rd * m]) : item([rn * m, rd * m + k]);
      },
      (it) => it.v > lo && it.v < hi,
    );
  }
  /** true when the chosen answer is v, written the way the choices write it */
  const isN = (q: Said, v: number, fmt: Fmt = N): boolean | string =>
    q.answer === fmt(v) || `the answer should be ${A.stripTags(fmt(v)).trim()}`;
  const isF = (q: Said, a: number, b: number): boolean | string =>
    q.answer === F(a, b) || `the answer should be ${M.fracText(a, b)}`;

  /* figures: currentColor lines, the app's blue for shading */
  const svg = (w: number, h: number, label: string, body: string) =>
    `<svg class="figure" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}"><desc>${label}</desc>${body}</svg>`;
  const tx = (x: number, y: number, s: string | number, anchor = 'middle') =>
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="13" text-anchor="${anchor}" fill="currentColor">${s}</text>`;
  const shape = (pts: Q2[], shade = false) =>
    `<polygon points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="${shade ? 'var(--primary)' : 'none'}"${shade ? ' fill-opacity="0.22"' : ''} stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`;

  const COURSE: Course = {
    id: 'amc-8',
    title: 'AMC 8',
    subject: 'Middle school',
    area: 'prep',
    added: '2026-12-22',
    grade: 8,
    icon: 'A8',
    hue: 255,
    blurb:
      'New practice problems in the style of the AMC 8, the 25-question, 40-minute multiple-choice contest for grade 8 and below, taken at schools across California and the country. Every problem is written from scratch.',
    exam: {
      n: 25,
      minutes: 40,
      name: 'AMC 8',
      score: 'amc8',
      /* the real contest's mix, from every AMC 8 of 2015–2025 (250 problems): about 6 on arithmetic and rates, 6 on
         geometry, 4 on counting and probability, 4 on algebra and patterns, 3 on number theory and 2 on statistics.
         Each topic sits where it usually does, easiest first; a list takes turns from test to test, so the rarer
         topics come up about as often as they do on the real test. */
      blueprint: [
        'amc8.clever-arithmetic',
        ['amc8.units-time', 'amc8.percents'],
        'amc8.composite-area',
        'amc8.clever-arithmetic',
        'amc8.averages',
        'amc8.spatial',
        'amc8.ratios-rates',
        'amc8.graphs',
        ['amc8.sequences', 'amc8.operations'],
        'amc8.coordinates',
        'amc8.units-digits',
        'amc8.ratios-rates',
        ['amc8.divisibility-remainders', 'amc8.gcf-lcm'],
        'amc8.percents',
        ['amc8.number-puzzles', 'amc8.operations', 'amc8.logic'],
        'amc8.overlapping-groups',
        'amc8.counting-cases',
        'amc8.logic',
        'amc8.arrangements',
        'amc8.word-equations',
        ['amc8.primes-factors', 'amc8.gcf-lcm'],
        'amc8.circles',
        'amc8.similar',
        ['amc8.angles-polygons', 'amc8.pythagorean', 'amc8.solids'],
        'amc8.probability',
      ],
      bands: [8, 17],
    },
    units: [
      {
        id: 'number-sense',
        title: 'Number sense and arithmetic',
        blurb:
          'Clever arithmetic, percents, ratios and rates, averages, and units, money and time: quick, careful computing with a shortcut.',
        skills: ['amc8.clever-arithmetic', 'amc8.percents', 'amc8.ratios-rates', 'amc8.averages', 'amc8.units-time'],
      },
      {
        id: 'counting',
        title: 'Counting and probability',
        blurb:
          'Counting by cases, arrangements and choosing, overlapping groups, and probability by counting outcomes.',
        skills: ['amc8.counting-cases', 'amc8.arrangements', 'amc8.overlapping-groups', 'amc8.probability'],
      },
      {
        id: 'number-theory',
        title: 'Number theory',
        blurb: 'Primes and divisors, divisibility and remainders, units digits and digit sums, and GCF and LCM.',
        skills: ['amc8.primes-factors', 'amc8.divisibility-remainders', 'amc8.units-digits', 'amc8.gcf-lcm'],
      },
      {
        id: 'algebra',
        title: 'Algebra and patterns',
        blurb: 'Equations from word problems, sequences and patterns, number puzzles, and made-up operations.',
        skills: ['amc8.word-equations', 'amc8.sequences', 'amc8.number-puzzles', 'amc8.operations'],
      },
      {
        id: 'geometry',
        title: 'Geometry',
        blurb:
          'Angles and polygons, composite areas, the Pythagorean theorem, circles, solids and painted cubes, shapes on a coordinate grid, and similar triangles.',
        skills: [
          'amc8.angles-polygons',
          'amc8.composite-area',
          'amc8.pythagorean',
          'amc8.circles',
          'amc8.solids',
          'amc8.coordinates',
          'amc8.similar',
        ],
      },
      {
        id: 'data-logic',
        title: 'Data, logic and space',
        blurb:
          'Reading graphs and charts, logic puzzles about liars, tournaments and races, and picturing nets, dice and folded paper.',
        skills: ['amc8.graphs', 'amc8.logic', 'amc8.spatial'],
      },
    ],
  };
  A.course(COURSE);

  /* ---------- Unit 1: number sense and arithmetic ---------- */
  type ArithP = {
    kind: 'telescope' | 'squares' | 'alternate' | 'squares-product' | 'fraction-sum';
    a: number;
    b: number;
    up?: boolean;
  };
  const row4 = (f: (k: number) => string, a: number, b: number) => `${f(a)}${f(a + 1)}${f(a + 2)} ⋯ ${f(b)}`;
  const raw = { raw: true };
  /** "6/36 = " before the simplified answer, or nothing when the fraction is already in lowest terms */
  const unsimp = (a: number, b: number) => (gcd(a, b) === 1 ? '' : `${F(a, b, raw)} = `);

  function arithTelescope(rng: Rng): Question<ArithP> {
    const a = rng.int(2, 9),
      b = a + rng.int(6, 40),
      f = (k: number) => `(1 + ${F(1, k)})`,
      ch = fiveF(
        rng,
        [b + 1, a],
        rng.shuffle<Q2>([
          [b, a],
          [b + 2, a],
          [b + 1, a + 1],
          [b + 1, a - 1],
          [b, a + 1],
        ]),
      );
    return {
      prompt: `What is the value of this product?${big(row4(f, a, b))}`,
      ...ch,
      params: { kind: 'telescope', a, b },
      hints: [
        `Add inside each pair of parentheses: 1 + ${F(1, a)} = ${F(a + 1, a, raw)}, then 1 + ${F(1, a + 1)} = ${F(a + 2, a + 1, raw)}, and so on up to ${F(b + 1, b, raw)}.`,
        `In ${F(a + 1, a, raw)} × ${F(a + 2, a + 1, raw)} × ⋯ × ${F(b + 1, b, raw)}, each numerator cancels the next denominator.`,
        `Only the last numerator, ${b + 1}, and the first denominator, ${a}, are left: <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arithSquares(rng: Rng): Question<ArithP> {
    const d = rng.pick([2, 4, 6, 8, 10, 12]),
      c = rng.pick([rng.int(1990, 2040), 1000 + rng.int(-9, 9), rng.int(150, 990)]),
      a = c + d / 2,
      b = c - d / 2,
      s = a + b,
      R = d * s,
      ch = five(rng, R, rng.shuffle([R / 2, R - d * d, R + d * d, 2 * R, R - 2 * d * d, R + 2 * d * d]));
    return {
      prompt: `What is the value of the expression below?${big(`${sup2(N(a))} − ${sup2(N(b))}`)}`,
      ...ch,
      params: { kind: 'squares', a, b },
      hints: [
        `Don't square the big numbers. Use ${sup2(V('a'))} − ${sup2(V('b'))} = (${V('a')} − ${V('b')})(${V('a')} + ${V('b')}).`,
        `${N(a)} − ${N(b)} = ${d} and ${N(a)} + ${N(b)} = ${N(s)}.`,
        `${d} × ${N(s)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arithAlternate(rng: Rng): Question<ArithP> {
    const d = rng.pick([1, 1, 2, 3, 4, 5]),
      m = rng.int(12, 60),
      up = rng.bool(),
      t = (k: number) => N(k * d),
      pair = up ? -d : d,
      R = pair * m,
      shown = up
        ? `${t(1)} − ${t(2)} + ${t(3)} − ${t(4)} + ⋯ + ${t(2 * m - 1)} − ${t(2 * m)}`
        : `${t(2 * m)} − ${t(2 * m - 1)} + ${t(2 * m - 2)} − ${t(2 * m - 3)} + ⋯ + ${t(2)} − ${t(1)}`,
      ch = five(rng, R, rng.shuffle([-R, R + pair, R - pair, 2 * R, R / 2, 0]), { min: -Infinity, step: d });
    const first = up
      ? `(${t(1)} − ${t(2)}) + (${t(3)} − ${t(4)})`
      : `(${t(2 * m)} − ${t(2 * m - 1)}) + (${t(2 * m - 2)} − ${t(2 * m - 3)})`;
    return {
      prompt: `What is the value of the expression below?${big(shown)}`,
      ...ch,
      params: { kind: 'alternate', a: d, b: m, up },
      hints: [
        `Group the numbers in pairs: ${first} + ⋯. Each pair equals ${N(pair)}.`,
        `There are ${2 * m} numbers, so there are ${m} pairs.`,
        `${m} × ${pair < 0 ? `(${N(pair)})` : N(pair)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arithSquaresProduct(rng: Rng): Question<ArithP> {
    const a = rng.int(2, 6),
      b = a + rng.int(10, 60),
      f = (k: number) => `(1 − ${F('1', sup2(k))})`,
      k = V('k'),
      ch = fiveF(
        rng,
        [(a - 1) * (b + 1), a * b],
        rng.shuffle<Q2>([
          [a - 1, b],
          [(a - 1) * (b + 2), a * (b + 1)],
          [(a - 1) * b, a * (b - 1)],
          [a - 1, a],
          [b + 1, 2 * b],
        ]),
        { hi: 1 },
      );
    return {
      prompt: `What is the value of this product?${big(row4(f, a, b))}`,
      ...ch,
      params: { kind: 'squares-product', a, b },
      hints: [
        `Factor each term: 1 − ${F('1', sup2(k))} = ${F(`(${k} − 1)(${k} + 1)`, sup2(k))} = ${F(`${k} − 1`, k)} × ${F(`${k} + 1`, k)}.`,
        `The first parts telescope: ${F(a - 1, a, raw)} × ${F(a, a + 1, raw)} × ⋯ × ${F(b - 1, b, raw)} = ${F(a - 1, b, raw)}.`,
        `The second parts telescope too: ${F(a + 1, a, raw)} × ${F(a + 2, a + 1, raw)} × ⋯ × ${F(b + 1, b, raw)} = ${F(b + 1, a, raw)}.`,
        `Multiply: ${F(a - 1, b)} × ${F(b + 1, a)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arithFractionSum(rng: Rng): Question<ArithP> {
    const a = rng.int(1, 5),
      b = a + rng.int(8, 50),
      f = (k: number) => F('1', `${k} × ${k + 1}`),
      k = V('k'),
      ch = fiveF(
        rng,
        [b + 1 - a, a * (b + 1)],
        rng.shuffle<Q2>([
          [b - a, a * b],
          [b + 2 - a, a * (b + 2)],
          [1, a],
          [b + 1 - a, b + 1],
          [b - a, a * (b + 1)],
        ]),
      );
    return {
      prompt: `What is the value of this sum?${big(`${f(a)} + ${f(a + 1)} + ${f(a + 2)} + ⋯ + ${f(b)}`)}`,
      ...ch,
      params: { kind: 'fraction-sum', a, b },
      hints: [
        `Each term splits into a difference: ${F('1', `${k}(${k} + 1)`)} = ${F('1', k)} − ${F('1', `${k} + 1`)}.`,
        `So the sum is (${F(1, a)} − ${F(1, a + 1)}) + (${F(1, a + 1)} − ${F(1, a + 2)}) + ⋯ + (${F(1, b)} − ${F(1, b + 1)}), and everything in the middle cancels.`,
        `${F(1, a)} − ${F(1, b + 1)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<ArithP>({
    id: 'amc8.clever-arithmetic',
    title: 'Clever arithmetic',
    learn:
      p(
        `Contest arithmetic is built so that a shortcut beats brute force. <b>Before you multiply anything out, look for structure: factors that cancel, a difference of squares, or terms that pair up.</b>`,
      ) +
      p(
        `A product like (1 + ${F(1, 2)})(1 + ${F(1, 3)})(1 + ${F(1, 4)}) is ${F(3, 2, raw)} × ${F(4, 3, raw)} × ${F(5, 4, raw)}: each numerator cancels the next denominator, so only the last numerator and the first denominator survive. This is called <b>telescoping</b>. A difference of squares factors: <b>${sup2(V('a'))} − ${sup2(V('b'))} = (${V('a')} − ${V('b')})(${V('a')} + ${V('b')})</b>. An alternating sum such as 50 − 49 + 48 − 47 + ⋯ splits into pairs that are each worth the same amount.`,
      ) +
      example(
        'Example',
        `${sup2(1003)} − ${sup2(997)} = (1003 − 997)(1003 + 997) = 6 × 2,000 = <b>12,000</b>. There is no need to square a four-digit number.`,
      ),
    make(rng) {
      const kind = rng.pick(['telescope', 'squares', 'alternate'] as const);
      return kind === 'telescope' ? arithTelescope(rng) : kind === 'squares' ? arithSquares(rng) : arithAlternate(rng);
    },
    challenge(rng) {
      return rng.bool() ? arithSquaresProduct(rng) : arithFractionSum(rng);
    },
    verify(q) {
      const { kind, a, b } = q.params;
      if (kind === 'squares') return isN(q, Number(BigInt(a) * BigInt(a) - BigInt(b) * BigInt(b)));
      if (kind === 'alternate') {
        let s = 0;
        for (let i = 0; i < 2 * b; i++) {
          const term = q.params.up ? (i + 1) * a : (2 * b - i) * a;
          s += i % 2 === 0 ? term : -term;
        }
        return isN(q, s);
      }
      let r: Q2 = [kind === 'fraction-sum' ? 0 : 1, 1];
      for (let k = a; k <= b; k++)
        r =
          kind === 'telescope'
            ? rmul(r, [k + 1, k])
            : kind === 'squares-product'
              ? rmul(r, [k * k - 1, k * k])
              : radd(r, [1, k * (k + 1)]);
      return isF(q, r[0], r[1]);
    },
  });

  type PctP = {
    kind: 'discounts' | 'up-down' | 'part' | 'reverse' | 'undo' | 'box';
    p: number;
    q: number;
    r?: number;
    s?: number;
    t?: number;
    up?: boolean;
  };
  const ITEMS = ['jacket', 'bike', 'tent', 'skateboard', 'lamp', 'backpack', 'guitar', 'telescope'];
  function pctSuccessive(rng: Rng): Question<PctP> {
    const item = rng.pick(ITEMS);
    if (rng.bool()) {
      let p: number, q: number;
      do {
        p = rng.pick([10, 20, 25, 30, 40, 50]);
        q = rng.pick([10, 15, 20, 25, 30, 40, 50]);
      } while ((p * q) % 100 !== 0);
      const cut = (p * q) / 100,
        R = p + q - cut,
        ch = five(rng, R, rng.shuffle([p + q, p + q - 2 * cut, p + q + cut, Math.max(p, q)]), { fmt: pc });
      return {
        prompt: `A store marks down a ${item} by ${p}%. A week later, it takes ${q}% off the sale price. The final price is what percent less than the original price?`,
        ...ch,
        params: { kind: 'discounts', p, q },
        hints: [
          `Percents of different amounts don't simply add. Try an original price of $100.`,
          `After ${p}% off, the price is ${money(100 - p)}. Then ${q}% of ${money(100 - p)} is ${money(((100 - p) * q) / 100)}, so the final price is ${money(((100 - p) * (100 - q)) / 100)}.`,
          `That is ${money(R)} less than $100, so the price dropped <b>${ch.answer}</b>.`,
        ],
      };
    }
    const p = rng.pick([10, 20, 30, 40, 50]),
      q = rng.chance(0.3) ? p : rng.pick([10, 20, 30, 40, 50]),
      cut = (p * q) / 100,
      R = 100 + p - q - cut,
      ch = five(rng, R, rng.shuffle([100 + p - q, 100 + p - q + cut, 100 + p - q - 2 * cut, 100 - q]), { fmt: pc });
    return {
      prompt: `The price of a ${item} goes up ${p}%. Later, the new price goes down ${q}%. The final price is what percent of the original price?`,
      ...ch,
      params: { kind: 'up-down', p, q },
      hints: [
        `The two changes are percents of different amounts. Try an original price of $100.`,
        `Up ${p}%: ${money(100 + p)}. Then ${q}% of ${money(100 + p)} is ${money(((100 + p) * q) / 100)}.`,
        `The final price is ${money(R)}, which is <b>${ch.answer}</b> of $100.`,
      ],
    };
  }
  const PART_STORIES: ((f1: string, f2: string, r: number) => string)[] = [
    (f1, f2, r) =>
      `At a school picnic, ${f1} of the students played soccer. Of the students who did not play soccer, ${f2} went swimming. The remaining ${r} students read in the shade. How many students were at the picnic?`,
    (f1, f2, r) =>
      `On a field trip, ${f1} of the students visited the aquarium. Of the students who did not visit the aquarium, ${f2} went to the science museum. The other ${r} students stayed at the park. How many students went on the trip?`,
    (f1, f2, r) =>
      `On a bookshelf, ${f1} of the books are mysteries. Of the books that are not mysteries, ${f2} are comics. The other ${r} books are cookbooks. How many books are on the shelf?`,
  ];
  function pctPart(rng: Rng): Question<PctP> {
    const b1 = rng.pick([3, 4, 5, 6]),
      a1 = rng.pick(range(1, b1 - 1).filter((x) => gcd(x, b1) === 1)),
      b2 = rng.pick([2, 3, 4, 5]),
      a2 = rng.pick(range(1, b2 - 1).filter((x) => gcd(x, b2) === 1)),
      T = b1 * b2 * rng.int(2, 6),
      rest = T - (a1 * T) / b1,
      R = rest - (a2 * rest) / b2,
      story = rng.pick(PART_STORIES),
      wholeBase = b1 * b2 - a1 * b2 - a2 * b1,
      ch = five(
        rng,
        T,
        rng.shuffle([wholeBase > 0 ? (R * b1 * b2) / wholeBase : 0, (R * b1) / (b1 - a1), rest, T + b1 * b2, T - R]),
      );
    return {
      prompt: story(F(a1, b1), F(a2, b2), R),
      ...ch,
      params: { kind: 'part', p: a1, q: b1, r: a2, s: b2, t: R },
      hints: [
        `Work backward from the ${R} at the end.`,
        `They are the ${F(b2 - a2, b2)} of the second group that is left over, so that group had ${R} ÷ ${F(b2 - a2, b2)} = ${rest}.`,
        `Those ${rest} are the ${F(b1 - a1, b1)} left after the first step, so the total is ${rest} ÷ ${F(b1 - a1, b1)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pctReverse(rng: Rng): Question<PctP> {
    const up = rng.bool(),
      p = rng.pick(up ? [10, 20, 25, 40, 50, 60, 75] : [10, 20, 25, 30, 40, 60, 75]),
      unit = 100 / gcd(100, p),
      O = unit * rng.int(Math.ceil(20 / unit), Math.floor(400 / unit)),
      P = (O * (up ? 100 + p : 100 - p)) / 100,
      item = rng.pick(ITEMS),
      wrong = up
        ? [(P * (100 - p)) / 100, P - p, O + unit, O - unit]
        : [(P * (100 + p)) / 100, P + p, O + unit, O - unit],
      ch = five(
        rng,
        O,
        rng.shuffle(wrong).map((x) => M.round(x, 2)),
        { fmt: usd, int: false, step: unit },
      ),
      k = N((up ? 100 + p : 100 - p) / 100);
    return {
      prompt: up
        ? `After a ${p}% price increase, a ${item} costs ${money(P)}. What was the price before the increase?`
        : `A ${item} is on sale for ${p}% off. The sale price is ${money(P)}. What was the price before the sale?`,
      ...ch,
      params: { kind: 'reverse', p, q: Math.round(P * 100), up },
      hints: [
        up
          ? `The new price is ${100 + p}% of the old price. Taking ${p}% of the new price would use the wrong base.`
          : `The sale price is ${100 - p}% of the old price. Adding ${p}% of the sale price would use the wrong base.`,
        `So (old price) × ${k} = ${money(P)}.`,
        `Old price = ${money(P)} ÷ ${k} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pctUndo(rng: Rng): Question<PctP> {
    const up = rng.bool(),
      p = up ? rng.pick([25, 60, 100, 150, 300, 400]) : rng.pick([20, 50, 60, 75, 80]),
      base = up ? 100 + p : 100 - p,
      x = (100 * p) / base,
      item = rng.pick(ITEMS),
      ch = five(rng, x, rng.shuffle([p, p / 2, up ? 100 - x : x / 2, 2 * p]), { fmt: pc, int: false, step: 5 });
    return {
      prompt: up
        ? `The price of a ${item} goes up by ${p}%. By what percent must the new price be lowered to bring it back to the original price?`
        : `The price of a ${item} drops by ${p}%. By what percent must the new price be raised to bring it back to the original price?`,
      ...ch,
      params: { kind: 'undo', p, q: 0, up },
      hints: [
        `Start at $100. After the change, the price is ${money(base)}.`,
        `To get back, it must change by ${money(p)}, and that percent is measured from ${money(base)}, the new price.`,
        `${p} ÷ ${base} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pctBox(rng: Rng): Question<PctP> {
    let p: number,
      q: number,
      r: number,
      R = 0;
    do {
      p = rng.pick([10, 20, 25, 50]);
      q = rng.pick([10, 20, 25, 40, 50]);
      r = rng.pick([10, 20, 25, 40, 50]);
      R = ((100 + p) * (100 + q) * (100 - r)) / 10000;
    } while (!Number.isInteger(R * 10) || R === 100);
    const two = ((100 + p) * (100 + q)) / 100,
      ch = five(
        rng,
        R,
        rng.shuffle([100 + p + q - r, two - r, 100 + p + q - r + (p * q) / 100, (two * (100 + r)) / 100]),
        {
          fmt: pc,
          int: false,
          step: 2,
        },
      );
    return {
      prompt: `A box's length is increased by ${p}%, its width is increased by ${q}%, and its height is decreased by ${r}%. The new volume is what percent of the old volume?`,
      ...ch,
      params: { kind: 'box', p, q, r },
      hints: [
        `Each change multiplies the volume: by ${N((100 + p) / 100)}, by ${N((100 + q) / 100)}, and by ${N((100 - r) / 100)}.`,
        `${N((100 + p) / 100)} × ${N((100 + q) / 100)} × ${N((100 - r) / 100)} = ${N(R / 100)}.`,
        `So the new volume is <b>${ch.answer}</b> of the old one.`,
      ],
    };
  }
  A.skill<PctP>({
    id: 'amc8.percents',
    title: 'Percents and fractions of a whole',
    learn:
      p(
        `<b>A percent is always a percent of something, so ask "of what?" every time.</b> Two discounts of 20% and 10% are not 30% off: the 10% comes off the already lower price. When the numbers get confusing, start with $100 (or 100 students) and follow it step by step.`,
      ) +
      p(
        `To undo a change, divide: if a price went up 25% to $60, the old price times 1.25 is $60, so the old price is $60 ÷ 1.25 = $48. Subtracting 25% of $60 uses the wrong base. For "a fraction of the rest" problems, work backward from the last group.`,
      ) +
      example(
        'Example',
        `A price goes up 20% and then down 20%. From $100 it rises to $120, then 20% of $120 is $24, so it falls to $96. The final price is <b>96%</b> of the original, not 100%.`,
      ),
    make(rng) {
      const kind = rng.pick(['successive', 'part', 'reverse'] as const);
      return kind === 'successive' ? pctSuccessive(rng) : kind === 'part' ? pctPart(rng) : pctReverse(rng);
    },
    challenge(rng) {
      return rng.bool() ? pctUndo(rng) : pctBox(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'discounts' || P.kind === 'up-down') {
        // follow $100.00 in cents through both changes
        let cents = 10000;
        cents = (cents * (P.kind === 'discounts' ? 100 - P.p : 100 + P.p)) / 100;
        cents = (cents * (100 - P.q)) / 100;
        return isN(q, P.kind === 'discounts' ? (10000 - cents) / 100 : cents / 100, pc);
      }
      if (P.kind === 'part') {
        for (let T = 1; T <= 5000; T++) {
          if ((T * P.p) % P.q) continue;
          const rest = T - (T * P.p) / P.q;
          if ((rest * P.r!) % P.s!) continue;
          if (rest - (rest * P.r!) / P.s! === P.t) return isN(q, T);
        }
        return 'no total fits';
      }
      if (P.kind === 'reverse') {
        for (let O = 1; O <= 3000; O++) if (O * (P.up ? 100 + P.p : 100 - P.p) === P.q) return isN(q, O, usd);
        return 'no price fits';
      }
      if (P.kind === 'undo') {
        for (let x4 = 0; x4 <= 4000; x4++)
          if (P.up ? (100 + P.p) * (400 - x4) === 40000 : (100 - P.p) * (400 + x4) === 40000) return isN(q, x4 / 4, pc);
        return 'no percent fits';
      }
      // a 100 × 100 × 100 box, changed
      return isN(q, ((100 + P.p) * (100 + P.q) * (100 - P.r!)) / 10000, pc);
    },
  });

  type RateP = {
    kind: 'together' | 'drain' | 'trip' | 'mix' | 'chain' | 'catch';
    a: number;
    b: number;
    c?: number;
    d?: number;
    t?: number;
    ask?: number;
  };
  function rateTogether(rng: Rng): Question<RateP> {
    const t = rng.int(2, 12),
      u = rng.pick(range(1, t - 1).filter((x) => (t * t) % x === 0)),
      a = t + u,
      b = t + (t * t) / u,
      [n1, n2] = rng.sample(NAMES, 2) as [string, string],
      [job, again, units, one] = rng.pick([
        ['rake the leaves in a yard', 'rake the yard', 'minutes', 'minute'],
        ['paint a fence', 'paint the fence', 'hours', 'hour'],
        ['fold a stack of flyers', 'fold the stack', 'minutes', 'minute'],
      ] as const),
      ch = five(rng, t, rng.shuffle([(a + b) / 2, b - a, a / 2, (a + b) / 4, 2 * t]));
    return {
      prompt: `${n1} can ${job} in ${a} ${units}. ${n2} can ${again} in ${b} ${units}. Working together at those rates, how many ${units} will it take them to ${again}?`,
      ...ch,
      params: { kind: 'together', a, b },
      hints: [
        `In one ${one}, ${n1} does ${F(1, a)} of the job and ${n2} does ${F(1, b)} of it.`,
        `Together they do ${F(1, a)} + ${F(1, b)} = ${F(a + b, a * b, raw)} = ${F(1, t)} of the job each ${one}.`,
        `So the whole job takes <b>${ch.answer}</b> ${units}.`,
      ],
    };
  }
  function rateDrain(rng: Rng): Question<RateP> {
    let a: number, b: number;
    do {
      a = rng.int(3, 20);
      b = rng.int(a + 1, 3 * a);
    } while ((a * b) % (b - a) !== 0 || (a * b) / (b - a) > 120);
    const t = (a * b) / (b - a),
      ch = five(rng, t, rng.shuffle([b - a, a + b, (a * b) / (a + b), (a + b) / 2, 2 * a]));
    return {
      prompt: `A faucet can fill an empty tub in ${a} minutes. The open drain can empty a full tub in ${b} minutes. If the faucet runs while the drain is open, how many minutes will it take to fill the empty tub?`,
      ...ch,
      params: { kind: 'drain', a, b },
      hints: [
        `Each minute the faucet adds ${F(1, a)} of a tub and the drain takes away ${F(1, b)} of a tub.`,
        `Net: ${F(1, a)} − ${F(1, b)} = ${F(b - a, a * b, raw)} = ${F(1, t)} of a tub each minute.`,
        `So it takes <b>${ch.answer}</b> minutes.`,
      ],
    };
  }
  function rateTrip(rng: Rng): Question<RateP> {
    const bike = rng.bool();
    let u: number, v: number;
    do {
      u = bike ? rng.int(4, 15) : rng.int(20, 45);
      v = rng.int(u + 2, 2 * u + 4);
    } while ((2 * u * v) % (u + v) !== 0);
    const h = (2 * u * v) / (u + v),
      L = lcm(u, v),
      name = rng.pick(NAMES),
      ch = five(rng, h, rng.shuffle([(u + v) / 2, (u + v) / 2 - 1, v - u, h + 2, (u + v) / 2 + 1]));
    return {
      prompt: `${name} ${bike ? 'rides a bike' : 'drives'} to a lake at ${u} miles per hour and comes home along the same road at ${v} miles per hour. What is the average speed for the whole round trip, in miles per hour?`,
      ...ch,
      params: { kind: 'trip', a: u, b: v },
      hints: [
        `Average speed is total distance ÷ total time, not the average of the two speeds.`,
        `Pick a distance both speeds divide evenly, such as ${N(L)} miles each way. Going takes ${L / u} hours and coming back takes ${L / v} hours.`,
        `${N(2 * L)} miles in ${L / u + L / v} hours: ${N(2 * L)} ÷ ${L / u + L / v} = <b>${ch.answer}</b> miles per hour.`,
      ],
    };
  }
  function rateMix(rng: Rng): Question<RateP> {
    let p: number, q: number, r: number;
    do {
      p = rng.int(2, 7);
      q = rng.int(1, 6);
      r = rng.int(q + 1, q + 5);
    } while (gcd(p, q) !== 1 || gcd(p, r) !== 1);
    const m = rng.int(2, 9),
      red = p * m,
      k = (r - q) * m,
      ch = five(rng, red, rng.shuffle([q * m, (p + q) * m, r * m, k, red + p]));
    return {
      prompt: `A box holds red and blue marbles in the ratio ${p} : ${q}. After ${k} more blue marbles are added, the ratio of red marbles to blue marbles is ${p} : ${r}. How many red marbles are in the box?`,
      ...ch,
      params: { kind: 'mix', a: p, b: q, c: r, d: k },
      hints: [
        `Say there are ${M.term(p, 'm')} red and ${M.term(q, 'm')} blue marbles. The number of red marbles never changes.`,
        `After the new marbles, blue is ${M.term(r, 'm')}, so the ${k} new marbles are ${r} − ${q} = ${r - q} parts: ${V('m')} = ${k} ÷ ${r - q} = ${m}.`,
        `Red marbles: ${p} × ${m} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function rateChain(rng: Rng): Question<RateP> {
    let p: number, q: number, r: number, s: number;
    do {
      p = rng.int(1, 7);
      q = rng.int(2, 7);
      r = rng.int(2, 7);
      s = rng.int(1, 7);
    } while (gcd(p, q) !== 1 || gcd(r, s) !== 1 || q === r);
    const L = lcm(q, r),
      g = gcd(gcd((p * L) / q, L), (s * L) / r),
      x = (p * L) / q / g,
      y = L / g,
      z = (s * L) / r / g,
      m = rng.int(2, 6),
      T = (x + y + z) * m,
      ask = rng.pick([0, 2]),
      right = (ask ? z : x) * m,
      part = ask ? s : p,
      ch = five(
        rng,
        right,
        rng.shuffle([(T * part) / (p + q + s), (T * part) / (p + q + r + s), y * m, (ask ? x : z) * m, right + m]),
      ),
      what = ask ? 'brownies' : 'muffins';
    return {
      prompt: `At a bake sale, the ratio of muffins sold to cookies sold was ${p} : ${q}, and the ratio of cookies sold to brownies sold was ${r} : ${s}. In all, ${T} of these treats were sold. How many ${what} were sold?`,
      ...ch,
      params: { kind: 'chain', a: p, b: q, c: r, d: s, t: T, ask },
      hints: [
        `The cookies are ${q} parts in the first ratio and ${r} parts in the second. Rewrite both so cookies are ${L} parts.`,
        `muffins : cookies : brownies = ${(p * L) / q} : ${L} : ${(s * L) / r}${g > 1 ? ` = ${x} : ${y} : ${z}` : ''}.`,
        `${x + y + z} parts make ${T}, so one part is ${m}.`,
        `${ask ? 'Brownies' : 'Muffins'}: ${ask ? z : x} × ${m} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function rateCatch(rng: Rng): Question<RateP> {
    let u: number, v: number, dl: number;
    do {
      u = rng.int(2, 5);
      v = rng.int(8, 16);
      dl = rng.pick([10, 12, 15, 20, 24, 30, 40, 45]);
    } while ((u * dl) % (v - u) !== 0);
    const t = (u * dl) / (v - u),
      [n1, n2] = rng.sample(NAMES, 2) as [string, string],
      lead = F(u * dl, 60),
      ch = five(rng, t, rng.shuffle([t + dl, dl, (u * dl) / (u + v), (u * dl) / v, 2 * t]));
    return {
      prompt: `${n1} starts walking along a trail at ${u} miles per hour. After ${dl} minutes, ${n2} starts biking from the same spot along the same trail at ${v} miles per hour. How many minutes after ${n2} starts does ${n2} catch up with ${n1}?`,
      ...ch,
      params: { kind: 'catch', a: u, b: v, c: dl },
      hints: [
        `In ${dl} minutes, ${n1} walks ${u} × ${F(dl, 60)} = ${lead} ${u * dl === 60 ? 'mile' : 'miles'}. That is the head start.`,
        `${n2} gains ${v} − ${u} = ${v - u} miles on ${n1} every hour.`,
        `Closing a ${lead}-mile gap at ${v - u} miles per hour takes ${F(u * dl, 60 * (v - u))} of an hour, which is <b>${ch.answer}</b> minutes.`,
      ],
    };
  }
  A.skill<RateP>({
    id: 'amc8.ratios-rates',
    title: 'Ratios and rates',
    learn:
      p(
        `<b>For work problems, add rates, not times.</b> If one person finishes a job in 3 hours, they do ${F(1, 3)} of it each hour. Two workers together do the sum of their fractions each hour, and the time is 1 divided by that sum. A drain works the same way, with its rate subtracted.`,
      ) +
      p(
        `<b>Average speed is total distance divided by total time.</b> Going somewhere at 30 mph and back at 60 mph is not an average of 45 mph, because you spend more time at the slower speed. For ratios, write each amount as a number of parts, and keep track of which amount stays the same.`,
      ) +
      example(
        'Example',
        `A trip of 60 miles each way at 30 mph and then 60 mph takes 2 hours plus 1 hour. That is 120 miles in 3 hours, so the average speed is <b>40 mph</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['together', 'drain', 'trip', 'mix'] as const);
      if (kind === 'together') return rateTogether(rng);
      if (kind === 'drain') return rateDrain(rng);
      return kind === 'trip' ? rateTrip(rng) : rateMix(rng);
    },
    challenge(rng) {
      return rng.bool() ? rateChain(rng) : rateCatch(rng);
    },
    verify(q) {
      const { kind, a, b, c, d } = q.params;
      if (kind === 'together') {
        for (let T = 1; T <= 1000; T++) if (T * b + T * a === a * b) return isN(q, T);
        return 'no time fits';
      }
      if (kind === 'drain') {
        // count minutes, measuring the tub in pieces of 1/(ab)
        let level = 0,
          min = 0;
        while (level < a * b && min < 10000) {
          level += b - a;
          min++;
        }
        return isN(q, min);
      }
      if (kind === 'trip') {
        const D = a * b; // miles each way
        return isN(q, (2 * D) / (D / a + D / b));
      }
      if (kind === 'mix') {
        for (let red = 1; red <= 2000; red++) {
          if ((red * b) % a) continue;
          if (red * c! === a * ((red * b) / a + d!)) return isN(q, red);
        }
        return 'no count fits';
      }
      if (kind === 'chain') {
        const T = q.params.t!,
          ask = q.params.ask!;
        for (let ck = 1; ck <= T; ck++) {
          if ((ck * a) % b || (ck * d!) % c!) continue;
          const mu = (ck * a) / b,
            br = (ck * d!) / c!;
          if (mu + ck + br === T) return isN(q, ask ? br : mu);
        }
        return 'no split fits';
      }
      // catch-up: step through the minutes after the second person starts
      for (let m = 1; m <= 10000; m++) if (b * m >= a * (m + c!)) return isN(q, m);
      return 'never catches up';
    },
  });

  type AvgP = {
    kind: 'next' | 'groups' | 'mode-median' | 'remove' | 'two-more';
    n: number;
    m: number;
    m2: number;
    a?: number;
    b?: number;
    ask?: string;
  };
  function avgNext(rng: Rng): Question<AvgP> {
    let n: number,
      m: number,
      m2: number,
      s = 0;
    do {
      n = rng.int(3, 9);
      m = rng.int(70, 92);
      m2 = m + rng.pick([-3, -2, -1, 1, 2, 3, 4]);
      s = (n + 1) * m2 - n * m;
    } while (s < 40 || s > 100);
    const name = rng.pick(NAMES),
      ch = five(rng, s, rng.shuffle([2 * m2 - m, m2 + (n - 1) * (m2 - m), m2 + (n + 1) * (m2 - m), m + n * (m2 - m)]), {
        max: 100,
      });
    return {
      prompt: `${name}'s average score on ${n} quizzes is ${m}. After the next quiz, the average of all ${n + 1} quizzes is ${m2}. What did ${name} score on the new quiz?`,
      ...ch,
      params: { kind: 'next', n, m, m2 },
      hints: [
        `The first ${n} quizzes total ${n} × ${m} = ${N(n * m)} points.`,
        `All ${n + 1} quizzes total ${n + 1} × ${m2} = ${N((n + 1) * m2)} points.`,
        `The new quiz is the difference: ${(n + 1) * m2} − ${n * m} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function avgGroups(rng: Rng): Question<AvgP> {
    let n1: number,
      n2: number,
      a1: number,
      a2: number,
      c = 0;
    do {
      a1 = rng.int(80, 96);
      a2 = rng.int(60, 78);
      n1 = rng.int(8, 30);
      n2 = rng.int(5, 36);
      c = (n1 * a1 + n2 * a2) / (n1 + n2);
    } while (!Number.isInteger(c) || n1 === n2);
    const ch = five(rng, n2, rng.shuffle([(n1 * (c - a2)) / (a1 - c), n1, n1 + n2, n2 + 2, n2 - 2]));
    return {
      prompt: `In the morning class, ${n1} students took a test and averaged ${a1}. In the afternoon class, the students averaged ${a2} on the same test. The two classes together averaged ${c}. How many students are in the afternoon class?`,
      ...ch,
      params: { kind: 'groups', n: n1, m: a1, m2: a2, a: c },
      hints: [
        `Each morning student is ${a1 - c} points above the combined average of ${c}, and each afternoon student is ${c - a2} points below it.`,
        `The points above and below must balance: ${n1} × ${a1 - c} = ${n1 * (a1 - c)} = (afternoon students) × ${c - a2}.`,
        `${n1 * (a1 - c)} ÷ ${c - a2} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function avgModeMedian(rng: Rng, hard: boolean): Question<AvgP> {
    let mo: number,
      md: number,
      mn: number,
      e = 0;
    do {
      mo = rng.int(2, hard ? 15 : 8);
      md = mo + rng.int(1, hard ? 12 : 6);
      mn = md + rng.int(1, hard ? 12 : 6);
      e = 5 * mn - 2 * mo - 2 * md - 1;
    } while (e <= md + 1);
    const ask = rng.pick(['largest', 'range']),
      R = ask === 'largest' ? e : e - mo,
      ch = five(rng, R, rng.shuffle(ask === 'largest' ? [e + 1, e - 1, e + 2, e - mo] : [R + 1, R - 1, e, R + 2]));
    return {
      prompt: `A list of five positive integers has a mean of ${mn}, a median of ${md}, and a unique mode of ${mo}. What is the greatest possible value of ${ask === 'largest' ? 'the largest number in the list' : 'the range of the list (the largest number minus the smallest)'}?`,
      ...ch,
      params: { kind: 'mode-median', n: 5, m: mn, m2: md, a: mo, ask },
      hints: [
        `The five numbers add to 5 × ${mn} = ${5 * mn}. In order, the middle one is ${md}.`,
        `To leave the most for the largest number, keep the others small. The mode ${mo} must appear at least twice, so the two smallest are ${mo} and ${mo}.`,
        `The fourth number can't be ${md}, or ${md} would tie ${mo} as a mode, so it is at least ${md + 1}.`,
        ask === 'largest'
          ? `The largest is ${5 * mn} − ${mo} − ${mo} − ${md} − ${md + 1} = <b>${ch.answer}</b>.`
          : `The largest is ${5 * mn} − ${mo} − ${mo} − ${md} − ${md + 1} = ${e}, so the range is ${e} − ${mo} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function avgRemove(rng: Rng): Question<AvgP> {
    let n: number, m: number, x: number, y: number;
    do {
      n = rng.int(6, 14);
      m = rng.int(20, 60);
      x = rng.int(1, 5);
      y = rng.int(1, 5);
    } while (m - (n - 1) * y < 1);
    const m1 = m - x,
      m2 = m + y,
      L = n * m - (n - 1) * m1,
      S = n * m - (n - 1) * m2,
      ch = five(rng, L - S, rng.shuffle([m2 - m1, n * (m2 - m1), (n + 1) * (m2 - m1), (n - 2) * (m2 - m1)]));
    return {
      prompt: `The mean of ${n} numbers is ${m}. If the largest number is removed, the mean of the other ${n - 1} numbers is ${m1}. If instead the smallest number is removed, the mean of the other ${n - 1} numbers is ${m2}. What is the largest number minus the smallest number?`,
      ...ch,
      params: { kind: 'remove', n, m, m2, a: m1 },
      hints: [
        `All ${n} numbers total ${n} × ${m} = ${n * m}.`,
        `Without the largest, the total is ${n - 1} × ${m1} = ${(n - 1) * m1}, so the largest is ${n * m} − ${(n - 1) * m1} = ${L}.`,
        `Without the smallest, the total is ${n - 1} × ${m2} = ${(n - 1) * m2}, so the smallest is ${n * m} − ${(n - 1) * m2} = ${S}.`,
        `${L} − ${S} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function avgTwoMore(rng: Rng): Question<AvgP> {
    let n: number,
      m: number,
      m2: number,
      s = 0;
    do {
      n = rng.int(3, 10);
      m = rng.int(65, 90);
      m2 = m + rng.int(1, 5);
      s = ((n + 2) * m2 - n * m) / 2;
    } while (!Number.isInteger(s) || s > 100);
    const name = rng.pick(NAMES),
      ch = five(rng, s, rng.shuffle([2 * s, m2 + (m2 - m), m2 + n * (m2 - m), s - (m2 - m), m2 + 2 * (m2 - m)]), {
        max: 100,
      });
    return {
      prompt: `${name} has an average of ${m} on ${n} tests. After two more tests with the same score on each, the average of all ${n + 2} tests is ${m2}. What score did ${name} get on each of the two new tests?`,
      ...ch,
      params: { kind: 'two-more', n, m, m2 },
      hints: [
        `Before: ${n} × ${m} = ${N(n * m)} points.`,
        `After: ${n + 2} × ${m2} = ${N((n + 2) * m2)} points.`,
        `The two tests added ${N((n + 2) * m2)} − ${N(n * m)} = ${2 * s} points, so each scored ${2 * s} ÷ 2 = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<AvgP>({
    id: 'amc8.averages',
    title: 'Averages: mean, median and mode',
    learn:
      p(
        `<b>Turn every average into a total: total = average × how many.</b> When a score is added or removed, the change in the total is the score itself. That one idea solves most average problems on the AMC 8.`,
      ) +
      p(
        `The <b>median</b> is the middle number once the list is in order, and the <b>mode</b> is the number that appears most often; a unique mode appears more often than any other number. To make one number as large as possible, make every other number as small as the rules allow.`,
      ) +
      example(
        'Example',
        `Four quizzes average 85, so they total 340. After a fifth quiz the average is 86, so all five total 430. The fifth quiz scored 430 − 340 = <b>90</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['next', 'groups', 'mode-median'] as const);
      return kind === 'next' ? avgNext(rng) : kind === 'groups' ? avgGroups(rng) : avgModeMedian(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['remove', 'two-more', 'mode-median'] as const);
      return kind === 'remove' ? avgRemove(rng) : kind === 'two-more' ? avgTwoMore(rng) : avgModeMedian(rng, true);
    },
    verify(q) {
      const { kind, n, m, m2, a } = q.params;
      if (kind === 'next') {
        for (let s = 0; s <= 100; s++) if (n * m + s === (n + 1) * m2) return isN(q, s);
        return 'no score fits';
      }
      if (kind === 'two-more') {
        for (let s = 0; s <= 100; s++) if (n * m + 2 * s === (n + 2) * m2) return isN(q, s);
        return 'no score fits';
      }
      if (kind === 'groups') {
        for (let k = 1; k <= 1000; k++) if (n * m + k * m2 === a! * (n + k)) return isN(q, k);
        return 'no class size fits';
      }
      if (kind === 'remove') {
        let L = -1,
          S = -1;
        for (let v = 0; v <= 10000; v++) {
          if (n * m - v === (n - 1) * a!) L = v;
          if (n * m - v === (n - 1) * m2) S = v;
        }
        return isN(q, L - S);
      }
      // every list a ≤ b ≤ median ≤ d ≤ e of positive integers with the right total and a unique mode
      const total = 5 * m,
        md = m2,
        mo = a!;
      let best = -Infinity;
      for (let x = 1; x <= md; x++)
        for (let y = x; y <= md; y++)
          for (let d = md; d <= total; d++) {
            const e = total - x - y - md - d;
            if (e < d) break;
            const list = [x, y, md, d, e],
              count = (v: number) => list.filter((w) => w === v).length,
              top = Math.max(...list.map(count));
            if (count(mo) !== top || list.some((v) => v !== mo && count(v) === top)) continue;
            best = Math.max(best, q.params.ask === 'range' ? e - x : e);
          }
      return isN(q, best);
    },
  });

  /* ---------- Unit 2: counting and probability ---------- */
  /** a small count to start a sentence: "Six friends …" */
  const Word = (n: number) =>
    ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n] ||
    N(n);
  /** ordered pairs of digits 0–9 that add to k */
  const digitPairs = (k: number) => (k < 0 || k > 18 ? 0 : k <= 9 ? k + 1 : 19 - k);
  type DigitRule = {
    say: (n: number) => string;
    pick: (rng: Rng) => number;
    count: (n: number) => number;
    wrong: (n: number) => number[];
    why: (n: number) => string;
    test: (d: number[], n: number) => boolean;
  };
  const RULES3: Record<string, DigitRule> = {
    sum: {
      say: (s) => `whose digits add up to ${s}`,
      pick: (rng) => rng.int(4, 24),
      count: (s) => range(1, 9).reduce((t, h) => t + digitPairs(s - h), 0),
      wrong: (s) => {
        let noZero = 0;
        for (let h = 1; h <= 9; h++) for (let t = 1; t <= 9; t++) if (s - h - t >= 1 && s - h - t <= 9) noZero++;
        const all = range(0, 9).reduce((t, h) => t + digitPairs(s - h), 0);
        return [all, noZero, all - 1];
      },
      why: (s) =>
        `For each hundreds digit from 1 to 9, count the pairs of last two digits that make up the rest of ${s}: ${range(
          1,
          9,
        )
          .map((h) => digitPairs(s - h))
          .join(' + ')}.`,
      test: (d, s) => d[0]! + d[1]! + d[2]! === s,
    },
    product: {
      say: (P) => `whose digits multiply to ${P}`,
      pick: (rng) => rng.pick([6, 8, 12, 16, 18, 20, 24, 30, 36, 40, 48]),
      count: (P) => {
        let c = 0;
        for (let h = 1; h <= 9; h++) for (let t = 1; t <= 9; t++) if (P % (h * t) === 0 && P / (h * t) <= 9) c++;
        return c;
      },
      wrong: (P) => {
        let sets = 0;
        for (let h = 1; h <= 9; h++)
          for (let t = h; t <= 9; t++) if (P % (h * t) === 0 && P / (h * t) >= t && P / (h * t) <= 9) sets++;
        return [sets, 3 * sets, 2 * sets];
      },
      why: (P) =>
        `No digit can be 0. List the sets of three digits with product ${P}, then count the different orders of each set: 6 orders for three different digits, 3 when two match.`,
      test: (d, P) => d[0]! * d[1]! * d[2]! === P,
    },
    'at-least-one': {
      say: (k) => `that have at least one digit ${k}`,
      pick: (rng) => rng.pick([0, 1, 3, 5, 7, 9]),
      count: (k) => 900 - (k === 0 ? 9 * 9 * 9 : 8 * 9 * 9),
      wrong: (k) => [k === 0 ? 2 * 81 : 81 + 72 + 72, 1000 - 729, k === 0 ? 180 : 300],
      why: (k) =>
        `Count the opposite: three-digit numbers with no ${k}. ${k === 0 ? 'Every place has 9 choices (1–9): 9 × 9 × 9 = 729' : 'The first digit has 8 choices (not 0 or ' + k + '), the others 9 each: 8 × 9 × 9 = 648'}. Subtract from all 900 three-digit numbers.`,
      test: (d, k) => d.includes(k),
    },
    'even-distinct': {
      say: () => 'that are even and have three different digits',
      pick: () => 0,
      count: () => 9 * 8 + 4 * 8 * 8,
      wrong: () => [5 * 9 * 8, 320, 4 * 8 * 9, 450],
      why: () =>
        `Split by the last digit. Ending in 0: 9 × 8 = 72. Ending in 2, 4, 6 or 8: 4 choices for the last digit, then 8 for the first (not 0, not the last), then 8 for the middle: 4 × 8 × 8 = 256.`,
      test: (d) => d[2]! % 2 === 0 && new Set(d).size === 3,
    },
    'odd-distinct': {
      say: () => 'that are odd and have three different digits',
      pick: () => 0,
      count: () => 5 * 8 * 8,
      wrong: () => [5 * 9 * 8, 5 * 7 * 8, 328, 450],
      why: () =>
        `Choose the last digit first: 5 odd choices. The first digit can't be 0 or the last digit: 8 choices. The middle can't match either: 8 choices.`,
      test: (d) => d[2]! % 2 === 1 && new Set(d).size === 3,
    },
    'two-same': {
      say: () => 'that have exactly two equal digits (such as 474 or 119)',
      pick: () => 0,
      count: () => 900 - 9 * 9 * 8 - 9,
      wrong: () => [900 - 9 * 9 * 8, 270, 234, 216],
      why: () =>
        `Count what is left over: of the 900 three-digit numbers, 9 × 9 × 8 = 648 have all different digits and 9 have all three digits the same.`,
      test: (d) => new Set(d).size === 2,
    },
    increasing: {
      say: () => 'whose digits strictly increase from left to right (such as 147)',
      pick: () => 0,
      count: () => choose(9, 3),
      wrong: () => [choose(10, 3), 9 * 8 * 7, 72, 36],
      why: () =>
        `Any three different digits from 1 to 9 can be put in increasing order in exactly one way (0 can't be used, because it would have to come first). So count the sets: 9 × 8 × 7 ÷ 6.`,
      test: (d) => d[0]! < d[1]! && d[1]! < d[2]!,
    },
    decreasing: {
      say: () => 'whose digits strictly decrease from left to right (such as 830)',
      pick: () => 0,
      count: () => choose(10, 3),
      wrong: () => [choose(9, 3), 10 * 9 * 8, 210, 100],
      why: () =>
        `Any three different digits from 0 to 9 can be put in decreasing order in exactly one way, and 0 can only land last. So count the sets: 10 × 9 × 8 ÷ 6.`,
      test: (d) => d[0]! > d[1]! && d[1]! > d[2]!,
    },
  };
  const RULES4: Record<string, DigitRule> = {
    sum: {
      say: (s) => `whose digits add up to ${s}`,
      pick: (rng) => rng.int(4, 9),
      count: (s) => choose(s + 2, 3),
      wrong: (s) => [choose(s + 3, 3), choose(s + 1, 3), choose(s + 2, 2), choose(s + 2, 3) - 1],
      why: (s) =>
        `Take 1 from the first digit so every digit can be 0 or more: four digits adding to ${s - 1}. No digit can go over 9 when the total is only ${s - 1}, so this is stars and bars: C(${s - 1} + 3, 3) = C(${s + 2}, 3).`,
      test: (d, s) => d.reduce((t, x) => t + x, 0) === s,
    },
    palindrome: {
      say: (k) => `that read the same forward and backward and are divisible by ${k}`,
      pick: (rng) => rng.pick([3, 4, 6, 9, 12]),
      count: (k) => {
        let c = 0;
        for (let a = 1; a <= 9; a++) for (let b = 0; b <= 9; b++) if ((1001 * a + 110 * b) % k === 0) c++;
        return c;
      },
      wrong: (k) => [Math.round(90 / k), Math.round(9000 / k / 10), 90],
      why: (k) =>
        `A four-digit palindrome looks like ${V('abba')} = 1,001${V('a')} + 110${V('b')}, with ${V('a')} from 1 to 9 and ${V('b')} from 0 to 9. Go through the choices of ${V('a')} and count the ${V('b')} that make it divisible by ${k}.`,
      test: (d, k) => d[0] === d[3] && d[1] === d[2] && Number(d.join('')) % k === 0,
    },
    'two-digits': {
      say: () => 'that use exactly two different digits (such as 3,383 or 7,000)',
      pick: () => 0,
      count: () => choose(9, 2) * 14 + 9 * 7,
      wrong: () => [choose(10, 2) * 14, choose(9, 2) * 14, 576, 540],
      why: () =>
        `Two nonzero digits: C(9, 2) = 36 pairs, each giving 2<sup>4</sup> − 2 = 14 patterns that use both. A nonzero digit with 0: 9 choices, and the first place must hold the nonzero digit, leaving 2<sup>3</sup> − 1 = 7 patterns.`,
      test: (d) => new Set(d).size === 2,
    },
    'no-repeat-neighbors': {
      say: () => 'in which no two neighboring digits are the same',
      pick: () => 0,
      count: () => 9 * 9 * 9 * 9,
      wrong: () => [9 * 9 * 8 * 7, 9 * 10 * 9 * 9, 9 * 9 * 9 * 8, 8 * 9 * 9 * 9],
      why: () =>
        `The first digit has 9 choices (1–9). Each later digit can be anything except the digit just before it: 9 choices each time.`,
      test: (d) => d.every((x, i) => !i || x !== d[i - 1]),
    },
  };
  type CaseP = { kind: 'digits' | 'digits4' | 'coins' | 'sandwich'; rule: string; n: number; b?: number; t?: number };
  function caseDigits(rng: Rng, four: boolean): Question<CaseP> {
    const table = four ? RULES4 : RULES3,
      rule = rng.pick(Object.keys(table)),
      R = table[rule]!,
      n = R.pick(rng),
      right = R.count(n),
      ch = five(rng, right, rng.shuffle(R.wrong(n)));
    return {
      prompt: `How many ${four ? 'four' : 'three'}-digit positive integers are there ${R.say(n)}?`,
      ...ch,
      params: { kind: four ? 'digits4' : 'digits', rule, n },
      hints: [
        `Organize the count so that nothing is counted twice or missed.`,
        R.why(n),
        `That makes <b>${ch.answer}</b>.`,
      ],
    };
  }
  function caseCoins(rng: Rng): Question<CaseP> {
    const X = 5 * rng.int(5, 20),
      per = range(0, Math.floor(X / 25)).map((q) => Math.floor((X - 25 * q) / 10) + 1),
      right = per.reduce((t, x) => t + x, 0);
    let eachKind = 0;
    for (let q = 1; 25 * q < X; q++) for (let d = 1; 25 * q + 10 * d < X; d++) eachKind++;
    const ch = five(
      rng,
      right,
      rng.shuffle([right - 1, right + 1, eachKind, Math.floor(X / 10) + 1, right - per.length]),
    );
    return {
      prompt: `In how many different ways can you make ${X} cents using only nickels, dimes, and quarters? You don't have to use every kind of coin.`,
      ...ch,
      params: { kind: 'coins', rule: 'ndq', n: X },
      hints: [
        `Organize by the number of quarters, from 0 up to ${per.length - 1}.`,
        `For each choice, the dimes can be any number that fits, and nickels fill the rest: ${per
          .map((w, q) => `${M.plural(q, 'quarter')}: ${w} ${w === 1 ? 'way' : 'ways'}`)
          .join('; ')}.`,
        `${per.join(' + ')} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function caseSandwich(rng: Rng): Question<CaseP> {
    const b = rng.int(2, 5),
      f = rng.int(3, 8),
      t = rng.int(2, 5),
      right = b * f * 2 ** t,
      ch = five(rng, right, rng.shuffle([b * f * t, b * f * (t + 1), b * f * (2 ** t - 1), b + f + 2 ** t, right / 2]));
    return {
      prompt: `A deli offers ${b} kinds of bread, ${f} fillings, and ${t} toppings. A sandwich has one bread, one filling, and any number of the toppings, including none. How many different sandwiches can be made?`,
      ...ch,
      params: { kind: 'sandwich', rule: 'deli', n: f, b, t },
      hints: [
        `Choose the bread (${b} ways) and the filling (${f} ways).`,
        `Each topping is either on or off: 2 choices for each of the ${t} toppings, so 2<sup>${t}</sup> = ${2 ** t} topping choices, counting "no toppings".`,
        `${b} × ${f} × ${2 ** t} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<CaseP>({
    id: 'amc8.counting-cases',
    title: 'Counting by cases',
    learn:
      p(
        `<b>Multiply when choices happen one after another; add when you split into separate cases.</b> Handle the most restricted spot first: a first digit can't be 0, and a digit already used can't be used again.`,
      ) +
      p(
        `When one rule makes some cases different from others, split them. Counting even numbers with different digits, ending in 0 behaves differently from ending in 2, 4, 6 or 8, so count those two cases apart and add. When "at least one" is asked, it is often quicker to count the opposite and subtract.`,
      ) +
      example(
        'Example',
        `Ways to make 30 cents from nickels, dimes and quarters: with 1 quarter, the other 5 cents is one nickel (1 way). With no quarters, use 0, 1, 2 or 3 dimes and fill with nickels (4 ways). Total: <b>5</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['digits', 'digits', 'coins', 'sandwich'] as const);
      return kind === 'digits' ? caseDigits(rng, false) : kind === 'coins' ? caseCoins(rng) : caseSandwich(rng);
    },
    challenge(rng) {
      return caseDigits(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'digits' || P.kind === 'digits4') {
        const lo = P.kind === 'digits' ? 100 : 1000,
          rule = (P.kind === 'digits' ? RULES3 : RULES4)[P.rule]!;
        let c = 0;
        for (let v = lo; v < 10 * lo; v++) if (rule.test(String(v).split('').map(Number), P.n)) c++;
        return isN(q, c);
      }
      if (P.kind === 'coins') {
        // coin-change table: ways[x] = ways to make x cents
        const ways = Array(P.n + 1).fill(0);
        ways[0] = 1;
        for (const coin of [5, 10, 25]) for (let x = coin; x <= P.n; x++) ways[x] += ways[x - coin];
        return isN(q, ways[P.n]);
      }
      let c = 0;
      for (let br = 0; br < P.b!; br++) for (let fi = 0; fi < P.n; fi++) for (let m = 0; m < 1 << P.t!; m++) c++;
      return isN(q, c);
    },
  });

  type ArrP = { kind: 'line' | 'officers' | 'couples' | 'apart' | 'round'; n: number; rule?: string; k?: number };
  type LineRule = {
    say: (x: string, y: string) => string;
    count: (n: number) => number;
    wrong: (n: number) => number[];
    why: (n: number, x: string, y: string) => string[];
    test: (r: number[]) => boolean;
  };
  const LINE_RULES: Record<string, LineRule> = {
    'not-ends': {
      say: (x) => `${x} won't stand at either end of the line`,
      count: (n) => (n - 2) * fact(n - 1),
      wrong: (n) => [fact(n) - fact(n - 1), fact(n) - 2 * fact(n - 2), (n - 2) * fact(n - 2), fact(n - 1)],
      why: (n, x) => [
        `Place ${x} first: ${x} can take any of the ${n - 2} spots that are not at an end.`,
        `The other ${n - 1} friends fill the remaining spots in ${n - 1}! = ${N(fact(n - 1))} ways.`,
      ],
      test: (r) => r.indexOf(0) !== 0 && r.indexOf(0) !== r.length - 1,
    },
    'first-last': {
      say: (x, y) => `${x} can't be first in line and ${y} can't be last`,
      count: (n) => fact(n) - 2 * fact(n - 1) + fact(n - 2),
      wrong: (n) => [
        fact(n) - 2 * fact(n - 1),
        fact(n) - fact(n - 1),
        fact(n) - 2 * fact(n - 1) + 2 * fact(n - 2),
        fact(n) - fact(n - 2),
      ],
      why: (n, x, y) => [
        `Count all ${n}! = ${N(fact(n))} orders, then subtract the bad ones.`,
        `${x} first: ${n - 1}! = ${N(fact(n - 1))} orders. ${y} last: also ${N(fact(n - 1))}. Both at once: ${n - 2}! = ${N(fact(n - 2))}, and those were subtracted twice, so add them back.`,
      ],
      test: (r) => r[0] !== 0 && r[r.length - 1] !== 1,
    },
    'ahead-of': {
      say: (x, y) => `${x} must stand somewhere ahead of ${y} (not necessarily right in front)`,
      count: (n) => fact(n) / 2,
      wrong: (n) => [fact(n), fact(n - 1), fact(n) / 2 - fact(n - 1), fact(n) / 4],
      why: (n, x, y) => [
        `Pair each order with the order where ${x} and ${y} trade places.`,
        `In exactly one order of each pair ${x} is ahead, so half of the ${n}! = ${N(fact(n))} orders work.`,
      ],
      test: (r) => r.indexOf(0) < r.indexOf(1),
    },
    'one-between': {
      say: (x, y) => `exactly one person must stand between ${x} and ${y}`,
      count: (n) => 2 * (n - 2) * fact(n - 2),
      wrong: (n) => [(n - 2) * fact(n - 2), 2 * (n - 1) * fact(n - 2), 2 * fact(n - 1), 2 * (n - 2) * fact(n - 3)],
      why: (n, x, y) => [
        `Choose the two spots for ${x} and ${y}: spots 1 and 3, 2 and 4, and so on, which gives ${n - 2} pairs of spots, times 2 for which of them is in front.`,
        `The other ${n - 2} friends fill the remaining spots in ${n - 2}! = ${N(fact(n - 2))} ways.`,
      ],
      test: (r) => Math.abs(r.indexOf(0) - r.indexOf(1)) === 2,
    },
  };
  function arrLine(rng: Rng): Question<ArrP> {
    const n = rng.int(4, 6),
      rule = rng.pick(Object.keys(LINE_RULES)),
      R = LINE_RULES[rule]!,
      [x, y] = rng.sample(NAMES, 2) as [string, string],
      ch = five(rng, R.count(n), rng.shuffle(R.wrong(n)));
    return {
      prompt: `${Word(n)} friends, including ${x} and ${y}, line up for a photo. In how many different orders can they line up if ${R.say(x, y)}?`,
      ...ch,
      params: { kind: 'line', n, rule },
      hints: [...R.why(n, x, y), `That gives <b>${ch.answer}</b>.`],
    };
  }
  function arrOfficers(rng: Rng): Question<ArrP> {
    const n = rng.int(6, 12),
      right = n * (n - 1) * choose(n - 2, 2),
      ch = five(
        rng,
        right,
        rng.shuffle([n * (n - 1) * (n - 2) * (n - 3), choose(n, 4), n * (n - 1) * choose(n, 2), right / 2]),
      );
    return {
      prompt: `A club with ${n} members chooses a president, a secretary, and a two-person planning team. No one can have more than one of these jobs. In how many ways can the jobs be filled?`,
      ...ch,
      params: { kind: 'officers', n },
      hints: [
        `Choose the president (${n} ways), then the secretary (${n - 1} ways).`,
        `The team is a pair from the other ${n - 2} members, and order doesn't matter in a pair: C(${n - 2}, 2) = ${choose(n - 2, 2)}.`,
        `${n} × ${n - 1} × ${choose(n - 2, 2)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arrCouples(rng: Rng): Question<ArrP> {
    const n = rng.int(3, 12),
      all = choose(2 * n, 2),
      right = all - n,
      ch = five(rng, right, rng.shuffle([all, all - 2 * n, 2 * n * (2 * n - 2), right + 1]));
    return {
      prompt: `${Word(n)} couples go to a party. Everyone shakes hands once with every other person there except their own partner. How many handshakes are there?`,
      ...ch,
      params: { kind: 'couples', n },
      hints: [
        `Each of the ${2 * n} people shakes hands with ${2 * n - 2} others: everyone except themselves and their partner.`,
        `${2 * n} × ${2 * n - 2} counts every handshake twice, once for each person in it.`,
        `${2 * n} × ${2 * n - 2} ÷ 2 = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arrApart(rng: Rng): Question<ArrP> {
    const n = rng.int(6, 7),
      k = rng.int(2, 3),
      gaps = n - k + 1,
      place = fact(gaps) / fact(gaps - k),
      right = fact(n - k) * place,
      ch = five(
        rng,
        right,
        rng.shuffle([
          fact(n - k) * choose(gaps, k),
          fact(n - k) * choose(n - k - 1, k) * fact(k),
          right / 2,
          fact(n) - 2 * fact(n - 1),
        ]),
      );
    return {
      prompt: `${Word(n)} students line up, and ${k === 2 ? 'two' : 'three'} of them are wearing red shirts. In how many orders can the ${n} students line up so that no two students in red shirts stand next to each other?`,
      ...ch,
      params: { kind: 'apart', n, k },
      hints: [
        `Line up the ${n - k} students not in red first: ${n - k}! = ${N(fact(n - k))} ways.`,
        `That leaves ${gaps} gaps, counting both ends. Put the red shirts in different gaps, in order: ${range(
          gaps - k + 1,
          gaps,
        )
          .reverse()
          .join(' × ')} = ${place} ways.`,
        `${N(fact(n - k))} × ${place} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function arrRound(rng: Rng): Question<ArrP> {
    const n = rng.int(5, 8),
      [x, y] = rng.sample(NAMES, 2) as [string, string],
      right = fact(n - 1) - 2 * fact(n - 2),
      ch = five(
        rng,
        right,
        rng.shuffle([fact(n - 1), fact(n - 1) - fact(n - 2), fact(n) - 2 * fact(n - 1), (n - 2) * fact(n - 2)]),
      );
    return {
      prompt: `${Word(n)} people, including ${x} and ${y}, sit around a round table. Two seatings count as the same if one is a rotation of the other. In how many ways can they sit if ${x} and ${y} must not sit next to each other?`,
      ...ch,
      params: { kind: 'round', n },
      hints: [
        `Seat ${x} first; turning the table moves any seating to one with ${x} in that chair. The other ${n - 1} people fill the chairs in ${n - 1}! = ${N(fact(n - 1))} ways.`,
        `${y} is next to ${x} in 2 of the chairs, and then the other ${n - 2} fill the rest in ${n - 2}! ways: 2 × ${N(fact(n - 2))} = ${N(2 * fact(n - 2))} seatings to remove.`,
        `${N(fact(n - 1))} − ${N(2 * fact(n - 2))} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<ArrP>({
    id: 'amc8.arrangements',
    title: 'Arrangements and choosing',
    learn:
      p(
        `<b>When order matters, multiply the choices for each spot: ${V('n')} people line up in ${V('n')}! ways. When order doesn't matter, divide out the orders: a group of ${V('k')} from ${V('n')} can be chosen in C(${V('n')}, ${V('k')}) ways.</b>`,
      ) +
      p(
        `Restrictions come in a few kinds. <b>Place the fussy person first</b> ("not at either end"). <b>Count everything and subtract</b> the bad cases, adding back anything subtracted twice. <b>Use symmetry</b>: ${V('A')} is ahead of ${V('B')} in exactly half of all orders. <b>Fill the gaps</b>: to keep people apart, line up everyone else and drop them into separate gaps.`,
      ) +
      example(
        'Example',
        `Five friends line up, and Ana won't stand at either end. Ana can take any of the 3 middle spots, and the other 4 friends fill the rest in 4! = 24 ways: 3 × 24 = <b>72</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['line', 'line', 'officers', 'couples'] as const);
      return kind === 'line' ? arrLine(rng) : kind === 'officers' ? arrOfficers(rng) : arrCouples(rng);
    },
    challenge(rng) {
      return rng.bool() ? arrApart(rng) : arrRound(rng);
    },
    verify(q) {
      const P = q.params,
        n = P.n;
      if (P.kind === 'line') {
        const test = LINE_RULES[P.rule!]!.test;
        return isN(q, perms(range(0, n - 1)).filter(test).length);
      }
      if (P.kind === 'officers') {
        let c = 0;
        for (let pr = 0; pr < n; pr++)
          for (let se = 0; se < n; se++)
            for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (new Set([pr, se, i, j]).size === 4) c++;
        return isN(q, c);
      }
      if (P.kind === 'couples') {
        let c = 0;
        for (let i = 0; i < 2 * n; i++) for (let j = i + 1; j < 2 * n; j++) if (i >> 1 !== j >> 1) c++;
        return isN(q, c);
      }
      if (P.kind === 'apart') {
        // students 0 … k−1 wear red
        const ok = (r: number[]) => r.every((v, i) => !i || !(v < P.k! && r[i - 1]! < P.k!));
        return isN(q, perms(range(0, n - 1)).filter(ok).length);
      }
      // round table: person 0 fixed in chair 0; persons 1 and 2 must not be neighbors
      const ok = (r: number[]) => {
        const seats = [0].concat(r),
          i = seats.indexOf(1),
          j = seats.indexOf(2);
        return Math.abs(i - j) !== 1 && Math.abs(i - j) !== n - 1;
      };
      return isN(q, perms(range(1, n - 1)).filter(ok).length);
    },
  });

  type VennP = {
    kind: 'two' | 'three' | 'percent' | 'three-back';
    T: number;
    a: number;
    b: number;
    c?: number;
    ab?: number;
    ac?: number;
    bc?: number;
    abc?: number;
    none?: number;
    ask: string;
  };
  const PAIRS = [
    {
      x: 'play soccer',
      y: 'play basketball',
      both: 'play both sports',
      neither: 'play neither sport',
      onlyX: 'play soccer but not basketball',
      who: 'students in a gym class',
    },
    {
      x: 'have a dog',
      y: 'have a cat',
      both: 'have both',
      neither: 'have neither pet',
      onlyX: 'have a dog but no cat',
      who: 'students in a class',
    },
    {
      x: 'take Spanish',
      y: 'take art',
      both: 'take both classes',
      neither: 'take neither class',
      onlyX: 'take Spanish but not art',
      who: 'seventh graders',
    },
  ];
  function vennTwo(rng: Rng): Question<VennP> {
    const both = rng.int(2, 15),
      oa = rng.int(3, 20),
      ob = rng.int(3, 20),
      none = rng.int(1, 12),
      T = both + oa + ob + none,
      a = oa + both,
      b = ob + both,
      S = rng.pick(PAIRS),
      ask = rng.pick(['both', 'only-a', 'exactly-one']),
      right = ask === 'both' ? both : ask === 'only-a' ? oa : oa + ob,
      wrong =
        ask === 'both'
          ? [a + b - T, T - none, both + none, a + b - both]
          : ask === 'only-a'
            ? [a, a - none, ob, both]
            : [a + b - both, a + b, T - none, a + b - T],
      ch = five(rng, right, rng.shuffle(wrong)),
      what =
        ask === 'both'
          ? S.both
          : ask === 'only-a'
            ? S.onlyX
            : `${S.x} or ${S.y.replace(/^(play|have|take) /, '')}, but not both`;
    return {
      prompt: `Of the ${T} ${S.who}, ${a} ${S.x}, ${b} ${S.y}, and ${none} ${S.neither}. How many ${what}?`,
      ...ch,
      params: { kind: 'two', T, a, b, none, ask },
      hints: [
        `${T} − ${none} = ${T - none} are in at least one group.`,
        `${a} + ${b} = ${a + b} counts everyone in both groups twice, so ${a + b} − ${T - none} = ${both} are in both.`,
        ask === 'both'
          ? `So <b>${ch.answer}</b> ${S.both}.`
          : ask === 'only-a'
            ? `${a} − ${both} = <b>${ch.answer}</b>.`
            : `In exactly one group: ${T - none} − ${both} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  type Regions = { oA: number; oB: number; oC: number; ab: number; ac: number; bc: number; abc: number; none: number };
  const regions = (rng: Rng, big: boolean): Regions => ({
    oA: rng.int(2, big ? 25 : 12),
    oB: rng.int(2, big ? 25 : 12),
    oC: rng.int(2, big ? 25 : 12),
    ab: rng.int(1, big ? 9 : 6),
    ac: rng.int(1, big ? 9 : 6),
    bc: rng.int(1, big ? 9 : 6),
    abc: rng.int(1, big ? 8 : 5),
    none: rng.int(0, big ? 15 : 10),
  });
  const shown = (r: Regions) => ({
    A: r.oA + r.ab + r.ac + r.abc,
    B: r.oB + r.ab + r.bc + r.abc,
    C: r.oC + r.ac + r.bc + r.abc,
    AB: r.ab + r.abc,
    AC: r.ac + r.abc,
    BC: r.bc + r.abc,
    T: r.oA + r.oB + r.oC + r.ab + r.ac + r.bc + r.abc + r.none,
  });
  /** the seven regions of a three-circle diagram, worked out from the circle and overlap counts */
  const peel = (s: { A: number; B: number; C: number; AB: number; AC: number; BC: number }, abc: number) => {
    const ab = s.AB - abc,
      ac = s.AC - abc,
      bc = s.BC - abc;
    return [s.A - ab - ac - abc, s.B - ab - bc - abc, s.C - ac - bc - abc, ab, ac, bc, abc];
  };
  function vennThree(rng: Rng, big: boolean): Question<VennP> {
    const r = regions(rng, big),
      s = shown(r),
      ask = rng.pick(['none', 'exactly-one', 'exactly-two']),
      pairSum = s.AB + s.AC + s.BC,
      union = s.A + s.B + s.C - pairSum + r.abc,
      right = ask === 'none' ? r.none : ask === 'exactly-one' ? r.oA + r.oB + r.oC : r.ab + r.ac + r.bc,
      wrong =
        ask === 'none'
          ? [r.none + r.abc, r.none - r.abc, r.none + 2 * r.abc, s.T - (s.A + s.B + s.C) + 2 * pairSum - r.abc]
          : ask === 'exactly-one'
            ? [s.A + s.B + s.C - 2 * pairSum, s.A + s.B + s.C - 2 * pairSum + r.abc, union, right + r.abc]
            : [pairSum, pairSum - r.abc, pairSum - 2 * r.abc, right + r.abc],
      ch = five(rng, right, rng.shuffle(wrong)),
      what =
        ask === 'none'
          ? 'are in none of the three clubs'
          : ask === 'exactly-one'
            ? 'are in exactly one of the clubs'
            : 'are in exactly two of the clubs';
    return {
      prompt: `A survey of ${s.T} students found that ${s.A} ${isAre(s.A)} in the chess club, ${s.B} ${isAre(s.B)} in the drama club, and ${s.C} ${isAre(s.C)} in the robotics club. Also, ${s.AB} ${isAre(s.AB)} in both chess and drama, ${s.AC} ${isAre(s.AC)} in both chess and robotics, ${s.BC} ${isAre(s.BC)} in both drama and robotics, and ${r.abc} ${isAre(r.abc)} in all three. How many of the students ${what}?`,
      ...ch,
      params: { kind: 'three', T: s.T, a: s.A, b: s.B, c: s.C, ab: s.AB, ac: s.AC, bc: s.BC, abc: r.abc, ask },
      hints: [
        `Fill in a three-circle diagram from the middle out. ${r.abc} ${isAre(r.abc)} in all three.`,
        `Just chess and drama: ${s.AB} − ${r.abc} = ${r.ab}. Just chess and robotics: ${r.ac}. Just drama and robotics: ${r.bc}.`,
        `Chess only: ${s.A} − ${r.ab} − ${r.ac} − ${r.abc} = ${r.oA}. Drama only: ${r.oB}. Robotics only: ${r.oC}.`,
        ask === 'none'
          ? `In at least one club: ${union}. In none: ${s.T} − ${union} = <b>${ch.answer}</b>.`
          : ask === 'exactly-one'
            ? `${r.oA} + ${r.oB} + ${r.oC} = <b>${ch.answer}</b>.`
            : `${r.ab} + ${r.ac} + ${r.bc} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function vennPercent(rng: Rng): Question<VennP> {
    let T: number, pA: number, pB: number, pAB: number, nn: number;
    do {
      T = rng.pick([20, 25, 40, 50, 60, 75, 80, 100, 120, 125, 150, 200]);
      pA = 5 * rng.int(6, 16);
      pB = 5 * rng.int(4, 14);
      pAB = 5 * rng.int(1, 8);
      nn = 100 - pA - pB + pAB;
    } while (nn <= 0 || pAB >= Math.min(pA, pB) || (T * nn) % 100 !== 0);
    const k = (T * nn) / 100,
      ch = five(
        rng,
        T,
        rng.shuffle([
          (100 * k) / (100 - pA - pB),
          (100 * k) / (pA + pB - pAB),
          (100 * k) / (100 - pA - pB + 2 * pAB),
          T + k,
          T - k,
        ]),
      );
    return {
      prompt: `In a school club, ${pA}% of the members play a sport, ${pB}% play an instrument, and ${pAB}% do both. The other ${k} members do neither. How many members does the club have?`,
      ...ch,
      params: { kind: 'percent', T: 0, a: pA, b: pB, ab: pAB, none: k, ask: 'total' },
      hints: [
        `The percent doing at least one: ${pA}% + ${pB}% − ${pAB}% = ${100 - nn}%. The ${pAB}% doing both were counted twice.`,
        `So ${nn}% do neither, and that is ${k} members.`,
        `${k} ÷ ${N(nn / 100)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function vennThreeBack(rng: Rng): Question<VennP> {
    const r = regions(rng, true),
      s = shown(r),
      atLeast = s.T - r.none,
      ch = five(rng, r.abc, rng.shuffle([r.abc + r.none, r.abc + 1, 2 * r.abc, r.abc + 3]));
    return {
      prompt: `Each of ${s.T} campers was asked about three activities. Of these, ${s.A} like hiking, ${s.B} like swimming, and ${s.C} like canoeing. Also, ${s.AB} like both hiking and swimming, ${s.AC} like both hiking and canoeing, and ${s.BC} like both swimming and canoeing, while ${r.none} ${r.none === 1 ? 'likes' : 'like'} none of the three. How many campers like all three activities?`,
      ...ch,
      params: {
        kind: 'three-back',
        T: s.T,
        a: s.A,
        b: s.B,
        c: s.C,
        ab: s.AB,
        ac: s.AC,
        bc: s.BC,
        none: r.none,
        ask: 'abc',
      },
      hints: [
        `${s.T} − ${r.none} = ${atLeast} campers like at least one activity.`,
        `By inclusion-exclusion, at least one = (${s.A} + ${s.B} + ${s.C}) − (${s.AB} + ${s.AC} + ${s.BC}) + (all three), so ${atLeast} = ${s.A + s.B + s.C} − ${s.AB + s.AC + s.BC} + (all three).`,
        `All three = ${atLeast} − ${s.A + s.B + s.C} + ${s.AB + s.AC + s.BC} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<VennP>({
    id: 'amc8.overlapping-groups',
    title: 'Overlapping groups',
    learn:
      p(
        `When groups overlap, adding them counts the overlap more than once. <b>For two groups: in at least one = (first) + (second) − (both).</b> Everyone else is in neither.`,
      ) +
      p(
        `For three groups, draw three overlapping circles and <b>fill them in from the middle out</b>: start with the number in all three, then the "just two" regions (each pair count minus the middle), then the "just one" regions. The formula is: in at least one = (sum of the three) − (sum of the three pair counts) + (all three).`,
      ) +
      example(
        'Example',
        `Of 30 students, 18 play soccer, 15 play basketball, and 4 play neither. So 26 play at least one, and 18 + 15 − 26 = <b>7</b> play both.`,
      ),
    make(rng) {
      const kind = rng.pick(['two', 'three', 'percent'] as const);
      return kind === 'two' ? vennTwo(rng) : kind === 'three' ? vennThree(rng, false) : vennPercent(rng);
    },
    challenge(rng) {
      return rng.bool() ? vennThreeBack(rng) : vennThree(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'two') {
        for (let x = 0; x <= Math.min(P.a, P.b); x++) {
          if (P.a - x + (P.b - x) + x + P.none! !== P.T) continue;
          return isN(q, P.ask === 'both' ? x : P.ask === 'only-a' ? P.a - x : P.a + P.b - 2 * x);
        }
        return 'no overlap fits';
      }
      if (P.kind === 'percent') {
        for (let T = 1; T <= 5000; T++) if (T * (100 - P.a - P.b + P.ab!) === 100 * P.none!) return isN(q, T);
        return 'no total fits';
      }
      const s = { A: P.a, B: P.b, C: P.c!, AB: P.ab!, AC: P.ac!, BC: P.bc! };
      if (P.kind === 'three-back') {
        for (let x = 0; x <= Math.min(s.AB, s.AC, s.BC); x++) {
          const reg = peel(s, x);
          if (reg.every((v) => v >= 0) && reg.reduce((t, v) => t + v, 0) + P.none! === P.T) return isN(q, x);
        }
        return 'no middle count fits';
      }
      const reg = peel(s, P.abc!);
      if (reg.some((v) => v < 0)) return 'a region came out negative';
      const inside = reg.reduce((t, v) => t + v, 0);
      return isN(
        q,
        P.ask === 'none'
          ? P.T - inside
          : P.ask === 'exactly-one'
            ? reg[0]! + reg[1]! + reg[2]!
            : reg[3]! + reg[4]! + reg[5]!,
      );
    },
  });

  type ProbP = {
    kind: 'dice' | 'marbles' | 'coins' | 'three-dice' | 'pick-two';
    ev: string;
    s: number;
    r?: number;
    b?: number;
    g?: number;
    n?: number;
  };
  /** ordered rolls of two dice that add to k */
  const dicePairs = (k: number) => (k < 2 || k > 12 ? 0 : 6 - Math.abs(k - 7));
  type DiceEvent = {
    say: (s: number) => string;
    pick: (rng: Rng) => number;
    count: (s: number) => number;
    test: (x: number, y: number, s: number) => boolean;
  };
  const DICE: Record<string, DiceEvent> = {
    'sum-is': {
      say: (s) => `the sum of the two numbers is ${s}`,
      pick: (rng) => rng.int(3, 11),
      count: (s) => dicePairs(s),
      test: (x, y, s) => x + y === s,
    },
    'sum-prime': {
      say: () => 'the sum of the two numbers is a prime number',
      pick: () => 0,
      count: () => [2, 3, 5, 7, 11].reduce((t, v) => t + dicePairs(v), 0),
      test: (x, y) => isPrime(x + y),
    },
    'sum-at-least': {
      say: (s) => `the sum of the two numbers is at least ${s}`,
      pick: (rng) => rng.int(8, 11),
      count: (s) => range(s, 12).reduce((t, v) => t + dicePairs(v), 0),
      test: (x, y, s) => x + y >= s,
    },
    'product-multiple': {
      say: (s) => `the product of the two numbers is a multiple of ${s}`,
      pick: (rng) => rng.pick([2, 3, 4, 6]),
      // the complement: 2 → both odd (9); 3 → neither a 3 nor a 6 (16); 4 → both odd, or a 2 or 6 with an odd (9 + 12);
      // 6 → both odd or neither a multiple of 3, minus both of those (9 + 16 − 4)
      count: (s) => 36 - ({ 2: 9, 3: 16, 4: 21, 6: 21 } as Record<number, number>)[s]!,
      test: (x, y, s) => (x * y) % s === 0,
    },
    differ: {
      say: (s) => `the two numbers differ by exactly ${s}`,
      pick: (rng) => rng.int(1, 4),
      count: (s) => 2 * (6 - s),
      test: (x, y, s) => Math.abs(x - y) === s,
    },
    double: {
      say: () => 'one number is exactly twice the other',
      pick: () => 0,
      count: () => 2 * 3,
      test: (x, y) => x === 2 * y || y === 2 * x,
    },
  };
  function probDice(rng: Rng): Question<ProbP> {
    const ev = rng.pick(Object.keys(DICE)),
      E = DICE[ev]!,
      s = E.pick(rng),
      c = E.count(s),
      list: string[] = [];
    let unordered = 0;
    for (let x = 1; x <= 6; x++)
      for (let y = 1; y <= 6; y++)
        if (E.test(x, y, s)) {
          list.push(`(${x}, ${y})`);
          if (x <= y) unordered++;
        }
    const ch = fiveF(
      rng,
      [c, 36],
      rng.shuffle<Q2>([
        [unordered, 21],
        [unordered, 36],
        [36 - c, 36],
        [c + 1, 36],
        [c - 1, 36],
      ]),
      { hi: 1 },
    );
    return {
      prompt: `Two fair six-sided dice are rolled. What is the probability that ${E.say(s)}?`,
      ...ch,
      params: { kind: 'dice', ev, s },
      hints: [
        `There are 6 × 6 = 36 equally likely outcomes. Count them as ordered pairs (first die, second die), so (1, 2) and (2, 1) are different.`,
        c <= 10 ? `The outcomes that work: ${list.join(', ')}. That is ${c}.` : `${c} of the 36 outcomes work.`,
        `So the probability is ${unsimp(c, 36)}<b>${ch.answer}</b>.`,
      ],
    };
  }
  function probMarbles(rng: Rng): Question<ProbP> {
    const r = rng.int(2, 8),
      b = rng.int(2, 8),
      g = rng.chance(0.4) ? rng.int(1, 5) : 0,
      n = r + b + g,
      all = n * (n - 1),
      same = r * (r - 1) + b * (b - 1) + g * (g - 1),
      sq = r * r + b * b + g * g,
      ask = rng.pick(['same', 'different', 'both-red']),
      [num, wrong]: [number, Q2[]] =
        ask === 'same'
          ? [
              same,
              [
                [sq, n * n],
                [same, n * n],
                [all - same, all],
                [same + 2, all],
              ],
            ]
          : ask === 'different'
            ? [
                all - same,
                [
                  [n * n - sq, n * n],
                  [same, all],
                  [all - same, n * n],
                  [all - same - 2, all],
                ],
              ]
            : [
                r * (r - 1),
                [
                  [r * r, n * n],
                  [r, n],
                  [r * (r - 1), n * n],
                  [r - 1, n - 1],
                ],
              ],
      ch = fiveF(rng, [num, all], rng.shuffle(wrong), { hi: 1 }),
      what =
        ask === 'same'
          ? 'both marbles are the same color'
          : ask === 'different'
            ? 'the two marbles are different colors'
            : 'both marbles are red',
      bag = g ? `${r} red, ${b} blue, and ${g} green marbles` : `${r} red and ${b} blue marbles`,
      parts = [`both red: ${r} × ${r - 1} = ${r * (r - 1)}`, `both blue: ${b} × ${b - 1} = ${b * (b - 1)}`].concat(
        g > 1 ? [`both green: ${g} × ${g - 1} = ${g * (g - 1)}`] : [],
      );
    return {
      prompt: `A bag holds ${bag}. Two marbles are drawn at random, one after the other, without putting the first one back. What is the probability that ${what}?`,
      ...ch,
      params: { kind: 'marbles', ev: ask, s: 0, r, b, g },
      hints: [
        `Count ordered draws: ${n} choices for the first marble and ${n - 1} for the second, so ${all} in all.`,
        ask === 'both-red'
          ? `Both red: ${r} choices, then ${r - 1}: ${r * (r - 1)} draws.`
          : `Same color: ${parts.join('; ')}, for ${same} in all.${ask === 'different' ? ` Different colors: ${all} − ${same} = ${all - same}.` : ''}`,
        `So the probability is ${unsimp(num, all)}<b>${ch.answer}</b>.`,
      ],
    };
  }
  function probCoins(rng: Rng): Question<ProbP> {
    const n = rng.int(3, 6),
      ask = rng.pick(['exactly', 'at-least', 'more']),
      k = ask === 'exactly' ? rng.int(1, n - 1) : ask === 'at-least' ? rng.int(2, n - 1) : Math.floor(n / 2) + 1,
      tot = 2 ** n,
      sumFrom = (lo: number) => range(lo, n).reduce((t, i) => t + choose(n, i), 0),
      c = ask === 'exactly' ? choose(n, k) : sumFrom(k),
      wrong: Q2[] =
        ask === 'exactly'
          ? [
              [sumFrom(k), tot],
              [1, n + 1],
              [choose(n, k) + 1, tot],
              [k, n],
            ]
          : ask === 'at-least'
            ? [
                [choose(n, k), tot],
                [n - k + 1, n + 1],
                [sumFrom(k + 1), tot],
                [c + 1, tot],
              ]
            : [
                [n - k + 1, n + 1],
                [sumFrom(Math.ceil(n / 2)), tot],
                [c - 1, tot],
                [c + 1, tot],
              ],
      ch = fiveF(rng, [c, tot], rng.shuffle(wrong), { hi: 1 }),
      what =
        ask === 'exactly'
          ? `exactly ${M.plural(k, 'head')}`
          : ask === 'at-least'
            ? `at least ${k} heads`
            : 'more heads than tails',
      terms = (ask === 'exactly' ? [k] : range(k, n)).map((i) => `C(${n}, ${i}) = ${choose(n, i)}`);
    return {
      prompt: `${Word(n)} fair coins are tossed. What is the probability of getting ${what}?`,
      ...ch,
      params: { kind: 'coins', ev: ask, s: k, n },
      hints: [
        `Each coin lands 2 ways, so there are 2<sup>${n}</sup> = ${tot} equally likely outcomes. They are not equally likely by number of heads.`,
        `Choose which coins are heads: ${terms.join(', ')}${terms.length > 1 ? `, for ${c} in all` : ''}.`,
        `So the probability is ${unsimp(c, tot)}<b>${ch.answer}</b>.`,
      ],
    };
  }
  function probThreeDice(rng: Rng): Question<ProbP> {
    const s = rng.int(5, 16),
      c = choose(s - 1, 2) - 3 * choose(s - 7, 2) + 3 * choose(s - 13, 2),
      byFirst = range(1, 6).map((x) => dicePairs(s - x));
    let unordered = 0;
    for (let x = 1; x <= 6; x++)
      for (let y = x; y <= 6; y++) for (let z = y; z <= 6; z++) if (x + y + z === s) unordered++;
    const ch = fiveF(
      rng,
      [c, 216],
      rng.shuffle<Q2>([
        [unordered, 56],
        [unordered, 216],
        [c + 3, 216],
        [c - 3, 216],
        [dicePairs(s - 3), 36],
      ]),
      { hi: 1 },
    );
    return {
      prompt: `Three fair six-sided dice are rolled. What is the probability that the sum of the three numbers is ${s}?`,
      ...ch,
      params: { kind: 'three-dice', ev: 'sum', s },
      hints: [
        `There are 6 × 6 × 6 = 216 equally likely ordered outcomes.`,
        `Go by the first die: if it shows 1, the other two must add to ${s - 1}, and so on. The ways are ${byFirst.join(' + ')} = ${c}.`,
        `So the probability is ${unsimp(c, 216)}<b>${ch.answer}</b>.`,
      ],
    };
  }
  function probPickTwo(rng: Rng): Question<ProbP> {
    const n = rng.int(6, 15),
      pp = rng.pick([2, 3, 5]),
      m = Math.floor(n / pp),
      all = choose(n, 2),
      bad = choose(n - m, 2),
      ch = fiveF(
        rng,
        [all - bad, all],
        rng.shuffle<Q2>([
          [m, n],
          [n * n - (n - m) * (n - m), n * n],
          [choose(m, 2), all],
          [2 * m, n],
          [m * (n - m), all],
        ]),
        { hi: 1 },
      );
    return {
      prompt: `Two different numbers are chosen at random from the whole numbers 1 through ${n}. What is the probability that their product is a multiple of ${pp}?`,
      ...ch,
      params: { kind: 'pick-two', ev: 'product', s: pp, n },
      hints: [
        `There are C(${n}, 2) = ${all} equally likely pairs.`,
        `The product misses being a multiple of ${pp} only when neither number is one. ${n - m} of the numbers are not multiples of ${pp}, giving C(${n - m}, 2) = ${bad} such pairs.`,
        `(${all} − ${bad}) ÷ ${all} = ${unsimp(all - bad, all)}<b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<ProbP>({
    id: 'amc8.probability',
    title: 'Probability by counting',
    learn:
      p(
        `<b>Probability = (outcomes that work) ÷ (all outcomes), when every outcome is equally likely.</b> The hard part is choosing outcomes that really are equally likely: for two dice, use the 36 ordered pairs, so a 1 and a 2 counts as two outcomes, (1, 2) and (2, 1).`,
      ) +
      p(
        `Drawing without putting back changes the second draw: from 5 marbles, there are 5 × 4 = 20 ordered draws. For coins, there are 2<sup>${V('n')}</sup> outcomes, and the number with exactly ${V('k')} heads is C(${V('n')}, ${V('k')}). When the event is "at least one" or "not", count the opposite and subtract.`,
      ) +
      example(
        'Example',
        `Two dice are rolled. A sum of 9 comes from (3, 6), (4, 5), (5, 4) and (6, 3), so the probability is 4 out of 36, which is <b>${F(1, 9)}</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['dice', 'marbles', 'coins'] as const);
      return kind === 'dice' ? probDice(rng) : kind === 'marbles' ? probMarbles(rng) : probCoins(rng);
    },
    challenge(rng) {
      return rng.bool() ? probThreeDice(rng) : probPickTwo(rng);
    },
    verify(q) {
      const P = q.params;
      let good = 0,
        all = 0;
      if (P.kind === 'dice') {
        const test = DICE[P.ev]!.test;
        for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++, all++) if (test(x, y, P.s)) good++;
      } else if (P.kind === 'three-dice') {
        for (let x = 1; x <= 6; x++)
          for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++, all++) if (x + y + z === P.s) good++;
      } else if (P.kind === 'marbles') {
        const n = P.r! + P.b! + P.g!,
          color = (i: number) => (i < P.r! ? 0 : i < P.r! + P.b! ? 1 : 2);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            if (i === j) continue;
            all++;
            const same = color(i) === color(j);
            if (P.ev === 'same' ? same : P.ev === 'different' ? !same : color(i) === 0 && color(j) === 0) good++;
          }
      } else if (P.kind === 'coins') {
        const n = P.n!;
        for (let m = 0; m < 1 << n; m++, all++) {
          let heads = 0;
          for (let t = 0; t < n; t++) heads += (m >> t) & 1;
          if (P.ev === 'exactly' ? heads === P.s : P.ev === 'at-least' ? heads >= P.s : heads > n - heads) good++;
        }
      } else {
        for (let i = 1; i <= P.n!; i++) for (let j = i + 1; j <= P.n!; j++, all++) if ((i * j) % P.s === 0) good++;
      }
      return isF(q, good, all);
    },
  });

  /* ---------- Unit 3: number theory ---------- */
  const SMALL_PRIMES = [2, 3, 5, 7, 11, 13];
  const factorText = (f: Q2[]) => f.map(([pr, e]) => (e === 1 ? String(pr) : M.sup(pr, e))).join(' × ');
  /** a number with a known prime factorization */
  function factored(rng: Rng, needSquare = false, needTwo = false): { n: number; f: Q2[] } {
    let n: number,
      f: Q2[] = [];
    do {
      const ps = rng.sample(SMALL_PRIMES, rng.int(2, 3)).sort((x, y) => x - y);
      f = ps.map((pr) => [pr, rng.int(1, pr < 5 ? 4 : 2)] as Q2);
      n = f.reduce((t, [pr, e]) => t * pr ** e, 1);
    } while (
      n < 100 ||
      n > 200000 ||
      (needSquare && !f.some(([, e]) => e >= 2)) ||
      (needTwo && f[0]![0] !== 2) ||
      (needTwo && f.length < 2)
    );
    return { n, f };
  }
  /** the prime factors of n, with exponents, by trial division */
  const factorize = (n: number): Q2[] => {
    const out: Q2[] = [];
    for (let d = 2; d * d <= n; d++) {
      let e = 0;
      while (n % d === 0) {
        n /= d;
        e++;
      }
      if (e) out.push([d, e]);
    }
    if (n > 1) out.push([n, 1]);
    return out;
  };
  type FacP = {
    kind: 'count' | 'special' | 'big-prime' | 'least' | 'three-divisors';
    N: number;
    ask?: string;
    k?: number;
  };
  function facCount(rng: Rng): Question<FacP> {
    const { n, f } = factored(rng),
      es = f.map(([, e]) => e),
      right = es.reduce((t, e) => t * (e + 1), 1),
      ch = five(
        rng,
        right,
        rng.shuffle([
          es.reduce((t, e) => t * e, 1),
          es.reduce((t, e) => t + e + 1, 0),
          right - 2,
          right / 2,
          right + 1,
        ]),
      );
    return {
      prompt: `How many positive divisors does ${N(n)} have?`,
      ...ch,
      params: { kind: 'count', N: n },
      hints: [
        `Factor it into primes: ${N(n)} = ${factorText(f)}.`,
        `A divisor picks an exponent for each prime, from 0 up to its exponent in ${N(n)}: ${f.map(([pr, e]) => `${e + 1} choices for ${pr}`).join(', ')}.`,
        `${es.map((e) => e + 1).join(' × ')} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function facSpecial(rng: Rng): Question<FacP> {
    const ask = rng.pick(['square', 'odd', 'multiple']),
      { n, f } = factored(rng, ask === 'square', ask === 'odd'),
      es = f.map(([, e]) => e),
      all = es.reduce((t, e) => t * (e + 1), 1),
      mi = rng.int(0, f.length - 1),
      [mp, me] = f[mi]!,
      right =
        ask === 'square'
          ? es.reduce((t, e) => t * (Math.floor(e / 2) + 1), 1)
          : ask === 'odd'
            ? es.slice(1).reduce((t, e) => t * (e + 1), 1)
            : (all / (me + 1)) * me,
      wrong =
        ask === 'square'
          ? [
              es.reduce((t, e) => t * Math.floor(e / 2), 1),
              all / 2,
              right + 1,
              es.reduce((t, e) => t * Math.ceil(e / 2), 1),
            ]
          : ask === 'odd'
            ? [all - right, right - 1, all / 2, right + 1]
            : [all - right, all, right - 1, right + 1],
      ch = five(rng, right, rng.shuffle(wrong)),
      what = ask === 'square' ? 'are perfect squares' : ask === 'odd' ? 'are odd' : `are multiples of ${mp}`;
    return {
      prompt: `How many positive divisors of ${N(n)} ${what}?`,
      ...ch,
      params: { kind: 'special', N: n, ask, k: mp },
      hints: [
        `Factor it into primes: ${N(n)} = ${factorText(f)}. A divisor picks an exponent for each prime, up to the one shown.`,
        ask === 'square'
          ? `A perfect square needs every exponent even: ${f.map(([pr, e]) => `${Math.floor(e / 2) + 1} even choices for ${pr}`).join(', ')}.`
          : ask === 'odd'
            ? `An odd divisor must use 2<sup>0</sup>; the other primes are free: ${f
                .slice(1)
                .map(([pr, e]) => `${e + 1} choices for ${pr}`)
                .join(', ')}.`
            : `A multiple of ${mp} must use ${mp} at least once: ${me} choices for its exponent (1 to ${me}), and the other primes are free.`,
        `That gives <b>${ch.answer}</b>.`,
      ],
    };
  }
  function facBigPrime(rng: Rng): Question<FacP> {
    let a: number, b: number;
    do {
      a = rng.int(20, 160);
      b = rng.int(1, 15);
    } while (!(isPrime(a - b) && isPrime(a + b)) || a - b < 7);
    const X = a * a - b * b,
      ask = rng.pick(['largest', 'sum']),
      right = ask === 'largest' ? a + b : 2 * a,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'largest' ? [a - b, a, a + b + 2, a + b - 2, a + 2 * b] : [2 * a + 2, a + b, 2 * a - 2, 2 * a + b],
        ),
      );
    return {
      prompt: `What is the ${ask === 'largest' ? 'largest prime factor' : 'sum of the prime factors'} of ${N(X)}?`,
      ...ch,
      params: { kind: 'big-prime', N: X, ask },
      hints: [
        `${N(X)} is just below the square ${sup2(a)} = ${N(a * a)}: ${N(X)} = ${sup2(a)} − ${sup2(b)}.`,
        `A difference of squares factors: (${a} − ${b})(${a} + ${b}) = ${a - b} × ${a + b}, and both factors are prime.`,
        ask === 'largest'
          ? `The largest prime factor is <b>${ch.answer}</b>.`
          : `${a - b} + ${a + b} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function facLeast(rng: Rng): Question<FacP> {
    const k = rng.pick([6, 8, 10, 12, 14, 15, 16, 18, 20, 24]),
      parts: number[][] = [];
    const split = (rest: number, most: number, cur: number[]) => {
      if (rest === 1) {
        parts.push(cur);
        return;
      }
      for (let f = Math.min(rest, most); f >= 2; f--) if (rest % f === 0) split(rest / f, f, cur.concat(f));
    };
    split(k, k, []);
    const value = (ex: number[]) => ex.reduce((t, e, i) => t * SMALL_PRIMES[i]! ** e, 1),
      cands = new Set<number>();
    for (const pt of parts) {
      const ex = pt.map((f) => f - 1);
      cands.add(value(ex));
      cands.add(value(ex.slice().reverse()));
    }
    const sorted = [...cands].sort((x, y) => x - y),
      right = sorted[0]!,
      ch = five(rng, right, sorted.slice(1, 5).concat([2 * right]));
    return {
      prompt: `What is the smallest positive integer that has exactly ${k} positive divisors?`,
      ...ch,
      params: { kind: 'least', N: 0, k },
      hints: [
        `If ${V('n')} = ${M.sup(V('p'), V('a'))} × ${M.sup(V('q'), V('b'))} × ⋯, it has (${V('a')} + 1)(${V('b')} + 1)⋯ divisors. So write ${k} as a product: ${parts.map((pt) => pt.join(' × ')).join(', ')}.`,
        `Each way gives exponents one less than its factors. Put the biggest exponent on 2, the next on 3, and so on: ${parts
          .map(
            (pt) =>
              `${factorText(pt.map((f, i) => [SMALL_PRIMES[i]!, f - 1] as Q2))} = ${N(value(pt.map((f) => f - 1)))}`,
          )
          .join('; ')}.`,
        `The smallest is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function facThreeDivisors(rng: Rng): Question<FacP> {
    const top = rng.int(60, 1500),
      root = Math.floor(Math.sqrt(top)),
      primes = range(2, root).filter(isPrime),
      right = primes.length,
      ch = five(
        rng,
        right,
        rng.shuffle([root, root - 1, right + 1, right - 1, range(2, root).filter((x) => !isPrime(x)).length]),
      );
    return {
      prompt: `How many integers from 1 to ${N(top)} have exactly three positive divisors?`,
      ...ch,
      params: { kind: 'three-divisors', N: top },
      hints: [
        `A number with exactly three divisors is the square of a prime ${V('p')}: its divisors are 1, ${V('p')}, and ${sup2(V('p'))}. Any other number has divisors in pairs, or more of them.`,
        `So count the primes ${V('p')} with ${sup2(V('p'))} ≤ ${N(top)}, which means ${V('p')} ≤ ${root}: ${primes.join(', ')}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<FacP>({
    id: 'amc8.primes-factors',
    title: 'Primes and divisors',
    learn:
      p(
        `<b>Factor into primes first.</b> If ${V('n')} = ${M.sup(V('p'), V('a'))} × ${M.sup(V('q'), V('b'))} × ⋯, then every divisor uses each prime with an exponent from 0 up to its exponent in ${V('n')}. So <b>${V('n')} has (${V('a')} + 1)(${V('b')} + 1)⋯ positive divisors.</b>`,
      ) +
      p(
        `The same idea counts special divisors: square divisors use only even exponents, odd divisors use 2<sup>0</sup>. Watch for disguised factorizations too: a number just below a perfect square, such as 9,991 = 100² − 3², factors as (100 − 3)(100 + 3).`,
      ) +
      example(
        'Example',
        `360 = 2<sup>3</sup> × 3<sup>2</sup> × 5, so it has (3 + 1)(2 + 1)(1 + 1) = <b>24</b> divisors. Of these, the perfect squares use exponent 0 or 2 on 2, 0 or 2 on 3, and 0 on 5: 2 × 2 × 1 = 4 of them.`,
      ),
    make(rng) {
      const kind = rng.pick(['count', 'special', 'big-prime'] as const);
      return kind === 'count' ? facCount(rng) : kind === 'special' ? facSpecial(rng) : facBigPrime(rng);
    },
    challenge(rng) {
      return rng.bool() ? facLeast(rng) : facThreeDivisors(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'least') {
        for (let n = 1; n <= 100000; n++) if (tau(n) === P.k) return isN(q, n);
        return 'none found';
      }
      if (P.kind === 'three-divisors') {
        let c = 0;
        for (let n = 1; n <= P.N; n++) if (tau(n) === 3) c++;
        return isN(q, c);
      }
      if (P.kind === 'big-prime') {
        const ps = factorize(P.N).map(([pr]) => pr);
        return isN(q, P.ask === 'largest' ? Math.max(...ps) : ps.reduce((t, x) => t + x, 0));
      }
      let c = 0;
      for (let d = 1; d <= P.N; d++) {
        if (P.N % d) continue;
        if (P.kind === 'count') c++;
        else if (P.ask === 'square' ? isqrt(d) !== null : P.ask === 'odd' ? d % 2 === 1 : d % P.k! === 0) c++;
      }
      return isN(q, c);
    },
  });

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  type RemP = {
    kind: 'crt' | 'same' | 'weekday' | 'digits' | 'repeat' | 'power';
    a: number;
    b: number;
    c?: number;
    d?: number;
    e?: number;
    s?: string;
    up?: boolean;
  };
  function remCrt(rng: Rng): Question<RemP> {
    if (rng.bool()) {
      let m1: number, m2: number;
      do {
        [m1, m2] = rng.sample([3, 4, 5, 6, 7, 8, 9], 2) as Q2;
      } while (gcd(m1, m2) !== 1);
      const r1 = rng.int(1, m1 - 1),
        r2 = rng.int(1, m2 - 1),
        G = rng.int(50, 500),
        L = m1 * m2;
      let x0 = r1;
      while (x0 % m2 !== r2) x0 += m1;
      const right = x0 + L * Math.ceil((G + 1 - x0) / L),
        ch = five(rng, right, rng.shuffle([right - L, right + L, right + 1, right - 1, right + m1]));
      return {
        prompt: `What is the smallest integer greater than ${G} that leaves a remainder of ${r1} when divided by ${m1} and a remainder of ${r2} when divided by ${m2}?`,
        ...ch,
        params: { kind: 'crt', a: m1, b: m2, c: r1, d: r2, e: G },
        hints: [
          `List the numbers that leave remainder ${r1} when divided by ${m1}: ${r1}, ${r1 + m1}, ${r1 + 2 * m1}, …, and find the first that leaves remainder ${r2} when divided by ${m2}: ${x0}.`,
          `Since ${m1} and ${m2} share no factor, the answers repeat every ${m1} × ${m2} = ${L}: ${x0}, ${x0 + L}, ${x0 + 2 * L}, ….`,
          `The first one greater than ${G} is <b>${ch.answer}</b>.`,
        ],
      };
    }
    let ms: number[] = [];
    do {
      ms = rng.sample([3, 4, 5, 6, 7, 8, 9], 3).sort((x, y) => x - y);
    } while (lcm(lcm(ms[0]!, ms[1]!), ms[2]!) > 400);
    const [a, b, c] = ms as [number, number, number],
      L = lcm(lcm(a, b), c),
      r = rng.int(1, a - 1),
      U = rng.int(Math.max(100, 2 * L + r + 1), 1000),
      right = Math.floor((U - 1 - r) / L) + 1,
      ch = five(
        rng,
        right,
        rng.shuffle([right - 1, right + 1, Math.floor(U / (a * b * c)) + 1, Math.floor(U / L) + 2]),
      );
    return {
      prompt: `How many positive integers less than ${N(U)} leave a remainder of ${r} when divided by each of ${a}, ${b}, and ${c}?`,
      ...ch,
      params: { kind: 'same', a, b, c, d: r, e: U },
      hints: [
        `If ${V('n')} leaves remainder ${r} each time, then ${V('n')} − ${r} is a multiple of ${a}, ${b}, and ${c}, so it is a multiple of their LCM, ${L}.`,
        `So ${V('n')} is ${r}, ${r + L}, ${r + 2 * L}, and so on. Don't forget ${V('n')} = ${r} itself.`,
        `The largest one below ${N(U)} is ${r + L * (right - 1)}, so there are <b>${ch.answer}</b>.`,
      ],
    };
  }
  function remWeekday(rng: Rng): Question<RemP> {
    const start = rng.int(0, 6),
      year = rng.bool(),
      k = year ? rng.int(40, 365) : rng.int(30, 1000),
      shift = year ? k - 1 : k,
      ans = (start + shift) % 7,
      others = rng.sample(
        range(0, 6).filter((d) => d !== ans && d !== (ans + 1) % 7 && d !== (ans + 6) % 7),
        2,
      ),
      opts = [ans, (ans + 1) % 7, (ans + 6) % 7, ...others].sort((x, y) => x - y);
    return {
      prompt: year
        ? `In a certain year, January 1 is a ${DAYS[start]}. On what day of the week is the ${M.ordinal(k)} day of that year?`
        : `Today is ${DAYS[start]}. What day of the week will it be ${N(k)} days from today?`,
      type: 'choice',
      answer: DAYS[ans]!,
      choices: opts.map((d) => DAYS[d]!),
      keepOrder: true,
      params: { kind: 'weekday', a: start, b: k, up: year },
      hints: [
        year
          ? `Day ${k} comes ${k - 1} days after day 1. Moving ${k} days would land one day too far.`
          : `The days of the week repeat every 7 days.`,
        `${shift} = 7 × ${Math.floor(shift / 7)} + ${shift % 7}, so only the ${shift % 7} extra ${shift % 7 === 1 ? 'day matters' : 'days matter'}.`,
        `${shift % 7} ${shift % 7 === 1 ? 'day' : 'days'} after ${DAYS[start]} is <b>${DAYS[ans]}</b>.`,
      ],
    };
  }
  const SPLIT: Record<number, [number, number]> = { 12: [4, 3], 18: [2, 9], 36: [4, 9], 45: [5, 9], 72: [8, 9] };
  function remDigits(rng: Rng): Question<RemP> {
    let k: number,
      d1: number,
      d3 = 0,
      d4 = 0,
      sols: Q2[] = [];
    const [Av, Bv] = [V('A'), V('B')];
    do {
      k = rng.pick([12, 18, 36, 45, 72]);
      d1 = rng.int(1, 9);
      d3 = rng.int(0, 9);
      d4 = rng.int(0, 9);
      sols = [];
      const [small, sum] = SPLIT[k]!;
      for (let B = 0; B <= 9; B++) {
        const endOk =
          small === 4 ? (10 * d4 + B) % 4 === 0 : small === 8 ? (100 * d3 + 10 * d4 + B) % 8 === 0 : B % small === 0;
        if (!endOk) continue;
        for (let Ad = 0; Ad <= 9; Ad++) if ((d1 + Ad + d3 + d4 + B) % sum === 0) sols.push([Ad, B]);
      }
    } while (!sols.length);
    const [small, sum] = SPLIT[k]!,
      right = Math.max(...sols.map(([x, y]) => x + y));
    let onlySum = 0,
      onlyEnd = 0;
    for (let B = 0; B <= 9; B++)
      for (let Ad = 0; Ad <= 9; Ad++) {
        if ((d1 + Ad + d3 + d4 + B) % sum === 0) onlySum = Math.max(onlySum, Ad + B);
        const endOk =
          small === 4 ? (10 * d4 + B) % 4 === 0 : small === 8 ? (100 * d3 + 10 * d4 + B) % 8 === 0 : B % small === 0;
        if (endOk) onlyEnd = Math.max(onlyEnd, Ad + B);
      }
    const ch = five(rng, right, rng.shuffle([onlySum, onlyEnd, right - sum, right + sum, 18]), { min: 0, max: 18 }),
      endRule =
        small === 4
          ? `the last two digits, ${d4}${Bv}, must form a multiple of 4`
          : small === 8
            ? `the last three digits, ${d3}${d4}${Bv}, must form a multiple of 8`
            : small === 5
              ? `the last digit ${Bv} must be 0 or 5`
              : `the last digit ${Bv} must be even`;
    return {
      prompt: `The five-digit number ${d1}${Av}${d3}${d4}${Bv} is divisible by ${k}, where ${Av} and ${Bv} are digits (they may be equal). What is the greatest possible value of ${Av} + ${Bv}?`,
      ...ch,
      params: { kind: 'digits', a: k, b: d1, c: d3, d: d4 },
      hints: [
        `${k} = ${small} × ${sum}, and those share no factor, so the number must pass both tests.`,
        `For ${small}, ${endRule}. For ${sum}, the digit sum ${d1 + d3 + d4} + ${Av} + ${Bv} must be a multiple of ${sum}.`,
        `The pairs that pass both: ${sols.map(([x, y]) => `${Av} = ${x}, ${Bv} = ${y}`).join('; ')}.`,
        `The greatest ${Av} + ${Bv} is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function remRepeat(rng: Rng): Question<RemP> {
    const len = rng.int(3, 4),
      block =
        String(rng.int(1, 9)) +
        range(2, len)
          .map(() => rng.int(0, 9))
          .join(''),
      k = rng.int(10, 60),
      m = rng.pick([9, 11, 99]),
      full = block.repeat(k),
      digits = full.split('').map(Number).reverse();
    let right = 0,
      say = '';
    const hints: string[] = [];
    if (m === 9) {
      right = (dsum(block) * k) % 9;
      hints.push(
        `A number leaves the same remainder when divided by 9 as the sum of its digits does.`,
        `The digit sum is ${k} × ${dsum(block)} = ${N(k * dsum(block))}.`,
      );
      say = N(k * dsum(block));
    } else if (m === 11) {
      const alt = digits.reduce((t, x, i) => t + (i % 2 ? -x : x), 0);
      right = ((alt % 11) + 11) % 11;
      hints.push(
        `For 11, use the alternating sum of the digits starting from the ones digit: ones − tens + hundreds − ⋯. It leaves the same remainder.`,
        `For this number the alternating sum is ${N(alt)}.`,
      );
      say = N(alt);
    } else {
      let chunks = 0;
      for (let i = 0; i < digits.length; i += 2) chunks += digits[i]! + 10 * (digits[i + 1] || 0);
      right = chunks % 99;
      hints.push(
        `For 99, split the number into two-digit chunks from the right and add them; the sum leaves the same remainder, because 100 leaves remainder 1.`,
        `The chunks add up to ${N(chunks)}.`,
      );
      say = N(chunks);
    }
    const ch = five(
      rng,
      right,
      rng.shuffle([(m - right) % m, (right + 1) % m, (right + m - 1) % m, dsum(block) % m, Number(block) % m]),
      { min: 0, max: m - 1 },
    );
    hints.push(
      say.startsWith('−')
        ? `${say} is below 0, so add 11s until it is between 0 and 10: the remainder is <b>${ch.answer}</b>.`
        : `${say} leaves a remainder of <b>${ch.answer}</b> when divided by ${m}.`,
    );
    return {
      prompt: `A number is formed by writing the digits ${block} a total of ${k} times in a row: ${block}${block}${block}⋯${block}. What is the remainder when this number is divided by ${m}?`,
      ...ch,
      params: { kind: 'repeat', a: m, b: k, s: block },
      hints,
    };
  }
  function remPower(rng: Rng): Question<RemP> {
    let a: number, m: number;
    do {
      a = rng.int(2, 12);
      m = rng.pick([7, 9, 11, 13]);
    } while (gcd(a, m) !== 1 || a % m === 1);
    const n = rng.int(50, 2026),
      cyc: number[] = [];
    for (let x = a % m; !cyc.includes(x); x = (x * a) % m) cyc.push(x);
    const d = cyc.length,
      r = n % d,
      at = (i: number) => cyc[(((i - 1) % d) + d) % d]!,
      right = at(n),
      ch = five(rng, right, rng.shuffle([at(n + 1), at(n - 1), n % m, (right + 1) % m, a % m]), { min: 0, max: m - 1 });
    return {
      prompt: `What is the remainder when ${M.sup(a, n)} is divided by ${m}?`,
      ...ch,
      params: { kind: 'power', a, b: n, c: m },
      hints: [
        `Find the remainders of the powers of ${a} when divided by ${m}: ${cyc.join(', ')}, and then they repeat every ${d}.`,
        `${N(n)} = ${d} × ${Math.floor(n / d)} + ${r}, so ${M.sup(a, n)} leaves the same remainder as ${M.sup(a, r || d)}.`,
        `That remainder is <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<RemP>({
    id: 'amc8.divisibility-remainders',
    title: 'Divisibility and remainders',
    learn:
      p(
        `<b>Remainders repeat in cycles.</b> Weekdays repeat every 7 days, the remainders of 3, 3<sup>2</sup>, 3<sup>3</sup>, … when divided by 7 repeat every 6 powers, and numbers that leave the same remainder when divided by 4 and by 6 repeat every LCM(4, 6) = 12. Find the cycle, then use the remainder to jump ahead.`,
      ) +
      p(
        `Divisibility tests save time: 3 and 9 look at the digit sum, 4 at the last two digits, 8 at the last three, and 11 at the alternating sum of the digits. To test for 36, test 4 and 9, because 36 = 4 × 9 and they share no factor.`,
      ) +
      example(
        'Example',
        `Today is a Monday. In 100 days: 100 = 7 × 14 + 2, so after 14 full weeks there are 2 more days. Two days after Monday is <b>Wednesday</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['crt', 'weekday', 'digits'] as const);
      return kind === 'crt' ? remCrt(rng) : kind === 'weekday' ? remWeekday(rng) : remDigits(rng);
    },
    challenge(rng) {
      return rng.bool() ? remRepeat(rng) : remPower(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'crt') {
        for (let n = P.e! + 1; n <= P.e! + 1000; n++) if (n % P.a === P.c && n % P.b === P.d) return isN(q, n);
        return 'none found';
      }
      if (P.kind === 'same') {
        let c = 0;
        for (let n = 1; n < P.e!; n++) if (n % P.a === P.d && n % P.b === P.d && n % P.c! === P.d) c++;
        return isN(q, c);
      }
      if (P.kind === 'weekday') {
        let day = P.a;
        for (let i = 0; i < (P.up ? P.b - 1 : P.b); i++) day = (day + 1) % 7;
        return q.answer === DAYS[day] || `the answer should be ${DAYS[day]}`;
      }
      if (P.kind === 'digits') {
        let best = -1;
        for (let x = 0; x <= 9; x++)
          for (let y = 0; y <= 9; y++)
            if (Number(`${P.b}${x}${P.c}${P.d}${y}`) % P.a === 0) best = Math.max(best, x + y);
        return isN(q, best);
      }
      if (P.kind === 'repeat') return isN(q, Number(BigInt(P.s!.repeat(P.b)) % BigInt(P.a)));
      let r = 1;
      for (let i = 0; i < P.b; i++) r = (r * P.a) % P.c!;
      return isN(q, r);
    },
  });

  type UnitP = {
    kind: 'power' | 'nines' | 'count-digit' | 'times-nines' | 'square-shift';
    a: number;
    b: number;
    m?: number;
    n?: number;
    op?: string;
  };
  /** the repeating cycle of last digits of a, a², a³, … */
  const lastCycle = (a: number) => {
    const out: number[] = [];
    for (let x = a % 10; !out.includes(x); x = (x * a) % 10) out.push(x);
    return out;
  };
  const lastOf = (a: number, m: number) => {
    const c = lastCycle(a);
    // the cycle may start after a step (it never does for single digits, but keep the rule general)
    return c[(m - 1) % c.length]!;
  };
  function unitPower(rng: Rng): Question<UnitP> {
    let a: number, b: number;
    do {
      [a, b] = rng.sample(range(2, 29), 2) as Q2;
    } while (a % 10 === 0 || b % 10 === 0 || a % 10 === b % 10 || a % 10 === 1 || a % 10 === 5);
    const op = rng.pick(['+', '×', '−']),
      [hi, lo] = op === '−' ? ([Math.max(a, b), Math.min(a, b)] as Q2) : ([a, b] as Q2),
      m = rng.int(11, 2026),
      n = op === '−' ? rng.int(11, m) : rng.int(11, 2026),
      uA = lastOf(hi, m),
      uB = lastOf(lo, n),
      apply = (x: number, y: number, o: string) =>
        o === '+' ? (x + y) % 10 : o === '×' ? (x * y) % 10 : (x - y + 10) % 10,
      right = apply(uA, uB, op),
      ch = five(
        rng,
        right,
        rng.shuffle([
          uA,
          uB,
          apply(lastOf(hi, m + 1), uB, op),
          apply(uA, uB, op === '×' ? '+' : '×'),
          apply(hi % 10, lo % 10, op),
        ]),
        { min: 0, max: 9 },
      ),
      cycText = (x: number) => lastCycle(x).join(', ');
    return {
      prompt: `What is the units digit of ${M.sup(hi, m)} ${op} ${M.sup(lo, n)}?`,
      ...ch,
      params: { kind: 'power', a: hi, b: lo, m, n, op },
      hints: [
        `Only units digits matter. Powers of ${hi % 10} end in the repeating cycle ${cycText(hi)}; powers of ${lo % 10} end in ${cycText(lo)}.`,
        `${M.sup(hi, m)} ends in ${uA} (position ${((m - 1) % lastCycle(hi).length) + 1} in its cycle), and ${M.sup(lo, n)} ends in ${uB} (position ${((n - 1) % lastCycle(lo).length) + 1}).`,
        `${uA} ${op} ${uB} ends in <b>${ch.answer}</b>.`,
      ],
    };
  }
  function unitNines(rng: Rng): Question<UnitP> {
    const n = rng.int(8, 40),
      k = rng.int(2, 999),
      L = String(k).length,
      tail = 10 ** L - k,
      right = 9 * (n - L) + dsum(tail),
      ch = five(rng, right, rng.shuffle([right + 9, right - 9, 9 * n - dsum(k), 9 * (n - L) + dsum(k), 9 * n]));
    return {
      prompt: `What is the sum of the digits of ${M.sup(10, n)} − ${k}?`,
      ...ch,
      params: { kind: 'nines', a: n, b: k },
      hints: [
        `${M.sup(10, n)} is 1 followed by ${n} zeros. Try a small case: ${M.sup(10, L + 2)} − ${k} = ${N(10 ** (L + 2) - k)}.`,
        `In the same way, ${M.sup(10, n)} − ${k} is ${n - L} nines followed by the ${L} digits ${String(tail).padStart(L, '0')}.`,
        `9 × ${n - L} + ${dsum(tail)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function unitCountDigit(rng: Rng): Question<UnitP> {
    const d = rng.int(1, 9),
      top = rng.int(50, 999),
      places = [1, 10, 100]
        .filter((pl) => pl <= top)
        .map((pl) => {
          const high = Math.floor(top / (10 * pl)),
            cur = Math.floor(top / pl) % 10,
            low = top % pl;
          return high * pl + (cur > d ? pl : cur === d ? low + 1 : 0);
        }),
      right = places.reduce((t, x) => t + x, 0);
    let containing = 0;
    for (let v = 1; v <= top; v++) if (String(v).includes(String(d))) containing++;
    const ch = five(rng, right, rng.shuffle([containing, right - 1, right + 1, places[0]! + places[1]!]));
    return {
      prompt: `When all the whole numbers from 1 to ${top} are written out, how many times is the digit ${d} written?`,
      ...ch,
      params: { kind: 'count-digit', a: d, b: top },
      hints: [
        `Count each place separately, and count a number like ${d}${d} twice.`,
        `Ones place: ${places[0]} times. Tens place: ${places[1]} times.${places[2] ? ` Hundreds place: ${places[2]} times.` : ''}`,
        `${places.filter((x) => x).join(' + ')} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function unitTimesNines(rng: Rng): Question<UnitP> {
    const n = rng.int(5, 30),
      k = rng.int(11, 9999),
      right = 9 * n,
      nines = n <= 12 ? '9'.repeat(n).replace(/\B(?=(\d{3})+$)/g, ',') : '99⋯99',
      ch = five(rng, right, rng.shuffle([right - 9, right + 9, 9 * (n - 1) + dsum(k), dsum(k) * n, dsum(k) + 9 * n]));
    return {
      prompt: `What is the sum of the digits of the product below${n > 12 ? `, where the first number is made of ${n} nines` : ''}?${big(`${nines} × ${N(k)}`)}`,
      ...ch,
      params: { kind: 'times-nines', a: n, b: k },
      hints: [
        `Write the product as ${N(k)} × ${M.sup(10, n)} − ${N(k)}.`,
        `That is ${N(k - 1)} followed by the ${n} digits of ${M.sup(10, n)} − ${N(k)}, which are the ${n} nines minus the digits of ${N(k - 1)}. So the digits of the two parts add to exactly 9 × ${n}.`,
        `The digit sum is <b>${ch.answer}</b>, whatever the second number is (as long as it is not more than ${M.sup(10, n)}).`,
      ],
    };
  }
  function unitSquareShift(rng: Rng): Question<UnitP> {
    const n = rng.int(5, 20),
      a = rng.int(11, 99),
      right = 1 + dsum(2 * a) + dsum(a * a),
      ch = five(
        rng,
        right,
        rng.shuffle([1 + dsum(a * a), 1 + 2 * dsum(a) + dsum(a * a), 1 + dsum(a) + dsum(a * a), right + 9, right - 9]),
      );
    return {
      prompt: `What is the sum of the digits of ${sup2(`(${M.sup(10, n)} + ${a})`)}?`,
      ...ch,
      params: { kind: 'square-shift', a, b: n },
      hints: [
        `Expand: (${M.sup(10, n)} + ${a})<sup>2</sup> = ${M.sup(10, 2 * n)} + ${2 * a} × ${M.sup(10, n)} + ${N(a * a)}.`,
        `The three parts don't overlap: a 1, then far to the right the digits ${2 * a}, then farther right the digits ${a * a}, with zeros between.`,
        `1 + ${dsum(2 * a)} + ${dsum(a * a)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<UnitP>({
    id: 'amc8.units-digits',
    title: 'Units digits and digit sums',
    learn:
      p(
        `<b>The units digit of a sum or product depends only on the units digits of the numbers.</b> Powers repeat their units digits in a short cycle: 7, 49, 343, 2401, … end in 7, 9, 3, 1, then repeat every 4. To find the units digit of 7<sup>50</sup>, note that 50 = 4 × 12 + 2, so it ends like 7<sup>2</sup>, in 9.`,
      ) +
      p(
        `For digit sums of huge numbers, work out a small case to see the pattern. 10<sup>6</sup> − 37 = 999,963: a run of nines followed by the digits of 100 − 37. When counting how often a digit is written, count the ones place, the tens place and the hundreds place separately.`,
      ) +
      example(
        'Example',
        `The units digit of 3<sup>21</sup> + 8<sup>6</sup>: powers of 3 end in 3, 9, 7, 1 and 21 = 4 × 5 + 1, so 3<sup>21</sup> ends in 3. Powers of 8 end in 8, 4, 2, 6 and 6 = 4 + 2, so 8<sup>6</sup> ends in 4. The sum ends in <b>7</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['power', 'nines', 'count-digit'] as const);
      return kind === 'power' ? unitPower(rng) : kind === 'nines' ? unitNines(rng) : unitCountDigit(rng);
    },
    challenge(rng) {
      return rng.bool() ? unitTimesNines(rng) : unitSquareShift(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'power') {
        let x = 1,
          y = 1;
        for (let i = 0; i < P.m!; i++) x = (x * P.a) % 10;
        for (let i = 0; i < P.n!; i++) y = (y * P.b) % 10;
        return isN(q, P.op === '+' ? (x + y) % 10 : P.op === '×' ? (x * y) % 10 : (x - y + 10) % 10);
      }
      if (P.kind === 'nines') return isN(q, dsum(10n ** BigInt(P.a) - BigInt(P.b)));
      if (P.kind === 'count-digit') {
        let c = 0;
        for (let v = 1; v <= P.b; v++) for (const ch of String(v)) if (ch === String(P.a)) c++;
        return isN(q, c);
      }
      if (P.kind === 'times-nines') return isN(q, dsum((10n ** BigInt(P.a) - 1n) * BigInt(P.b)));
      const v = 10n ** BigInt(P.b) + BigInt(P.a);
      return isN(q, dsum(v * v));
    },
  });

  type GcfP = {
    kind: 'flash' | 'bags' | 'partner' | 'pairs' | 'tiles';
    a: number;
    b: number;
    c?: number;
    t?: number;
    ask?: string;
  };
  function gcfFlash(rng: Rng): Question<GcfP> {
    let a: number,
      b: number,
      c: number,
      T: number,
      L: number,
      right = 0;
    do {
      [a, b, c] = rng.sample(range(2, 15), 3) as [number, number, number];
      T = rng.int(2, 30);
      L = lcm(lcm(a, b), c);
      right = Math.floor((60 * T) / L);
    } while (right < 2 || right > 40);
    const ch = five(
      rng,
      right,
      rng.shuffle([
        Math.floor((60 * T) / (a * b * c)),
        right + 1,
        Math.floor((60 * T) / lcm(a, b)),
        right - 1,
        2 * right,
      ]),
    );
    return {
      prompt: `Three lights blink every ${a}, ${b}, and ${c} seconds. They all blink together at the start. How many more times will all three blink together in the next ${T} minutes? (Count a blink at the very end of the ${T} minutes.)`,
      ...ch,
      params: { kind: 'flash', a, b, c, t: T },
      hints: [
        `They blink together every LCM(${a}, ${b}, ${c}) = ${L} seconds, which may be less than ${a} × ${b} × ${c}.`,
        `${T} minutes is ${N(60 * T)} seconds.`,
        `${N(60 * T)} ÷ ${L} = ${N(Math.floor((60 * T) / L))}${(60 * T) % L ? ` with ${N((60 * T) % L)} seconds left over` : ''}, so all three blink together <b>${ch.answer}</b> more times.`,
      ],
    };
  }
  function gcfBags(rng: Rng): Question<GcfP> {
    let g: number, x: number, y: number, z: number;
    do {
      g = rng.int(2, 15);
      x = rng.int(2, 9);
      y = rng.int(2, 9);
      z = rng.int(2, 9);
    } while (gcd(gcd(x, y), z) !== 1 || (x === y && y === z));
    const [A1, B1, C1] = [g * x, g * y, g * z],
      ask = rng.pick(['bags', 'each']),
      name = rng.pick(NAMES),
      right = ask === 'bags' ? g : x + y + z,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'bags'
            ? [gcd(A1, B1), gcd(B1, C1), x + y + z, 2 * g, gcd(A1, C1)]
            : [g, x + y + z + 1, (A1 + B1 + C1) / gcd(A1, B1), x * y, (x + y + z) * 2],
        ),
      );
    return {
      prompt: `${name} has ${A1} pencils, ${B1} erasers, and ${C1} stickers, and makes identical party bags that use all of them with nothing left over. ${ask === 'bags' ? 'What is the greatest number of bags that can be made?' : 'If the greatest possible number of bags is made, how many items are in each bag?'}`,
      ...ch,
      params: { kind: 'bags', a: A1, b: B1, c: C1, ask },
      hints: [
        `Every bag gets the same number of each item, so the number of bags must divide ${A1}, ${B1}, and ${C1}.`,
        `The greatest common factor of ${A1}, ${B1}, and ${C1} is ${g}.`,
        ask === 'bags'
          ? `So the greatest number of bags is <b>${ch.answer}</b>.`
          : `Each of the ${g} bags gets ${x} pencils, ${y} erasers, and ${z} stickers: <b>${ch.answer}</b> items.`,
      ],
    };
  }
  function gcfPartner(rng: Rng): Question<GcfP> {
    let g: number, m: number, n: number;
    do {
      g = rng.int(2, 12);
      m = rng.int(2, 12);
      n = rng.int(2, 12);
    } while (gcd(m, n) !== 1);
    const x = g * m,
      y = g * n,
      L = g * m * n,
      ch = five(rng, y, rng.shuffle([L / x, L / g, L - x, 2 * y, y + g]));
    return {
      prompt: `The greatest common factor of two whole numbers is ${g}, and their least common multiple is ${N(L)}. One of the numbers is ${x}. What is the other number?`,
      ...ch,
      params: { kind: 'partner', a: g, b: L, c: x },
      hints: [
        `For any two whole numbers, GCF × LCM = (one number) × (the other number).`,
        `${g} × ${N(L)} = ${N(g * L)}.`,
        `${N(g * L)} ÷ ${x} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function gcfPairs(rng: Rng): Question<GcfP> {
    let g = 1,
      f: Q2[] = [],
      L: number;
    do {
      g = rng.int(1, 12);
      f = rng
        .sample([2, 3, 5, 7], rng.int(2, 3))
        .sort((x, y) => x - y)
        .map((pr) => [pr, rng.int(1, 2)] as Q2);
      L = g * f.reduce((t, [pr, e]) => t * pr ** e, 1);
    } while (L > 30000);
    const k = f.length,
      ask = rng.pick(['unordered', 'ordered']),
      right = ask === 'unordered' ? 2 ** (k - 1) : 2 ** k,
      t = f.reduce((s, [, e]) => s * (e + 1), 1),
      ch = five(rng, right, rng.shuffle([ask === 'unordered' ? 2 ** k : 2 ** (k - 1), t, t / 2, k, k + 1, right + 1])),
      gx = (s: string) => (g === 1 ? V(s) : `${g}${V(s)}`);
    return {
      prompt:
        ask === 'unordered'
          ? `How many pairs of positive integers ${V('a')} &lt; ${V('b')} have greatest common factor ${g} and least common multiple ${N(L)}?`
          : `How many ordered pairs of positive integers (${V('a')}, ${V('b')}) have greatest common factor ${g} and least common multiple ${N(L)}?`,
      ...ch,
      params: { kind: 'pairs', a: g, b: L, ask },
      hints: [
        `Write ${V('a')} = ${gx('x')} and ${V('b')} = ${gx('y')}, where ${V('x')} and ${V('y')} share no factor. Then ${V('x')}${V('y')} = ${N(L)} ÷ ${g} = ${N(L / g)} = ${factorText(f)}.`,
        `Each prime power must go entirely to ${V('x')} or entirely to ${V('y')}: 2 choices for each of the ${k} primes, so 2<sup>${k}</sup> = ${2 ** k} ordered pairs.`,
        ask === 'unordered'
          ? `Each pair with ${V('a')} &lt; ${V('b')} appears twice among those (once swapped), so there are <b>${ch.answer}</b>.`
          : `So there are <b>${ch.answer}</b>.`,
      ],
    };
  }
  function gcfTiles(rng: Rng): Question<GcfP> {
    let a: number, b: number;
    do {
      [a, b] = rng.sample(range(2, 15), 2) as Q2;
    } while (gcd(a, b) === 1 || a % b === 0 || b % a === 0);
    const L = lcm(a, b),
      right = (L / a) * (L / b),
      ch = five(rng, right, rng.shuffle([a * b, L / a + L / b, 4 * right, right + L / a, 2 * right]));
    return {
      prompt: `Identical rectangular tiles, each ${a} inches by ${b} inches, are placed side by side, all turned the same way, with no gaps or overlaps, to form a square. What is the smallest number of tiles that can be used?`,
      ...ch,
      params: { kind: 'tiles', a, b },
      hints: [
        `The square's side must be a multiple of both ${a} and ${b}. The smallest is LCM(${a}, ${b}) = ${L} inches.`,
        `Along one side, ${L} ÷ ${a} = ${L / a} tiles fit; along the other, ${L} ÷ ${b} = ${L / b} tiles.`,
        `${L / a} × ${L / b} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<GcfP>({
    id: 'amc8.gcf-lcm',
    title: 'GCF and LCM in word problems',
    learn:
      p(
        `<b>Splitting things into equal groups calls for the GCF; waiting for things to line up again calls for the LCM.</b> Identical bags from 24 pencils and 36 erasers: the number of bags must divide both, so the most is GCF(24, 36) = 12. Lights blinking every 4 and 6 seconds blink together every LCM(4, 6) = 12 seconds, not every 24.`,
      ) +
      p(
        `Two facts help with harder problems. <b>GCF × LCM = the product of the two numbers.</b> And if two numbers have GCF ${V('g')}, they can be written as ${V('g')}${V('x')} and ${V('g')}${V('y')}, where ${V('x')} and ${V('y')} share no factor.`,
      ) +
      example(
        'Example',
        `Two numbers have GCF 6 and LCM 72, and one of them is 18. The product of the two numbers is 6 × 72 = 432, so the other number is 432 ÷ 18 = <b>24</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['flash', 'bags', 'partner'] as const);
      return kind === 'flash' ? gcfFlash(rng) : kind === 'bags' ? gcfBags(rng) : gcfPartner(rng);
    },
    challenge(rng) {
      return rng.bool() ? gcfPairs(rng) : gcfTiles(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'flash') {
        let c = 0;
        for (let s = 1; s <= 60 * P.t!; s++) if (s % P.a === 0 && s % P.b === 0 && s % P.c! === 0) c++;
        return isN(q, c);
      }
      if (P.kind === 'bags') {
        for (let k = Math.min(P.a, P.b, P.c!); k >= 1; k--)
          if (P.a % k === 0 && P.b % k === 0 && P.c! % k === 0)
            return isN(q, P.ask === 'bags' ? k : (P.a + P.b + P.c!) / k);
        return 'none found';
      }
      if (P.kind === 'partner') {
        for (let y = 1; y <= P.b; y++) if (gcd(P.c!, y) === P.a && lcm(P.c!, y) === P.b) return isN(q, y);
        return 'none found';
      }
      if (P.kind === 'pairs') {
        let c = 0;
        for (let x = 1; x <= P.b; x++) {
          if (P.b % x) continue;
          const y = (P.a * P.b) / x;
          if (!Number.isInteger(y) || gcd(x, y) !== P.a || lcm(x, y) !== P.b) continue;
          if (P.ask === 'ordered' || x < y) c++;
        }
        return isN(q, c);
      }
      let s = 1;
      while (s % P.a || s % P.b) s++;
      return isN(q, (s * s) / (P.a * P.b));
    },
  });

  /* ---------- Unit 4: algebra and patterns ---------- */
  /** a number to follow an operator: negatives in parentheses */
  const par = (x: number) => (x < 0 ? `(${N(x)})` : N(x));
  const TIMES = ['', 'the same', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times'];
  type EqP = {
    kind: 'tickets' | 'rectangle' | 'meet' | 'backward' | 'trade';
    a: number;
    b: number;
    c?: number;
    d?: number;
    ask?: string;
  };
  function eqTickets(rng: Rng): Question<EqP> {
    const pa = rng.int(6, 15),
      pc = rng.int(3, pa - 1),
      x = rng.int(10, 80),
      y = rng.int(10, 80),
      n = x + y,
      R = pa * x + pc * y,
      ask = rng.pick(['adult', 'student']),
      right = ask === 'adult' ? x : y,
      ch = five(
        rng,
        right,
        rng.shuffle([n - right, Math.round(n / 2), Math.floor(R / (pa + pc)), right + 2, right - 2]),
      );
    return {
      prompt: `A school play sold ${n} tickets for a total of ${money(R)}. Adult tickets cost ${money(pa)} each and student tickets cost ${money(pc)} each. How many ${ask} tickets were sold?`,
      ...ch,
      params: { kind: 'tickets', a: pa, b: pc, c: n, d: R, ask },
      hints: [
        `If all ${n} tickets were student tickets, they would bring in ${n} × ${money(pc)} = ${money(n * pc)}.`,
        `The extra ${money(R - n * pc)} comes from adult tickets, each worth ${money(pa - pc)} more: ${money(R - n * pc)} ÷ ${money(pa - pc)} = ${x} adult tickets.`,
        ask === 'adult'
          ? `So <b>${ch.answer}</b> adult tickets were sold.`
          : `So ${n} − ${x} = <b>${ch.answer}</b> student tickets were sold.`,
      ],
    };
  }
  function eqRectangle(rng: Rng): Question<EqP> {
    const m = rng.int(1, 3),
      k = rng.int(1, 9),
      W = rng.int(3, 20),
      L = m * W + k,
      P = 2 * (W + L),
      w2 = (P - k) / (m + 1),
      ch = five(
        rng,
        W * L,
        rng.shuffle([
          (W + 1) * (m * (W + 1) + k),
          (W - 1) * (m * (W - 1) + k),
          W * (W + k),
          Number.isInteger(w2) ? w2 * (m * w2 + k) : 0,
          2 * (W + L) + W * L,
        ]),
      ),
      how = m === 1 ? `${k} more than its width` : `${k} more than ${TIMES[m]} its width`;
    return {
      prompt: `The length of a rectangle is ${how}. Its perimeter is ${P}. What is its area?`,
      ...ch,
      params: { kind: 'rectangle', a: m, b: k, c: P },
      hints: [
        `Let the width be ${V('w')}. Then the length is ${M.poly([m, k], 'w')}.`,
        `The perimeter is 2(${V('w')} + ${M.poly([m, k], 'w')}) = ${P}, so ${M.poly([m + 1, k], 'w')} = ${P / 2} and ${V('w')} = ${W}.`,
        `The length is ${L}, so the area is ${W} × ${L} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function eqMeet(rng: Rng): Question<EqP> {
    let u: number, v: number, t2: number;
    do {
      u = rng.int(8, 30);
      v = rng.int(8, 30);
      t2 = rng.pick([2, 3, 4, 5, 6]);
    } while (u === v || (u * t2) % 2 !== 0 || (v * t2) % 2 !== 0);
    const t = t2 / 2,
      D = (u + v) * t,
      ask = rng.pick(['distance', 'time']),
      right = ask === 'distance' ? u * t : 60 * t,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'distance'
            ? [D / 2, v * t, u * t + u / 2, u * t - u / 2, (D * u) / v]
            : [(60 * D) / Math.max(u, v), (60 * D) / (u + v + Math.min(u, v)), 60 * t + 15, 60 * t - 15, 30 * t],
        ),
      );
    return {
      prompt: `Two cyclists start at the same time from towns ${D} miles apart and ride toward each other on the same road. One rides at ${u} miles per hour and the other at ${v} miles per hour. ${ask === 'distance' ? `How many miles from the first cyclist's town do they meet?` : 'How many minutes after they start do they meet?'}`,
      ...ch,
      params: { kind: 'meet', a: u, b: v, c: D, ask },
      hints: [
        `Riding toward each other, they close the gap at ${u} + ${v} = ${u + v} miles per hour.`,
        `${D} ÷ ${u + v} = ${N(t)} hours until they meet.`,
        ask === 'distance'
          ? `In that time the first cyclist rides ${u} × ${N(t)} = <b>${ch.answer}</b> miles.`
          : `${N(t)} hours is <b>${ch.answer}</b> minutes.`,
      ],
    };
  }
  function eqBackward(rng: Rng): Question<EqP> {
    const a = rng.int(1, 6),
      b = rng.int(1, 6),
      c = rng.int(2, 15),
      mid = 2 * (c + b),
      start = 2 * (mid + a),
      name = rng.pick(NAMES),
      ch = five(
        rng,
        start,
        rng.shuffle([4 * c + b + a, 4 * c + 2 * b + a, 4 * (c + a + b), 2 * (2 * (c - b) - a), start + 2]),
        {
          fmt: money,
        },
      );
    return {
      prompt: `${name} spent half of the money in a wallet, plus ${money(a)} more, on lunch. Then ${name} spent half of what was left, plus ${money(b)} more, on a book. That left ${money(c)}. How much money was in the wallet at the start?`,
      ...ch,
      params: { kind: 'backward', a, b, c },
      hints: [
        `Work backward, undoing the last step first.`,
        `Before the extra ${money(b)}, there was ${money(c + b)}. That was half of what was left after lunch, so ${money(mid)} was left after lunch.`,
        `Before the extra ${money(a)}, there was ${money(mid + a)}, which was half of the starting amount: <b>${ch.answer}</b>.`,
      ],
    };
  }
  function eqTrade(rng: Rng): Question<EqP> {
    let m: number,
      r: number,
      k: number,
      B = 0;
    do {
      m = rng.int(2, 6);
      r = rng.int(1, Math.min(2, m - 1));
      k = rng.int(2, 20);
      B = (k * (r + 1)) / (m - r);
    } while (!Number.isInteger(B) || B < 2 || B > 60);
    const [n1, n2] = rng.sample(NAMES, 2) as [string, string],
      right = (m + 1) * B,
      ch = five(rng, right, rng.shuffle([m * B, B, right + m + 1, right - m - 1, 2 * k * (m + 1)])),
      b = V('b');
    return {
      prompt: `${n1} has ${TIMES[m]} as many stickers as ${n2}. After ${n1} gives ${n2} ${k} stickers, ${r === 1 ? 'they have the same number' : `${n1} has twice as many as ${n2}`}. How many stickers do they have altogether?`,
      ...ch,
      params: { kind: 'trade', a: m, b: r, c: k },
      hints: [
        `Let ${n2} have ${b} stickers, so ${n1} has ${M.term(m, 'b')}.`,
        `After the gift: ${M.term(m, 'b')} − ${k} = ${r === 1 ? `${b} + ${k}` : `2(${b} + ${k})`}, so ${b} = ${B}.`,
        `Altogether: ${B} + ${m * B} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<EqP>({
    id: 'amc8.word-equations',
    title: 'Equations from word problems',
    learn:
      p(
        `<b>Name the unknown, write what the problem says as an equation, and solve.</b> Choose the letter for the quantity everything else depends on: the width of a rectangle, the younger person's age, the number of one kind of ticket.`,
      ) +
      p(
        `Some problems are faster without algebra. <b>Pretend everything is the cheaper kind</b>, then see how much extra money the expensive kind must explain. <b>Work backward</b> when you know how a story ends: undo each step in reverse order, so "spent half, then $3 more" becomes "add $3, then double".`,
      ) +
      example(
        'Example',
        `40 tickets sold for $260, adults at $8 and students at $5. If all were student tickets: $200. The extra $60 comes $3 at a time from adult tickets, so there were 60 ÷ 3 = <b>20</b> adult tickets.`,
      ),
    make(rng) {
      const kind = rng.pick(['tickets', 'rectangle', 'meet'] as const);
      return kind === 'tickets' ? eqTickets(rng) : kind === 'rectangle' ? eqRectangle(rng) : eqMeet(rng);
    },
    challenge(rng) {
      return rng.bool() ? eqBackward(rng) : eqTrade(rng);
    },
    verify(q) {
      const { kind, a, b, c, d, ask } = q.params;
      if (kind === 'tickets') {
        for (let x = 0; x <= c!; x++) if (a * x + b * (c! - x) === d) return isN(q, ask === 'adult' ? x : c! - x);
        return 'no split fits';
      }
      if (kind === 'rectangle') {
        for (let w = 1; w <= c!; w++) if (2 * (w + a * w + b) === c) return isN(q, w * (a * w + b));
        return 'no width fits';
      }
      if (kind === 'meet') {
        for (let m = 1; m <= 6000; m++)
          if ((a + b) * m >= 60 * c!) return isN(q, ask === 'distance' ? (a * m) / 60 : m);
        return 'they never meet';
      }
      if (kind === 'backward') {
        for (let s = 1; s <= 5000; s++) {
          const afterLunch = s / 2 - a,
            afterBook = afterLunch / 2 - b;
          if (afterBook === c) return isN(q, s, money);
        }
        return 'no amount fits';
      }
      for (let y = 1; y <= 1000; y++) if (a * y - c! === b * (y + c!)) return isN(q, y + a * y);
      return 'no count fits';
    },
  });

  const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'white', 'black'];
  type SeqP = {
    kind: 'nth' | 'count' | 'beads' | 'common' | 'sum';
    a: number;
    d: number;
    n?: number;
    b?: number;
    e?: number;
    pat?: number[];
    ask?: string;
  };
  const listText = (a: number, d: number, k: number) =>
    range(0, k - 1)
      .map((i) => N(a + i * d))
      .join(', ');
  function seqNth(rng: Rng): Question<SeqP> {
    const a = rng.int(-20, 30),
      d = rng.nz(-9, 12),
      n = rng.int(25, 200),
      right = a + (n - 1) * d,
      ch = five(rng, right, rng.shuffle([a + n * d, a + (n - 2) * d, n * d, right + 2 * d, a * n]), {
        min: -Infinity,
        step: Math.abs(d),
      });
    return {
      prompt: `In the sequence ${listText(a, d, 4)}, …, each term is ${d > 0 ? 'more' : 'less'} than the one before by the same amount. What is the ${M.ordinal(n)} term?`,
      ...ch,
      params: { kind: 'nth', a, d, n },
      hints: [
        `Each term is ${d > 0 ? `${d} more` : `${-d} less`} than the one before.`,
        `Going from the 1st term to the ${M.ordinal(n)} takes ${n - 1} steps, not ${n}.`,
        `${N(a)} + ${n - 1} × ${par(d)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function seqCount(rng: Rng): Question<SeqP> {
    const a = rng.int(1, 40),
      d = rng.int(2, 9),
      t = rng.int(20, 150),
      last = a + (t - 1) * d,
      ch = five(rng, t, rng.shuffle([t - 1, t + 1, Math.floor(last / d), t + 2, t - 2]));
    return {
      prompt: `How many numbers are in the list ${listText(a, d, 3)}, …, ${N(last)}?`,
      ...ch,
      params: { kind: 'count', a, d, n: last },
      hints: [
        `The numbers go up by ${d}. From ${a} to ${N(last)} is ${N(last - a)}, which is ${(last - a) / d} steps of ${d}.`,
        `${(last - a) / d} steps join ${(last - a) / d + 1} numbers, because the starting number counts too.`,
        `There are <b>${ch.answer}</b> numbers.`,
      ],
    };
  }
  function seqBeads(rng: Rng): Question<SeqP> {
    const cols = rng.sample(range(0, COLORS.length - 1), 5),
      L = rng.int(6, 8),
      pat = rng.shuffle(cols.concat(range(1, L - 5).map(() => rng.pick(cols)))),
      shown = `Beads are strung in a repeating pattern: ${pat.map((c) => COLORS[c]).join(', ')}, and then the pattern starts over.`;
    if (rng.bool()) {
      const k = rng.int(50, 2026),
        r = k % L,
        ans = COLORS[pat[(k - 1) % L]!]!;
      return {
        prompt: `${shown} What color is bead number ${N(k)}?`,
        type: 'choice',
        answer: ans,
        choices: cols.map((c) => COLORS[c]!),
        params: { kind: 'beads', a: k, d: L, pat, ask: 'which' },
        hints: [
          `The pattern has ${L} beads, so it repeats every ${L}.`,
          r === 0
            ? `${N(k)} = ${L} × ${k / L}, so bead ${N(k)} is the last bead of a full pattern.`
            : `${N(k)} = ${L} × ${Math.floor(k / L)} + ${r}, so bead ${N(k)} is bead number ${r} of the pattern.`,
          `That bead is <b>${ans}</b>.`,
        ],
      };
    }
    const c = rng.pick(pat),
      k = rng.int(50, 500),
      cnt = pat.filter((x) => x === c).length,
      q = Math.floor(k / L),
      r = k % L,
      extra = pat.slice(0, r).filter((x) => x === c).length,
      right = q * cnt + extra,
      ch = five(rng, right, rng.shuffle([q * cnt, q * cnt + cnt, right + 1, right - 1, Math.round((k * cnt) / L) + 1]));
    return {
      prompt: `${shown} How many of the first ${k} beads are ${COLORS[c]}?`,
      ...ch,
      params: { kind: 'beads', a: k, d: L, b: c, pat, ask: 'count' },
      hints: [
        `Each full pattern of ${L} beads has ${cnt} ${COLORS[c]} ${cnt === 1 ? 'bead' : 'beads'}.`,
        `${k} = ${L} × ${q} + ${r}: the ${q} full patterns give ${q * cnt}, and the first ${r} beads of the next pattern add ${extra}.`,
        `${q * cnt} + ${extra} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function seqCommon(rng: Rng): Question<SeqP> {
    let a1: number,
      d1 = 3,
      b1: number,
      d2 = 5,
      cap: number,
      f = 0,
      right = 0;
    const Lc = () => lcm(d1, d2);
    do {
      d1 = rng.int(2, 9);
      d2 = rng.int(2, 9);
      a1 = rng.int(1, d1 + 5);
      b1 = rng.int(1, d2 + 5);
      const lim = rng.int(100, 600),
        last1 = a1 + Math.floor((lim - a1) / d1) * d1,
        last2 = b1 + Math.floor((lim - b1) / d2) * d2;
      cap = Math.min(last1, last2);
      f = 0;
      for (let x = a1; x <= a1 + d1 * d2 + b1; x += d1)
        if (x >= b1 && (x - b1) % d2 === 0) {
          f = x;
          break;
        }
      right = f && f <= cap ? Math.floor((cap - f) / Lc()) + 1 : 0;
    } while (d1 === d2 || right < 2);
    const L = Lc(),
      last1 = a1 + Math.floor((cap - a1) / d1) * d1,
      last2 = b1 + Math.floor((cap - b1) / d2) * d2,
      ch = five(
        rng,
        right,
        rng.shuffle([right - 1, right + 1, Math.floor(cap / L), Math.floor(cap / (d1 * d2)), right + 2]),
      );
    return {
      prompt: `How many numbers appear in both of these lists?${big(`${listText(a1, d1, 3)}, …, ${N(last1)}`)}${big(`${listText(b1, d2, 3)}, …, ${N(last2)}`)}`,
      ...ch,
      params: { kind: 'common', a: a1, d: d1, b: b1, e: d2, n: Math.min(last1, last2) },
      hints: [
        `The first number in both lists is ${f}.`,
        `After that, the shared numbers go up by LCM(${d1}, ${d2}) = ${L}: ${f}, ${f + L}, ${f + 2 * L}, ….`,
        `The last shared number is ${f + (right - 1) * L}, so there are <b>${ch.answer}</b>.`,
      ],
    };
  }
  function seqSum(rng: Rng): Question<SeqP> {
    const a = rng.int(1, 30),
      d = rng.int(2, 9),
      t = rng.int(15, 80),
      last = a + (t - 1) * d,
      right = (t * (a + last)) / 2,
      ch = five(
        rng,
        right,
        rng.shuffle([((t - 1) * (a + last)) / 2, ((t + 1) * (a + last)) / 2, t * (a + last), right + last, right - a]),
      );
    return {
      prompt: `What is the sum of the numbers in the list ${listText(a, d, 3)}, …, ${N(last)}?`,
      ...ch,
      params: { kind: 'sum', a, d, n: last },
      hints: [
        `There are (${N(last)} − ${a}) ÷ ${d} + 1 = ${t} numbers.`,
        `Pair the first with the last, the second with the second-to-last, and so on: every pair adds to ${N(a + last)}.`,
        `${t} × ${N(a + last)} ÷ 2 = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<SeqP>({
    id: 'amc8.sequences',
    title: 'Patterns and arithmetic sequences',
    learn:
      p(
        `In an arithmetic sequence each term is the one before plus a fixed amount ${V('d')}. <b>The ${V('n')}th term is the first term plus (${V('n')} − 1) × ${V('d')}</b>: from the 1st term to the ${V('n')}th there are ${V('n')} − 1 steps. The same off-by-one idea counts a list: (last − first) ÷ ${V('d')} steps join one more number than that.`,
      ) +
      p(
        `For a repeating pattern, divide by the length of the pattern and use the remainder. To add an arithmetic list, pair the first and last terms: <b>sum = (number of terms) × (first + last) ÷ 2</b>.`,
      ) +
      example(
        'Example',
        `How many numbers are in 7, 11, 15, …, 207? From 7 to 207 is 200, which is 50 steps of 4. Fifty steps join <b>51</b> numbers. Their sum is 51 × (7 + 207) ÷ 2 = 5,457.`,
      ),
    make(rng) {
      const kind = rng.pick(['nth', 'count', 'beads'] as const);
      return kind === 'nth' ? seqNth(rng) : kind === 'count' ? seqCount(rng) : seqBeads(rng);
    },
    challenge(rng) {
      return rng.bool() ? seqCommon(rng) : seqSum(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'nth') {
        let t = P.a;
        for (let i = 1; i < P.n!; i++) t += P.d;
        return isN(q, t);
      }
      if (P.kind === 'count' || P.kind === 'sum') {
        let c = 0,
          s = 0;
        for (let t = P.a; t <= P.n!; t += P.d) {
          c++;
          s += t;
        }
        return isN(q, P.kind === 'count' ? c : s);
      }
      if (P.kind === 'beads') {
        let at = 0,
          color = -1,
          count = 0;
        for (let i = 1; i <= P.a; i++) {
          color = P.pat![at]!;
          if (color === P.b) count++;
          at = at + 1 === P.d ? 0 : at + 1;
        }
        return P.ask === 'which'
          ? q.answer === COLORS[color] || `the answer should be ${COLORS[color]}`
          : isN(q, count);
      }
      const first = new Set<number>();
      for (let t = P.a; t <= P.n!; t += P.d) first.add(t);
      let both = 0;
      for (let t = P.b!; t <= P.n!; t += P.e!) if (first.has(t)) both++;
      return isN(q, both);
    },
  });

  type PuzP = {
    kind: 'consecutive' | 'ages' | 'coins' | 'ways' | 'coins3';
    a: number;
    b: number;
    c?: number;
    d?: number;
    ask?: string;
  };
  const COIN_PAIRS: [string, number, string, number][] = [
    ['nickels', 5, 'dimes', 10],
    ['dimes', 10, 'quarters', 25],
    ['nickels', 5, 'quarters', 25],
  ];
  function puzConsecutive(rng: Rng): Question<PuzP> {
    const type = rng.pick(['integers', 'even integers', 'odd integers']),
      st = type === 'integers' ? 1 : 2,
      k = rng.int(3, 9),
      s0 = rng.int(1, 90),
      s = type === 'even integers' ? s0 - (s0 % 2) + 2 : type === 'odd integers' ? s0 - (s0 % 2) + 1 : s0,
      top = s + st * (k - 1),
      S = (k * (s + top)) / 2,
      ask = rng.pick(['largest', 'smallest']),
      right = ask === 'largest' ? top : s,
      ch = five(rng, right, rng.shuffle([ask === 'largest' ? s : top, S / k, right + st, right - st, S / k + st]));
    return {
      prompt: `The sum of ${k} consecutive ${type} is ${N(S)}. What is the ${ask} of them?`,
      ...ch,
      params: { kind: 'consecutive', a: k, b: S, c: st, ask },
      hints: [
        `The ${k} numbers are spread evenly, so their average, ${N(S)} ÷ ${k} = ${N(S / k)}, is right in the middle.`,
        `Counting out by ${st} on each side of the middle, the numbers run from ${s} to ${top}.`,
        `The ${ask} is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function puzAges(rng: Rng): Question<PuzP> {
    let m: number,
      k: number,
      t: number,
      B = 0;
    do {
      m = rng.int(3, 6);
      k = rng.int(2, m - 1);
      t = rng.int(2, 15);
      B = (t * (k - 1)) / (m - k);
    } while (!Number.isInteger(B) || B < 2 || B > 20);
    const [n1, n2] = rng.sample(NAMES, 2) as [string, string],
      ask = rng.pick(['older', 'younger']),
      right = ask === 'older' ? m * B : B,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'older' ? [m * B + t, B, m * (B + 1), m * (B - 1), k * B] : [m * B, B + t, B + 1, B - 1, t],
        ),
      ),
      b = V('b');
    return {
      prompt: `Today, ${n1} is ${TIMES[m]} as old as ${n2}. In ${t} years, ${n1} will be ${TIMES[k]} as old as ${n2}. How old is ${ask === 'older' ? n1 : n2} today?`,
      ...ch,
      params: { kind: 'ages', a: m, b: k, c: t, ask },
      hints: [
        `Let ${n2} be ${b} years old, so ${n1} is ${M.term(m, 'b')}.`,
        `In ${t} years: ${M.term(m, 'b')} + ${t} = ${k}(${b} + ${t}), so ${M.term(m - k, 'b')} = ${t * (k - 1)}.`,
        `${m - k === 1 ? 'So' : `Divide by ${m - k}: ${b} = ${B}, so`} ${
          ask === 'older' ? `${n1} is ${m} × ${B} = <b>${ch.answer}</b>` : `${n2} is <b>${ch.answer}</b>`
        } years old today.`,
      ],
    };
  }
  function puzCoins(rng: Rng): Question<PuzP> {
    const [t1, v1, t2, v2] = rng.pick(COIN_PAIRS),
      x = rng.int(3, 30),
      y = rng.int(3, 30),
      n = x + y,
      total = v1 * x + v2 * y,
      ask = rng.bool() ? t1 : t2,
      right = ask === t1 ? x : y,
      ch = five(
        rng,
        right,
        rng.shuffle([n - right, Math.round(n / 2), Math.floor(total / (v1 + v2)), right + 1, right - 2]),
      );
    return {
      prompt: `A jar holds ${n} coins, all ${t1} and ${t2}, worth ${money(total / 100)} in all. How many ${ask} are in the jar?`,
      ...ch,
      params: { kind: 'coins', a: v1, b: v2, c: n, d: total, ask: ask === t1 ? 'first' : 'second' },
      hints: [
        `If all ${n} coins were ${t1}, they would be worth ${n} × ${v1} = ${n * v1} cents.`,
        `Each of the ${t2} adds ${v2 - v1} cents more. The extra ${total - n * v1} cents ÷ ${v2 - v1} = ${y} ${t2}.`,
        ask === t2
          ? `So there are <b>${ch.answer}</b> ${t2}.`
          : `So there are ${n} − ${y} = <b>${ch.answer}</b> ${t1}.`,
      ],
    };
  }
  function puzWays(rng: Rng): Question<PuzP> {
    let S = 30;
    do S = rng.int(30, 300);
    while ((S & (S - 1)) === 0);
    const odd = range(1, S).filter((d) => S % d === 0 && d % 2 === 1),
      right = odd.length - 1,
      t = tau(S),
      ch = five(rng, right, rng.shuffle([odd.length, t - 1, t / 2, right + 1, right - 1]));
    return {
      prompt: `In how many ways can ${S} be written as the sum of two or more consecutive positive integers?`,
      ...ch,
      params: { kind: 'ways', a: S, b: 0 },
      hints: [
        `A sum of ${V('k')} consecutive integers is ${V('k')} times the middle value. When ${V('k')} is odd the middle is a whole number; when ${V('k')} is even it ends in .5.`,
        `Each odd divisor of ${S} gives exactly one such sum of positive integers, counting ${S} by itself as a one-number sum. The odd divisors are ${odd.join(', ')}.`,
        `Leave out ${S} by itself: <b>${ch.answer}</b> ways.`,
      ],
    };
  }
  function puzCoins3(rng: Rng): Question<PuzP> {
    const d = rng.int(2, 12),
      pn = rng.int(3, 40),
      n = pn + 3 * d,
      total = pn + 20 * d,
      ch = five(rng, pn, rng.shuffle([d, 2 * d, n - 2 * d, pn + 5, pn - 5])),
      dv = V('d');
    return {
      prompt: `A jar holds only pennies, nickels, and dimes. There are twice as many nickels as dimes. There are ${n} coins in all, worth ${money(total / 100)}. How many pennies are there?`,
      ...ch,
      params: { kind: 'coins3', a: n, b: total },
      hints: [
        `Let there be ${dv} dimes and ${M.term(2, 'd')} nickels; the other ${n} − ${M.term(3, 'd')} coins are pennies.`,
        `In cents: (${n} − ${M.term(3, 'd')}) + 5 × ${M.term(2, 'd')} + 10${dv} = ${total}, so ${n} + ${M.term(17, 'd')} = ${total} and ${dv} = ${d}.`,
        `Pennies: ${n} − ${3 * d} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<PuzP>({
    id: 'amc8.number-puzzles',
    title: 'Consecutive integers, ages and coins',
    learn:
      p(
        `<b>Consecutive numbers are spread evenly around their average</b>, so the middle one (or the middle pair) is the sum divided by how many there are. Seven consecutive integers that add to 91 average 13, so they run from 10 to 16.`,
      ) +
      p(
        `For ages, let the younger person's age be ${V('b')} and remember that <b>both people get older by the same number of years</b>. For coins, pretend all the coins are the cheaper kind, then let the extra value tell you how many of the pricier kind there are.`,
      ) +
      example(
        'Example',
        `Today Ana is 4 times as old as Ben. In 6 years she will be twice as old as Ben. So 4${V('b')} + 6 = 2(${V('b')} + 6), which gives 2${V('b')} = 6 and ${V('b')} = 3. Ana is <b>12</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['consecutive', 'ages', 'coins'] as const);
      return kind === 'consecutive' ? puzConsecutive(rng) : kind === 'ages' ? puzAges(rng) : puzCoins(rng);
    },
    challenge(rng) {
      return rng.bool() ? puzWays(rng) : puzCoins3(rng);
    },
    verify(q) {
      const { kind, a, b, c, d, ask } = q.params;
      if (kind === 'consecutive') {
        for (let s = -500; s <= 2000; s++) {
          let sum = 0;
          for (let i = 0; i < a; i++) sum += s + i * c!;
          if (sum === b) return isN(q, ask === 'largest' ? s + (a - 1) * c! : s);
        }
        return 'no run fits';
      }
      if (kind === 'ages') {
        for (let y = 1; y <= 200; y++) if (a * y + c! === b * (y + c!)) return isN(q, ask === 'older' ? a * y : y);
        return 'no age fits';
      }
      if (kind === 'coins') {
        for (let x = 0; x <= c!; x++) if (a * x + b * (c! - x) === d) return isN(q, ask === 'first' ? x : c! - x);
        return 'no split fits';
      }
      if (kind === 'ways') {
        let w = 0;
        for (let s = 1; s < a; s++) {
          let sum = 0;
          for (let t = s; sum < a; t++) {
            sum += t;
            if (sum === a && t > s) w++;
          }
        }
        return isN(q, w);
      }
      for (let dimes = 0; 3 * dimes <= a; dimes++) {
        const pennies = a - 3 * dimes;
        if (pennies + 5 * 2 * dimes + 10 * dimes === b) return isN(q, pennies);
      }
      return 'no mix fits';
    },
  });

  type OpP = {
    kind: 'nest' | 'solve' | 'machine';
    f: number;
    x: number;
    y: number;
    z?: number;
    c?: number;
    k?: number;
    sym?: string;
  };
  type Op = { co: number[]; fn: (a: number, b: number) => number; say: string; sub: (a: string, b: string) => string };
  const va = V('a'),
    vb = V('b');
  // co lists the coefficients of ab, a, b, a², b² and the constant: verify() evaluates from these
  const OPS: Op[] = [
    {
      co: [1, 1, 1, 0, 0, 0],
      fn: (a, b) => a * b + a + b,
      say: `${va}${vb} + ${va} + ${vb}`,
      sub: (a, b) => `${a} × ${b} + ${a} + ${b}`,
    },
    {
      co: [1, -1, -1, 0, 0, 0],
      fn: (a, b) => a * b - a - b,
      say: `${va}${vb} − ${va} − ${vb}`,
      sub: (a, b) => `${a} × ${b} − ${a} − ${b}`,
    },
    {
      co: [0, 0, -1, 1, 0, 0],
      fn: (a, b) => a * a - b,
      say: `${sup2(va)} − ${vb}`,
      sub: (a, b) => `${sup2(a)} − ${b}`,
    },
    { co: [0, 2, -1, 0, 0, 0], fn: (a, b) => 2 * a - b, say: `2${va} − ${vb}`, sub: (a, b) => `2 × ${a} − ${b}` },
    {
      co: [-1, 0, 0, 1, 1, 0],
      fn: (a, b) => a * a - a * b + b * b,
      say: `${sup2(va)} − ${va}${vb} + ${sup2(vb)}`,
      sub: (a, b) => `${sup2(a)} − ${a} × ${b} + ${sup2(b)}`,
    },
    {
      co: [1, 0, -1, 0, 0, 0],
      fn: (a, b) => a * b - b,
      say: `${va}${vb} − ${vb}`,
      sub: (a, b) => `${a} × ${b} − ${b}`,
    },
    {
      co: [0, 3, 1, 0, 0, -1],
      fn: (a, b) => 3 * a + b - 1,
      say: `3${va} + ${vb} − 1`,
      sub: (a, b) => `3 × ${a} + ${b} − 1`,
    },
  ];
  const opEval = (co: number[], a: number, b: number) =>
    co[0]! * a * b + co[1]! * a + co[2]! * b + co[3]! * a * a + co[4]! * b * b + co[5]!;
  const SYMS = ['⊕', '⊗', '⊙', '∗'];
  function opNest(rng: Rng): Question<OpP> {
    const f = rng.int(0, OPS.length - 1),
      O = OPS[f]!,
      sym = rng.pick(SYMS),
      x = rng.int(1, 6),
      y = rng.int(1, 6),
      z = rng.int(1, 6),
      inner = O.fn(x, y),
      right = O.fn(inner, z),
      ch = five(
        rng,
        right,
        rng.shuffle([O.fn(x, O.fn(y, z)), O.fn(O.fn(y, x), z), O.fn(z, inner), inner, O.fn(inner + 1, z)]),
        {
          min: -Infinity,
        },
      );
    return {
      prompt: `For any numbers ${va} and ${vb}, let ${va} ${sym} ${vb} = ${O.say}. What is the value of (${x} ${sym} ${y}) ${sym} ${z}?`,
      ...ch,
      params: { kind: 'nest', f, x, y, z, sym },
      hints: [
        `Work inside the parentheses first: ${x} ${sym} ${y} = ${O.sub(par(x), par(y))} = ${N(inner)}.`,
        `Then ${N(inner)} ${sym} ${z} = ${O.sub(par(inner), par(z))}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function opSolve(rng: Rng): Question<OpP> {
    const f = rng.pick([0, 1, 3, 5, 6]),
      O = OPS[f]!,
      sym = rng.pick(SYMS),
      k = rng.int(2, 9),
      x = rng.int(-5, 12),
      c = O.fn(x, k),
      slope = O.co[0]! * k + O.co[1]!,
      rest = O.co[2]! * k + O.co[4]! * k * k + O.co[5]!,
      ch = five(rng, x, rng.shuffle([x + 1, x - 1, -x, c - k, x + 2]), { min: -Infinity });
    return {
      prompt: `For any numbers ${va} and ${vb}, let ${va} ${sym} ${vb} = ${O.say}. If ${V('x')} ${sym} ${k} = ${N(c)}, what is the value of ${V('x')}?`,
      ...ch,
      params: { kind: 'solve', f, x: 0, y: k, c, sym },
      hints: [
        `Put ${V('x')} in for ${va} and ${k} in for ${vb}: ${O.sub(V('x'), String(k))} = ${N(c)}.`,
        `Simplify the left side: ${M.poly([slope, rest], 'x')} = ${N(c)}.`,
        `So ${V('x')} = (${N(c)} − ${par(rest)}) ÷ ${par(slope)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function opMachine(rng: Rng): Question<OpP> {
    const k = rng.pick([3, 5, 7, 9, 11]),
      s = rng.int(20, 99),
      steps = rng.int(20, 2026),
      seq = [s],
      step = (v: number) => (v % 2 === 0 ? v / 2 : v + k);
    while (!seq.slice(0, -1).includes(seq[seq.length - 1]!)) seq.push(step(seq[seq.length - 1]!));
    const last = seq[seq.length - 1]!,
      c0 = seq.indexOf(last),
      cycle = seq.slice(c0, seq.length - 1),
      at = (i: number) => (i < c0 ? seq[i]! : cycle[(i - c0) % cycle.length]!),
      right = at(steps),
      ch = five(rng, right, rng.shuffle([at(steps - 1), at(steps + 1), at(steps + 2), s, right + k]));
    return {
      prompt: `Start with ${s}. At each step, if the number is even, divide it by 2; if it is odd, add ${k}. What number do you have after ${N(steps)} steps?`,
      ...ch,
      params: { kind: 'machine', f: 0, x: s, y: steps, k },
      hints: [
        `Write out the first numbers: ${seq.slice(0, Math.min(seq.length, c0 + cycle.length + 1)).join(', ')}, ….`,
        `After ${c0 === 0 ? 'the start' : `step ${c0}`}, the numbers repeat in a cycle of ${cycle.length}: ${cycle.join(', ')}.`,
        `Step ${N(steps)} is ${N(steps - c0)} steps into the cycle, and ${N(steps - c0)} leaves remainder ${(steps - c0) % cycle.length} when divided by ${cycle.length}: <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<OpP>({
    id: 'amc8.operations',
    title: 'Made-up operations and rules',
    learn:
      p(
        `Contest problems love to invent a symbol: "let ${va} ⊕ ${vb} = ${va}${vb} + ${va} + ${vb}." <b>A made-up operation is just a recipe: put the first number in for ${va}, the second for ${vb}, and follow it.</b> With parentheses, work from the inside out, and keep the order of the numbers: ${va} ⊕ ${vb} and ${vb} ⊕ ${va} can be different.`,
      ) +
      p(
        `If the operation is used in an equation, substitute and solve the ordinary equation that comes out. For a rule applied over and over, write out the first several results: they usually fall into a repeating cycle, and the remainder tells you where you land.`,
      ) +
      example(
        'Example',
        `Let ${va} ⊗ ${vb} = 2${va} − ${vb}. Then 5 ⊗ 3 = 10 − 3 = 7, and (5 ⊗ 3) ⊗ 4 = 7 ⊗ 4 = 14 − 4 = <b>10</b>. But 5 ⊗ (3 ⊗ 4) = 5 ⊗ 2 = 8, so the parentheses matter.`,
      ),
    make(rng) {
      const kind = rng.pick(['nest', 'solve', 'machine'] as const);
      return kind === 'nest' ? opNest(rng) : kind === 'solve' ? opSolve(rng) : opMachine(rng);
    },
    verify(q) {
      const P = q.params,
        co = OPS[P.f]!.co;
      if (P.kind === 'nest') return isN(q, opEval(co, opEval(co, P.x, P.y), P.z!));
      if (P.kind === 'solve') {
        for (let x = -200; x <= 200; x++) if (opEval(co, x, P.y) === P.c) return isN(q, x);
        return 'no value fits';
      }
      let v = P.x;
      for (let i = 0; i < P.y; i++) v = v % 2 === 0 ? v / 2 : v + P.k!;
      return isN(q, v);
    },
  });

  /* ---------- Unit 5: geometry ---------- */
  /** "a" or "an", as the word or number after it is read aloud (an 8, an 11, an 18, an equilateral) */
  const art = (x: string | number) => {
    const s = String(x).replace(/,/g, '');
    return /^[aeiou8]/i.test(s) || (/^1[18]/.test(s) && s.length % 3 === 2) ? 'an' : 'a';
  };
  const rad = (d: number) => (d * Math.PI) / 180;
  /** the angle at corner b of the path a–b–c, in degrees, from coordinates */
  const angleAt = (a: Q2, b: Q2, c: Q2) => {
    const u: Q2 = [a[0] - b[0], a[1] - b[1]],
      v: Q2 = [c[0] - b[0], c[1] - b[1]];
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
  };
  /** a measured angle, cleaned of rounding noise */
  const clean = (x: number) => M.round(x, 6);
  /** corners of a regular n-gon built on the side (0, 0)–(1, 0), turning 360/n at each corner to one side */
  const walkPolygon = (n: number, side: number): Q2[] => {
    const pts: Q2[] = [
      [0, 0],
      [1, 0],
    ];
    let h = 0;
    while (pts.length < n) {
      h += (side * 360) / n;
      const [x, y] = pts[pts.length - 1]!;
      pts.push([x + Math.cos(rad(h)), y + Math.sin(rad(h))]);
    }
    return pts;
  };
  const POLY_NAMES: Record<number, string> = {
    3: 'equilateral triangle',
    4: 'square',
    5: 'regular pentagon',
    6: 'regular hexagon',
    8: 'regular octagon',
    9: 'regular nonagon (9 sides)',
    10: 'regular decagon (10 sides)',
    12: 'regular dodecagon (12 sides)',
  };
  const interior = (n: number) => 180 - 360 / n;
  type AngP = {
    kind: 'two-polygons' | 'clock' | 'isosceles' | 'diagonals' | 'star';
    n: number;
    m: number;
    ask?: string;
  };
  function twoPolygonFigure(n: number, m: number) {
    const P = walkPolygon(n, 1),
      Q = walkPolygon(m, -1),
      all = P.concat(Q),
      xs = all.map(([x]) => x),
      ys = all.map(([, y]) => y),
      sc = Math.min(190 / (Math.max(...xs) - Math.min(...xs)), 170 / (Math.max(...ys) - Math.min(...ys))),
      ox = 34 - sc * Math.min(...xs),
      oy = 15 + sc * Math.max(...ys),
      map = ([x, y]: Q2): Q2 => [ox + sc * x, oy - sc * y],
      mid = rad((interior(n) + 360 - interior(m)) / 2),
      [cx, cy] = map([0, 0]),
      // far enough into the gap that the ? clears both sides
      d = Math.max(14, 10 / Math.sin(rad((360 - interior(n) - interior(m)) / 2))),
      qx = cx + d * Math.cos(mid),
      qy = cy - d * Math.sin(mid),
      w = Math.ceil(ox + sc * Math.max(...xs) + 20),
      h = Math.ceil(oy - sc * Math.min(...ys) + 15);
    return svg(
      w,
      h,
      `${art(POLY_NAMES[n]!)} ${POLY_NAMES[n]} and ${art(POLY_NAMES[m]!)} ${POLY_NAMES[m]} sharing a side, with the angle between them marked`,
      shape(P.map(map)) + shape(Q.map(map)) + tx(qx, qy + 4, '?'),
    );
  }
  function angTwoPolygons(rng: Rng): Question<AngP> {
    let [n, m] = rng.sample([3, 4, 5, 6, 8, 9, 10, 12], 2) as Q2;
    // a triangle and a hexagon would leave a straight angle, so pick again
    while (interior(n) + interior(m) === 180) [n, m] = rng.sample([3, 4, 5, 6, 8, 9, 10, 12], 2) as Q2;
    const In = interior(n),
      Im = interior(m),
      right = 360 - In - Im,
      ch = five(rng, right, rng.shuffle([In + Im - 180, Math.abs(In - Im), In, Im, right + 30]), { fmt: deg, step: 6 });
    return {
      prompt: `${art(POLY_NAMES[n]!) === 'an' ? 'An' : 'A'} ${POLY_NAMES[n]} and ${art(POLY_NAMES[m]!)} ${POLY_NAMES[m]} share a side and do not overlap, as shown. What is the measure of the angle marked ?, between their other two sides at a shared corner?${twoPolygonFigure(n, m)}`,
      ...ch,
      params: { kind: 'two-polygons', n, m },
      hints: [
        `Each interior angle of a regular ${V('n')}-gon is 180° − 360° ÷ ${V('n')}.`,
        `Here they are ${N(In)}° and ${N(Im)}°. The angles around the shared corner add to 360°.`,
        `360° − ${N(In)}° − ${N(Im)}° = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function angClock(rng: Rng): Question<AngP> {
    const h = rng.int(1, 12),
      mm = rng.int(1, 59),
      hourAt = 30 * (h % 12) + 0.5 * mm,
      raw = Math.abs(hourAt - 6 * mm),
      right = raw > 180 ? 360 - raw : raw,
      naive = Math.abs(30 * (h % 12) - 6 * mm),
      ch = five(
        rng,
        right,
        rng.shuffle([naive > 180 ? 360 - naive : naive, 360 - right, right + 15, right - 15, right + 30]),
        {
          fmt: deg,
          int: false,
          step: 5,
          max: 360,
        },
      );
    return {
      prompt: `What is the measure of the smaller angle between the hour hand and the minute hand of a clock at ${h}:${String(mm).padStart(2, '0')}?`,
      ...ch,
      params: { kind: 'clock', n: h, m: mm },
      hints: [
        `The minute hand moves 6° per minute, so it is ${6 * mm}° past the 12.`,
        `The hour hand moves 30° per hour plus 0.5° per minute, so it is ${30 * (h % 12)}° + ${N(0.5 * mm)}° = ${N(hourAt)}° past the 12.`,
        raw > 180
          ? `They are ${N(Math.max(hourAt, 6 * mm))}° − ${N(Math.min(hourAt, 6 * mm))}° = ${N(raw)}° apart one way around, so the smaller angle is 360° − ${N(raw)}° = <b>${ch.answer}</b>.`
          : `The angle between them is ${N(Math.max(hourAt, 6 * mm))}° − ${N(Math.min(hourAt, 6 * mm))}° = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function isoscelesFigure(x: number) {
    const A: Q2 = [120, 18],
      len = 165,
      B: Q2 = [A[0] - len * Math.sin(rad(x / 2)), A[1] + len * Math.cos(rad(x / 2))],
      C: Q2 = [A[0] + len * Math.sin(rad(x / 2)), A[1] + len * Math.cos(rad(x / 2))],
      t = 2 * Math.cos(rad(x)) - 1,
      D: Q2 = [A[0] + t * (C[0] - A[0]), A[1] + t * (C[1] - A[1])],
      line = (p: Q2, q: Q2) =>
        `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="currentColor" stroke-width="1.6"/>`;
    return svg(
      240,
      205,
      `triangle ABC with point D on side AC and segment BD`,
      shape([A, B, C]) +
        line(B, D) +
        tx(A[0], A[1] - 5, 'A') +
        tx(B[0] - 9, B[1] + 6, 'B') +
        tx(C[0] + 9, C[1] + 6, 'C') +
        tx(D[0] + 10, D[1], 'D') +
        tx(A[0], A[1] + Math.min(90, Math.max(32, 14 / Math.tan(rad(x / 2)))), `${x}°`),
    );
  }
  function angIsosceles(rng: Rng): Question<AngP> {
    const x = 2 * rng.int(5, 27),
      B = (180 - x) / 2,
      right = 90 - 1.5 * x,
      ch = five(rng, right, rng.shuffle([B, x, 90 - x, 2 * right, right + x / 2]), { fmt: deg, step: 4 });
    return {
      prompt: `In triangle ABC, AB = AC and angle A measures ${x}°. Point D is on side AC so that BD = BC. What is the measure of angle ABD?${isoscelesFigure(x)}`,
      ...ch,
      params: { kind: 'isosceles', n: x, m: 0 },
      hints: [
        `Triangle ABC is isosceles, so angles B and C are equal: (180° − ${x}°) ÷ 2 = ${N(B)}° each.`,
        `Triangle BDC is isosceles too, because BD = BC. So angle BDC = angle C = ${N(B)}°, and angle DBC = 180° − 2 × ${N(B)}° = ${x}°.`,
        `Angle ABD = angle ABC − angle DBC = ${N(B)}° − ${x}° = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function angDiagonals(rng: Rng): Question<AngP> {
    const byRatio = rng.bool(),
      k = rng.int(2, 12),
      n = byRatio ? 2 * k + 3 : rng.int(7, 30),
      D = (n * (n - 3)) / 2,
      noHalf = (() => {
        for (let t = 4; t <= 200; t++) if (t * (t - 3) === D) return t;
        return 0;
      })(),
      ch = five(rng, n, rng.shuffle(byRatio ? [2 * k, 2 * k + 1, 2 * k + 2, k + 3] : [noHalf, n - 1, n + 1, n + 2]));
    return {
      prompt: byRatio
        ? `A convex polygon has ${k} times as many diagonals as it has sides. How many sides does it have?`
        : `A convex polygon has ${N(D)} diagonals. How many sides does it have?`,
      ...ch,
      params: { kind: 'diagonals', n: byRatio ? k : D, m: 0, ask: byRatio ? 'ratio' : 'count' },
      hints: [
        `From each corner, diagonals go to every other corner except its two neighbors: ${V('n')} − 3 of them.`,
        `Each diagonal has two ends, so there are ${V('n')}(${V('n')} − 3) ÷ 2 diagonals.`,
        byRatio
          ? `${V('n')}(${V('n')} − 3) ÷ 2 = ${k}${V('n')} gives ${V('n')} − 3 = ${2 * k}, so the polygon has <b>${ch.answer}</b> sides.`
          : `${V('n')}(${V('n')} − 3) = ${N(2 * D)}, and ${n} × ${n - 3} = ${N(2 * D)}, so the polygon has <b>${ch.answer}</b> sides.`,
      ],
    };
  }
  const STARS: Q2[] = [
    [5, 2],
    [8, 3],
    [9, 2],
    [9, 4],
    [10, 3],
    [12, 5],
    [15, 4],
    [18, 5],
    [18, 7],
    [20, 3],
    [20, 7],
  ];
  function starFigure(n: number, k: number) {
    const P = (i: number): Q2 => [
      110 + 90 * Math.sin((2 * Math.PI * i) / n),
      105 - 90 * Math.cos((2 * Math.PI * i) / n),
    ];
    let g = `<circle cx="110" cy="105" r="90" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1"/>`;
    for (let i = 0; i < n; i++) {
      const [x1, y1] = P(i),
        [x2, y2] = P((i + k) % n);
      g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="1.4"/>`;
      g += `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.5" fill="currentColor"/>`;
    }
    return svg(220, 210, `${n} points around a circle, each joined to the point ${k} places away`, g);
  }
  function angStar(rng: Rng): Question<AngP> {
    const [n, k] = rng.pick(STARS),
      right = 180 - (360 * k) / n,
      ch = five(rng, right, rng.shuffle([interior(n), (360 * k) / n, 180 - (180 * k) / n, 360 / n, 2 * right]), {
        fmt: deg,
        step: 3,
      });
    return {
      prompt: `There are ${n} points equally spaced around a circle. Each point is joined to the point ${k} places away in each direction, making a star with ${n} tips, as shown. What is the measure of the angle at each tip of the star?${starFigure(n, k)}`,
      ...ch,
      params: { kind: 'star', n, m: k },
      hints: [
        `A tip angle has its corner on the circle, so it is half of the arc it cuts off on the far side.`,
        `That arc covers ${n} − 2 × ${k} = ${n - 2 * k} of the ${n} equal gaps between points: ${n - 2 * k} × ${N(360 / n)}° = ${N(((n - 2 * k) * 360) / n)}°.`,
        `Half of that is <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<AngP>({
    id: 'amc8.angles-polygons',
    title: 'Angles and polygons',
    learn:
      p(
        `<b>Angles around a point add to 360°, angles on a line add to 180°, and the angles of a triangle add to 180°.</b> The interior angles of an ${V('n')}-sided polygon add to (${V('n')} − 2) × 180°, so each angle of a regular ${V('n')}-gon is 180° − 360° ÷ ${V('n')}: 108° for a pentagon, 120° for a hexagon, 135° for an octagon.`,
      ) +
      p(
        `In a chase through a figure, mark every angle you know, and look for isosceles triangles: equal sides face equal angles. On a clock, the minute hand turns 6° per minute and the hour hand 0.5° per minute, so at 3:20 the hour hand has moved past the 3.`,
      ) +
      example(
        'Example',
        `A square and a regular hexagon share a side. At a shared corner, the square takes 90° and the hexagon 120°, so the gap between them is 360° − 90° − 120° = <b>150°</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['two-polygons', 'clock', 'isosceles'] as const);
      return kind === 'two-polygons' ? angTwoPolygons(rng) : kind === 'clock' ? angClock(rng) : angIsosceles(rng);
    },
    challenge(rng) {
      return rng.bool() ? angDiagonals(rng) : angStar(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'two-polygons') {
        // measure the gap between the two polygons at (0, 0) from their corners
        const U = walkPolygon(P.n, 1)[P.n - 1]!,
          W = walkPolygon(P.m, -1)[P.m - 1]!,
          a1 = (Math.atan2(U[1], U[0]) * 180) / Math.PI,
          a2 = (Math.atan2(W[1], W[0]) * 180) / Math.PI;
        return isN(q, clean((((a2 - a1) % 360) + 360) % 360), deg);
      }
      if (P.kind === 'clock') {
        let hour = 0,
          minute = 0;
        for (let t = 0; t < 60 * (P.n % 12) + P.m; t++) {
          minute = (minute + 6) % 360;
          hour = (hour + 0.5) % 360;
        }
        const gap = Math.abs(hour - minute);
        return isN(q, Math.min(gap, 360 - gap), deg);
      }
      if (P.kind === 'isosceles') {
        const A: Q2 = [0, 0],
          B: Q2 = [Math.cos(rad(-90 - P.n / 2)), Math.sin(rad(-90 - P.n / 2))],
          C: Q2 = [Math.cos(rad(-90 + P.n / 2)), Math.sin(rad(-90 + P.n / 2))],
          c = B[0] * C[0] + B[1] * C[1],
          t = 2 * c - 1, // the other point of segment AC at distance BC from B
          D: Q2 = [t * C[0], t * C[1]];
        if (Math.abs(Math.hypot(D[0] - B[0], D[1] - B[1]) - Math.hypot(C[0] - B[0], C[1] - B[1])) > 1e-9)
          return 'D is misplaced';
        return isN(q, clean(angleAt(A, B, D)), deg);
      }
      if (P.kind === 'diagonals') {
        for (let n = 4; n <= 200; n++) {
          let diag = 0;
          for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) diag++;
          if (P.ask === 'ratio' ? diag === P.n * n : diag === P.n) return isN(q, n);
        }
        return 'no polygon fits';
      }
      const pt = (i: number): Q2 => [Math.cos((2 * Math.PI * i) / P.n), Math.sin((2 * Math.PI * i) / P.n)];
      return isN(q, clean(angleAt(pt(P.m), pt(0), pt(P.n - P.m))), deg);
    },
  });

  type AreaP = {
    kind: 'notch' | 'triangle' | 'stairs' | 'four';
    a: number;
    b: number;
    c?: number;
    d?: number;
    hide?: number;
    ask?: string;
  };
  function notchFigure(W: number, H: number, w: number, h: number) {
    const sc = Math.min(200 / W, 140 / H),
      X = (x: number) => 35 + sc * x,
      Y = (y: number) => 20 + sc * y,
      pts: Q2[] = [
        [0, 0],
        [W - w, 0],
        [W - w, h],
        [W, h],
        [W, H],
        [0, H],
      ];
    return svg(
      Math.ceil(X(W) + 30),
      Math.ceil(Y(H) + 28),
      `an L-shaped figure: ${art(W)} ${W} by ${H} rectangle with ${art(w)} ${w} by ${h} corner missing`,
      shape(pts.map(([x, y]) => [X(x), Y(y)] as Q2)) +
        tx((X(0) + X(W)) / 2, Y(H) + 18, W) +
        tx(X(0) - 8, (Y(0) + Y(H)) / 2 + 4, H, 'end') +
        tx((X(W - w) + X(W)) / 2, Y(h) - 6, w) +
        tx(X(W - w) - 6, (Y(0) + Y(h)) / 2 + 4, h, 'end'),
    );
  }
  function areaNotch(rng: Rng): Question<AreaP> {
    const W = rng.int(8, 16),
      H = rng.int(6, 12),
      w = rng.int(2, W - 3),
      h = rng.int(2, H - 3),
      ask = rng.pick(['area', 'perimeter']),
      right = ask === 'area' ? W * H - w * h : 2 * (W + H),
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'area'
            ? [W * H, W * H - 2 * w * h, (W - w) * (H - h), W * H + w * h, W * H - w * h + w + h]
            : [
                2 * (W + H) - 2 * (w + h),
                2 * (W + H) - (w + h),
                2 * (W + H) + 2 * (w + h),
                W + H + w + h,
                2 * (W + H) + w + h,
              ],
        ),
      );
    return {
      prompt: `All the angles in this figure are right angles, and the lengths are in centimeters. What is the ${ask} of the figure, in ${ask === 'area' ? 'square centimeters' : 'centimeters'}?${notchFigure(W, H, w, h)}`,
      ...ch,
      params: { kind: 'notch', a: W, b: H, c: w, d: h, ask },
      hints:
        ask === 'area'
          ? [
              `Fill in the missing corner to make ${art(W)} ${W} × ${H} rectangle, with area ${W * H}.`,
              `The missing corner is ${art(w)} ${w} × ${h} rectangle, with area ${w * h}.`,
              `${W * H} − ${w * h} = <b>${ch.answer}</b>.`,
            ]
          : [
              `Slide the notch's two sides outward: its horizontal side moves up to the top edge and its vertical side moves over to the right edge.`,
              `The outline becomes ${art(W)} ${W} × ${H} rectangle with exactly the same perimeter.`,
              `2 × (${W} + ${H}) = <b>${ch.answer}</b>.`,
            ],
    };
  }
  function squareTriangleFigure(s: number, e: number, f: number) {
    const L = 150,
      x0 = 40,
      y0 = 22,
      A: Q2 = [x0, y0],
      B: Q2 = [x0 + L, y0],
      C: Q2 = [x0 + L, y0 + L],
      D: Q2 = [x0, y0 + L],
      E: Q2 = [x0 + L, y0 + (L * e) / s],
      F: Q2 = [x0 + L - (L * f) / s, y0 + L];
    return svg(
      240,
      205,
      `square ABCD with the triangle AEF shaded`,
      shape([A, B, C, D]) +
        shape([A, E, F], true) +
        tx(A[0] - 9, A[1] + 4, 'A') +
        tx(B[0] + 9, B[1] + 4, 'B') +
        tx(C[0] + 9, C[1] + 10, 'C') +
        tx(D[0] - 9, D[1] + 10, 'D') +
        tx(E[0] + 10, E[1] + 4, 'E') +
        tx(F[0], F[1] + 15, 'F') +
        tx((A[0] + B[0]) / 2, A[1] - 6, s) +
        tx(B[0] + 22, (B[1] + E[1]) / 2 + 4, e) +
        tx((C[0] + F[0]) / 2, C[1] + 15, f),
    );
  }
  function areaTriangle(rng: Rng, hard: boolean): Question<AreaP> {
    let s: number, e: number, f: number;
    do {
      s = rng.int(hard ? 12 : 6, hard ? 24 : 14);
      // keep E and F away from the corners, so the labels have room
      const edge = Math.ceil(0.15 * s);
      e = rng.int(edge, s - edge);
      f = rng.int(edge, s - edge);
    } while ((s * s - s * e + e * f) % 2 !== 0);
    const t1 = (s * e) / 2,
      t2 = ((s - e) * f) / 2,
      t3 = ((s - f) * s) / 2,
      right = s * s - t1 - t2 - t3,
      ch = five(
        rng,
        right,
        rng.shuffle([(s * s) / 2, t1 + t2 + t3, s * s - (s * e) / 2 - (s * f) / 2, (s * s - e * f) / 2, right + t2]),
      );
    return {
      prompt: `ABCD is a square with side length ${s}. Point E is on side BC with BE = ${e}, and point F is on side CD with CF = ${f}. What is the area of the shaded triangle AEF?${squareTriangleFigure(s, e, f)}`,
      ...ch,
      params: { kind: 'triangle', a: s, b: e, c: f },
      hints: [
        `Subtract the three unshaded right triangles from the whole square, which has area ${s * s}.`,
        `Triangle ABE: ½ × ${s} × ${e} = ${N(t1)}. Triangle ECF: ½ × ${s - e} × ${f} = ${N(t2)}. Triangle FDA: ½ × ${s - f} × ${s} = ${N(t3)}.`,
        `${s * s} − ${N(t1)} − ${N(t2)} − ${N(t3)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function stairsFigure(k: number, a: number, b: number) {
    const sc = Math.min(190 / (k * a), 150 / (k * b)),
      X = (x: number) => 25 + sc * x,
      Y = (y: number) => 15 + sc * (k * b - y),
      pts: Q2[] = [[0, 0]];
    pts.push([0, k * b]);
    for (let j = k; j >= 1; j--) {
      pts.push([(k - j + 1) * a, j * b]);
      pts.push([(k - j + 1) * a, (j - 1) * b]);
    }
    return svg(
      Math.ceil(X(k * a) + 20),
      Math.ceil(Y(0) + 15),
      `a staircase of ${k} steps`,
      shape(pts.map(([x, y]) => [X(x), Y(y)] as Q2)),
    );
  }
  function areaStairs(rng: Rng): Question<AreaP> {
    const k = rng.int(3, 7),
      a = rng.int(1, 4),
      b = rng.int(1, 4),
      ask = rng.pick(['perimeter', 'area']),
      tri = (k * (k + 1)) / 2,
      right = ask === 'perimeter' ? 2 * k * (a + b) : a * b * tri,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'perimeter'
            ? [
                k * (a + b),
                2 * k * (a + b) - 2 * (a + b),
                2 * k * (a + b) + 2 * (k - 1) * b,
                2 * k * (a + b) + 2 * (k - 1) * a,
              ]
            : [a * b * k * k, (a * b * k * (k - 1)) / 2, a * b * k * (k + 1), a * b * (tri + 1)],
        ),
      ),
      unit = (x: number) => (x === 1 ? 'unit' : 'units');
    return {
      prompt: `The staircase below has ${k} steps. Each step is ${a} ${unit(a)} wide and ${b} ${unit(b)} tall, and all the angles are right angles. What is the ${ask} of the staircase?${stairsFigure(k, a, b)}`,
      ...ch,
      params: { kind: 'stairs', a, b, c: k, ask },
      hints:
        ask === 'perimeter'
          ? [
              `Slide every top edge of a step up to the highest line, and every side edge out to the right.`,
              `The outline becomes ${art(k * a)} ${k * a} by ${k * b} rectangle with the same perimeter.`,
              `2 × (${k * a} + ${k * b}) = <b>${ch.answer}</b>.`,
            ]
          : [
              `Cut the staircase into rows. From the bottom up, the rows are ${k}, ${k - 1}, …, 1 steps long, each step ${a} by ${b}.`,
              `That is ${k} + ${k - 1} + ⋯ + 1 = ${tri} blocks, each with area ${a * b}.`,
              `${tri} × ${a * b} = <b>${ch.answer}</b>.`,
            ],
    };
  }
  function fourFigure(areas: (number | null)[]) {
    const x0 = 30,
      y0 = 15,
      W = 180,
      H = 130,
      cell = (i: number) =>
        tx(x0 + (i % 2 ? 0.75 : 0.25) * W, y0 + (i < 2 ? 0.25 : 0.75) * H + 5, areas[i] == null ? '?' : areas[i]!);
    return svg(
      240,
      165,
      `a rectangle cut into four smaller rectangles, three areas shown`,
      shape([
        [x0, y0],
        [x0 + W, y0],
        [x0 + W, y0 + H],
        [x0, y0 + H],
      ]) +
        `<line x1="${x0 + W / 2}" y1="${y0}" x2="${x0 + W / 2}" y2="${y0 + H}" stroke="currentColor" stroke-width="1.6"/><line x1="${x0}" y1="${y0 + H / 2}" x2="${x0 + W}" y2="${y0 + H / 2}" stroke="currentColor" stroke-width="1.6"/>` +
        [0, 1, 2, 3].map(cell).join(''),
    );
  }
  function areaFour(rng: Rng): Question<AreaP> {
    let x1: number, x2: number, y1: number, y2: number;
    do {
      x1 = rng.int(2, 12);
      x2 = rng.int(2, 12);
      y1 = rng.int(2, 12);
      y2 = rng.int(2, 12);
    } while (x1 === x2 || y1 === y2);
    const areas = [x1 * y1, x2 * y1, x1 * y2, x2 * y2],
      hide = rng.int(0, 3),
      opp = areas[3 - hide]!,
      adj1 = areas[hide ^ 1]!,
      adj2 = areas[hide ^ 2]!,
      right = areas[hide]!,
      ch = five(
        rng,
        right,
        rng.shuffle([adj1 + adj2 - opp, (opp * adj1) / adj2, (opp * adj2) / adj1, (adj1 + adj2) / 2, adj1 + adj2]),
      );
    return {
      prompt: `A rectangle is cut into four smaller rectangles by one horizontal line and one vertical line. The areas of three of the smaller rectangles are shown. What is the area of the fourth? (The figure is not drawn to scale.)${fourFigure(areas.map((v, i) => (i === hide ? null : v)))}`,
      ...ch,
      params: { kind: 'four', a: areas[0]!, b: areas[1]!, c: areas[2]!, d: areas[3]!, hide },
      hints: [
        `Rectangles in the same row have the same height, and rectangles in the same column have the same width.`,
        `So the two diagonal pairs have equal products: each product is (left width × right width × top height × bottom height). Here ${N(adj1)} × ${N(adj2)} = ${N(opp)} × ?.`,
        `? = ${N(adj1 * adj2)} ÷ ${opp} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<AreaP>({
    id: 'amc8.composite-area',
    title: 'Area and perimeter of composite shapes',
    learn:
      p(
        `<b>Find a tricky area by adding simple pieces or by subtracting from a shape you know.</b> An L-shape is a rectangle minus a corner. A slanted triangle inside a square is the square minus the right triangles around it.`,
      ) +
      p(
        `<b>For a shape with only right angles, the perimeter often equals the perimeter of the rectangle around it</b>: push each step out to the edge and the lengths don't change. And when a rectangle is cut into four by two lines, the areas across each diagonal have equal products.`,
      ) +
      example(
        'Example',
        `A 10 × 8 rectangle has a 3 × 2 corner cut out. Its area is 80 − 6 = <b>74</b>. Its perimeter is still 2 × (10 + 8) = 36, because the notch's two sides just replace the two pieces of edge that were cut away.`,
      ),
    make(rng) {
      const kind = rng.pick(['notch', 'triangle', 'stairs'] as const);
      return kind === 'notch' ? areaNotch(rng) : kind === 'triangle' ? areaTriangle(rng, false) : areaStairs(rng);
    },
    challenge(rng) {
      return rng.bool() ? areaFour(rng) : areaTriangle(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'triangle') {
        // shoelace on A(0, 0), E(s, e), F(s − f, s)
        const pts: Q2[] = [
            [0, 0],
            [P.a, P.b],
            [P.a - P.c!, P.a],
          ],
          twice = pts.reduce((t, [x1, y1], i) => {
            const [x2, y2] = pts[(i + 1) % 3]!;
            return t + x1 * y2 - x2 * y1;
          }, 0);
        return isN(q, Math.abs(twice) / 2);
      }
      if (P.kind === 'four') {
        const shown = [P.a, P.b, P.c!, P.d!];
        for (let x1 = 1; x1 <= 12; x1++)
          for (let x2 = 1; x2 <= 12; x2++)
            for (let y1 = 1; y1 <= 12; y1++)
              for (let y2 = 1; y2 <= 12; y2++) {
                const got = [x1 * y1, x2 * y1, x1 * y2, x2 * y2];
                if (got.every((v, i) => i === P.hide || v === shown[i])) return isN(q, got[P.hide!]!);
              }
        return 'no sizes fit';
      }
      // fill a grid of unit cells, then count cells and the cell edges on the outline
      const cells: Q2[] = [];
      if (P.kind === 'notch') {
        for (let x = 0; x < P.a; x++)
          for (let y = 0; y < P.b; y++) if (!(x >= P.a - P.c! && y < P.d!)) cells.push([x, y]);
      } else {
        const k = P.c!;
        for (let y = 0; y < k * P.b; y++) for (let x = 0; x < (k - Math.floor(y / P.b)) * P.a; x++) cells.push([x, y]);
      }
      const has = new Set(cells.map(([x, y]) => `${x},${y}`));
      let edges = 0;
      for (const [x, y] of cells)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as Q2[])
          if (!has.has(`${x + dx},${y + dy}`)) edges++;
      return isN(q, P.ask === 'area' ? cells.length : edges);
    },
  });

  type PyP = {
    kind: 'walk' | 'isosceles' | 'ladder' | 'box' | 'altitude';
    a: number;
    b: number;
    c?: number;
    d?: number;
    e?: number;
  };
  const TRIPLES: [number, number, number][] = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [20, 21, 29],
    [9, 40, 41],
    [12, 35, 37],
  ];
  /** a Pythagorean triple, scaled, with the hypotenuse at most top; legs in either order */
  const triple = (rng: Rng, top: number): [number, number, number] => {
    const fits = TRIPLES.filter(([, , r]) => r <= top),
      [p, q, r] = rng.pick(fits),
      k = rng.int(1, Math.floor(top / r));
    return rng.bool() ? [p * k, q * k, r * k] : [q * k, p * k, r * k];
  };
  const LADDERS = [10, 13, 15, 17, 20, 25, 26, 29, 30, 34, 35, 39, 40, 41, 50, 65, 85];
  const BOXES: [number, number, number][] = [
    [1, 2, 2],
    [2, 3, 6],
    [1, 4, 8],
    [4, 4, 7],
    [2, 6, 9],
    [6, 6, 7],
    [3, 4, 12],
    [2, 10, 11],
    [8, 9, 12],
    [2, 5, 14],
  ];
  function pyWalk(rng: Rng): Question<PyP> {
    const [p, q, r] = triple(rng, 60),
      s1 = rng.int(1, 8),
      n1 = q + s1,
      e1 = rng.int(1, p - 1),
      e2 = p - e1,
      name = rng.pick(NAMES),
      ch = five(rng, r, rng.shuffle([n1 + e1 + s1 + e2, p + q, r + 1, r - 1, Math.round(Math.hypot(n1, p))]));
    return {
      prompt: `${name} walks ${n1} blocks north, ${e1} ${e1 === 1 ? 'block' : 'blocks'} east, ${s1} ${s1 === 1 ? 'block' : 'blocks'} south, and then ${e2} ${e2 === 1 ? 'block' : 'blocks'} east. How far is ${name} from the starting point, measured in a straight line, in blocks?`,
      ...ch,
      params: { kind: 'walk', a: n1, b: e1, c: s1, d: e2 },
      hints: [
        `Altogether: ${n1} − ${s1} = ${q} blocks north and ${e1} + ${e2} = ${p} blocks east.`,
        `Those are the legs of a right triangle, and the straight-line distance is its hypotenuse: √(${sup2(q)} + ${sup2(p)}) = √${N(q * q + p * p)}.`,
        `√${N(q * q + p * p)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pyIsosceles(rng: Rng): Question<PyP> {
    const [p, q, r] = triple(rng, 60),
      right = p * q,
      ch = five(rng, right, rng.shuffle([p * r, 2 * p * q, (q * r) / 2, 2 * p * r, right + p]));
    return {
      prompt: `An isosceles triangle has two sides of length ${r} and a third side of length ${2 * p}. What is its area?`,
      ...ch,
      params: { kind: 'isosceles', a: r, b: 2 * p },
      hints: [
        `Draw the height to the side of length ${2 * p}. In an isosceles triangle it cuts that side into two halves of ${p}.`,
        `The height is √(${sup2(r)} − ${sup2(p)}) = √${N(r * r - p * p)} = ${q}.`,
        `Area = ½ × ${2 * p} × ${q} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pyLadder(rng: Rng): Question<PyP> {
    const L = rng.pick(LADDERS),
      feet = range(1, L - 1).filter((f) => isqrt(L * L - f * f) !== null),
      [f1, f2] = rng.sample(feet, 2).sort((x, y) => x - y) as Q2,
      h1 = isqrt(L * L - f1 * f1)!,
      h2 = isqrt(L * L - f2 * f2)!,
      right = h1 - h2,
      ch = five(rng, right, rng.shuffle([f2 - f1, h1, h2, right + 1, right - 1]));
    return {
      prompt: `${art(L) === 'an' ? 'An' : 'A'} ${L}-foot ladder leans against a wall, with its foot ${f1} feet from the wall. The foot slides out until it is ${f2} feet from the wall, and the top slides down the wall. How many feet does the top of the ladder slide down?`,
      ...ch,
      params: { kind: 'ladder', a: L, b: f1, c: f2 },
      hints: [
        `At first the top is √(${sup2(L)} − ${sup2(f1)}) = √${N(L * L - f1 * f1)} = ${h1} feet up the wall.`,
        `Afterward it is √(${sup2(L)} − ${sup2(f2)}) = √${N(L * L - f2 * f2)} = ${h2} feet up.`,
        `${h1} − ${h2} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function pyBox(rng: Rng): Question<PyP> {
    const k = rng.int(1, 3),
      [a, b, c] = rng.shuffle(rng.pick(BOXES)).map((x) => x * k) as [number, number, number],
      d = isqrt(a * a + b * b + c * c)!,
      faces = [isqrt(a * a + b * b), isqrt(b * b + c * c), isqrt(a * a + c * c)].filter((x): x is number => x !== null),
      ch = five(rng, d, rng.shuffle([a + b + c, d + 1, d - 1, Math.max(a, b, c) + Math.min(a, b, c), ...faces]));
    return {
      prompt: `A box is ${a} inches long, ${b} inches wide, and ${c} inches tall. How long is the longest straight rod that fits inside it, reaching from one corner to the opposite corner?`,
      ...ch,
      params: { kind: 'box', a, b, c },
      hints: [
        `First cross the bottom of the box: its diagonal is √(${sup2(a)} + ${sup2(b)}) = √${N(a * a + b * b)}.`,
        `That diagonal and the height ${c} are the legs of another right triangle, so the rod is √(${N(a * a + b * b)} + ${sup2(c)}) = √${N(a * a + b * b + c * c)}.`,
        `√${N(a * a + b * b + c * c)} = <b>${ch.answer}</b> inches.`,
      ],
    };
  }
  function pyAltitude(rng: Rng): Question<PyP> {
    const [p, q, r] = triple(rng, 50),
      ch = fiveF(
        rng,
        [p * q, r],
        rng.shuffle<Q2>([
          [p * q, 2],
          [p + q, 2],
          [r, 2],
          [p * q, p + q],
          [p * q, r + 1],
        ]),
      );
    return {
      prompt: `A right triangle has legs of length ${p} and ${q}. What is the length of the altitude drawn from the right angle to the hypotenuse?`,
      ...ch,
      params: { kind: 'altitude', a: p, b: q },
      hints: [
        `The hypotenuse is √(${sup2(p)} + ${sup2(q)}) = ${r}.`,
        `Find the area two ways: ½ × ${p} × ${q} = ${N((p * q) / 2)}, and also ½ × ${r} × (altitude).`,
        `So the altitude is ${p * q} ÷ ${r} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<PyP>({
    id: 'amc8.pythagorean',
    title: 'The Pythagorean theorem',
    learn:
      p(
        `<b>In a right triangle with legs ${V('a')} and ${V('b')} and hypotenuse ${V('c')}, ${sup2(V('a'))} + ${sup2(V('b'))} = ${sup2(V('c'))}.</b> Contest numbers usually come from a few whole-number families: 3-4-5, 5-12-13, 8-15-17, 7-24-25 and their multiples, such as 6-8-10 and 15-20-25. Spotting one saves the square root.`,
      ) +
      p(
        `Look for hidden right triangles: a walk that goes north and east, the height of an isosceles triangle (it splits the base in half), a ladder against a wall, or the diagonal of a box (cross the bottom first, then go up).`,
      ) +
      example(
        'Example',
        `An isosceles triangle has sides 13, 13 and 10. The height splits the 10 into 5 and 5, so the height is √(169 − 25) = 12, and the area is ½ × 10 × 12 = <b>60</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['walk', 'isosceles', 'ladder'] as const);
      return kind === 'walk' ? pyWalk(rng) : kind === 'isosceles' ? pyIsosceles(rng) : pyLadder(rng);
    },
    challenge(rng) {
      return rng.bool() ? pyBox(rng) : pyAltitude(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'walk') {
        let x = 0,
          y = 0;
        y += P.a;
        x += P.b;
        y -= P.c!;
        x += P.d!;
        const dist = isqrt(x * x + y * y);
        return dist === null ? 'the distance is not whole' : isN(q, dist);
      }
      if (P.kind === 'isosceles') {
        // Heron's formula: 16 × area² = (a + b + c)(−a + b + c)(a − b + c)(a + b − c)
        const [a, b, c] = [P.a, P.a, P.b],
          s16 = (a + b + c) * (-a + b + c) * (a - b + c) * (a + b - c);
        if (s16 % 16) return 'the area is not whole';
        const area = isqrt(s16 / 16);
        return area === null ? 'the area is not whole' : isN(q, area);
      }
      if (P.kind === 'ladder') {
        const h1 = isqrt(P.a * P.a - P.b * P.b),
          h2 = isqrt(P.a * P.a - P.c! * P.c!);
        return h1 === null || h2 === null ? 'a height is not whole' : isN(q, h1 - h2);
      }
      if (P.kind === 'box') {
        const d = isqrt(P.a * P.a + P.b * P.b + P.c! * P.c!);
        return d === null ? 'the diagonal is not whole' : isN(q, d);
      }
      const c = isqrt(P.a * P.a + P.b * P.b);
      if (c === null) return 'the hypotenuse is not whole';
      // the distance from the corner (0, 0) to the line through (a, 0) and (0, b)
      const dist = (P.a * P.b) / Math.hypot(P.a, P.b);
      if (Math.abs(dist - (P.a * P.b) / c) > 1e-9) return 'the altitude does not match';
      return isF(q, P.a * P.b, c);
    },
  });

  type CirP = {
    kind: 'convert' | 'square-circle' | 'track' | 'incircle' | 'ring';
    r: number;
    s?: number;
    w?: number;
    give?: string;
    ask?: string;
  };
  const piItem = (a: number, b: number, inside: boolean): Item =>
    inside ? { v: a - b * Math.PI, s: `${N(a)} − ${piF(b)}` } : { v: b * Math.PI - a, s: `${piF(b)} − ${N(a)}` };
  function squareCircleFigure(inside: boolean) {
    const cx = 110,
      cy = 95,
      R = 75,
      circle = `M${cx - R},${cy} a${R},${R} 0 1,0 ${2 * R},0 a${R},${R} 0 1,0 ${-2 * R},0 Z`,
      sq = inside
        ? `M${cx - R},${cy - R} H${cx + R} V${cy + R} H${cx - R} Z`
        : `M${cx},${cy - R} L${cx + R},${cy} L${cx},${cy + R} L${cx - R},${cy} Z`;
    return svg(
      220,
      190,
      inside
        ? 'a circle inside a square, with the four corners shaded'
        : 'a square inside a circle, with the four curved pieces shaded',
      `<path d="${sq} ${circle}" fill="var(--primary)" fill-opacity="0.22" fill-rule="evenodd" stroke="currentColor" stroke-width="1.6"/>`,
    );
  }
  function cirConvert(rng: Rng): Question<CirP> {
    const r = rng.int(2, 15),
      give = rng.pick(['circumference', 'area', 'diameter']),
      ask = give === 'area' ? 'circumference' : 'area',
      right = ask === 'area' ? r * r : 2 * r,
      ch = five(
        rng,
        right,
        rng.shuffle(ask === 'area' ? [4 * r * r, 2 * r * r, 2 * r, r * r + 2 * r] : [r, 4 * r, r * r, 2 * r * r]),
        {
          fmt: piF,
        },
      ),
      rr = V('r');
    return {
      prompt:
        give === 'circumference'
          ? `A circle has a circumference of ${piF(2 * r)}. What is its area?`
          : give === 'area'
            ? `A circle has an area of ${piF(r * r)}. What is its circumference?`
            : `A circle has a diameter of ${2 * r}. What is its area?`,
      ...ch,
      params: { kind: 'convert', r: give === 'area' ? r * r : 2 * r, give },
      hints: [
        give === 'circumference'
          ? `Circumference = 2π${rr}, so 2π${rr} = ${piF(2 * r)} and ${rr} = ${r}.`
          : give === 'area'
            ? `Area = π${sup2(rr)}, so ${sup2(rr)} = ${r * r} and ${rr} = ${r}.`
            : `The radius is half the diameter: ${rr} = ${r}.`,
        ask === 'area' ? `Area = π${sup2(rr)} = π × ${sup2(r)}.` : `Circumference = 2π${rr} = 2π × ${r}.`,
        `That is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function cirSquare(rng: Rng): Question<CirP> {
    const inside = rng.bool(),
      r = inside ? 2 * rng.int(1, 5) : rng.int(2, 9),
      s = 2 * r,
      right = inside ? piItem(s * s, r * r, true) : piItem(2 * r * r, r * r, false),
      wrong = inside
        ? [piItem(s * s, 2 * r, true), piItem(s * s, r, true), piItem(4 * s, r * r, true), piItem(s * s, s * s, true)]
        : [
            piItem(r * r, r * r, false),
            piItem(2 * r * r, 4 * r * r, false),
            piItem(2 * r * r, 2 * r, false),
            piItem(4 * r * r, r * r, false),
          ],
      ch = pick5(
        rng,
        right,
        rng.shuffle(wrong),
        () =>
          inside
            ? piItem(s * s + 2 * rng.sign() * rng.int(1, 3), r * r, true)
            : piItem(2 * r * r, r * r + rng.int(1, 3), false),
        (it) => it.v > 0,
      );
    return {
      prompt: inside
        ? `A circle fits exactly inside a square with side length ${s}, touching all four sides. What is the total area of the shaded corners, inside the square but outside the circle?${squareCircleFigure(true)}`
        : `A square is drawn inside a circle of radius ${r}, with all four corners on the circle. What is the area of the shaded region, inside the circle but outside the square?${squareCircleFigure(false)}`,
      ...ch,
      params: { kind: 'square-circle', r, ask: inside ? 'inside' : 'outside' },
      hints: inside
        ? [
            `The circle's diameter equals the side of the square, ${s}, so its radius is ${r}.`,
            `Square: ${sup2(s)} = ${s * s}. Circle: π × ${sup2(r)} = ${piF(r * r)}.`,
            `Shaded area: <b>${ch.answer}</b>.`,
          ]
        : [
            `The square's diagonal is a diameter of the circle, ${2 * r} long.`,
            `A square with diagonal ${2 * r} has area ${2 * r} × ${2 * r} ÷ 2 = ${2 * r * r}. The circle's area is ${piF(r * r)}.`,
            `Shaded area: <b>${ch.answer}</b>.`,
          ],
    };
  }
  function cirTrack(rng: Rng): Question<CirP> {
    const r = rng.int(20, 60),
      w = rng.int(1, 5),
      ch = five(rng, 2 * w, rng.shuffle([w, 4 * w, w * w, 2 * (r + w), 2 * w + 2]), { fmt: piF });
    return {
      prompt: `A running track has two circular lanes with the same center. The inner lane has radius ${r} meters and the outer lane has radius ${r + w} meters. In one lap, how many more meters does a runner in the outer lane cover than a runner in the inner lane?`,
      ...ch,
      params: { kind: 'track', r, w },
      hints: [
        `One lap is a circumference, 2π${V('r')}.`,
        `Outer lane: 2π × ${r + w} = ${piF(2 * (r + w))}. Inner lane: 2π × ${r} = ${piF(2 * r)}.`,
        `The difference is <b>${ch.answer}</b> meters, whatever the inner radius is.`,
      ],
    };
  }
  function cirIncircle(rng: Rng): Question<CirP> {
    const [p, q, c] = triple(rng, 60),
      r = (p + q - c) / 2,
      ch = five(rng, r * r, rng.shuffle([(c * c) / 4, 4 * r * r, 2 * r, (r + 1) * (r + 1), 2 * r * r]), { fmt: piF });
    return {
      prompt: `A circle is drawn inside a right triangle with legs ${p} and ${q}, touching all three sides. What is the area of the circle?`,
      ...ch,
      params: { kind: 'incircle', r: 0, s: p, w: q },
      hints: [
        `The hypotenuse is √(${sup2(p)} + ${sup2(q)}) = ${c}.`,
        `Tangent segments from a corner are equal, so the two legs together are ${V('r')} + ${V('r')} longer than the hypotenuse: radius = (${p} + ${q} − ${c}) ÷ 2 = ${r}.`,
        `Area = π × ${sup2(r)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function cirRing(rng: Rng): Question<CirP> {
    const [small, half, big] = triple(rng, 50),
      L = 2 * half,
      ch = five(rng, half * half, rng.shuffle([L * L, L, half, (L * L) / 2, 2 * half * half]), { fmt: piF });
    return {
      prompt: `Two circles have the same center. A chord of the larger circle is ${L} units long and just touches the smaller circle. What is the area of the ring between the two circles?`,
      ...ch,
      params: { kind: 'ring', r: big, s: small, w: L },
      hints: [
        `Draw the radius of the small circle to the touching point; it meets the chord at a right angle, at the chord's midpoint. Then draw a radius of the big circle to an end of the chord.`,
        `That right triangle has legs (small radius) and ${half}, and hypotenuse (big radius), so (big radius)² − (small radius)² = ${sup2(half)} = ${N(half * half)}.`,
        `Ring area = π × (big radius² − small radius²) = <b>${ch.answer}</b>, without knowing either radius.`,
      ],
    };
  }
  A.skill<CirP>({
    id: 'amc8.circles',
    title: 'Circles',
    learn:
      p(
        `<b>A circle with radius ${V('r')} has circumference 2π${V('r')} and area π${sup2(V('r'))}.</b> The most common slip is using the diameter where the radius belongs, so find ${V('r')} first. Contest answers are usually left in terms of π, like 25π or 36 − 9π.`,
      ) +
      p(
        `For shaded regions, subtract: a circle inside a square of side ${V('s')} has radius ${V('s')} ÷ 2, and a square inside a circle has the circle's diameter as its diagonal. With two circles sharing a center, the difference of the circumferences, 2π${V('R')} − 2π${V('r')}, depends only on ${V('R')} − ${V('r')}.`,
      ) +
      example(
        'Example',
        `A circle fits inside a square of side 6. Its radius is 3, so its area is 9π. The four corners outside the circle have total area 36 − 9π, about <b>7.7</b> square units.`,
      ),
    make(rng) {
      const kind = rng.pick(['convert', 'square-circle', 'track'] as const);
      return kind === 'convert' ? cirConvert(rng) : kind === 'square-circle' ? cirSquare(rng) : cirTrack(rng);
    },
    challenge(rng) {
      return rng.bool() ? cirIncircle(rng) : cirRing(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'convert') {
        for (let r = 1; r <= 100; r++) {
          const known = P.give === 'area' ? r * r : 2 * r;
          if (known === P.r) return isN(q, P.give === 'area' ? 2 * r : r * r, piF);
        }
        return 'no radius fits';
      }
      if (P.kind === 'square-circle') {
        const r = P.r;
        if (P.ask === 'inside')
          return q.answer === piItem((2 * r) ** 2, ((2 * r) / 2) ** 2, true).s || 'the shaded area differs';
        // the square's corners (r, 0), (0, r), (−r, 0), (0, −r), by the shoelace formula
        const sq: Q2[] = [
            [r, 0],
            [0, r],
            [-r, 0],
            [0, -r],
          ],
          area =
            Math.abs(sq.reduce((t, [x1, y1], i) => t + x1 * sq[(i + 1) % 4]![1] - sq[(i + 1) % 4]![0] * y1, 0)) / 2;
        return q.answer === piItem(area, r * r, false).s || 'the shaded area differs';
      }
      if (P.kind === 'track') return isN(q, 2 * (P.r + P.w!) - 2 * P.r, piF);
      if (P.kind === 'incircle') {
        const c = isqrt(P.s! * P.s! + P.w! * P.w!);
        if (c === null) return 'the hypotenuse is not whole';
        const r = (P.s! * P.w!) / (P.s! + P.w! + c); // area ÷ half the perimeter
        return Number.isInteger(r) ? isN(q, r * r, piF) : 'the radius is not whole';
      }
      if (P.s! * P.s! + (P.w! / 2) ** 2 !== P.r * P.r) return 'the chord does not touch the small circle';
      return isN(q, P.r * P.r - P.s! * P.s!, piF);
    },
  });

  type SolP = {
    kind: 'painted' | 'faces' | 'pour' | 'box-paint' | 'corners';
    a: number;
    b: number;
    c?: number;
    d?: number;
    e?: number;
    ask?: string;
  };
  const PAINT_SAY: Record<string, string> = {
    '0': 'no paint at all',
    '1': 'paint on exactly one face',
    '2': 'paint on exactly two faces',
    '3': 'paint on exactly three faces',
    any: 'paint on at least one face',
  };
  function solPainted(rng: Rng): Question<SolP> {
    const n = rng.int(3, 10),
      ask = rng.pick(['0', '1', '2', '3', 'any']),
      t = n - 2,
      [right, wrong, why]: [number, number[], string[]] =
        ask === '3'
          ? [
              8,
              [6, 12, 4, 24],
              [`A small cube has three painted faces only at a corner of the big cube.`, `A cube has 8 corners.`],
            ]
          : ask === '2'
            ? [
                12 * t,
                [12 * n, 12 * (n - 1), 24 * t, 6 * t],
                [
                  `Two painted faces: on an edge of the big cube, but not at a corner.`,
                  `Each of the 12 edges has ${n} − 2 = ${t} of them: 12 × ${t}.`,
                ],
              ]
            : ask === '1'
              ? [
                  6 * t * t,
                  [6 * n * n, 6 * (n - 1) ** 2, 4 * t * t, 6 * t],
                  [
                    `One painted face: in the middle of a face, away from its edges.`,
                    `Each of the 6 faces has ${art(t)} ${t} × ${t} square of them: 6 × ${t * t}.`,
                  ],
                ]
              : ask === '0'
                ? [
                    t ** 3,
                    [(n - 1) ** 3, n ** 3 - 6 * n * n, t * t, 6 * t * t],
                    [
                      `No paint: completely hidden inside, away from every face.`,
                      `They form ${art(t)} ${t} × ${t} × ${t} cube: ${t}<sup>3</sup>.`,
                    ],
                  ]
                : [
                    n ** 3 - t ** 3,
                    [6 * n * n, 6 * n * n - 12 * n, t ** 3, n ** 3 - (n - 1) ** 3],
                    [
                      `Count the unpainted cubes and subtract: they form ${art(t)} ${t} × ${t} × ${t} cube inside.`,
                      `${n}<sup>3</sup> − ${t}<sup>3</sup> = ${N(n ** 3)} − ${N(t ** 3)}.`,
                    ],
                  ],
      ch = five(rng, right, rng.shuffle(wrong));
    return {
      prompt: `${art(n) === 'an' ? 'An' : 'A'} ${n} × ${n} × ${n} cube is painted on all six faces and then cut into ${N(n ** 3)} unit cubes. How many of the unit cubes have ${PAINT_SAY[ask]}?`,
      ...ch,
      params: { kind: 'painted', a: n, b: n, c: n, ask },
      hints: [...why, `That makes <b>${ch.answer}</b>.`],
    };
  }
  function solFaces(rng: Rng): Question<SolP> {
    const x = rng.int(2, 12),
      y = rng.int(2, 12),
      z = rng.int(2, 12),
      [A1, B1, C1] = [x * y, y * z, x * z],
      right = x * y * z,
      ch = five(rng, right, rng.shuffle([2 * (A1 + B1 + C1), A1 + B1 + C1, 2 * right, right + x, right - z]));
    return {
      prompt: `The three faces of a box that meet at one corner have areas ${A1}, ${B1}, and ${C1} square inches. What is the volume of the box, in cubic inches?`,
      ...ch,
      params: { kind: 'faces', a: A1, b: B1, c: C1 },
      hints: [
        `If the edges are ${V('x')}, ${V('y')} and ${V('z')}, the faces are ${V('x')}${V('y')} = ${A1}, ${V('y')}${V('z')} = ${B1} and ${V('x')}${V('z')} = ${C1}.`,
        `Multiply all three: (${V('x')}${V('y')}${V('z')})<sup>2</sup> = ${A1} × ${B1} × ${C1} = ${N(A1 * B1 * C1)}.`,
        `The volume is √${N(A1 * B1 * C1)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function solPour(rng: Rng): Question<SolP> {
    let l1: number, w1: number, l2: number, w2: number, h2: number, h1: number;
    do {
      l1 = rng.int(4, 30);
      w1 = rng.int(4, 30);
      l2 = rng.int(4, 30);
      w2 = rng.int(4, 30);
      h2 = rng.int(2, 20);
      h1 = (l2 * w2 * h2) / (l1 * w1);
    } while (!Number.isInteger(h1) || h1 < 2 || h1 > 40 || h1 === h2);
    const vol = l1 * w1 * h1,
      ch = five(rng, h2, rng.shuffle([h1, (h1 * l1) / l2, (h1 * l2 * w2) / (l1 * w1), h2 + 1, h2 - 1]));
    return {
      prompt: `A rectangular tank ${l1} cm long and ${w1} cm wide holds water ${h1} cm deep. All the water is poured into an empty rectangular tank ${l2} cm long and ${w2} cm wide. How deep is the water in the second tank, in centimeters?`,
      ...ch,
      params: { kind: 'pour', a: l1, b: w1, c: h1, d: l2, e: w2 },
      hints: [
        `The volume of water stays the same: ${l1} × ${w1} × ${h1} = ${N(vol)} cubic centimeters.`,
        `The second tank's base is ${l2} × ${w2} = ${l2 * w2} square centimeters.`,
        `${N(vol)} ÷ ${l2 * w2} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function solBoxPaint(rng: Rng): Question<SolP> {
    const [a, b, c] = [rng.int(3, 9), rng.int(3, 9), rng.int(3, 9)],
      [p, q, r] = [a - 2, b - 2, c - 2],
      ask = rng.pick(['0', '1', '2']),
      [right, wrong]: [number, number[]] =
        ask === '0'
          ? [
              p * q * r,
              [(a - 1) * (b - 1) * (c - 1), p * q * c, a * b * c - 2 * (a * b + b * c + a * c), p * q * r + 8],
            ]
          : ask === '1'
            ? [
                2 * (p * q + q * r + p * r),
                [
                  p * q + q * r + p * r,
                  2 * (a * b + b * c + a * c),
                  2 * ((a - 1) * (b - 1) + (b - 1) * (c - 1) + (a - 1) * (c - 1)),
                  6 * p * q,
                ],
              ]
            : [4 * (p + q + r), [2 * (p + q + r), 4 * (a + b + c), 4 * (p + q + r) + 8, 12 * Math.max(p, q, r)]],
      ch = five(rng, right, rng.shuffle(wrong));
    return {
      prompt: `${art(a) === 'an' ? 'An' : 'A'} ${a} × ${b} × ${c} box is built from unit cubes, painted on all six faces, and then taken apart. How many of the unit cubes have ${PAINT_SAY[ask]}?`,
      ...ch,
      params: { kind: 'box-paint', a, b, c, ask },
      hints: [
        ask === '0'
          ? `Unpainted cubes are hidden inside, away from every face.`
          : ask === '1'
            ? `One painted face: in the middle of a face, away from its edges.`
            : `Two painted faces: on an edge, but not at a corner.`,
        ask === '0'
          ? `They form ${art(p)} ${p} × ${q} × ${r} box.`
          : ask === '1'
            ? `The faces come in pairs, with middles ${p} × ${q}, ${q} × ${r} and ${p} × ${r}: 2 × (${p * q} + ${q * r} + ${p * r}).`
            : `There are 4 edges of each length, with ${p}, ${q} and ${r} cubes between the corners: 4 × (${p} + ${q} + ${r}).`,
        `That makes <b>${ch.answer}</b>.`,
      ],
    };
  }
  function solCorners(rng: Rng): Question<SolP> {
    const n = rng.int(4, 9),
      m = rng.int(1, Math.floor((n - 1) / 2)),
      ask = rng.pick(['surface', 'volume']),
      right = ask === 'surface' ? 6 * n * n : n ** 3 - 8 * m ** 3,
      ch = five(
        rng,
        right,
        rng.shuffle(
          ask === 'surface'
            ? [6 * n * n - 24 * m * m, 6 * n * n - 48 * m * m, 6 * n * n + 24 * m * m, 6 * n * n - 8 * m * m]
            : [n ** 3 - m ** 3, n ** 3 - 8 * m * m, n ** 3 - 6 * m ** 3, n ** 3 - 8 * m],
        ),
      );
    return {
      prompt: `A cube with edge length ${n} has a cube with edge length ${m} cut out of each of its 8 corners. What is the ${ask === 'surface' ? 'surface area' : 'volume'} of the solid that is left?`,
      ...ch,
      params: { kind: 'corners', a: n, b: m, ask },
      hints:
        ask === 'surface'
          ? [
              `Look at one corner. Cutting out the small cube removes three ${m} × ${m} squares from the outside.`,
              `It also uncovers three new ${m} × ${m} squares inside the cut, so the surface area does not change.`,
              `It is still 6 × ${sup2(n)} = <b>${ch.answer}</b>.`,
            ]
          : [
              `The big cube has volume ${n}<sup>3</sup> = ${n ** 3}.`,
              `Each corner cube has volume ${m}<sup>3</sup> = ${m ** 3}, and there are 8 of them: ${8 * m ** 3}.`,
              `${n ** 3} − ${8 * m ** 3} = <b>${ch.answer}</b>.`,
            ],
    };
  }
  A.skill<SolP>({
    id: 'amc8.solids',
    title: 'Volume, surface area and painted cubes',
    learn:
      p(
        `<b>A box with edges ${V('l')}, ${V('w')} and ${V('h')} has volume ${V('l')}${V('w')}${V('h')} and surface area 2(${V('l')}${V('w')} + ${V('w')}${V('h')} + ${V('l')}${V('h')}).</b> Poured water keeps its volume, so a new depth is the volume divided by the new base area.`,
      ) +
      p(
        `For a painted cube cut into unit cubes, sort the small cubes by where they sit: <b>corners have 3 painted faces, edges (not corners) have 2, face middles have 1, and the hidden inside has none.</b> In an ${V('n')} × ${V('n')} × ${V('n')} cube that is 8 corners, 12(${V('n')} − 2) edge cubes, 6(${V('n')} − 2)<sup>2</sup> face cubes and (${V('n')} − 2)<sup>3</sup> inside.`,
      ) +
      example(
        'Example',
        `A 5 × 5 × 5 painted cube is cut into 125 unit cubes. Exactly two painted faces: each of the 12 edges has 5 − 2 = 3 such cubes, so there are 12 × 3 = <b>36</b>. The inside is a 3 × 3 × 3 cube, so 27 have no paint.`,
      ),
    make(rng) {
      const kind = rng.pick(['painted', 'faces', 'pour'] as const);
      return kind === 'painted' ? solPainted(rng) : kind === 'faces' ? solFaces(rng) : solPour(rng);
    },
    challenge(rng) {
      return rng.bool() ? solBoxPaint(rng) : solCorners(rng);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'faces') {
        for (let x = 1; x <= P.a; x++) {
          if (P.a % x) continue;
          const y = P.a / x;
          if (P.b % y) continue;
          const z = P.b / y;
          if (x * z === P.c) return isN(q, x * y * z);
        }
        return 'no box fits';
      }
      if (P.kind === 'pour') {
        for (let h = 1; h <= 400; h++) if (P.d! * P.e! * h === P.a * P.b * P.c!) return isN(q, h);
        return 'no depth fits';
      }
      if (P.kind === 'corners') {
        const n = P.a,
          m = P.b,
          inCorner = (v: number) => v < m || v >= n - m,
          filled = (x: number, y: number, z: number) =>
            x >= 0 && y >= 0 && z >= 0 && x < n && y < n && z < n && !(inCorner(x) && inCorner(y) && inCorner(z));
        let vol = 0,
          surf = 0;
        for (let x = 0; x < n; x++)
          for (let y = 0; y < n; y++)
            for (let z = 0; z < n; z++) {
              if (!filled(x, y, z)) continue;
              vol++;
              for (const [dx, dy, dz] of [
                [1, 0, 0],
                [-1, 0, 0],
                [0, 1, 0],
                [0, -1, 0],
                [0, 0, 1],
                [0, 0, -1],
              ] as [number, number, number][])
                if (!filled(x + dx, y + dy, z + dz)) surf++;
            }
        return isN(q, P.ask === 'surface' ? surf : vol);
      }
      // painted cube or box: count the painted faces of every unit cube
      const [a, b, c] = [P.a, P.b, P.c!];
      let count = 0;
      for (let x = 0; x < a; x++)
        for (let y = 0; y < b; y++)
          for (let z = 0; z < c; z++) {
            const faces = [x === 0, x === a - 1, y === 0, y === b - 1, z === 0, z === c - 1].filter(Boolean).length;
            if (P.ask === 'any' ? faces > 0 : faces === Number(P.ask)) count++;
          }
      return isN(q, count);
    },
  });

  /* ---------- Units, money and time (the AMC 8's first questions: square feet and yards, a budget, a clock that
     runs fast, the day of the week) ---------- */
  type UnitsP = {
    kind: 'carpet' | 'shop' | 'clock' | 'calendar';
    a: number;
    b: number;
    c: number;
    d?: number;
    e?: number;
    whole?: boolean;
    sign?: number;
  };
  const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS: [string, number][] = [
    ['January', 31],
    ['February', 28],
    ['March', 31],
    ['April', 30],
    ['May', 31],
    ['June', 30],
    ['July', 31],
    ['August', 31],
    ['September', 30],
    ['October', 31],
    ['November', 30],
    ['December', 31],
  ];
  const dollars: Fmt = (x) => '$' + N(x);
  const cents: Fmt = (x) => usd(x / 100);
  /** minutes after midnight as a clock time: 785 is 1:05 p.m. */
  const clockAt: Fmt = (t) => {
    const h = Math.floor(t / 60),
      mm = t % 60;
    return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
  };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  function unitCarpet(rng: Rng, whole: boolean): Question<UnitsP> {
    let a: number, b: number;
    do {
      a = whole ? rng.int(8, 20) : 3 * rng.int(3, 7);
      b = whole ? rng.int(7, 16) : 3 * rng.int(2, 6);
    } while (a === b || (whole && (a * b) % 9 === 0));
    const c = rng.int(whole ? 12 : 4, whole ? 25 : 9),
      area = a * b,
      yards = Math.ceil(area / 9),
      ch = five(
        rng,
        c * yards,
        rng.shuffle(
          [c * area, (c * area) / 3, c * Math.floor(area / 9), (c * 2 * (a + b)) / 3, c * (yards + 1)].filter(
            Number.isInteger,
          ),
        ),
        { fmt: dollars },
      );
    return {
      prompt: `A rectangular floor is ${a} feet long and ${b} feet wide. Carpet costs ${dollars(c)} a square yard${whole ? ' and is sold only in whole square yards' : ''}. How much does enough carpet to cover the floor cost? (1 yard = 3 feet.)`,
      ...ch,
      params: { kind: 'carpet', a, b, c, whole },
      hints: [
        'A square yard is 3 feet by 3 feet, so it is 9 square feet, not 3.',
        whole
          ? `The floor is ${a} × ${b} = ${N(area)} square feet, and ${N(area)} ÷ 9 is a little more than ${Math.floor(area / 9)}. Carpet comes in whole square yards, so buy ${yards}.`
          : `The floor is ${a} × ${b} = ${N(area)} square feet, which is ${N(area)} ÷ 9 = ${yards} square yards.`,
        `${yards} × ${dollars(c)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function unitShop(rng: Rng, hard: boolean): Question<UnitsP> {
    // prices in cents: as many of the dearer thing as possible, then as many of the cheaper one with what is left
    let s: number, d: number, T: number, ns: number, nd: number;
    do {
      s = rng.pick(hard ? [375, 425, 450, 550, 625, 675] : [300, 400, 450, 500, 600, 750]);
      d = rng.pick(hard ? [75, 125, 150, 175] : [100, 150, 200]);
      T = 100 * rng.int(hard ? 25 : 15, hard ? 60 : 40);
      ns = Math.floor(T / s);
      nd = Math.floor((T - ns * s) / d);
    } while (nd === 0 || ns < 3);
    const [big, small] = rng.pick([
        ['sandwiches', 'juice boxes'],
        ['notebooks', 'pencils'],
        ['movie tickets', 'bags of popcorn'],
        ['paintbrushes', 'erasers'],
      ] as const),
      name = rng.pick(NAMES),
      left = T - ns * s,
      ch = five(
        rng,
        ns + nd,
        rng.shuffle([ns, Math.floor(T / d), 2 * Math.floor(T / (s + d)), Math.floor(T / (s + d)), ns + nd + 1]),
      );
    return {
      prompt: `${cap(big)} cost ${cents(s)} each and ${small} cost ${cents(d)} each. ${name} has ${cents(T)}, buys as many ${big} as possible, then buys as many ${small} as possible with the money left over. How many items does ${name} buy in all?`,
      ...ch,
      params: { kind: 'shop', a: s, b: d, c: T },
      hints: [
        `${ns} ${big} cost ${ns} × ${cents(s)} = ${cents(ns * s)}; one more would cost more than ${cents(T)}.`,
        `That leaves ${cents(left)}, enough for ${nd} ${small} (${cents(nd * d)}).`,
        `${ns} + ${nd} = <b>${ch.answer}</b> items.`,
      ],
    };
  }
  function unitClock(rng: Rng, hard: boolean): Question<UnitsP> {
    let g: number, n: number, H: number, real: number, sign: 1 | -1;
    do {
      g = rng.pick([2, 3, 4, 5, 6, 10, 12, 15, 20]);
      sign = hard ? rng.sign() : 1;
      n = rng.int(3, hard ? 12 : 8);
      H = rng.int(6, 10);
      real = (3600 * n) / (60 + sign * g);
    } while (!Number.isInteger(real) || H * 60 + real > 1439 || H * 60 + 60 * n > 1439);
    const start = H * 60,
      shown = start + 60 * n,
      at = start + real,
      ch = five(
        rng,
        at,
        rng.shuffle([shown - sign * g * n, shown, shown + sign * g * n, shown - sign * g, at - sign * 60]),
        { fmt: clockAt, int: true, min: start, max: 1439, step: 5 },
      );
    return {
      prompt: `A clock ${sign > 0 ? 'gains' : 'loses'} ${g} minutes every hour: in each real hour its hands move ${sign > 0 ? '' : 'only '}${60 + sign * g} minutes. At ${clockAt(start)} it shows the correct time. Later that day, when the clock shows ${clockAt(shown)}, what is the correct time?`,
      ...ch,
      params: { kind: 'clock', a: H, b: n, c: g, sign },
      hints: [
        `The clock has moved ${60 * n} minutes, and it moves ${60 + sign * g} minutes for every 60 real minutes.`,
        `So the real time that passed is ${60 * n} × 60 ÷ ${60 + sign * g} = ${N(real)} minutes, not ${60 * n} − ${n} × ${g}.`,
        `${clockAt(start)} + ${N(real)} minutes is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function unitCalendar(rng: Rng, hard: boolean): Question<UnitsP> {
    const m1 = rng.int(0, hard ? 3 : 8),
      d1 = rng.int(1, MONTHS[m1]![1]),
      m2 = Math.min(11, m1 + rng.int(hard ? 4 : 1, hard ? 8 : 3)),
      d2 = rng.int(1, MONTHS[m2]![1]),
      w = rng.int(0, 6);
    let gap = MONTHS[m1]![1] - d1;
    for (let m = m1 + 1; m < m2; m++) gap += MONTHS[m]![1];
    gap += d2;
    const ans = (w + gap) % 7,
      day = (i: number): Item => ({ v: i, s: WEEK[i]! }),
      ch = pick5(
        rng,
        day(ans),
        [(ans + 1) % 7, (ans + 6) % 7].map(day),
        (t) => day(t % 7),
        () => true,
      );
    const between = range(m1 + 1, m2 - 1).map((m) => `${MONTHS[m]![1]} in ${MONTHS[m]![0]}`);
    return {
      prompt: `In a year that is not a leap year, ${MONTHS[m1]![0]} ${d1} is a ${WEEK[w]}. On what day of the week is ${MONTHS[m2]![0]} ${d2}?`,
      ...ch,
      params: { kind: 'calendar', a: m1, b: d1, c: w, d: m2, e: d2 },
      hints: [
        `Count the days from ${MONTHS[m1]![0]} ${d1} to ${MONTHS[m2]![0]} ${d2}: ${MONTHS[m1]![1] - d1} more in ${MONTHS[m1]![0]}, ${between.length ? between.join(', ') + ', then ' : ''}${d2} in ${MONTHS[m2]![0]}. That is ${gap} days.`,
        `Every 7 days is the same day of the week, and ${gap} = 7 × ${Math.floor(gap / 7)} + ${gap % 7}.`,
        gap % 7
          ? `${gap % 7} ${gap % 7 === 1 ? 'day' : 'days'} after a ${WEEK[w]} is a <b>${ch.answer}</b>.`
          : `${gap} days is a whole number of weeks, so it is a <b>${ch.answer}</b> again.`,
      ],
    };
  }
  A.skill<UnitsP>({
    id: 'amc8.units-time',
    title: 'Units, money and time',
    learn:
      p(
        `<b>Change the units before you compute.</b> A square yard is 3 feet by 3 feet, so it is <b>9</b> square feet; a cubic yard is 27 cubic feet. For money, work in cents so nothing gets lost to rounding, and buy one item at a time in your head: as many as fit, then see what is left.`,
      ) +
      p(
        `For a clock that runs fast or slow, compare how far it moves with how much real time passes: a clock that gains 12 minutes an hour moves 72 minutes for every 60 real ones. For days of the week, only the remainder after dividing by 7 matters.`,
      ) +
      example(
        'Example',
        `A clock gains 12 minutes an hour and is set right at 8:00 a.m. When it shows 2:00 p.m., it has moved 360 minutes, which took 360 × 60 ÷ 72 = 300 real minutes. The correct time is <b>1:00 p.m.</b>`,
      ),
    make(rng) {
      const kind = rng.pick(['carpet', 'shop', 'clock', 'calendar'] as const);
      return kind === 'carpet'
        ? unitCarpet(rng, false)
        : kind === 'shop'
          ? unitShop(rng, false)
          : kind === 'clock'
            ? unitClock(rng, false)
            : unitCalendar(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['carpet', 'shop', 'clock', 'calendar'] as const);
      return kind === 'carpet'
        ? unitCarpet(rng, true)
        : kind === 'shop'
          ? unitShop(rng, true)
          : kind === 'clock'
            ? unitClock(rng, true)
            : unitCalendar(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'carpet') {
        // square inches: a square yard is 36 × 36 of them
        const sqIn = 12 * P.a * 12 * P.b;
        let yards = 0;
        while (yards * 1296 < sqIn) yards++;
        if (!P.whole && yards * 1296 !== sqIn) return 'the floor should be a whole number of square yards';
        return isN(q, P.c * yards, dollars);
      }
      if (P.kind === 'shop') {
        let money = P.c,
          count = 0;
        while (money >= P.a) {
          money -= P.a;
          count++;
        }
        while (money >= P.b) {
          money -= P.b;
          count++;
        }
        return isN(q, count);
      }
      if (P.kind === 'clock') {
        // step through real minutes until the clock has moved n hours
        const rate = 60 + P.sign! * P.c;
        for (let t = 0; t <= 1440; t++) if (t * rate === 3600 * P.b) return isN(q, 60 * P.a + t, clockAt);
        return 'no time fits';
      }
      // walk the calendar a day at a time
      let m = P.a,
        d = P.b,
        wd = P.c;
      while (!(m === P.d && d === P.e)) {
        d++;
        if (d > MONTHS[m]![1]) {
          d = 1;
          m++;
        }
        wd = (wd + 1) % 7;
      }
      return q.answer === WEEK[wd] || `the answer should be ${WEEK[wd]}`;
    },
  });

  /* ---------- Reading graphs, charts and tables ---------- */
  type GraphP = {
    kind: 'mean' | 'median' | 'mean-add' | 'pie' | 'speed' | 'moving';
    f: number[];
    lo?: number;
    n?: number;
    k?: number;
    deg?: boolean;
  };
  /** what the class was asked, the bar graph's label along the bottom, and what is counted */
  const BAR_TOPICS: [string, string, string][] = [
    ['how many books they read last month', 'Books read', 'books'],
    ['how many pets they have at home', 'Pets', 'pets'],
    ['how many goals they scored this season', 'Goals', 'goals'],
    ['how many brothers and sisters they have', 'Siblings', 'brothers and sisters'],
  ];
  /** a bar graph of how many students gave each answer: the scale up the left, the answers along the bottom */
  function barChart(lo: number, f: number[], xTitle: string) {
    const top = Math.max(...f) + 1,
      H = 150,
      bw = 26,
      gap = 12,
      x0 = 48,
      y0 = 14 + H,
      W = x0 + f.length * (bw + gap) + 8;
    let g = '';
    for (let v = 0; v <= top; v++) {
      const y = y0 - (v / top) * H;
      g +=
        `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${W - 4}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="${v ? 0.16 : 0.8}" stroke-width="1"/>` +
        tx(x0 - 6, y + 4, v, 'end');
    }
    f.forEach((v, i) => {
      const x = x0 + gap / 2 + i * (bw + gap),
        h = (v / top) * H;
      g +=
        `<rect x="${x.toFixed(1)}" y="${(y0 - h).toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" fill="var(--primary)" fill-opacity="0.5" stroke="currentColor" stroke-width="1"/>` +
        tx(x + bw / 2, y0 + 16, lo + i);
    });
    g +=
      tx((x0 + W) / 2, y0 + 34, xTitle) +
      `<text x="14" y="${(y0 - H / 2).toFixed(1)}" font-size="13" text-anchor="middle" fill="currentColor" transform="rotate(-90 14 ${(y0 - H / 2).toFixed(1)})">Students</text>`;
    const said = f.map((v, i) => `${lo + i}: ${v} ${v === 1 ? 'student' : 'students'}`).join('; ');
    return svg(W, y0 + 44, `Bar graph of how many students gave each answer, by ${xTitle.toLowerCase()}. ${said}.`, g);
  }
  /** each student's answer, smallest first, as the bar graph counts them */
  const barData = (lo: number, f: number[]) => f.flatMap((v, i) => Array.from({ length: v }, () => lo + i));
  const halfStep = (x: number) => Math.round(2 * x) / 2;
  function graphBars(rng: Rng, ask: 'mean' | 'median'): Question<GraphP> {
    const lo = rng.pick([0, 1]),
      [asked, xTitle, unit] = rng.pick(BAR_TOPICS);
    let f: number[], T: number, S: number;
    do {
      f = range(0, 5).map(() => rng.int(1, 9));
      T = f.reduce((s, x) => s + x, 0);
      S = f.reduce((s, x, i) => s + x * (lo + i), 0);
    } while (ask === 'mean' && (2 * S) % T !== 0);
    const data = barData(lo, f),
      med = T % 2 ? data[(T - 1) / 2]! : (data[T / 2 - 1]! + data[T / 2]!) / 2,
      mean = S / T,
      mode = lo + f.indexOf(Math.max(...f)),
      byHeight = [...f].sort((x, y) => x - y)[2]!,
      right = ask === 'mean' ? mean : med,
      ch = five(
        rng,
        right,
        rng.shuffle(
          (ask === 'mean'
            ? [halfStep(T / 6), halfStep(S / 6), med, mode, mean + 0.5]
            : [halfStep(mean), lo + 2.5, mode, byHeight, med + 1]
          ).map(halfStep),
        ),
        { int: false, step: 0.5, min: 0 },
      );
    return {
      prompt: `The students in a class were asked ${asked}. The bar graph shows how many students gave each answer. What is the ${ask === 'mean' ? 'mean (average)' : 'median'} number of ${unit} per student?${barChart(lo, f, xTitle)}`,
      ...ch,
      params: { kind: ask, f, lo },
      hints:
        ask === 'mean'
          ? [
              `Each bar counts students, not ${unit}. There are ${f.join(' + ')} = ${T} students.`,
              `Their total is ${f.map((v, i) => `${v} × ${lo + i}`).join(' + ')} = ${S}.`,
              `${S} ÷ ${T} = <b>${ch.answer}</b>.`,
            ]
          : [
              `Each bar counts students. There are ${T} students; list their answers from smallest to largest.`,
              T % 2
                ? `The middle one is answer number ${(T + 1) / 2} in the list.`
                : `With ${T} answers, the median is halfway between answers number ${T / 2} and ${T / 2 + 1}.`,
              `Counting along the bars from ${lo}, that is <b>${ch.answer}</b>.`,
            ],
    };
  }
  function graphMeanAdd(rng: Rng): Question<GraphP> {
    const lo = rng.pick([0, 1]),
      [asked, xTitle] = rng.pick(BAR_TOPICS),
      top = lo + 5;
    let f: number[], T: number, S: number, k: number, j: number;
    do {
      f = range(0, 5).map(() => rng.int(1, 8));
      T = f.reduce((s, x) => s + x, 0);
      S = f.reduce((s, x, i) => s + x * (lo + i), 0);
      k = Math.floor(S / T) + 1;
      j = (k * T - S) / (top - k);
    } while (!Number.isInteger(j) || j < 2 || j > 30 || k >= top);
    const ch = five(rng, j, rng.shuffle([k * T - S, Math.ceil((k * T - S) / top), j + 1, j - 1, T]));
    return {
      prompt: `The students in a class were asked ${asked}, and the bar graph shows how many gave each answer. How many new students, each answering ${top}, would have to join the class to make the mean answer exactly ${k}?${barChart(lo, f, xTitle)}`,
      ...ch,
      params: { kind: 'mean-add', f, lo, k },
      hints: [
        `Now ${T} students give a total of ${S}. For a mean of ${k}, every student's answer must total ${k} × (the number of students).`,
        `Each new student adds ${top} to the total and raises the target by ${k}, so each one closes the gap by ${top} − ${k} = ${top - k}.`,
        `The gap is ${k} × ${T} − ${S} = ${k * T - S}, and ${k * T - S} ÷ ${top - k} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  /** a circle graph: each slice with its name and its share */
  function pieChart(names: string[], shares: string[], fracs: number[], label: string) {
    const cx = 110,
      cy = 104,
      r = 90;
    let a0 = -Math.PI / 2,
      g = '';
    fracs.forEach((fr, i) => {
      const a1 = a0 + fr * 2 * Math.PI,
        [x0, y0] = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)],
        [x1, y1] = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)],
        am = (a0 + a1) / 2,
        lx = cx + r * 0.6 * Math.cos(am),
        ly = cy + r * 0.6 * Math.sin(am);
      g +=
        `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${fr > 0.5 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="var(--primary)" fill-opacity="${(0.1 + 0.12 * i).toFixed(2)}" stroke="currentColor" stroke-width="1.4"/>` +
        tx(lx, ly - 3, names[i]!) +
        tx(lx, ly + 13, shares[i]!);
      a0 = a1;
    });
    return svg(220, 208, label, g);
  }
  function graphPie(rng: Rng, deg: boolean): Question<GraphP> {
    const [names, topic] = rng.pick([
      [['Bus', 'Car', 'Walk', 'Bike'], 'how the students at a school get there'],
      [['Soccer', 'Swim', 'Tennis', 'Track'], 'which sport the students at a school like best'],
      [['Red', 'Blue', 'Green', 'Gold'], 'which color the students at a school like best'],
      [['Pizza', 'Tacos', 'Pasta', 'Soup'], 'which lunch the students at a school like best'],
    ] as const);
    let f: number[];
    do f = [rng.int(3, 8) * 5, rng.int(3, 8) * 5, rng.int(3, 8) * 5];
    while (100 - f[0]! - f[1]! - f[2]! < 15 || 100 - f[0]! - f[1]! - f[2]! > 40);
    f.push(100 - f[0]! - f[1]! - f[2]!);
    const k = rng.int(0, 3),
      total = 20 * rng.int(deg ? 8 : 3, deg ? 30 : 15),
      right = (total * f[k]!) / 100,
      other = (k + 1 + rng.int(0, 2)) % 4,
      shares = f.map((v, i) => (i === k ? '?' : deg ? `${N(v * 3.6)}°` : `${v}%`)),
      ch = five(
        rng,
        right,
        rng
          .shuffle([f[k]!, total - right, (total * f[other]!) / 100, total / 4, right + total / 20])
          .filter(Number.isInteger),
      );
    const said = names.map((nm, i) => `${nm}, ${shares[i] === '?' ? 'unknown' : shares[i]}`).join('; ');
    return {
      prompt: `The circle graph shows ${topic}. ${deg ? 'Each slice is marked with its angle at the center' : 'Each slice is marked with its percent'}, except the ${names[k]} slice. If ${N(total)} students were asked, how many chose ${names[k]}?${pieChart(
        [...names],
        shares,
        f.map((v) => v / 100),
        `Circle graph with four slices: ${said}.`,
      )}`,
      ...ch,
      params: { kind: 'pie', f, n: total, k, deg },
      hints: [
        deg
          ? `The angles at the center add up to 360°, so the ${names[k]} slice is 360° − ${f
              .filter((_, i) => i !== k)
              .map((v) => N(v * 3.6) + '°')
              .join(' − ')} = ${N(f[k]! * 3.6)}°.`
          : `The percents add up to 100%, so the ${names[k]} slice is 100% − ${f
              .filter((_, i) => i !== k)
              .map((v) => v + '%')
              .join(' − ')} = ${f[k]}%.`,
        deg
          ? `${N(f[k]! * 3.6)}° out of 360° is ${f[k]}% of the circle.`
          : `${f[k]}% of the students chose ${names[k]}.`,
        `${f[k]}% of ${N(total)} is <b>${ch.answer}</b>.`,
      ],
    };
  }
  /** a distance–time graph: miles from the start, hour by hour */
  function distanceGraph(cum: number[], label: string) {
    const top = Math.ceil(Math.max(...cum) / 10) * 10,
      H = 150,
      x0 = 44,
      y0 = 14 + H,
      sx = 34,
      W = x0 + sx * (cum.length - 1) + 16;
    let g = '';
    for (let v = 0; v <= top; v += 10) {
      const y = y0 - (v / top) * H;
      g +=
        `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${W - 8}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="${v ? 0.16 : 0.8}" stroke-width="1"/>` +
        tx(x0 - 6, y + 4, v, 'end');
    }
    const pts = cum.map((v, i) => `${(x0 + i * sx).toFixed(1)},${(y0 - (v / top) * H).toFixed(1)}`);
    cum.forEach((_, i) => {
      g += tx(x0 + i * sx, y0 + 16, i);
    });
    g +=
      `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--primary)" stroke-width="2.4" stroke-linejoin="round"/>` +
      pts
        .map((pt) => `<circle cx="${pt.split(',')[0]}" cy="${pt.split(',')[1]}" r="3" fill="var(--primary)"/>`)
        .join('') +
      tx((x0 + W) / 2, y0 + 34, 'Hours after the start') +
      `<text x="14" y="${(y0 - H / 2).toFixed(1)}" font-size="13" text-anchor="middle" fill="currentColor" transform="rotate(-90 14 ${(y0 - H / 2).toFixed(1)})">Miles</text>`;
    return svg(W, y0 + 44, label, g);
  }
  function graphSpeed(rng: Rng, ask: 'speed' | 'moving'): Question<GraphP> {
    const hours = rng.int(5, 6),
      name = rng.pick(NAMES);
    let inc: number[];
    do {
      inc = range(1, hours).map(() => 5 * rng.int(ask === 'moving' ? 1 : 0, 4));
      if (ask === 'moving') inc[rng.int(1, hours - 2)] = 0;
    } while (
      inc.filter((x) => x === Math.max(...inc)).length > 1 ||
      (ask === 'moving' &&
        (inc.reduce((s, x) => s + x, 0) % inc.filter((x) => x > 0).length !== 0 || inc.filter((x) => !x).length !== 1))
    );
    const cum = [0];
    inc.forEach((x) => cum.push(cum[cum.length - 1]! + x));
    const total = cum[cum.length - 1]!,
      big = Math.max(...inc),
      at = inc.indexOf(big),
      moving = inc.filter((x) => x > 0).length,
      right = ask === 'speed' ? big : total / moving,
      wrongs =
        ask === 'speed'
          ? [total, cum[at + 1]!, [...inc].sort((x, y) => y - x)[1]!, M.round(total / hours, 1), big + 5]
          : [M.round(total / hours, 1), big, total, M.round(total / (moving - 1), 1), right + 5],
      ch = five(rng, right, rng.shuffle(wrongs.filter(Number.isInteger)), { min: 1 });
    const said = cum.map((v, i) => `after ${i} ${i === 1 ? 'hour' : 'hours'}, ${v} miles`).join('; ');
    return {
      prompt: `The graph shows how far ${name} had biked from the start after each hour of a ${hours}-hour ride. ${
        ask === 'speed'
          ? `What is the greatest distance, in miles, that ${name} biked in any one of the ${hours} hours?`
          : `${name} stopped to rest for one whole hour. What was ${name}'s average speed, in miles per hour, during the hours of biking?`
      }${distanceGraph(cum, `Line graph of distance from the start: ${said}.`)}`,
      ...ch,
      params: { kind: ask, f: inc },
      hints:
        ask === 'speed'
          ? [
              'The graph shows the total distance so far. The distance biked in one hour is how much the graph rises during that hour.',
              `The rises are ${inc.join(', ')} miles.`,
              `The steepest hour is from hour ${at} to hour ${at + 1}: <b>${ch.answer}</b> miles.`,
            ]
          : [
              `The flat part of the graph is the hour of rest, so ${name} biked for ${moving} hours.`,
              `The ride covered ${total} miles in all.`,
              `${total} ÷ ${moving} = <b>${ch.answer}</b> miles per hour.`,
            ],
    };
  }
  A.skill<GraphP>({
    id: 'amc8.graphs',
    title: 'Reading graphs, charts and tables',
    learn:
      p(
        `<b>Read what the graph counts before you compute.</b> In a bar graph of how many students gave each answer, a bar's height is a number of students, not the answer itself: to find the mean, multiply each answer by its bar's height, add, and divide by the number of students. The median is the middle student once every answer is listed in order.`,
      ) +
      p(
        `A circle graph's slices make 100%, or 360° at the center, so a missing slice is what is left over. On a distance–time graph, the steepness is the speed: a flat piece means no movement, and the distance in one hour is how much the line rises in that hour.`,
      ) +
      example(
        'Example',
        `Bars of 2, 5 and 3 students answer 1, 2 and 3 books. That is 10 students reading 2 × 1 + 5 × 2 + 3 × 3 = 21 books, so the mean is 21 ÷ 10 = <b>2.1</b> books, and the median is 2 books.`,
      ),
    make(rng) {
      const kind = rng.pick(['mean', 'median', 'pie', 'speed'] as const);
      return kind === 'pie' ? graphPie(rng, false) : kind === 'speed' ? graphSpeed(rng, 'speed') : graphBars(rng, kind);
    },
    challenge(rng) {
      const kind = rng.pick(['mean-add', 'pie', 'moving'] as const);
      return kind === 'mean-add' ? graphMeanAdd(rng) : kind === 'pie' ? graphPie(rng, true) : graphSpeed(rng, 'moving');
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'mean' || P.kind === 'median' || P.kind === 'mean-add') {
        const data = barData(P.lo!, P.f);
        if (P.kind === 'mean') return isN(q, data.reduce((s, x) => s + x, 0) / data.length);
        if (P.kind === 'median') {
          const sorted = [...data].sort((x, y) => x - y),
            n = sorted.length;
          return isN(q, n % 2 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2);
        }
        // add students who answer the top value, one at a time, until the mean is k
        const top = P.lo! + P.f.length - 1;
        for (let j = 1; j <= 200; j++) {
          const all = data.concat(Array.from({ length: j }, () => top));
          if (all.reduce((s, x) => s + x, 0) === P.k! * all.length) return isN(q, j);
        }
        return 'no number of students fits';
      }
      if (P.kind === 'pie') {
        const known = P.f.filter((_, i) => i !== P.k).reduce((s, v) => s + (P.deg ? v * 3.6 : v), 0),
          share = (P.deg ? 360 : 100) - known;
        return isN(q, M.round((P.n! * share) / (P.deg ? 360 : 100), 6));
      }
      if (P.kind === 'speed') return isN(q, Math.max(...P.f));
      const moving = P.f.filter((x) => x > 0);
      return isN(q, moving.reduce((s, x) => s + x, 0) / moving.length);
    },
  });

  /* ---------- Coordinate geometry and grids ---------- */
  type CoordP = {
    kind: 'area' | 'lines' | 'crossed' | 'lattice';
    pts?: Q2[];
    a?: number;
    b?: number;
    lines?: Q2[];
  };
  /** twice the signed area of a polygon (the shoelace formula) */
  const area2 = (pts: Q2[]) =>
    pts.reduce((s, [x, y], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length]!;
      return s + x * y2 - x2 * y;
    }, 0);
  /** a polygon on graph paper, its corners marked with their coordinates */
  function gridFigure(pts: Q2[], size: number, label: string) {
    const s = 20,
      o = 52,
      top = 24,
      W = o + size * s + 52,
      Hh = top + size * s + 26,
      at = ([x, y]: Q2): Q2 => [o + x * s, top + (size - y) * s],
      cx = pts.reduce((t, [x]) => t + x, 0) / pts.length,
      cy = pts.reduce((t, [, y]) => t + y, 0) / pts.length;
    let g = '';
    for (let i = 0; i <= size; i++) {
      const op = i ? 0.14 : 0.75;
      g +=
        `<line x1="${o + i * s}" y1="${top}" x2="${o + i * s}" y2="${top + size * s}" stroke="currentColor" stroke-opacity="${op}" stroke-width="1"/>` +
        `<line x1="${o}" y1="${top + (size - i) * s}" x2="${o + size * s}" y2="${top + (size - i) * s}" stroke="currentColor" stroke-opacity="${op}" stroke-width="1"/>`;
    }
    g += shape(pts.map(at), true);
    for (const pt of pts) {
      const [px, py] = at(pt),
        dx = pt[0] >= cx ? 1 : -1,
        dy = pt[1] >= cy ? -1 : 1;
      g +=
        `<circle cx="${px}" cy="${py}" r="3" fill="currentColor"/>` +
        tx(px + dx * 6, py + dy * 10 + (dy > 0 ? 4 : 0), M.pt(pt[0], pt[1]), dx > 0 ? 'start' : 'end');
    }
    return svg(W, Hh, label, g);
  }
  function coordArea(rng: Rng, corners: 3 | 4): Question<CoordP> {
    const size = corners === 3 ? 8 : 9;
    let pts: Q2[], A2: number;
    do {
      pts = range(1, corners).map(() => [rng.int(0, size), rng.int(0, size)] as Q2);
      if (corners === 4) {
        const cx = pts.reduce((t, [x]) => t + x, 0) / 4,
          cy = pts.reduce((t, [, y]) => t + y, 0) / 4;
        pts.sort((u, v) => Math.atan2(u[1] - cy, u[0] - cx) - Math.atan2(v[1] - cy, v[0] - cx));
      }
      A2 = Math.abs(area2(pts));
    } while (
      A2 < 12 ||
      // a convex quadrilateral: every turn the same way
      (corners === 4 &&
        !pts.every((_, i) => {
          const [a, b, c] = [pts[i]!, pts[(i + 1) % 4]!, pts[(i + 2) % 4]!];
          return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0;
        })) ||
      new Set(pts.map(String)).size < corners
    );
    const xs = pts.map(([x]) => x),
      ys = pts.map(([, y]) => y),
      w = Math.max(...xs) - Math.min(...xs),
      h = Math.max(...ys) - Math.min(...ys),
      right = A2 / 2,
      ch = five(rng, right, rng.shuffle([w * h, (w * h) / 2, A2, right + 1, right - 1]), { int: false, step: 0.5 }),
      named = pts.map(([x, y]) => M.pt(x, y)),
      list = named.slice(0, -1).join(', ') + ' and ' + named[named.length - 1];
    return {
      prompt: `What is the area of the ${corners === 3 ? 'triangle' : 'quadrilateral'} with corners ${list}?${gridFigure(pts, size, `A ${corners === 3 ? 'triangle' : 'quadrilateral'} on graph paper with corners ${list}.`)}`,
      ...ch,
      params: { kind: 'area', pts },
      hints: [
        `Draw the smallest rectangle around it with sides on the grid lines: it is ${w} by ${h}, so ${w * h} square units.`,
        `The parts of that rectangle outside the shape are right triangles (and maybe rectangles) whose sides you can count on the grid. Together they make ${N(w * h - right)}.`,
        `${w * h} − ${N(w * h - right)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  /** y = mx + b, written as the AMC writes it */
  function lineText(m: number, b: number) {
    const mx = m === 1 ? 'x' : m === -1 ? '−x' : `${N(m)}x`;
    return `y = ${mx}${b === 0 ? '' : b > 0 ? ` + ${N(b)}` : ` − ${N(-b)}`}`;
  }
  function coordLines(rng: Rng, hard: boolean): Question<CoordP> {
    let p: number, q: number, r: number, h: number;
    do {
      p = rng.int(hard ? -8 : -6, hard ? 4 : 2);
      q = p + rng.int(4, hard ? 14 : 10);
      r = rng.int(p + 1, q - 1);
      h = rng.int(2, hard ? 12 : 8);
    } while (h % (r - p) !== 0 || h % (q - r) !== 0);
    const m1 = h / (r - p),
      m2 = -h / (q - r),
      b1 = -m1 * p,
      b2 = -m2 * q,
      right = ((q - p) * h) / 2,
      ch = five(
        rng,
        right,
        rng.shuffle([(q - p) * h, (Math.abs(b1 - b2) * Math.abs(r)) / 2, right + h, right - h / 2].map(halfStep)),
        {
          int: false,
          step: 0.5,
          min: 0.5,
        },
      );
    return {
      prompt: `What is the area of the triangle formed by the lines ${lineText(m1, b1)} and ${lineText(m2, b2)} and the ${V('x')}-axis?`,
      ...ch,
      params: {
        kind: 'lines',
        lines: [
          [m1, b1],
          [m2, b2],
        ],
      },
      hints: [
        `Each line meets the ${V('x')}-axis where ${V('y')} = 0: at ${V('x')} = ${N(p)} and ${V('x')} = ${N(q)}. That base is ${q - p} long.`,
        `The lines meet each other where ${lineText(m1, b1).slice(4)} = ${lineText(m2, b2).slice(4)}, at ${M.pt(r, h)}, so the height is ${h}.`,
        `½ × ${q - p} × ${h} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function coordCrossed(rng: Rng, hard: boolean): Question<CoordP> {
    let a: number, b: number;
    do {
      a = rng.int(3, hard ? 40 : 14);
      b = rng.int(2, hard ? 30 : 10);
    } while (a === b);
    const g = gcd(a, b),
      right = a + b - g,
      ch = five(
        rng,
        right,
        rng.shuffle([a + b, a + b - 1, Math.max(a, b), right + 1, a * b].filter((x) => x !== right)),
      );
    return {
      prompt: `On graph paper, a segment is drawn from ${M.pt(0, 0)} to ${M.pt(a, b)}. Through how many of the unit squares does the segment pass? (Touching only a corner of a square does not count.)`,
      ...ch,
      params: { kind: 'crossed', a, b },
      hints: [
        `Each time the segment crosses a vertical or horizontal grid line, it enters a new square. Inside the box it crosses ${a - 1} vertical ${a - 1 === 1 ? 'line' : 'lines'} and ${b - 1} horizontal ${b - 1 === 1 ? 'one' : 'ones'}.`,
        g > 1
          ? `It passes exactly through a grid corner ${g - 1} ${g === 2 ? 'time' : 'times'} (at the multiples of ${M.pt(a / g, b / g)}), crossing two lines at once there.`
          : `${a} and ${b} have no common factor, so it never passes exactly through a grid corner.`,
        `1 + ${a - 1} + ${b - 1} − ${g - 1} = <b>${ch.answer}</b> squares.`,
      ],
    };
  }
  function coordLattice(rng: Rng): Question<CoordP> {
    let x1: number, y1: number, dx: number, dy: number;
    do {
      x1 = rng.int(-6, 6);
      y1 = rng.int(-6, 6);
      dx = rng.int(2, 24) * rng.sign();
      dy = rng.int(2, 24) * rng.sign();
    } while (gcd(Math.abs(dx), Math.abs(dy)) < 2);
    const g = gcd(Math.abs(dx), Math.abs(dy)),
      right = g + 1,
      ch = five(rng, right, rng.shuffle([g, g - 1, Math.abs(dx) + 1, Math.abs(dy) + 1, right + 2]));
    return {
      prompt: `How many points with whole-number coordinates lie on the segment from ${M.pt(x1, y1)} to ${M.pt(x1 + dx, y1 + dy)}, counting both ends?`,
      ...ch,
      params: {
        kind: 'lattice',
        pts: [
          [x1, y1],
          [x1 + dx, y1 + dy],
        ],
      },
      hints: [
        `The segment goes ${N(dx)} across and ${N(dy)} up. The largest number that divides both ${Math.abs(dx)} and ${Math.abs(dy)} is ${g}.`,
        `So the smallest whole step along it is ${N(dx / g)} across and ${N(dy / g)} up, and ${g} such steps reach the far end.`,
        `${g} steps touch ${g} + 1 = <b>${ch.answer}</b> points, counting the start.`,
      ],
    };
  }
  A.skill<CoordP>({
    id: 'amc8.coordinates',
    title: 'Coordinate geometry and grids',
    learn:
      p(
        `<b>Box it in.</b> To find the area of a shape whose corners sit on grid points, draw the smallest rectangle around it along the grid lines, then subtract the right triangles (and rectangles) left over: each one's sides can be counted on the grid. Where two lines cross, set their ${V('y')}-values equal.`,
      ) +
      p(
        `A segment from ${M.pt(0, 0)} to ${M.pt('a', 'b')} enters a new unit square each time it crosses a grid line, except where it passes exactly through a grid corner. The grid points on it are spaced by its smallest whole step: divide both ${V('a')} and ${V('b')} by their greatest common factor.`,
      ) +
      example(
        'Example',
        `The segment from ${M.pt(0, 0)} to ${M.pt(6, 4)} crosses 5 vertical and 3 horizontal lines, and passes through the corner ${M.pt(3, 2)} once, crossing two lines there. It passes through 1 + 5 + 3 − 1 = <b>8</b> squares.`,
      ),
    make(rng) {
      const kind = rng.pick(['area', 'lines', 'crossed', 'lattice'] as const);
      return kind === 'area'
        ? coordArea(rng, 3)
        : kind === 'lines'
          ? coordLines(rng, false)
          : kind === 'crossed'
            ? coordCrossed(rng, false)
            : coordLattice(rng);
    },
    challenge(rng) {
      const kind = rng.pick(['area', 'lines', 'crossed'] as const);
      return kind === 'area' ? coordArea(rng, 4) : kind === 'lines' ? coordLines(rng, true) : coordCrossed(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'area') {
        // Pick's theorem: count the grid points strictly inside and on the edges
        const pts = P.pts!,
          n = pts.length,
          sign = Math.sign(area2(pts));
        let inside = 0,
          edge = 0;
        for (let x = -1; x <= 12; x++)
          for (let y = -1; y <= 12; y++) {
            let onEdge = false,
              allIn = true;
            for (let i = 0; i < n; i++) {
              const [ax, ay] = pts[i]!,
                [bx, by] = pts[(i + 1) % n]!,
                cr = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
              if (
                cr === 0 &&
                Math.min(ax, bx) <= x &&
                x <= Math.max(ax, bx) &&
                Math.min(ay, by) <= y &&
                y <= Math.max(ay, by)
              )
                onEdge = true;
              if (cr * sign <= 0) allIn = false;
            }
            if (onEdge) edge++;
            else if (allIn) inside++;
          }
        return isN(q, inside + edge / 2 - 1);
      }
      if (P.kind === 'lines') {
        const L = P.lines!,
          [m1, b1] = L[0]!,
          [m2, b2] = L[1]!,
          xa = -b1 / m1,
          xb = -b2 / m2,
          xm = (b2 - b1) / (m1 - m2),
          ym = m1 * xm + b1;
        return isN(
          q,
          M.round(
            Math.abs(
              area2([
                [xa, 0],
                [xb, 0],
                [xm, ym],
              ]),
            ) / 2,
            6,
          ),
        );
      }
      if (P.kind === 'crossed') {
        // a square is crossed when the segment's heights over its open column overlap its open row
        const a = P.a!,
          b = P.b!;
        let count = 0;
        for (let i = 0; i < a; i++)
          for (let j = 0; j < b; j++) if (Math.max(b * i, a * j) < Math.min(b * (i + 1), a * (j + 1))) count++;
        return isN(q, count);
      }
      const ends = P.pts!,
        [x1, y1] = ends[0]!,
        [x2, y2] = ends[1]!;
      let count = 0;
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
          if ((x2 - x1) * (y - y1) === (y2 - y1) * (x - x1)) count++;
      return isN(q, count);
    },
  });

  /* ---------- Logic and reasoning puzzles ---------- */
  type LiarForm = 'exactly' | 'at-least' | 'at-most' | 'truth';
  type Clue = [kind: 'ahead' | 'after' | 'not-first' | 'not-last' | 'between', x: number, y: number];
  type LogicP = {
    kind: 'liars' | 'robin' | 'order';
    n: number;
    names: string[];
    says?: [LiarForm, number][];
    pts?: number[];
    draws?: boolean;
    ask?: 'wins' | 'losses' | 'points';
    clues?: Clue[];
    place?: number;
  };
  /** is the statement true when this many of the n are lying? */
  const liarSays = ([form, k]: [LiarForm, number], liars: number, n: number) =>
    form === 'exactly'
      ? liars === k
      : form === 'at-least'
        ? liars >= k
        : form === 'at-most'
          ? liars <= k
          : n - liars === k;
  const liarText = ([form, k]: [LiarForm, number]) =>
    form === 'truth'
      ? `“Exactly ${k} of us ${k === 1 ? 'is' : 'are'} telling the truth.”`
      : `“${form === 'exactly' ? 'Exactly' : form === 'at-least' ? 'At least' : 'At most'} ${k} of us ${k === 1 ? 'is' : 'are'} lying.”`;
  const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  const COUNT_WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
  const andList = (xs: string[]) =>
    xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
  function logicLiars(rng: Rng, hard: boolean): Question<LogicP> {
    const n = hard ? rng.int(5, 6) : rng.int(4, 5),
      names = rng.sample(NAMES, n);
    let says: [LiarForm, number][], fits: number[];
    do {
      says = names.map(() => [rng.pick(['exactly', 'at-least', 'at-most', 'truth'] as const), rng.int(1, n)]);
      fits = range(0, n).filter((L) => says.filter((sd) => !liarSays(sd, L, n)).length === L);
    } while (fits.length !== 1 || new Set(says.map(String)).size < n - 1);
    const L = fits[0]!,
      truthful = names.filter((_, i) => liarSays(says[i]!, L, n)),
      ch = five(rng, n - L, rng.shuffle([L, n - L + 1, n - L - 1, n]), { min: 0, max: n });
    return {
      prompt:
        p(
          `${COUNT_WORD[n]} friends each say one sentence. Each of them either always tells the truth or always lies.`,
        ) +
        names.map((nm, i) => p(`<b>${nm}:</b> ${liarText(says[i]!)}`)).join('') +
        p(`How many of the ${n} friends are telling the truth?`),
      ...ch,
      params: { kind: 'liars', n, names, says },
      hints: [
        'Every sentence is about how many are lying, so try each possible number of liars, from 0 up, and check which sentences would then be true.',
        `With ${L} ${L === 1 ? 'liar' : 'liars'}, ${truthful.length ? `only what ${andList(truthful)} ${truthful.length === 1 ? 'says is' : 'say is'} true` : 'no sentence is true'}: ${n - L} true and ${L} false, which fits. Every other number of liars contradicts itself.`,
        `So <b>${ch.answer}</b> of them are telling the truth.`,
      ],
    };
  }
  function logicRobin(rng: Rng, draws: boolean): Question<LogicP> {
    const n = draws ? 5 : rng.int(5, 6),
      names = rng.sample(NAMES, n),
      pts = Array.from({ length: n }, () => 0);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const r = draws ? rng.pick([0, 0.5, 1]) : rng.pick([0, 1]);
        pts[i] = pts[i]! + r;
        pts[j] = pts[j]! + 1 - r;
      }
    const games = (n * (n - 1)) / 2,
      last = pts[n - 1]!,
      ask: 'wins' | 'losses' | 'points' = draws ? 'points' : rng.pick(['wins', 'losses'] as const),
      right = ask === 'losses' ? n - 1 - last : last,
      others = pts.slice(0, -1).reduce((s, x) => s + x, 0),
      ch = five(
        rng,
        right,
        rng.shuffle(
          draws
            ? [n - 1 - last, last + 0.5, last - 0.5, games - others + 1]
            : [n - 1 - right, right + 1, right - 1, n - 1],
        ),
        { int: !draws, step: draws ? 0.5 : 1, min: 0, max: n - 1 },
      );
    const said = names
      .slice(0, -1)
      .map(
        (nm, i) =>
          `${nm} ${draws ? `scored ${N(pts[i]!)} ${pts[i] === 1 ? 'point' : 'points'}` : `won ${pts[i]} ${pts[i] === 1 ? 'game' : 'games'}`}`,
      );
    return {
      prompt: `${COUNT_WORD[n]} friends hold a chess tournament in which each of them plays every other one exactly once. ${draws ? 'A win scores 1 point, a draw scores ½ point for each player, and a loss scores 0.' : 'No game ends in a draw.'} ${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}. How many ${ask === 'points' ? 'points did' : `games did`} ${names[n - 1]} ${ask === 'points' ? 'score' : ask === 'wins' ? 'win' : 'lose'}?`,
      ...ch,
      params: { kind: 'robin', n, names, pts: pts.slice(0, -1), draws, ask },
      hints: [
        `There are ${n} × ${n - 1} ÷ 2 = ${games} games, and every game gives out exactly 1 ${draws ? 'point in all' : 'win'}.`,
        ask === 'losses'
          ? `The others won ${others} in all, so ${names[n - 1]} won ${games} − ${others} = ${last}.`
          : `The others ${draws ? 'scored' : 'won'} ${N(others)} in all.`,
        ask === 'losses'
          ? `${names[n - 1]} played ${n - 1} games, so lost ${n - 1} − ${last} = <b>${ch.answer}</b>.`
          : `So ${names[n - 1]} ${draws ? 'scored' : 'won'} ${games} − ${N(others)} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  const clueTrue = ([kind, x, y]: Clue, pos: number[], n: number) =>
    kind === 'ahead'
      ? pos[x]! < pos[y]!
      : kind === 'after'
        ? pos[x] === pos[y]! + 1
        : kind === 'not-first'
          ? pos[x] !== 0
          : kind === 'not-last'
            ? pos[x] !== n - 1
            : Math.abs(pos[x]! - pos[y]!) === 2;
  const clueText = ([kind, x, y]: Clue, names: string[]) =>
    kind === 'ahead'
      ? `${names[x]} finished ahead of ${names[y]}.`
      : kind === 'after'
        ? `${names[x]} finished right after ${names[y]}.`
        : kind === 'not-first'
          ? `${names[x]} did not finish first.`
          : kind === 'not-last'
            ? `${names[x]} did not finish last.`
            : `Exactly one runner finished between ${names[x]} and ${names[y]}.`;
  /** who can be in that place in an order that fits every clue (pos[person] = place, from 0) */
  function whoFits(clues: Clue[], n: number, place: number) {
    const can = new Set<number>();
    for (const order of perms(range(0, n - 1))) {
      const pos: number[] = [];
      order.forEach((person, at) => (pos[person] = at));
      if (clues.every((c) => clueTrue(c, pos, n))) can.add(order[place]!);
    }
    return can;
  }
  function logicOrder(rng: Rng, hard: boolean): Question<LogicP> {
    const n = hard ? 6 : 5;
    let names: string[], clues: Clue[], place: number, order: number[];
    // every finishing order, as each runner's place; the clues narrow this list down one at a time
    const every = perms(range(0, n - 1)).map((o) => {
        const at: number[] = [];
        o.forEach((person, k) => (at[person] = k));
        return at;
      }),
      atPlace = (orders: number[][], k: number) => new Set(orders.map((at) => at.indexOf(k)));
    for (;;) {
      names = rng.sample(NAMES, n);
      order = rng.shuffle(range(0, n - 1));
      const pos: number[] = [];
      order.forEach((person, at) => (pos[person] = at));
      place = rng.int(0, n - 1);
      clues = [];
      let left = every;
      for (let tries = 0; tries < 80 && clues.length < (hard ? 7 : 6) && atPlace(left, place).size > 1; tries++) {
        const x = rng.int(0, n - 1),
          y = (x + rng.int(1, n - 1)) % n,
          kind = rng.pick(['ahead', 'ahead', 'after', 'not-first', 'not-last', 'between'] as const),
          c: Clue = [kind, x, y];
        if (!clueTrue(c, pos, n)) continue;
        // only true clues, and only ones that rule out some order still possible
        const next = left.filter((at) => clueTrue(c, at, n));
        if (next.length < left.length) {
          clues.push(c);
          left = next;
        }
      }
      if (clues.length >= 3 && atPlace(left, place).size === 1) break;
    }
    const who = order[place]!,
      named = (i: number): Item => ({ v: i, s: names[i]! }),
      ch = pick5(
        rng,
        named(who),
        rng.shuffle(range(0, n - 1).filter((i) => i !== who)).map(named),
        () => null,
        () => true,
      );
    return {
      prompt:
        p(`${COUNT_WORD[n]} friends ran a race, and no two finished at the same time.`) +
        clues.map((c) => p(clueText(c, names))).join('') +
        p(`Who finished ${ORD[place]}?`),
      ...ch,
      params: { kind: 'order', n, names, clues, place },
      hints: [
        `Write the places 1 to ${n} in a row and start with the clues that tie two runners together.`,
        `One order that fits every clue, from first to last, is ${order.map((i) => names[i]).join(', ')}.`,
        `In every order that fits, the ${ORD[place]} runner is <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<LogicP>({
    id: 'amc8.logic',
    title: 'Logic and reasoning puzzles',
    learn:
      p(
        `<b>Try the cases, one at a time.</b> In a puzzle about truth-tellers and liars, suppose a number of liars and check every statement: a supposition that contradicts itself is wrong. In a puzzle about an order, write the places in a row and fit in first the clues that tie two people together.`,
      ) +
      p(
        `Count what every game gives out. In a tournament where each player meets every other once, ${V('n')} players play ${V('n')}(${V('n')} − 1) ÷ 2 games, and each game hands out exactly one win (or one point, split on a draw), so the totals must add up.`,
      ) +
      example(
        'Example',
        `Four players each play the other three. That is 4 × 3 ÷ 2 = 6 games and 6 wins. If three of them won 3, 2 and 1 games, the fourth won 6 − 6 = <b>0</b> games.`,
      ),
    make(rng) {
      const kind = rng.pick(['liars', 'robin', 'order'] as const);
      return kind === 'liars'
        ? logicLiars(rng, false)
        : kind === 'robin'
          ? logicRobin(rng, false)
          : logicOrder(rng, false);
    },
    challenge(rng) {
      const kind = rng.pick(['liars', 'robin', 'order'] as const);
      return kind === 'liars'
        ? logicLiars(rng, true)
        : kind === 'robin'
          ? logicRobin(rng, true)
          : logicOrder(rng, true);
    },
    verify(q) {
      const P = q.params,
        n = P.n;
      if (P.kind === 'liars') {
        // every way to choose who lies: keep the ones where exactly the liars say something false
        const truths = new Set<number>();
        for (let mask = 0; mask < 1 << n; mask++) {
          const liars = range(0, n - 1).filter((i) => mask & (1 << i)).length;
          if (P.says!.every((sd, i) => liarSays(sd, liars, n) === !(mask & (1 << i)))) truths.add(n - liars);
        }
        return truths.size === 1 ? isN(q, [...truths][0]!) : 'the statements do not settle it';
      }
      if (P.kind === 'robin') {
        // every result of every game: keep the tournaments that give the others their scores
        const pairs: Q2[] = [];
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
        const outcomes = P.draws ? [0, 0.5, 1] : [0, 1],
          found = new Set<number>(),
          score = Array.from({ length: n }, () => 0);
        const go = (k: number) => {
          if (k === pairs.length) {
            if (P.pts!.every((v, i) => score[i] === v))
              found.add(P.ask === 'losses' ? n - 1 - score[n - 1]! : score[n - 1]!);
            return;
          }
          const [i, j] = pairs[k]!;
          for (const r of outcomes) {
            score[i] = score[i]! + r;
            score[j] = score[j]! + 1 - r;
            if (score[i]! <= n - 1 && score[j]! <= n - 1) go(k + 1);
            score[i] = score[i]! - r;
            score[j] = score[j]! - (1 - r);
          }
        };
        go(0);
        return found.size === 1 ? isN(q, [...found][0]!) : 'the scores do not settle it';
      }
      const can = whoFits(P.clues!, n, P.place!);
      return can.size === 1
        ? q.answer === P.names[[...can][0]!] || 'another runner fits'
        : 'the clues do not settle it';
    },
  });

  /* ---------- Nets, folding and solids you picture (spatial reasoning) ---------- */
  type V3 = [number, number, number];
  type SpaceP = {
    kind: 'net' | 'dice' | 'solid' | 'strip';
    cells?: Q2[];
    labels?: number[];
    of?: number;
    n?: number;
    t?: number;
    shape?: 'prism' | 'pyramid' | 'cut-prism';
    ask?: 'edges' | 'vertices' | 'faces';
  };
  /** the eleven nets of a cube, as squares on a grid (x across, y down) */
  const CUBE_NETS: Q2[][] = [
    ...(
      [
        [0, 0],
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 1],
        [1, 2],
      ] as Q2[]
    ).map(([a, b]): Q2[] => [
      [a, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [b, 2],
    ]),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [2, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
    ],
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
  ];
  const neg3 = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  /** fold a net into a cube: the face (as a direction) each square becomes. Rolling the cube from one square onto
      the next turns the face on that side into the face on the table. */
  function foldNet(cells: Q2[], root: number): string[] {
    const at = new Map(cells.map(([x, y], i) => [`${x},${y}`, i])),
      state: ({ down: V3; north: V3; east: V3 } | null)[] = cells.map(() => null),
      queue = [root];
    state[root] = { down: [0, 0, -1], north: [0, 1, 0], east: [1, 0, 0] };
    while (queue.length) {
      const i = queue.shift()!,
        { down, north, east } = state[i]!,
        [x, y] = cells[i]!;
      const rolls: [number, number, { down: V3; north: V3; east: V3 }][] = [
        [1, 0, { down: east, north, east: neg3(down) }],
        [-1, 0, { down: neg3(east), north, east: down }],
        [0, -1, { down: north, north: neg3(down), east }],
        [0, 1, { down: neg3(north), north: down, east }],
      ];
      for (const [dx, dy, next] of rolls) {
        const j = at.get(`${x + dx},${y + dy}`);
        if (j !== undefined && !state[j]) {
          state[j] = next;
          queue.push(j);
        }
      }
    }
    return state.map((s) => s!.down.join(','));
  }
  /** the square opposite square i once the net is folded */
  function oppositeIn(cells: Q2[], i: number, root: number) {
    const faces = foldNet(cells, root),
      want = neg3(faces[i]!.split(',').map(Number) as V3).join(',');
    return faces.indexOf(want);
  }
  // every net must fold into six different faces
  for (const net of CUBE_NETS)
    if (new Set(foldNet(net, 0)).size !== 6) throw new Error('not a cube net: ' + JSON.stringify(net));
  function netFigure(cells: Q2[], labels: number[]) {
    const s = 38,
      w = Math.max(...cells.map(([x]) => x)) + 1,
      h = Math.max(...cells.map(([, y]) => y)) + 1;
    const g = cells
      .map(
        ([x, y], i) =>
          `<rect x="${6 + x * s}" y="${6 + y * s}" width="${s}" height="${s}" fill="var(--primary)" fill-opacity="0.14" stroke="currentColor" stroke-width="1.6"/>` +
          `<text x="${6 + x * s + s / 2}" y="${6 + y * s + s / 2 + 6}" font-size="17" text-anchor="middle" fill="currentColor">${labels[i]}</text>`,
      )
      .join('');
    const said = cells.map(([x, y], i) => `${labels[i]} in column ${x + 1}, row ${y + 1}`).join('; ');
    return svg(12 + w * s, 12 + h * s, `A net of six squares that folds into a cube: ${said}.`, g);
  }
  function spaceNet(rng: Rng): Question<SpaceP> {
    // a net, turned and maybe flipped, with the numbers 1 to 6 on its squares
    let cells = rng.pick(CUBE_NETS).map(([x, y]): Q2 => [x, y]);
    const turns = rng.int(0, 3);
    for (let t = 0; t < turns; t++) cells = cells.map(([x, y]): Q2 => [-y, x]);
    if (rng.bool()) cells = cells.map(([x, y]): Q2 => [-x, y]);
    const mx = Math.min(...cells.map(([x]) => x)),
      my = Math.min(...cells.map(([, y]) => y));
    cells = cells.map(([x, y]): Q2 => [x - mx, y - my]);
    const labels = rng.shuffle(range(1, 6)),
      of = rng.int(0, 5),
      opp = oppositeIn(cells, of, 0),
      num = (v: number): Item => ({ v, s: String(v) }),
      ch = pick5(
        rng,
        num(labels[opp]!),
        labels.filter((_, i) => i !== of && i !== opp).map(num),
        () => null,
        () => true,
      );
    return {
      prompt: `The net below is folded into a cube. Which number is on the face opposite the face numbered ${labels[of]}?${netFigure(cells, labels)}`,
      ...ch,
      params: { kind: 'net', cells, labels, of },
      hints: [
        'Two squares that touch in the net become faces that share an edge, so they are never opposite.',
        'Two squares in a straight line with one square between them become opposite faces. Fold the net in your head around the square, one flap at a time.',
        `The face opposite ${labels[of]} is <b>${ch.answer}</b>.`,
      ],
    };
  }
  function spaceDice(rng: Rng): Question<SpaceP> {
    const n = rng.int(2, 4),
      t = rng.int(1, 6),
      right = 7 * n - t,
      ch = five(rng, right, rng.shuffle([7 * n, 7 * n + t, 7 * (n - 1), right + 1, 21 - t].filter((x) => x !== right)));
    return {
      prompt: `${n === 2 ? 'Two' : n === 3 ? 'Three' : 'Four'} standard dice are stacked in a tower on a table. On a standard die, the dots on opposite faces add up to 7. The top face of the tower shows ${t} ${t === 1 ? 'dot' : 'dots'}. What is the total number of dots on the faces you cannot see from any side: the faces where two dice touch, and the face on the table?`,
      ...ch,
      params: { kind: 'dice', n, t },
      hints: [
        `The hidden faces are the top and bottom of every die except the top of the tower.`,
        `The top die's bottom is opposite its ${t}, so it shows ${7 - t}. ${n === 2 ? 'The bottom die hides' : `Each of the other ${n - 1} dice hides`} a top and a bottom, which add up to 7.`,
        `${7 - t} + ${n - 1} × 7 = <b>${ch.answer}</b>.`,
      ],
    };
  }
  const BASE_NAMES: Record<number, string> = {
    3: 'triangle',
    4: 'square',
    5: 'pentagon',
    6: 'hexagon',
    7: 'heptagon',
    8: 'octagon',
    9: 'nonagon',
    10: 'decagon',
    12: 'dodecagon',
  };
  /** a solid's vertices, edges and faces, counted from its parts */
  function solidCounts(shape: 'prism' | 'pyramid' | 'cut-prism', n: number) {
    if (shape === 'pyramid') return { vertices: n + 1, edges: 2 * n, faces: n + 1 };
    if (shape === 'prism') return { vertices: 2 * n, edges: 3 * n, faces: n + 2 };
    // each corner of the prism cut off: three new corners, three new edges and a new triangle for each old corner
    return { vertices: 3 * 2 * n, edges: 3 * n + 3 * 2 * n, faces: n + 2 + 2 * n };
  }
  function spaceSolid(rng: Rng, hard: boolean): Question<SpaceP> {
    const n = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]),
      shape = hard ? 'cut-prism' : rng.pick(['prism', 'pyramid'] as const),
      ask = rng.pick(['edges', 'vertices', 'faces'] as const),
      c = solidCounts(shape, n),
      right = c[ask],
      other = solidCounts(shape === 'pyramid' ? 'prism' : 'pyramid', n),
      ch = five(
        rng,
        right,
        rng.shuffle(
          [c.edges, c.vertices, c.faces, other[ask], hard ? solidCounts('prism', n)[ask] : right + 2].filter(
            (x) => x !== right,
          ),
        ),
      );
    const what =
      shape === 'pyramid'
        ? `a pyramid whose base is a ${BASE_NAMES[n]}`
        : shape === 'prism'
          ? `a prism whose two bases are ${BASE_NAMES[n]}s`
          : '';
    return {
      prompt:
        shape === 'cut-prism'
          ? `Every corner of a prism whose two bases are ${BASE_NAMES[n]}s is sliced off by a small flat cut, and no two cuts meet. How many ${ask} does the new solid have?`
          : `How many ${ask} does ${what} have?`,
      ...ch,
      params: { kind: 'solid', n, shape, ask },
      hints:
        shape === 'cut-prism'
          ? [
              `The prism has ${2 * n} corners, ${3 * n} edges and ${n + 2} faces, and three edges meet at each corner.`,
              `Each cut replaces a corner with a small triangle: 3 new corners, 3 new edges and 1 new face, and every old face and edge stays.`,
              `${ask === 'vertices' ? `${2 * n} × 3` : ask === 'edges' ? `${3 * n} + ${2 * n} × 3` : `${n + 2} + ${2 * n}`} = <b>${ch.answer}</b>.`,
            ]
          : shape === 'prism'
            ? [
                `Each ${BASE_NAMES[n]} has ${n} corners and ${n} sides, and the sides join matching corners with ${n} more edges.`,
                `So ${2 * n} vertices, ${n} + ${n} + ${n} = ${3 * n} edges, and ${n} rectangles plus 2 bases = ${n + 2} faces.`,
                `It has <b>${ch.answer}</b> ${ask}.`,
              ]
            : [
                `The base has ${n} corners and ${n} sides, and an edge runs from each corner up to the top.`,
                `So ${n} + 1 = ${n + 1} vertices, ${n} + ${n} = ${2 * n} edges, and ${n} triangles plus the base = ${n + 1} faces.`,
                `It has <b>${ch.answer}</b> ${ask}.`,
              ],
    };
  }
  function spaceStrip(rng: Rng): Question<SpaceP> {
    const n = rng.int(2, 5),
      right = 2 ** n + 1,
      ch = five(rng, right, rng.shuffle([2 ** n, 2 * n + 1, 2 * n, 2 ** (n + 1), right + 2]));
    return {
      prompt: `A long strip of paper is folded in half, end to end, ${n === 2 ? 'and then folded in half again' : `${n} times in a row`}. The folded strip is then cut straight across once, at a place that is not a fold. Into how many pieces does the paper fall?`,
      ...ch,
      params: { kind: 'strip', n },
      hints: [
        `After ${n} folds the strip is ${2 ** n} layers thick, so the cut goes through the paper at ${2 ** n} places.`,
        `Cutting a strip at ${V('k')} places makes ${V('k')} + 1 pieces, and the folds keep each layer's ends joined to its neighbors.`,
        `${2 ** n} + 1 = <b>${ch.answer}</b> pieces.`,
      ],
    };
  }
  A.skill<SpaceP>({
    id: 'amc8.spatial',
    title: 'Nets, folding and solids',
    learn:
      p(
        `<b>Picture one move at a time.</b> When a net folds into a cube, squares that touch become faces that share an edge, and two squares in a straight line with one square between them become opposite faces. On a standard die, opposite faces always add up to 7.`,
      ) +
      p(
        `Count a solid's parts by its pieces: a prism with ${V('n')}-sided bases has 2${V('n')} vertices, 3${V('n')} edges and ${V('n')} + 2 faces; a pyramid has ${V('n')} + 1 vertices, 2${V('n')} edges and ${V('n')} + 1 faces. Folding paper in half ${V('k')} times stacks 2<sup>${V('k')}</sup> layers.`,
      ) +
      example(
        'Example',
        `A row of four squares with one square above the second and one below the third folds into a cube. In the row, the first and third squares are opposite, and so are the second and fourth; the squares above and below are <b>opposite</b> each other.`,
      ),
    make(rng) {
      const kind = rng.pick(['net', 'net', 'dice', 'solid', 'strip'] as const);
      return kind === 'net'
        ? spaceNet(rng)
        : kind === 'dice'
          ? spaceDice(rng)
          : kind === 'solid'
            ? spaceSolid(rng, false)
            : spaceStrip(rng);
    },
    challenge(rng) {
      return rng.bool() ? spaceNet(rng) : spaceSolid(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'net') {
        // fold from another square: the opposite face must be the same however the cube starts
        const cells = P.cells!,
          opp = oppositeIn(cells, P.of!, cells.length - 1);
        return isN(q, P.labels![opp]!);
      }
      if (P.kind === 'dice') {
        // the top die hides the face under its top; every other die hides a top and a bottom
        const pairs: Q2[] = [
          [1, 6],
          [2, 5],
          [3, 4],
        ];
        const under = pairs
          .flat()
          .find((f) => pairs.some(([a, b]) => (a === P.t && b === f) || (b === P.t && a === f)))!;
        let hidden = under;
        for (let d = 1; d < P.n!; d++) {
          const sums = new Set(pairs.map(([a, b]) => a + b));
          if (sums.size !== 1) return 'dice faces do not pair up';
          hidden += [...sums][0]!;
        }
        return isN(q, hidden);
      }
      if (P.kind === 'solid') {
        // list the parts: corners of the bases, then count edges and faces, and check V − E + F = 2
        const n = P.n!,
          base = range(0, n - 1);
        let V: number, E: number, F: number;
        if (P.shape === 'pyramid') {
          V = base.length + 1;
          E = base.length + base.length;
          F = 1 + base.length;
        } else {
          const corners = base.flatMap((i) => [`b${i}`, `t${i}`]),
            edges = base.flatMap((i) => [`b${i}-b${(i + 1) % n}`, `t${i}-t${(i + 1) % n}`, `b${i}-t${i}`]);
          V = corners.length;
          E = edges.length;
          F = n + 2;
          if (P.shape === 'cut-prism') {
            const degree = corners.map((c) => edges.filter((e) => e.split('-').includes(c)).length);
            E += degree.reduce((s, d) => s + d, 0);
            V = degree.reduce((s, d) => s + d, 0);
            F += corners.length;
          }
        }
        if (V - E + F !== 2) return "Euler's formula fails";
        return isN(q, P.ask === 'edges' ? E : P.ask === 'vertices' ? V : F);
      }
      // unfold the cut point back through every fold and count where it lands on the open strip
      let points = [1 / 3];
      for (let k = 0; k < P.n!; k++) points = points.flatMap((x) => [x / 2, 1 - x / 2]);
      return isN(q, new Set(points.map((x) => M.round(x, 9))).size + 1);
    },
  });

  /* ---------- Similar triangles and area ratios ---------- */
  type SimP = {
    kind: 'parallel' | 'parallel2' | 'shadow' | 'square' | 'cevian';
    a: number;
    b: number;
    c: number;
    d?: number;
    e?: number;
    ask?: string;
  };
  const seg = ([x1, y1]: Q2, [x2, y2]: Q2) =>
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="1.6"/>`;
  const lerp = ([x1, y1]: Q2, [x2, y2]: Q2, t: number): Q2 => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  /** a corner's letter, set just outside the figure, away from its middle */
  const corner = ([x, y]: Q2, [cx, cy]: Q2, s: string) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    return tx(x + ((x - cx) / d) * 13, y + ((y - cy) / d) * 13 + 4, s);
  };
  const triArea = (a: Q2, b: Q2, c: Q2) => Math.abs(area2([a, b, c])) / 2;
  function simParallel(rng: Rng, two: boolean): Question<SimP> {
    const [pp, qq] = rng.pick(
        two
          ? ([
              [1, 1],
              [1, 2],
              [2, 1],
              [1, 3],
            ] as Q2[])
          : ([
              [1, 1],
              [1, 2],
              [2, 1],
              [2, 3],
              [3, 2],
              [1, 3],
              [3, 1],
            ] as Q2[]),
      ),
      rr = two ? rng.int(1, 3) : 0,
      whole = pp + qq + rr,
      T = whole * whole * rng.int(2, two ? 4 : 10),
      small = (T * pp * pp) / (whole * whole),
      mid = (T * (pp + qq) * (pp + qq)) / (whole * whole),
      ask = two ? 'middle' : rng.pick(['small', 'trapezoid'] as const),
      right = ask === 'small' ? small : ask === 'trapezoid' ? T - small : mid - small,
      linear = (T * pp) / whole,
      ch = five(
        rng,
        right,
        rng.shuffle(
          (two
            ? [(T * qq) / whole, mid, T - mid, (T * qq * qq) / (whole * whole)]
            : [linear, T - linear, ask === 'small' ? T - small : small, (T * pp * pp) / (qq * qq)]
          ).filter(Number.isInteger),
        ),
      );
    // the figure: A at the top, B and C along the bottom, DE (and FG) parallel to BC
    const A: Q2 = [100, 26],
      B: Q2 = [16, 170],
      C: Q2 = [200, 170],
      D = lerp(A, B, pp / whole),
      E = lerp(A, C, pp / whole),
      Fp = lerp(A, B, (pp + qq) / whole),
      G = lerp(A, C, (pp + qq) / whole),
      mid3: Q2 = [105, 120],
      lab = (u: Q2, v: Q2, s: string) => {
        const [x, y] = lerp(u, v, 0.5);
        return tx(x - 8, y + 4, s, 'end');
      };
    const g =
      shape([A, B, C]) +
      seg(D, E) +
      (two ? seg(Fp, G) : '') +
      corner(A, mid3, 'A') +
      corner(B, mid3, 'B') +
      corner(C, mid3, 'C') +
      tx(D[0] - 10, D[1] + 4, 'D', 'end') +
      tx(E[0] + 10, E[1] + 4, 'E', 'start') +
      (two ? tx(Fp[0] - 10, Fp[1] + 4, 'F', 'end') + tx(G[0] + 10, G[1] + 4, 'G', 'start') : '') +
      lab(A, D, String(pp)) +
      lab(D, two ? Fp : B, String(qq)) +
      (two ? lab(Fp, B, String(rr)) : '');
    const label = two
      ? `Triangle ABC with D and F on AB and E and G on AC, DE and FG parallel to BC; AD = ${pp}, DF = ${qq}, FB = ${rr}.`
      : `Triangle ABC with D on AB and E on AC, DE parallel to BC; AD = ${pp}, DB = ${qq}.`;
    return {
      prompt: two
        ? `In triangle ABC, points D and F are on AB, and points E and G are on AC, so that DE and FG are both parallel to BC. AD = ${pp}, DF = ${qq} and FB = ${rr}. The area of triangle ABC is ${T}. What is the area of the region DFGE between the two parallel segments?${svg(220, 190, label, g)}`
        : `In triangle ABC, point D is on AB and point E is on AC so that DE is parallel to BC. AD = ${pp} and DB = ${qq}. The area of triangle ABC is ${T}. What is the area of ${ask === 'small' ? 'triangle ADE' : 'the region DBCE (the part of triangle ABC below DE)'}?${svg(220, 190, label, g)}`,
      ...ch,
      params: { kind: two ? 'parallel2' : 'parallel', a: pp, b: qq, c: T, d: rr, ask },
      hints: two
        ? [
            `Triangles ADE, AFG and ABC are similar, with AD : AF : AB = ${pp} : ${pp + qq} : ${whole}.`,
            `Areas of similar figures go as the square of the ratio, so their areas are ${T} × ${pp * pp}/${whole * whole} = ${small} and ${T} × ${(pp + qq) ** 2}/${whole * whole} = ${mid}.`,
            `The region between them is ${mid} − ${small} = <b>${ch.answer}</b>.`,
          ]
        : [
            `Triangle ADE is similar to triangle ABC, with AD : AB = ${pp} : ${whole}.`,
            `Areas of similar figures go as the square of the ratio: ${T} × (${pp}/${whole})² = ${T} × ${pp * pp}/${whole * whole} = ${small}, not ${T} × ${pp}/${whole}.`,
            ask === 'small'
              ? `Triangle ADE has area <b>${ch.answer}</b>.`
              : `The region below DE is ${T} − ${small} = <b>${ch.answer}</b>.`,
          ],
    };
  }
  function simShadow(rng: Rng): Question<SimP> {
    let h: number, s: number, S: number;
    do {
      h = rng.int(3, 9);
      s = rng.int(2, 12);
      S = rng.int(10, 60);
    } while ((h * S) % s !== 0 || h === s || S <= s);
    const right = (h * S) / s,
      ch = five(
        rng,
        right,
        rng.shuffle([S + h - s, (s * S) / h, (h * s) / S, right + h].filter((x) => x !== right && Number.isInteger(x))),
      );
    return {
      prompt: `At the same moment on a sunny day, a ${h}-foot pole casts a shadow ${s} feet long and a tree casts a shadow ${S} feet long. How many feet tall is the tree?`,
      ...ch,
      params: { kind: 'shadow', a: h, b: s, c: S },
      hints: [
        'The sun’s rays hit both at the same angle, so the pole with its shadow and the tree with its shadow make similar right triangles.',
        `So height ÷ shadow is the same for both: ${h} ÷ ${s} for the pole.`,
        `The tree is ${S} × ${h} ÷ ${s} = <b>${ch.answer}</b> feet tall.`,
      ],
    };
  }
  function simSquare(rng: Rng, hard: boolean): Question<SimP> {
    const m = hard ? rng.pick([3, 4]) : rng.pick([2, 2, 3]),
      sides = range(4, 60).filter((x) => (x * x) % (2 * m * (m + 1)) === 0),
      s = rng.pick(sides),
      ask = hard ? rng.pick(['BMP', 'quad'] as const) : rng.pick(['ABP', 'BMP'] as const),
      sq = s * s,
      abp = sq / (2 * (m + 1)),
      bmp = sq / (2 * m * (m + 1)),
      right = ask === 'ABP' ? abp : ask === 'BMP' ? bmp : sq / 2 - bmp,
      ch = five(
        rng,
        right,
        rng.shuffle(
          [sq / 4, sq / 8, sq / (2 * m), abp, bmp, sq / 2 - abp].filter((x) => x !== right && Number.isInteger(x)),
        ),
      );
    // the figure: A bottom left, B bottom right, C top right, D top left; M on BC, P where AM crosses BD
    const k = 150 / s,
      at = ([x, y]: Q2): Q2 => [26 + x * k, 174 - y * k],
      A: Q2 = [0, 0],
      B: Q2 = [s, 0],
      C: Q2 = [s, s],
      D: Q2 = [0, s],
      Mp: Q2 = [s, s / m],
      P: Q2 = [(m * s) / (m + 1), s / (m + 1)],
      mid: Q2 = at([s / 2, s / 2]);
    const g =
      shape([A, B, C, D].map(at)) +
      seg(at(A), at(Mp)) +
      seg(at(B), at(D)) +
      shape((ask === 'ABP' ? [A, B, P] : ask === 'BMP' ? [B, Mp, P] : [P, Mp, C, D]).map(at), true) +
      corner(at(A), mid, 'A') +
      corner(at(B), mid, 'B') +
      corner(at(C), mid, 'C') +
      corner(at(D), mid, 'D') +
      tx(at(Mp)[0] + 8, at(Mp)[1] + 4, 'M', 'start') +
      tx(at(P)[0], at(P)[1] - 9, 'P');
    const where = m === 2 ? 'M is the midpoint of side BC' : `M is on side BC with BM : MC = 1 : ${m - 1}`,
      region = ask === 'ABP' ? 'triangle ABP' : ask === 'BMP' ? 'triangle BMP' : 'the region PMCD';
    return {
      prompt: `Square ABCD has sides of length ${s}. ${where}, and segment AM crosses the diagonal BD at P. What is the area of ${region}, shaded below?${svg(202, 200, `Square ABCD, A at the bottom left, with M on side BC, segment AM and diagonal BD crossing at P, and ${region} shaded.`, g)}`,
      ...ch,
      params: { kind: 'square', a: s, b: m, c: 0, ask },
      hints: [
        `Triangles PBM and PDA are similar: BM is parallel to AD, and BM = ${s / m} while AD = ${s}, so they are in the ratio 1 : ${m}.`,
        `So BP : PD = MP : PA = 1 : ${m}, which puts P ${s / (m + 1)} above AB and ${s / (m + 1)} in from BC.`,
        ask === 'ABP'
          ? `Triangle ABP has base AB = ${s} and height ${s / (m + 1)}: area ½ × ${s} × ${s / (m + 1)} = <b>${ch.answer}</b>.`
          : ask === 'BMP'
            ? `Triangle BMP has base BM = ${s / m} and height ${s / (m + 1)} (from P across to BC): area ½ × ${s / m} × ${s / (m + 1)} = <b>${ch.answer}</b>.`
            : `Triangle BCD is half the square, ${sq / 2}, and triangle BMP is ½ × ${s / m} × ${s / (m + 1)} = ${bmp}, so the region is ${sq / 2} − ${bmp} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  function simCevian(rng: Rng): Question<SimP> {
    let m: number, n: number, pp: number, qq: number;
    do {
      m = rng.int(1, 4);
      n = rng.int(1, 4);
      pp = rng.int(1, 3);
      qq = rng.int(1, 3);
    } while (gcd(m, n) > 1 || gcd(pp, qq) > 1);
    const T = (m + n) * (pp + qq) * rng.int(2, 6),
      ask = rng.pick(['ABE', 'BDE'] as const),
      abd = (T * m) / (m + n),
      right = ask === 'ABE' ? (abd * pp) / (pp + qq) : (abd * qq) / (pp + qq),
      ch = five(
        rng,
        right,
        rng.shuffle(
          [abd, (T * pp) / (pp + qq), T - abd, (abd * (ask === 'ABE' ? qq : pp)) / (pp + qq), T / 4].filter(
            (x) => x !== right && Number.isInteger(x),
          ),
        ),
      );
    const A: Q2 = [80, 26],
      B: Q2 = [14, 170],
      C: Q2 = [206, 170],
      D = lerp(B, C, m / (m + n)),
      E = lerp(A, D, pp / (pp + qq)),
      mid: Q2 = [100, 120];
    const g =
      shape([A, B, C]) +
      seg(A, D) +
      seg(B, E) +
      shape(ask === 'ABE' ? [A, B, E] : [B, D, E], true) +
      corner(A, mid, 'A') +
      corner(B, mid, 'B') +
      corner(C, mid, 'C') +
      tx(D[0], D[1] + 16, 'D') +
      tx(E[0] - 8, E[1] - 6, 'E', 'end');
    return {
      prompt: `Triangle ABC has area ${T}. Point D is on BC with BD : DC = ${m} : ${n}, and point E is on AD with AE : ED = ${pp} : ${qq}. What is the area of triangle ${ask}, shaded below?${svg(220, 192, `Triangle ABC with D on BC, segment AD, E on AD, segment BE, and triangle ${ask} shaded.`, g)}`,
      ...ch,
      params: { kind: 'cevian', a: m, b: n, c: T, d: pp, e: qq, ask },
      hints: [
        `Triangles ABD and ADC share the height from A, so their areas are in the ratio BD : DC = ${m} : ${n}. Triangle ABD has area ${T} × ${m}/${m + n} = ${abd}.`,
        `Inside triangle ABD, triangles ABE and EBD share the height from B, so they split ${abd} in the ratio AE : ED = ${pp} : ${qq}.`,
        `Triangle ${ask} has area ${abd} × ${ask === 'ABE' ? pp : qq}/${pp + qq} = <b>${ch.answer}</b>.`,
      ],
    };
  }
  A.skill<SimP>({
    id: 'amc8.similar',
    title: 'Similar triangles and area ratios',
    learn:
      p(
        `<b>Similar shapes: lengths scale by ${V('k')}, areas by ${V('k')}<sup>2</sup>.</b> A segment parallel to one side of a triangle cuts off a smaller triangle similar to the whole. If its sides are ${F(2, 5)} as long, its area is ${F(4, 25)} of the whole, not ${F(2, 5)}.`,
      ) +
      p(
        `Triangles with the same height have areas in the ratio of their bases, so a segment from a corner to the opposite side splits a triangle's area in the same ratio as it splits that side. When two segments cross between parallel lines, the triangles they make are similar, which tells you how the crossing point divides each segment.`,
      ) +
      example(
        'Example',
        `In triangle ABC of area 50, DE is parallel to BC with AD = 2 and DB = 3. Triangle ADE is similar with ratio 2 : 5, so its area is 50 × 4/25 = 8, and the part below DE is 50 − 8 = <b>42</b>.`,
      ),
    make(rng) {
      const kind = rng.pick(['parallel', 'shadow', 'square', 'cevian'] as const);
      return kind === 'parallel'
        ? simParallel(rng, false)
        : kind === 'shadow'
          ? simShadow(rng)
          : kind === 'square'
            ? simSquare(rng, false)
            : simCevian(rng);
    },
    challenge(rng) {
      return rng.bool() ? simParallel(rng, true) : simSquare(rng, true);
    },
    verify(q) {
      const P = q.params;
      if (P.kind === 'parallel' || P.kind === 'parallel2') {
        // a triangle of the right area in coordinates, cut by the parallel segments
        const whole = P.a + P.b + (P.d || 0),
          A: Q2 = [3, (2 * P.c) / 10],
          B: Q2 = [0, 0],
          C: Q2 = [10, 0],
          cut = (t: number) => triArea(A, lerp(A, B, t), lerp(A, C, t)),
          small = cut(P.a / whole),
          next = cut((P.a + P.b) / whole);
        const got = P.kind === 'parallel2' ? next - small : P.ask === 'small' ? small : triArea(A, B, C) - small;
        return isN(q, M.round(got, 6));
      }
      if (P.kind === 'shadow') {
        for (let H = 1; H <= 2000; H++) if (H * P.b === P.a * P.c) return isN(q, H);
        return 'no height fits';
      }
      if (P.kind === 'square') {
        // where the lines AM and BD cross, found by solving them, then the shoelace formula
        const s = P.a,
          m = P.b,
          A: Q2 = [0, 0],
          B: Q2 = [s, 0],
          C: Q2 = [s, s],
          D: Q2 = [0, s],
          Mp: Q2 = [s, s / m],
          // A + t(M − A) = B + u(D − B)
          det = (Mp[0] - A[0]) * (B[1] - D[1]) - (Mp[1] - A[1]) * (B[0] - D[0]),
          t = ((B[0] - A[0]) * (B[1] - D[1]) - (B[1] - A[1]) * (B[0] - D[0])) / det,
          Pt = lerp(A, Mp, t);
        const got =
          P.ask === 'ABP'
            ? triArea(A, B, Pt)
            : P.ask === 'BMP'
              ? triArea(B, Mp, Pt)
              : Math.abs(area2([Pt, Mp, C, D])) / 2;
        return isN(q, M.round(got, 6));
      }
      const A: Q2 = [2, 9],
        B: Q2 = [0, 0],
        C: Q2 = [11, 0],
        D = lerp(B, C, P.a / (P.a + P.b)),
        E = lerp(A, D, P.d! / (P.d! + P.e!)),
        scale = P.c / triArea(A, B, C),
        got = (P.ask === 'ABE' ? triArea(A, B, E) : triArea(B, D, E)) * scale;
      return isN(q, M.round(got, 6));
    },
  });
})();
