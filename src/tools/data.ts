/* Data and statistics (#/data, #/data/<link>): type or paste a list of numbers, or two lists to compare,
   and see the centre and the spread worked out (mean, median, mode, range, quartiles, IQR, MAD, and
   outliers by the 1.5 × IQR rule), with the data drawn four ways on one scale: a dot plot, a box plot, a
   histogram and a stem-and-leaf plot (back to back for two sets). Quartiles are the medians of the lower
   and upper halves, leaving out the middle value when the count is odd, as Procademy's lessons and CPM do.
   Two sets are compared the CPM Course 2 way: by their centres, their spreads, and how many MADs apart
   their means are. Pairs (x, y) take the two lists as matching x and y values: a scatter plot, the least squares
   line (src/tools/fit.ts), r and R². The link (#/data/…) carries the lists, so a set can be shared. */
import { untag } from '../core/math.ts';
import { bestFit, type Fit, strength } from './fit.ts';

/** what is entered: one list, two to compare, or pairs (k: 'pairs': a is x, b is y) */
type DataSet = { a: string; an: string; b?: string; bn?: string; k?: 'pairs' };
type Saved = { a?: unknown; an?: unknown; b?: unknown; bn?: unknown; k?: unknown };
type Kind = 'one' | 'two' | 'pairs';
interface Stats {
  s: number[];
  n: number;
  sum: number;
  mean: number;
  median: number;
  q1: number;
  q3: number;
  iqr: number;
  min: number;
  max: number;
  range: number;
  modes: number[];
  top: number;
  mad: number;
  lower: number[];
  upper: number[];
  lo: number;
  hi: number;
  outliers: number[];
  wlo: number;
  whi: number;
}
type Scale = { a: number; b: number; W: number; X: (v: number) => number; ticks: number[]; step: number };
type Bins = { edges: number[]; counts: number[][] };

const V = window.VIEWS,
  H = V._h,
  esc = H.esc;
const MAXN = 1000;
const COL = ['var(--vz1)', 'var(--vz5)'];
const EXAMPLES: [string, DataSet][] = [
  ['Minutes of reading in a day', { a: '20 35 15 40 25 30 45 10 30 60 25 30', an: 'Minutes' }],
  [
    'Two classes’ quiz scores',
    {
      a: '72 85 90 66 88 79 95 81 70 84 77 91 83',
      an: 'Class A',
      b: '65 70 58 74 81 69 77 62 73 68 90 71 66',
      bn: 'Class B',
    },
  ],
  ['Plant heights (cm)', { a: '12.5 14.1 13.2 15.0 11.8 13.7 14.4 12.9 13.3 16.2 13.8 12.4', an: 'Heights' }],
  ['Long jumps, with an outlier', { a: '310 325 298 340 315 330 305 322 318 450', an: 'Jumps (cm)' }],
  [
    'Hours studied and test scores (pairs)',
    {
      a: '1 2 2 3 4 4 5 6 7 8',
      an: 'Hours studied',
      b: '55 62 57 66 70 72 74 81 83 89',
      bn: 'Test score',
      k: 'pairs',
    },
  ],
];

/** what read() found: the numbers; the words that aren't numbers; whether there were more than MAXN; each entry in
    order, a number or null where a word was (so pairs stay matched); and entries like “3,5” read as two numbers */
type Read = { vals: number[]; bad: string[]; cut: boolean; slots: (number | null)[]; split: string[] };
/** numbers from text: spaces, commas, semicolons or new lines between them. In a list with spaces between its
    numbers, a comma between groups of three digits is a thousands separator (1,200 is one number) */
function read(text: unknown): Read {
  const slots: (number | null)[] = [],
    bad: string[] = [],
    split: string[] = [];
  const take = (t: string) => {
    const v = Number(t);
    // a number too long to hold (hundreds of digits) is Infinity: left out like a word
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(t) && Number.isFinite(v)) slots.push(v);
    else {
      slots.push(null);
      bad.push(t);
    }
  };
  const parts = String(text || '')
    .replace(/[−–]/g, '-')
    .split(/[\s;]+/)
    .filter(Boolean);
  parts.forEach((p) => {
    const one = p.replace(/,$/, '');
    if (parts.length > 1 && /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(one)) return take(one.replace(/,/g, ''));
    if (parts.length > 1 && /^-?\d+,\d{1,2}$/.test(one)) split.push(one); // perhaps a decimal written with a comma
    p.split(',').filter(Boolean).forEach(take);
  });
  const vals = slots.filter((v): v is number => v !== null);
  return { vals: vals.slice(0, MAXN), bad, cut: vals.length > MAXN, slots: slots.slice(0, MAXN), split };
}
/** a word as a note quotes it: a long one shortened, so it can't push the page wider than a phone */
const short = (t: string) => (t.length > 24 ? `${t.slice(0, 20)}…` : t);
/** what read() left out or read in two, in words, for the list called name; in pairs a word leaves out its pair */
function readNote(r: Read, name: string, pairs = false) {
  const b = r.bad.length,
    s = r.split.length;
  return (
    (b
      ? `${esc(name)}: “${esc(r.bad.slice(0, 3).map(short).join('”, “'))}” ${b === 1 ? 'isn’t a number' : 'aren’t numbers'}, so ${pairs ? (b === 1 ? 'its pair was' : 'their pairs were') : b === 1 ? 'it was' : 'they were'} left out.`
      : '') +
    (s
      ? `${b ? ' ' : `${esc(name)}: `}“${esc(r.split.slice(0, 3).join('”, “'))}” ${s === 1 ? 'was' : 'were each'} read as two numbers, because commas go between numbers. For a decimal, use a point, as in ${esc(r.split[0]!.replace(',', '.'))}.`
      : '') +
    (r.cut ? ` Only the first ${MAXN} numbers are used.` : '')
  );
}
const median = (a: number[]) => {
  const m = a.length;
  return m % 2 ? a[(m - 1) / 2]! : (a[m / 2 - 1]! + a[m / 2]!) / 2;
};
function stats(xs: number[]): Stats {
  const s = [...xs].sort((a, b) => a - b),
    n = s.length;
  const sum = s.reduce((a, b) => a + b, 0),
    mean = sum / n;
  const half = Math.floor(n / 2),
    lower = s.slice(0, half),
    upper = s.slice(n - half);
  const q1 = n > 1 ? median(lower) : s[0]!,
    q3 = n > 1 ? median(upper) : s[0]!,
    iqr = q3 - q1;
  const counts = new Map<number, number>();
  s.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  const top = Math.max(...counts.values());
  const modes = top > 1 ? [...counts].filter(([, c]) => c === top).map(([v]) => v) : [];
  const mad = s.reduce((a, v) => a + Math.abs(v - mean), 0) / n;
  const lo = q1 - 1.5 * iqr,
    hi = q3 + 1.5 * iqr,
    inside = s.filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9);
  return {
    s,
    n,
    sum,
    mean,
    median: median(s),
    q1,
    q3,
    iqr,
    min: s[0]!,
    max: s[n - 1]!,
    range: s[n - 1]! - s[0]!,
    modes,
    top,
    mad,
    lower,
    upper,
    lo,
    hi,
    outliers: s.filter((v) => !inside.includes(v)),
    wlo: inside[0]!,
    whi: inside[inside.length - 1]!,
  };
}
/** v as text, never in e-notation: at most `most` decimal places, grouped in thousands from `from` (10,000, so a year
    reads 2024), with a real minus sign and never “−0” */
function plain(v: number, most = 10, from = 10000) {
  const t = (Number(v.toPrecision(15)) || 0).toLocaleString('en-US', {
    maximumFractionDigits: Math.min(20, most),
    useGrouping: Math.abs(v) >= from,
  });
  return /[1-9]/.test(t) ? t.replace('-', '−') : t.replace('-', '');
}
/** the number a text from plain(), dec() or fmt() stands for */
const numberIn = (t: string) => Number(t.replace(/^≈ /, '').replace(/,/g, '').replace('−', '-'));
const placesOf = (v: number) => {
  const t = Number(v.toPrecision(15))
    .toLocaleString('en-US', { maximumFractionDigits: 20, useGrouping: false })
    .split('.')[1];
  return t ? t.length : 0;
};
/** a number for display: exact to the data's own decimal places (at least 2), else rounded with ≈ (a small number
    keeps two significant figures rather than becoming 0); grouped in thousands from `from` */
function fmt(x: number, dp?: number, from = 1000) {
  const keep = Math.max(2, dp || 0),
    near = Number(x.toFixed(keep));
  // exact when it has no more places than that but for floating-point dust (0.1 + 0.2 = 0.30000000000000004)
  if (Math.abs(x - near) <= Math.abs(x) * 1e-12) return plain(near, keep, from);
  return '≈ ' + plain(x, near ? keep : 1 - Math.floor(Math.log10(Math.abs(x))), from);
}
/** “= ” and a value from fmt(), or “≈ ” and the value when fmt() rounded it (never “= ≈”); eqb puts the value in bold */
const eq = (t: string) => (t.startsWith('≈ ') ? t : `= ${t}`),
  eqb = (t: string) => (t.startsWith('≈ ') ? `≈ <b>${t.slice(2)}</b>` : `= <b>${t}</b>`);
/** a value from fmt() at the start of a calculation, without its ≈ */
const bare = (t: string) => t.replace(/^≈ /, '');
/** a value from fmt() after an operator: without its ≈, and a negative in parentheses, 3 − (−4) */
const inner = (t: string) => {
  const v = bare(t);
  return v.startsWith('−') ? `(${v})` : v;
};
/** the sign before a calculation: ≈ when any of its values was rounded */
const rel = (...ts: string[]) => (ts.some((t) => t.startsWith('≈ ')) ? '≈' : '=');
function niceStep(span: number, want?: number) {
  const raw = span / (want || 8),
    p = Math.pow(10, Math.floor(Math.log10(raw))),
    m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}
const fix = (v: number) => Math.round(v * 1e9) / 1e9;

// ---- pictures (one shared scale for every set)
function scale(sets: Stats[]): Scale {
  let lo = Math.min(...sets.map((x) => x.min)),
    hi = Math.max(...sets.map((x) => x.max));
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const step = niceStep(hi - lo),
    i0 = Math.floor(lo / step),
    i1 = Math.ceil(hi / step),
    a = i0 * step,
    b = i1 * step;
  const W = 360,
    L = 16,
    R = 16,
    X = (v: number) => L + ((W - L - R) * (v - a)) / (b - a);
  const ticks: number[] = [];
  // each tick a whole number of steps from 0, so tiny steps keep their digits and 0 is exactly 0
  for (let i = i0; i <= i1; i++) ticks.push(Number((i * step).toPrecision(12)));
  return { a, b, W, X, ticks, step };
}
const axis = (sc: Scale, y: number) =>
  `<line x1="${sc.X(sc.a)}" x2="${sc.X(sc.b)}" y1="${y}" y2="${y}" class="dt-axis"/>${sc.ticks.map((t, i) => `<line x1="${sc.X(t)}" x2="${sc.X(t)}" y1="${y}" y2="${y + 4}" class="dt-axis"/>${sc.ticks.length > 9 && i % 2 ? '' : `<text x="${sc.X(t)}" y="${y + 16}" text-anchor="middle" class="ch-tick">${plain(t, 20, 1000)}</text>`}`).join('')}`;
function dotPlot(sets: Stats[], names: string[], sc: Scale) {
  let y = 0,
    body = '';
  sets.forEach((st, k) => {
    const stack = new Map<number, number>();
    st.s.forEach((v) => stack.set(v, (stack.get(v) || 0) + 1));
    const tall = Math.max(...stack.values()),
      r = Math.max(1.6, Math.min(5, 70 / tall / 2.2)),
      band = Math.max(40, tall * r * 2.2 + 22);
    body += `<text x="4" y="${y + 12}" class="dt-name">${esc(names[k])}</text>`;
    stack.forEach((c, v) => {
      for (let i = 0; i < c; i++)
        body += `<circle cx="${sc.X(v).toFixed(1)}" cy="${(y + band - 4 - r - i * r * 2.2).toFixed(1)}" r="${r.toFixed(1)}" style="fill:${COL[k]}"><title>${plain(v, 20, 1000)}</title></circle>`;
    });
    y += band + 4;
  });
  return `<svg class="dt-plot" viewBox="0 0 ${sc.W} ${y + 22}" role="img" aria-label="Dot plot${sets.length > 1 ? 's' : ''}: one dot for each value">${body}${axis(sc, y)}</svg>`;
}
function boxPlot(sets: Stats[], names: string[], sc: Scale) {
  let y = 0,
    body = '';
  sets.forEach((st, k) => {
    const m = y + 34,
      X = (v: number) => sc.X(v).toFixed(1);
    body += `<text x="4" y="${y + 12}" class="dt-name">${esc(names[k])}</text>
        <line x1="${X(st.wlo)}" x2="${X(st.q1)}" y1="${m}" y2="${m}" class="dt-whisk"/><line x1="${X(st.q3)}" x2="${X(st.whi)}" y1="${m}" y2="${m}" class="dt-whisk"/>
        <line x1="${X(st.wlo)}" x2="${X(st.wlo)}" y1="${m - 8}" y2="${m + 8}" class="dt-whisk"/><line x1="${X(st.whi)}" x2="${X(st.whi)}" y1="${m - 8}" y2="${m + 8}" class="dt-whisk"/>
        <rect x="${X(st.q1)}" y="${m - 13}" width="${Math.max(1, sc.X(st.q3) - sc.X(st.q1)).toFixed(1)}" height="26" class="dt-box" style="fill:${COL[k]}"/>
        <line x1="${X(st.median)}" x2="${X(st.median)}" y1="${m - 13}" y2="${m + 13}" class="dt-med"/>
        ${st.outliers.map((v) => `<circle cx="${X(v)}" cy="${m}" r="4" class="dt-outlier"><title>Outlier: ${plain(v, 20, 1000)}</title></circle>`).join('')}`;
    y += 58;
  });
  return `<svg class="dt-plot" viewBox="0 0 ${sc.W} ${y + 22}" role="img" aria-label="Box plot${sets.length > 1 ? 's' : ''}: minimum, Q1, median, Q3 and maximum${sets.some((s) => s.outliers.length) ? ', with outliers as open circles' : ''}">${body}${axis(sc, y)}</svg>`;
}
function bins(sets: Stats[], w: number, start: number): Bins {
  const hi = Math.max(...sets.map((s) => s.max)),
    edges: number[] = [];
  for (let e = start; edges.length < 61 && (edges.length < 2 || edges[edges.length - 1]! <= hi); e = fix(e + w))
    edges.push(e);
  const counts = sets.map((st) =>
    edges
      .slice(0, -1)
      .map(
        (e, i) =>
          st.s.filter(
            (v) => v >= e - 1e-9 && (i === edges.length - 2 ? v <= edges[i + 1]! + 1e-9 : v < edges[i + 1]! - 1e-9),
          ).length,
      ),
  );
  return { edges, counts };
}
function histogram(sets: Stats[], names: string[], hb: Bins) {
  const { edges, counts } = hb,
    W = 360,
    L = 30,
    R = 10,
    n = edges.length - 1;
  const X = (i: number) => L + ((W - L - R) * i) / n;
  return counts
    .map((cs, k) => {
      const top = Math.max(1, ...cs),
        // biome-ignore lint/complexity/useMathMinMax: a step that is not a number falls back to 1
        step = niceStep(top, 4) >= 1 ? niceStep(top, 4) : 1,
        ymax = Math.ceil(top / step) * step,
        Hh = 150,
        Y = (c: number) => 18 + (Hh - 18) * (1 - c / ymax);
      const grid: number[] = [];
      for (let c = 0; c <= ymax; c += step) grid.push(c);
      return `<svg class="dt-plot" viewBox="0 0 ${W} ${Hh + 22}" role="img" aria-label="Histogram of ${esc(names[k])}: ${cs.map((c, i) => `${plain(edges[i]!, 20, 1000)} to ${plain(edges[i + 1]!, 20, 1000)}: ${c}`).join('; ')}">
        ${sets.length > 1 ? `<text x="${L}" y="11" class="dt-name">${esc(names[k])}</text>` : ''}
        ${grid.map((c) => `<line x1="${L}" x2="${W - R}" y1="${Y(c).toFixed(1)}" y2="${Y(c).toFixed(1)}" class="ch-grid"/><text x="${L - 4}" y="${(Y(c) + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${c}</text>`).join('')}
        ${cs.map((c, i) => (c ? `<rect x="${X(i).toFixed(1)}" y="${Y(c).toFixed(1)}" width="${(X(i + 1) - X(i)).toFixed(1)}" height="${(Y(0) - Y(c)).toFixed(1)}" class="dt-bar" style="fill:${COL[k]}"><title>${plain(edges[i]!, 20, 1000)} to ${plain(edges[i + 1]!, 20, 1000)}: ${c}</title></rect>` : '')).join('')}
        ${edges.map((e, i) => (n > 10 && i % 2 ? '' : `<text x="${X(i).toFixed(1)}" y="${Hh + 16}" text-anchor="middle" class="ch-tick">${plain(e, 20, 1000)}</text>`)).join('')}</svg>`;
    })
    .join('');
}
/** stem-and-leaf: whole numbers (stem = tens) or numbers with one decimal place (stem = ones), none negative */
function stemLeaf(sets: Stats[], names: string[]): { why?: string; key?: string; html?: string } {
  const all = sets.flatMap((s) => s.s),
    dp = Math.max(...all.map(placesOf));
  if (dp > 1 || all.some((v) => v < 0))
    return { why: 'A stem-and-leaf plot needs numbers that aren’t negative, with at most one decimal place.' };
  const k = dp ? 10 : 1,
    iv = (v: number) => Math.round(v * k);
  const lo = Math.floor(Math.min(...all.map(iv)) / 10),
    hi = Math.floor(Math.max(...all.map(iv)) / 10);
  if (hi - lo > 40) return { why: 'These numbers are too spread out for a stem-and-leaf plot (more than 40 stems).' };
  const rows: [number, ...number[][]][] = [];
  for (let st = lo; st <= hi; st++)
    rows.push([st, ...sets.map((s) => s.s.filter((v) => Math.floor(iv(v) / 10) === st).map((v) => iv(v) % 10))]);
  const ex = sets[0]!.s[Math.floor(sets[0]!.n / 2)]!,
    exs = Math.floor(iv(ex) / 10),
    exl = iv(ex) % 10;
  const key = `${exs} | ${exl} means ${dp ? `${exs}.${exl}` : exs * 10 + exl}`;
  if (sets.length === 1)
    return {
      key,
      html: `<table class="dt-stem"><thead><tr><th>Stem</th><th>Leaves</th></tr></thead><tbody>${rows.map(([s, a]) => `<tr><td class="dt-st">${s}</td><td>${a!.join(' ')}</td></tr>`).join('')}</tbody></table>`,
    };
  return {
    key,
    html: `<table class="dt-stem two"><thead><tr><th class="r">${esc(names[0])}</th><th>Stem</th><th>${esc(names[1])}</th></tr></thead><tbody>${rows.map(([s, a, b]) => `<tr><td class="r">${[...a!].reverse().join(' ')}</td><td class="dt-st">${s}</td><td>${b!.join(' ')}</td></tr>`).join('')}</tbody></table>`,
  };
}

// ---- words
function shape(st: Stats) {
  if (st.n < 5 || !st.range) return '';
  const d = st.mean - st.median;
  if (Math.abs(d) < 0.08 * st.range) return 'The mean and the median are close: the data are roughly <b>symmetric</b>.';
  return d > 0
    ? 'The mean is above the median: a few high values raise it, so the data are <b>skewed right</b> (a tail to the right).'
    : 'The mean is below the median: a few low values lower it, so the data are <b>skewed left</b> (a tail to the left).';
}
function worked(st: Stats, dp: number, name: string) {
  const f = (x: number) => fmt(x, dp),
    list = (a: number[], cls?: (i: number) => string) =>
      a.map((v, i) => `<span class="nm-chip${cls ? cls(i) : ''}">${plain(v, 20, 1000)}</span>`).join('');
  const n = st.n,
    mid = n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2];
  const sumTxt =
    n <= 12
      ? `${st.s.map((v, i) => (i && v < 0 ? `(${plain(v, 20, 1000)})` : plain(v, 20, 1000))).join(' + ')} ${eq(f(st.sum))}`
      : bare(f(st.sum));
  return `<details class="dt-how"${name ? '' : ' open'}><summary><b>How each one is found${name ? ': ' + esc(name) : ''}</b></summary>
      ${n <= 80 ? `<p class="small" style="margin:8px 0 4px">In order (the middle ${mid.length === 1 ? 'value is' : 'two values are'} highlighted):</p><div class="nm-list">${list(st.s, (i) => (mid.includes(i) ? ' best' : ''))}</div>` : ''}
      <ul class="nm-facts">
        <li><b>Mean</b> = the sum ÷ the number of values: ${sumTxt}, and ${bare(f(st.sum))} ÷ ${n} ${eqb(f(st.mean))}.</li>
        <li><b>Median</b> = the middle value${mid.length === 2 ? `s’ mean: (${bare(f(st.s[mid[0]!]!))} + ${inner(f(st.s[mid[1]!]!))}) ÷ 2 ${eqb(f(st.median))}` : `: value number ${mid[0]! + 1} of ${n} is <b>${f(st.median)}</b>`}.</li>
        <li><b>Mode</b>: ${st.modes.length ? `${st.modes.map(f).join(' and ')} (${st.top} times${st.modes.length > 1 ? ' each' : ''})` : 'none, because no value occurs more than once'}.</li>
        <li><b>Range</b> = largest − smallest = ${bare(f(st.max))} − ${inner(f(st.min))} ${eqb(f(st.range))}.</li>
        ${
          n > 1
            ? `<li><b>Q1</b> = median of the lower half${n % 2 ? ' (the middle value left out)' : ''}${st.lower.length <= 20 ? `: ${st.lower.map(f).join(', ')}` : ''} → <b>${f(st.q1)}</b>. <b>Q3</b> = median of the upper half${st.upper.length <= 20 ? `: ${st.upper.map(f).join(', ')}` : ''} → <b>${f(st.q3)}</b>.</li>
        <li><b>IQR</b> = Q3 − Q1 ${rel(f(st.q3), f(st.q1))} ${bare(f(st.q3))} − ${inner(f(st.q1))} ${eqb(f(st.iqr))}: the middle half of the data spans this much.</li>`
            : ''
        }
        <li><b>MAD</b> (mean absolute deviation) = the mean distance from the mean${n <= 15 ? `: the distances are ${st.s.map((v) => bare(f(Math.abs(v - st.mean)))).join(', ')}, and their mean is <b>${f(st.mad)}</b>` : ` ${eqb(f(st.mad))}`}.</li>
        ${n > 3 ? `<li><b>Outliers</b> are below Q1 − 1.5 × IQR ${eq(f(st.lo))} or above Q3 + 1.5 × IQR ${eq(f(st.hi))}: ${st.outliers.length ? `<b>${st.outliers.map(f).join(', ')}</b>` : 'none'}.</li>` : ''}
      </ul>${shape(st) ? `<p class="small" style="margin:6px 0 0">${shape(st)}</p>` : ''}</details>`;
}
function compare(A: Stats, B: Stats, na: string, nb: string, dp: number) {
  const f = (x: number) => fmt(x, dp),
    big = Math.max(A.mad, B.mad),
    gap = Math.abs(A.mean - B.mean),
    k = big ? gap / big : 0;
  const hiC = A.median === B.median ? null : A.median > B.median ? na : nb;
  const spread =
    Math.abs(A.iqr - B.iqr) < 1e-9
      ? 'Their IQRs are the same.'
      : `${esc(A.iqr > B.iqr ? na : nb)} is more spread out in the middle (IQR ${f(Math.max(A.iqr, B.iqr))} against ${f(Math.min(A.iqr, B.iqr))}).`;
  return `<div class="card"><h2>Comparing the two sets</h2><ul class="nm-facts">
      <li><b>Center:</b> ${hiC ? `${esc(hiC)} has the higher median (${f(Math.max(A.median, B.median))} against ${f(Math.min(A.median, B.median))}).` : `the medians are the same (${f(A.median)}).`}</li>
      <li><b>Spread:</b> ${spread}</li>
      ${big ? `<li><b>How far apart:</b> the means are ${f(gap).replace('≈ ', '')} apart, and the larger MAD is ${f(big).replace('≈ ', '')}, so the means are about <b>${(Math.round(k * 10) / 10).toLocaleString('en-US')} MADs</b> apart. ${k >= 2 ? 'That is a large gap: the two groups are clearly different.' : k >= 1 ? 'The groups overlap considerably, but the difference is probably real.' : 'Less than one MAD: the groups overlap substantially, so the difference may be due to chance.'}</li>` : ''}
    </ul></div>`;
}

// ---- pairs: a scatter plot and the line of best fit
const PTABS = [
  ['scatter', 'Scatter plot'],
  ['resid', 'Residual plot'],
  ['table', 'Table'],
];
/** a number in the line's facts: two decimal places (three figures when it is small), a real minus sign */
function dec(v: number) {
  const a = Math.abs(v);
  return plain(v, a && a < 0.1 ? Math.min(10, 2 - Math.floor(Math.log10(a))) : 2);
}
/** the slope as the line's facts write it: as dec() does, with more decimal places when x goes far from 0, so that
    rounding the slope moves ŷ by at most 0.005 for any x up to `far` (ŷ = 2.09x − 4163.56 at x = 2004 would be off
    by 8.6): ŷ worked out from the equation as written comes out as the page shows it */
function slopeText(m: number, far: number) {
  const a = Math.abs(m),
    small = a && a < 0.1 ? 2 - Math.floor(Math.log10(a)) : 2;
  return plain(m, Math.min(12, Math.max(small, far > 1 ? Math.ceil(Math.log10(far) + 2) : 2)));
}
/** the line's two numbers as the page writes them, for x up to far: the texts, the values they stand for, and the
    intercept with its sign in front (+ 3.5, − 3.5) */
function lineText(f: Fit, far: number) {
  const m = slopeText(f.slope, far),
    b = dec(f.intercept);
  return { m, b, mv: numberIn(m), bv: numberIn(b), plusB: b.startsWith('−') ? `− ${b.slice(1)}` : `+ ${b}` };
}
/** an axis from lo to hi on round numbers */
function span(lo: number, hi: number) {
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const step = niceStep(hi - lo, 6),
    i0 = Math.floor(lo / step),
    i1 = Math.ceil(hi / step),
    ticks: number[] = [];
  // each tick a whole number of steps from 0, so tiny steps keep their digits and 0 is exactly 0
  for (let i = i0; i <= i1; i++) ticks.push(Number((i * step).toPrecision(12)));
  return { a: i0 * step, z: i1 * step, ticks };
}
/** the line's equation, ŷ = mx + b, for x up to far; on a narrow screen it breaks before the + or − */
function equation(f: Fit, far: number) {
  const L = lineText(f, far);
  return `<span style="white-space:nowrap"><i>ŷ</i> = ${L.m}<i>x</i></span> <span style="white-space:nowrap">${L.plusB}</span>`;
}
/** the frame of an x–y plot on round numbers: grid, axes, ticks and the two names; X and Y place a value */
function xyFrame(px: number[], py: number[], xName: string, yName: string) {
  const W = 360,
    Hh = 260,
    L = 44,
    R = 12,
    T = 12,
    B = 40;
  const ax = span(Math.min(...px), Math.max(...px)),
    ay = span(Math.min(...py), Math.max(...py));
  const X = (v: number) => (L + ((W - L - R) * (v - ax.a)) / (ax.z - ax.a)).toFixed(1),
    Y = (v: number) => (T + ((Hh - T - B) * (ay.z - v)) / (ay.z - ay.a)).toFixed(1);
  const tick = (v: number) => plain(v, 20);
  let g = `<clipPath id="dt-fit-clip"><rect x="${L}" y="${T}" width="${W - L - R}" height="${Hh - T - B}"/></clipPath>`;
  ay.ticks.forEach((v, i) => {
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="ch-grid"/>${ay.ticks.length > 9 && i % 2 ? '' : `<text x="${L - 6}" y="${(Number(Y(v)) + 4).toFixed(1)}" text-anchor="end" class="ch-tick">${tick(v)}</text>`}`;
  });
  ax.ticks.forEach((v, i) => {
    g += `<line x1="${X(v)}" x2="${X(v)}" y1="${Hh - B}" y2="${Hh - B + 4}" class="dt-axis"/>${ax.ticks.length > 9 && i % 2 ? '' : `<text x="${X(v)}" y="${Hh - B + 16}" text-anchor="middle" class="ch-tick">${tick(v)}</text>`}`;
  });
  g += `<line x1="${L}" x2="${W - R}" y1="${Hh - B}" y2="${Hh - B}" class="dt-axis"/><line x1="${L}" x2="${L}" y1="${T}" y2="${Hh - B}" class="dt-axis"/>
    <text x="${(L + W - R) / 2}" y="${Hh - 6}" text-anchor="middle" class="dt-name">${esc(xName)}</text><text transform="translate(12 ${(T + Hh - B) / 2}) rotate(-90)" text-anchor="middle" class="dt-name">${esc(yName)}</text>`;
  return { g, X, Y, ax, W, Hh, tick };
}
const dot = (x: string, y: string, title: string) =>
  `<circle cx="${x}" cy="${y}" r="4.5" class="dt-pt" style="fill:${COL[0]};stroke:var(--surface);stroke-width:1.5"><title>${title}</title></circle>`;
function scatter(xs: number[], ys: number[], f: Fit, names: string[]) {
  const px = xs.slice(0, f.n),
    py = ys.slice(0, f.n); // pairs only: a longer list's extra numbers aren't drawn
  const { g: frame, X, Y, ax, W, Hh, tick } = xyFrame(px, py, names[0]!, names[1]!);
  let g = `${frame}<g clip-path="url(#dt-fit-clip)">`;
  // the residuals, dashed, under the line and the points
  px.forEach((x, k) => {
    g += `<line x1="${X(x)}" x2="${X(x)}" y1="${Y(py[k]!)}" y2="${Y(f.predicted[k]!)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:2 2"/>`;
  });
  g += `<line class="dt-fit" x1="${X(ax.a)}" y1="${Y(f.slope * ax.a + f.intercept)}" x2="${X(ax.z)}" y2="${Y(f.slope * ax.z + f.intercept)}" style="stroke:var(--primary);stroke-width:2.5"/></g>`;
  px.forEach((x, k) => {
    g += dot(X(x), Y(py[k]!), `(${tick(x)}, ${tick(py[k]!)})`);
  });
  const far = Math.max(...px.map(Math.abs));
  return `<svg class="dt-plot" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Scatter plot of ${esc(names[1])} against ${esc(names[0])}: ${H.plural(f.n, 'point')}, with the line of best fit ${esc(untag(equation(f, far), /<[^>]+>/g))}">${g}</svg>`;
}
/** each point's residual above its x-value, around the line at 0 that stands for the model */
function residualPlot(xs: number[], f: Fit, names: string[]) {
  const px = xs.slice(0, f.n),
    res = f.residuals;
  const { g: frame, X, Y, ax, W, Hh, tick } = xyFrame(px, [...res, 0], names[0]!, 'Residual');
  let g = `${frame}<line class="dt-zero" x1="${X(ax.a)}" x2="${X(ax.z)}" y1="${Y(0)}" y2="${Y(0)}" style="stroke:var(--primary);stroke-width:2"/>`;
  px.forEach((x, k) => {
    g += dot(X(x), Y(res[k]!), `${tick(x)}: residual ${dec(res[k]!)}`);
  });
  return `<svg class="dt-plot" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Residual plot: the residual of each of ${H.plural(f.n, 'point')} against ${esc(names[0])}, around 0">${g}</svg>`;
}
/** each pair with its predicted value and residual; the two worked columns to one number of decimal places each */
function residualTable(xs: number[], ys: number[], f: Fit, names: string[]) {
  const MAXROWS = 200,
    num = (v: number) => plain(v);
  /** decimal places for a column: 2, or more when every value is small (at most 10) */
  const places = (col: number[]) => {
    const big = Math.max(...col.map(Math.abs));
    return big >= 0.1 || !big ? 2 : Math.min(10, 2 - Math.floor(Math.log10(big)));
  };
  const pp = places(f.predicted),
    rp = places(f.residuals),
    fixed = (v: number, d: number) => {
      const t = v.toLocaleString('en-US', {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
        useGrouping: Math.abs(v) >= 10000,
      });
      return /[1-9]/.test(t) ? t.replace('-', '−') : t.replace('-', '');
    };
  const rows = Array.from(
    { length: Math.min(f.n, MAXROWS) },
    (_, k) =>
      `<tr><td>${num(xs[k]!)}</td><td>${num(ys[k]!)}</td><td>${fixed(f.predicted[k]!, pp)}</td><td>${fixed(f.residuals[k]!, rp)}</td></tr>`,
  ).join('');
  // the letters keep their case in the headings (they are drawn in capitals)
  const v = (l: string) => `<i style="text-transform:none">${l}</i>`;
  return `<div class="table-wrap"><table class="ch-table dt-res"><thead><tr><th>${esc(names[0])} (${v('x')})</th><th>${esc(names[1])} (${v('y')})</th><th>Predicted (${v('ŷ')})</th><th>Residual (${v('y')} − ${v('ŷ')})</th></tr></thead><tbody>${rows}</tbody></table></div>${f.n > MAXROWS ? `<p class="tiny muted" style="margin:4px 0 0">And ${H.plural(f.n - MAXROWS, 'more pair')}.</p>` : ''}`;
}
/** ŷ for one x, worked out in the line's own numbers as written (so the sum comes out as shown), x as typed; a note
    when x is outside the data */
function predictText(f: Fit, x: number, lo: number, hi: number) {
  const L = lineText(f, Math.max(Math.abs(lo), Math.abs(hi), Math.abs(x)));
  const outside =
    x < lo || x > hi
      ? ` <span class="muted">${plain(x)} is outside the data (from ${plain(lo)} to ${plain(hi)}), so this prediction may not hold.</span>`
      : '';
  return `<i>ŷ</i> = ${L.m}(${plain(x)}) ${L.plusB} ≈ <b>${dec(L.mv * x + L.bv)}</b>.${outside}`;
}
/** how the line, r and R² are worked out, from the sums */
function lineHow(f: Fit, dp: number, far: number) {
  const F = (v: number) => fmt(v, dp, 10000),
    n = f.n,
    L = lineText(f, far);
  const sxx = f.sx ** 2 * (n - 1),
    syy = f.sy ** 2 * (n - 1),
    sxy = f.slope * sxx;
  // the slope, intercept, r and R² as the line's facts write them: = when that is exact, ≈ when rounded
  const is = (t: string, v: number) => `${numberIn(t) === Number(v.toPrecision(12)) ? '=' : '≈'} <b>${t}</b>`,
    my = F(f.meanY),
    mx = F(f.meanX),
    [fxy, fxx, fyy] = [F(sxy), F(sxx), F(syy)];
  return `<details class="dt-how"><summary><b>How the line is found</b></summary><ul class="nm-facts">
      <li><b>The means</b>: x̄ = ${F(f.meanX * n)} ÷ ${n} ${eqb(mx)} and ȳ = ${F(f.meanY * n)} ÷ ${n} ${eqb(my)}. The line always goes through the point (x̄, ȳ).</li>
      <li><b>The slope</b> m = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)² ${rel(fxy, fxx)} ${bare(fxy)} ÷ ${inner(fxx)} ${is(L.m, f.slope)}.</li>
      <li><b>The y-intercept</b> b = ȳ − m·x̄ ${rel(my, mx)} ${bare(my)} − ${inner(L.m)} × ${inner(mx)} ${is(L.b, f.intercept)}.</li>
      ${f.r === null ? '' : `<li><b>The correlation</b> r = Σ(x − x̄)(y − ȳ) ÷ √(Σ(x − x̄)² × Σ(y − ȳ)²) ${rel(fxy, fxx, fyy)} ${bare(fxy)} ÷ √(${inner(fxx)} × ${inner(fyy)}) ${is(corrText(f.r), f.r)}, and <b>R²</b> = r² ${is(corrText(f.r2!), f.r2!)}.</li>`}
      <li><b>The residuals</b> are actual − predicted, y − ŷ. Their squares add up to <b>${F(f.ssr)}</b>, and no other line has a smaller sum: that is what makes it the least squares line.</li>
      ${f.r === null ? '' : `<li>Statistics writes the same line as ŷ = a + bx, with the slope b = r · s<sub>y</sub> ÷ s<sub>x</sub> ${numberIn(corrText(f.r)) === Number(f.r.toPrecision(12)) ? rel(F(f.sy), F(f.sx)) : '≈'} ${corrText(f.r)} × ${bare(F(f.sy))} ÷ ${bare(F(f.sx))}, about ${L.m} again (s: the standard deviations, dividing by n − 1).</li>`}
    </ul></details>`;
}
/** r or R²: as dec() writes it, with up to four decimal places rather than rounding a value short of ±1 up to it, so
    only a perfect fit shows 1 */
function corrText(v: number) {
  if (Math.abs(v) > 1 - 1e-12) return v < 0 ? '−1' : '1';
  for (let d = 2; d <= 4; d++)
    if (Math.round(Math.abs(v) * 10 ** d) < 10 ** d) return Math.abs(v) < 0.1 ? dec(v) : plain(v, d);
  return plain(Math.trunc(v * 1e4) / 1e4, 4); // 0.99996 shows as 0.9999
}
/** what the line says, in words: its equation (for x up to far), the slope, r and R² */
function lineFacts(f: Fit, names: string[], far: number) {
  const [nx, ny] = names.map((x) => `<b>${esc(x)}</b>`) as [string, string];
  const m = lineText(f, far).m;
  const slope =
    Math.abs(f.slope) < 1e-12
      ? `the predicted ${ny} stays the same whatever ${nx} is.`
      : `each increase of 1 in ${nx} ${f.slope > 0 ? 'raises' : 'lowers'} the predicted ${ny} by about ${m.replace('−', '')}.`;
  let corr: string;
  if (f.r === null)
    corr = `<li>Every ${ny} value is the same, so the line is flat and there is no correlation to work out.</li>`;
  else {
    const s = strength(f.r),
      dir = f.r > 0 ? 'positive' : 'negative',
      way = f.r > 0 ? 'rise' : 'fall';
    const how =
      s === 'strong'
        ? `a strong ${dir} association: the points ${way} from left to right and lie close to the line.`
        : s === 'moderate'
          ? `a moderate ${dir} association: the points ${way} from left to right, spread around the line.`
          : s === 'weak'
            ? `a weak ${dir} association: the points only loosely ${way} from left to right.`
            : 'no straight-line pattern: the points don’t follow a line.';
    const pct = Math.round(f.r2! * 100),
      share =
        pct === 100 && f.r2! < 1 - 1e-12 ? 'more than 99%' : pct === 0 && f.r2! > 0 ? 'less than 1%' : `about ${pct}%`;
    corr = `<li><b>r = ${corrText(f.r)}</b>: ${how}</li><li><b>R² = ${corrText(f.r2!)}</b>: the line accounts for ${share} of the variation in ${ny}.</li>`;
  }
  return `<ul class="nm-facts">
      <li><b>The least squares line</b>: <b class="dt-eq" style="font-size:1.15rem;display:inline-block;max-width:100%">${equation(f, far)}</b></li>
      <li><b>Slope ${m}</b>: ${slope}</li>
      ${corr}
    </ul><p class="tiny muted" style="margin:6px 0 0">A strong association doesn’t mean one causes the other: something else may drive both.</p>`;
}

// ---- the page
/** columns of numbers pasted from a spreadsheet (tabs, or commas between the cells): [{ name, text }] for each column
    that is mostly numbers, with a header row as its name; null when it is just a list. Paired (x and y): a row
    without a number in both columns is left out whole, so the rows stay matched, and left says how many were */
function columns(text: unknown, paired = false): { name: string; text: string; left?: number }[] | null {
  const rows = String(text || '')
    .split(/\r?\n/)
    .map((r) => r.replace(/\s+$/, ''))
    .filter((r) => r.trim());
  if (rows.length < 2) return null;
  const tabbed = rows.some((r) => /\t/.test(r));
  if (!tabbed && !rows.every((r) => /,/.test(r))) return null;
  const cells = rows.map((r) => (tabbed ? r.split('\t') : r.split(',')).map((c) => c.trim()));
  const num = (c: string) => /^[-−]?\$?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?%?$/.test(c) && /\d/.test(c);
  const width = Math.max(...cells.map((r) => r.length));
  if (width < 2) return null;
  const head = cells[0]!.some((c) => c && !num(c)) && cells.slice(1).some((r) => r.some(num)) ? cells.shift() : null;
  const picked: number[] = [];
  for (let k = 0; k < width && picked.length < 2; k++) {
    const col = cells.map((r) => r[k] || '').filter(Boolean);
    if (col.length && col.filter(num).length >= col.length * 0.8) picked.push(k);
  }
  if (!picked.length) return null;
  const kept = paired && picked.length === 2 ? cells.filter((r) => picked.every((k) => num(r[k] || ''))) : cells,
    left = cells.length - kept.length;
  return picked.map((k) => ({
    name: head && head[k] ? head[k]!.slice(0, 30) : '',
    text: kept
      .map((r) => r[k] || '')
      .filter(num)
      .map((c) => c.replace(/[$,%]/g, '').replace('−', '-'))
      .join(' '),
    ...(left ? { left } : {}),
  }));
}
/** histogram bar widths to choose from: 1, 2, 5, 10, 20… from about 30 bars down to 2 */
function widths(span: number): number[] {
  const out: number[] = [],
    lo = Math.max(span / 30, 1e-6);
  if (!Number.isFinite(span)) return out; // numbers too far apart to subtract: no widths to choose (the loop never ends)
  for (let p = Math.floor(Math.log10(lo)) - 1; out.length < 40; p++)
    for (const m of [1, 2, 5]) {
      const w = fix(m * Math.pow(10, p));
      if (w >= lo && span / w >= 1.5) out.push(w);
      else if (span / w < 1.5) return out;
    }
  return out;
}
function page(root: HTMLElement, code: string | null) {
  const mem = (V.tools && V.tools.pref ? V.tools.pref('data') : {}) as Saved;
  let init: DataSet =
    typeof mem.a === 'string' && mem.a.trim()
      ? {
          a: mem.a.slice(0, 8000),
          an: String(mem.an || 'Set A').slice(0, 30),
          b: typeof mem.b === 'string' ? mem.b.slice(0, 8000) : undefined,
          bn: String(mem.bn || 'Set B').slice(0, 30),
          k: mem.k === 'pairs' ? 'pairs' : undefined,
        }
      : { a: EXAMPLES[0]![1].a, an: EXAMPLES[0]![1].an };
  if (code && window.DRAW) {
    try {
      const o = JSON.parse(DRAW.decode(code) || 'null') as Saved | null;
      if (o && typeof o.a === 'string')
        init = {
          a: o.a.slice(0, 8000),
          an: String(o.an || 'Set A').slice(0, 30),
          b: typeof o.b === 'string' ? o.b.slice(0, 8000) : undefined,
          bn: String(o.bn || 'Set B').slice(0, 30),
          k: o.k === 'pairs' ? 'pairs' : undefined,
        };
    } catch {
      /* a broken link: start with the example */
    }
  }
  let binW: number | null = null,
    binStart: number | null = null,
    tab = 'dot',
    ptab = 'scatter',
    /** the line on screen, for Predict; and the x asked for last (kept as the lists change) */
    pairs: { f: Fit; names: string[]; lo: number; hi: number } | null = null,
    pairs0: number | null = null,
    kind: Kind = init.k === 'pairs' && init.b !== undefined ? 'pairs' : init.b !== undefined ? 'two' : 'one';
  root.innerHTML = `<div class="dt-page">
      <div class="card">
        <h1>Data and statistics</h1>
        <p class="muted small" style="margin:4px 0 12px">Enter or paste numbers, separated by spaces or commas, to see the mean, median, mode and spread, and four kinds of plots. Columns copied from a spreadsheet work too. Pairs of numbers get a scatter plot and a line of best fit.</p>
        ${V.tools && V.tools.how ? V.tools.how('data') : ''}
        <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><span class="small muted" id="dt-kind-l">Data</span>${H.choice(
          {
            id: 'dt-kind',
            labelledBy: 'dt-kind-l',
            opts: [
              ['one', 'One set'],
              ['two', 'Two sets'],
              ['pairs', 'Pairs (x, y)'],
            ],
            cur: kind,
          },
        )}</div>
        <div class="dt-sets">
          <div class="dt-set"><input class="dt-name-in" id="dt-an" maxlength="30" value="${esc(init.an || 'Set A')}"><textarea id="dt-a" rows="3" spellcheck="false">${esc(init.a)}</textarea></div>
          <div class="dt-set" id="dt-bbox"${kind === 'one' ? ' hidden' : ''}><input class="dt-name-in" id="dt-bn" maxlength="30" value="${esc(init.bn || 'Set B')}"><textarea id="dt-b" rows="3" spellcheck="false">${esc(init.b || '')}</textarea></div>
        </div>
        <div class="btn-row" style="margin-top:10px">
          <label class="small">Example <select id="dt-ex"><option value="">Choose…</option>${EXAMPLES.map(([t], i) => `<option value="${i}">${esc(t)}</option>`).join('')}</select></label></div>
      </div>
      <div id="dt-out" class="dt-out"></div>
    </div>`;
  const wrap = root.querySelector<HTMLElement>('.dt-page')!,
    out = root.querySelector<HTMLElement>('#dt-out')!;
  const q = (s: string) => root.querySelector<HTMLInputElement>(s)!;

  /** the choice of one set, two or pairs: the second box, and what each box is called */
  function showKind() {
    const pairs = kind === 'pairs',
      an = q('#dt-an'),
      bn = q('#dt-bn');
    q('#dt-bbox').hidden = kind === 'one';
    wrap
      .querySelectorAll('#dt-kind [role="radio"]')
      .forEach((b) => b.setAttribute('aria-checked', String((b as HTMLElement).dataset.v === kind)));
    an.setAttribute('aria-label', pairs ? 'Name of x' : 'Name of the first set');
    bn.setAttribute('aria-label', pairs ? 'Name of y' : 'Name of the second set');
    q('#dt-a').setAttribute('aria-label', pairs ? 'The x values' : 'The first set of numbers');
    q('#dt-b').setAttribute('aria-label', pairs ? 'The y values' : 'The second set of numbers');
    // names still as they started follow the choice: Set A and Set B, or x and y
    if (an.value === (pairs ? 'Set A' : 'x')) an.value = pairs ? 'x' : 'Set A';
    if (bn.value === (pairs ? 'Set B' : 'y')) bn.value = pairs ? 'y' : 'Set B';
  }
  /** pairs: the scatter plot, the least squares line and what it says */
  function drawPairs() {
    const names = [q('#dt-an').value.trim() || 'x', q('#dt-bn').value.trim() || 'y'];
    const rx = read(q('#dt-a').value),
      ry = read(q('#dt-b').value);
    // matched entry by entry: a word in either list leaves out its pair, rather than moving every later number along
    const both = rx.slots.slice(0, ry.slots.length).flatMap((v, k) => {
      const w = ry.slots[k]!;
      return v !== null && w !== null ? [[v, w] as const] : [];
    });
    const xs = both.map(([v]) => v),
      ys = both.map(([, w]) => w);
    const problems = [rx, ry].map((r, k) => readNote(r, names[k]!, true)).filter(Boolean);
    const nx = rx.slots.length,
      ny = ry.slots.length;
    if (rx.vals.length && ry.vals.length && nx !== ny) {
      const [long, more] = nx > ny ? [names[0]!, nx - ny] : [names[1]!, ny - nx];
      problems.push(
        `${esc(names[0])} has ${H.plural(nx, 'number')} and ${esc(names[1])} has ${ny}. They are paired in order, so the last ${more === 1 ? 'number' : `${more} numbers`} of ${esc(long)} ${more === 1 ? 'is' : 'are'} left out.`,
      );
    }
    const f = bestFit(xs, ys);
    pairs = null;
    (root as HTMLElement & { __data?: unknown }).__data = {
      sets: [],
      fit: f && { n: f.n, slope: f.slope, intercept: f.intercept, r: f.r, r2: f.r2 },
    };
    const said = problems.length ? `<p class="cx-err"${f ? ' style="margin:0"' : ''}>${problems.join(' ')}</p>` : '';
    if (!f) {
      const n = Math.min(xs.length, ys.length);
      out.innerHTML = `<div class="card"><p class="muted" style="margin:0">${n < 2 ? 'Enter at least two pairs: the x values in the first box and the matching y values in the second, in the same order.' : 'Every x value is the same, so no line can go through the points (it would go straight up and down). Use at least two different x values.'}</p>${said}</div>`;
      return;
    }
    const paired = xs.slice(0, f.n),
      lo = Math.min(...paired),
      hi = Math.max(...paired),
      dp = Math.max(...paired.concat(ys.slice(0, f.n)).map(placesOf));
    // the x to predict for: the one asked last, else a round number near the middle of the data (and inside it)
    const st = hi - lo >= 2 ? 1 : niceStep(hi - lo, 10),
      px = pairs0 !== null ? pairs0 : Math.min(hi, Math.max(lo, fix(Math.round(f.meanX / st) * st))),
      far = Math.max(Math.abs(lo), Math.abs(hi));
    pairs = { f, names, lo, hi };
    out.innerHTML = `${said ? `<div class="card">${said}</div>` : ''}
        <div class="card"><h2>Line of best fit</h2>${lineFacts(f, names, far)}
          <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><label class="small" for="dt-px"><b>Predict</b> ${esc(names[1])} for ${esc(names[0])} =</label><input id="dt-px" type="number" step="any" value="${px}" style="width:6em"><span class="small" id="dt-py" aria-live="polite">${predictText(f, px, lo, hi)}</span></div></div>
        <div class="card"><div class="dt-tabs" role="tablist">${PTABS.map(([k, l]) => `<button type="button" role="tab" class="chip-btn${ptab === k ? ' on' : ''}" aria-selected="${ptab === k}" data-ptab="${k}">${l}</button>`).join('')}</div>
          <div class="dt-pane"${ptab === 'scatter' ? '' : ' hidden'} data-ppane="scatter">${scatter(xs, ys, f, names)}<p class="tiny muted" style="margin:4px 0 0">Each dot is one pair. The dashed lines are the residuals: actual − predicted.</p></div>
          <div class="dt-pane"${ptab === 'resid' ? '' : ' hidden'} data-ppane="resid">${residualPlot(xs, f, names)}<p class="tiny muted" style="margin:4px 0 0">Each dot is a point’s residual above its x-value. Above 0, the line predicted too low; below 0, too high. When a line fits well, the residuals scatter above and below 0 with no pattern.</p></div>
          <div class="dt-pane"${ptab === 'table' ? '' : ' hidden'} data-ppane="table">${residualTable(xs, ys, f, names)}</div>
        </div>
        <div class="card">${lineHow(f, dp, far)}</div>`;
    if (f.n >= 10 && window.BADGES) BADGES.flag('data');
    H.tutorCtx({
      notes: `The student is on the data and statistics tool with ${f.n} pairs of ${names[0]} (x) and ${names[1]} (y). The least squares line is ŷ = ${lineText(f, far).m}x ${lineText(f, far).plusB}${f.r === null ? '' : `, r = ${corrText(f.r)}, R² = ${corrText(f.r2!)}`}.`,
    });
  }
  function draw() {
    if (kind === 'pairs') return drawPairs();
    const useB = !q('#dt-bbox').hidden;
    const names = [q('#dt-an').value.trim() || 'Set A', q('#dt-bn').value.trim() || 'Set B'];
    const raw = [read(q('#dt-a').value), useB ? read(q('#dt-b').value) : null].filter(Boolean) as ReturnType<
      typeof read
    >[];
    const problems = raw.map((r, k) => readNote(r, names[k]!)).filter(Boolean);
    const live = raw.map((r, k) => ({ r, k })).filter((x) => x.r.vals.length);
    (root as HTMLElement & { __data?: unknown }).__data = { sets: [] };
    if (!live.length) {
      out.innerHTML = `<div class="card"><p class="muted" style="margin:0">Enter some numbers above, such as your test scores, to begin.</p>${problems.length ? `<p class="cx-err">${problems.join(' ')}</p>` : ''}</div>`;
      return;
    }
    const sets = live.map((x) => stats(x.r.vals)),
      nm = live.map((x) => names[x.k]!);
    const dp = Math.max(...sets.flatMap((s) => s.s.map(placesOf)));
    const sc = scale(sets);
    const span = Math.max(...sets.map((s) => s.max)) - Math.min(...sets.map((s) => s.min));
    const asked = binW! > 0 ? binW! : niceStep(span || 1, 6),
      lo = Math.min(...sets.map((s) => s.min)),
      hi = Math.max(...sets.map((s) => s.max));
    let w = asked;
    const from = () => (binStart !== null && binStart <= lo ? binStart : fix(Math.floor(lo / w) * w));
    let start = from();
    // bins() draws at most 60 bars: bars so narrow that they would need more leave the largest values off the chart,
    // so they are widened to about 50
    if ((hi - start) / w >= 59) {
      w = niceStep(hi - start, 50);
      start = from();
    }
    const hb = bins(sets, w, start),
      sl = stemLeaf(sets, nm);
    const ws = widths(span || 1).reverse(),
      wi = Math.max(0, ws.findIndex((x) => x <= w + 1e-12) < 0 ? ws.length - 1 : ws.findIndex((x) => x <= w + 1e-12)); // wide to narrow: the slider adds bars
    const rowsT: [string, (s: Stats) => string][] = [
      ['Count', (s) => s.n.toLocaleString('en-US')],
      ['Mean', (s) => fmt(s.mean, dp)],
      ['Median', (s) => fmt(s.median, dp)],
      ['Mode', (s) => (s.modes.length ? s.modes.map((v) => fmt(v, dp)).join(', ') : 'none')],
      ['Range', (s) => fmt(s.range, dp)],
      ['Minimum', (s) => fmt(s.min, dp)],
      ['Q1', (s) => fmt(s.q1, dp)],
      ['Q3', (s) => fmt(s.q3, dp)],
      ['Maximum', (s) => fmt(s.max, dp)],
      ['IQR', (s) => fmt(s.iqr, dp)],
      ['MAD', (s) => fmt(s.mad, dp)],
      ['Outliers', (s) => (s.outliers.length ? s.outliers.map((v) => fmt(v, dp)).join(', ') : 'none')],
    ];
    const TABS = [
      ['dot', 'Dot plot'],
      ['box', 'Box plot'],
      ['hist', 'Histogram'],
      ['stem', 'Stem-and-leaf'],
    ];
    out.innerHTML = `${problems.length ? `<div class="card"><p class="cx-err" style="margin:0">${problems.join(' ')}</p></div>` : ''}
        <div class="card"><h2>Summary</h2><div class="table-wrap"><table class="ch-table dt-sum"><thead><tr><th></th>${nm.map((t, k) => `<th><span class="ch-swatch" style="background:${COL[k]}" aria-hidden="true"></span> ${esc(t)}</th>`).join('')}</tr></thead>
          <tbody>${rowsT.map(([l, g]) => `<tr><td>${l}</td>${sets.map((s) => `<td>${g(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
        <div class="card"><div class="dt-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" class="chip-btn${tab === k ? ' on' : ''}" aria-selected="${tab === k}" data-tab="${k}">${l}</button>`).join('')}</div>
          <div class="dt-pane"${tab === 'dot' ? '' : ' hidden'} data-pane="dot">${dotPlot(sets, nm, sc)}<p class="tiny muted" style="margin:4px 0 0">Each dot is one value. Stacks show values that occur more than once.</p></div>
          <div class="dt-pane"${tab === 'box' ? '' : ' hidden'} data-pane="box">${boxPlot(sets, nm, sc)}<p class="tiny muted" style="margin:4px 0 0">The box runs from Q1 to Q3 with a line at the median; the whiskers reach the smallest and largest values that aren’t outliers. Each part holds about a quarter of the data.</p></div>
          <div class="dt-pane"${tab === 'hist' ? '' : ' hidden'} data-pane="hist"><div class="dt-binrow">${ws.length > 1 ? `<label class="small dt-wslide">Bars <input id="dt-wr" type="range" min="0" max="${ws.length - 1}" step="1" value="${wi}" aria-valuetext="${hb.counts[0]!.length} bars, each ${fix(w)} wide"><span class="tiny muted">${hb.counts[0]!.length} bar${hb.counts[0]!.length === 1 ? '' : 's'}</span></label>` : ''}<label class="small">Bar width <input id="dt-w" type="number" min="0" step="any" value="${fix(w)}"></label><label class="small">Start at <input id="dt-s" type="number" step="any" value="${fix(start)}"></label></div>${histogram(sets, nm, hb)}<p class="tiny muted" style="margin:4px 0 0">Each bar counts the values from its left edge up to, but not including, its right edge.${w === asked ? '' : ` Bars ${fix(asked)} wide would be too many to draw, so each bar is ${fix(w)} wide.`}</p></div>
          <div class="dt-pane"${tab === 'stem' ? '' : ' hidden'} data-pane="stem">${sl.html ? `<div class="table-wrap">${sl.html}</div><p class="tiny muted" style="margin:6px 0 0">Key: ${sl.key}.${sets.length > 1 ? ' The first set’s leaves read leftwards from the stem.' : ''}</p>` : `<p class="muted small" style="margin:0">${sl.why}</p>`}</div>
        </div>
        ${sets.length === 2 ? compare(sets[0]!, sets[1]!, nm[0]!, nm[1]!, dp) : ''}
        <div class="card">${sets.map((s, k) => worked(s, dp, sets.length > 1 ? nm[k]! : '')).join('')}</div>`;
    (root as HTMLElement & { __data?: unknown }).__data = {
      sets: sets.map((s, k) => ({
        name: nm[k],
        n: s.n,
        mean: s.mean,
        median: s.median,
        modes: s.modes,
        q1: s.q1,
        q3: s.q3,
        iqr: s.iqr,
        mad: s.mad,
        range: s.range,
        outliers: s.outliers,
      })),
      bins: hb.counts[0]!.length,
      binWidth: w,
      stem: !!sl.html,
    };
    if (sets.some((s) => s.n >= 10) && window.BADGES) BADGES.flag('data');
    H.tutorCtx({
      notes: `The student is on the data and statistics tool. ${sets.map((s, k) => `${nm[k]}: ${s.n} values, mean ${fmt(s.mean, dp)}, median ${fmt(s.median, dp)}, Q1 ${fmt(s.q1, dp)}, Q3 ${fmt(s.q3, dp)}, IQR ${fmt(s.iqr, dp)}, MAD ${fmt(s.mad, dp)}`).join('; ')}.`,
    });
  }
  function link() {
    const o: DataSet = { a: q('#dt-a').value, an: q('#dt-an').value };
    if (kind !== 'one') {
      o.b = q('#dt-b').value;
      o.bn = q('#dt-bn').value;
    }
    if (kind === 'pairs') o.k = 'pairs';
    if (V.tools && V.tools.pref)
      V.tools.pref('data', {
        a: o.a.slice(0, 8000),
        an: o.an,
        b: o.b === undefined ? null : o.b.slice(0, 8000),
        bn: o.bn || null,
        k: o.k || null,
      });
    if (!window.DRAW) return;
    try {
      history.replaceState(null, '', '#/data/' + DRAW.encode(JSON.stringify(o)));
    } catch {
      /* a very long list: keep the old link */
    }
  }
  let t: ReturnType<typeof setTimeout> | null = null;
  wrap.addEventListener('input', (ev) => {
    if (
      (ev.target as HTMLElement).id === 'dt-w' ||
      (ev.target as HTMLElement).id === 'dt-s' ||
      (ev.target as HTMLElement).id === 'dt-wr' ||
      (ev.target as HTMLElement).id === 'dt-px'
    )
      return;
    clearTimeout(t as ReturnType<typeof setTimeout>);
    t = setTimeout(() => {
      // the learner may have left (or the page been drawn again) since the last key: then there is nothing to update
      if (!wrap.isConnected) return;
      draw();
      link();
    }, 200);
  });
  // Predict: ŷ for the x typed, without drawing the rest again (the box keeps its place and focus)
  wrap.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.id !== 'dt-px' || !pairs) return;
    const v = el.value.trim() === '' ? Number.NaN : Number(el.value);
    pairs0 = Number.isFinite(v) ? v : null;
    const box = root.querySelector('#dt-py');
    if (box)
      box.innerHTML = Number.isFinite(v)
        ? predictText(pairs.f, v, pairs.lo, pairs.hi)
        : `Type a value of ${esc(pairs.names[0])}.`;
  });
  // a table pasted from a spreadsheet: each column of numbers goes in its own set, its header as the name
  wrap.addEventListener('paste', (ev) => {
    const box = ev.target as HTMLElement;
    if (box.id !== 'dt-a' && box.id !== 'dt-b') return;
    const cols = columns(ev.clipboardData && ev.clipboardData.getData('text'), kind === 'pairs');
    if (!cols) return;
    ev.preventDefault();
    // two columns fill both boxes, whichever box they are pasted into (choosing Pairs puts the cursor in the second)
    const into = cols.length > 1 ? ['a', 'b'] : [box.id === 'dt-b' ? 'b' : 'a'];
    into.forEach((k, i) => {
      q('#dt-' + k).value = cols[i]!.text;
      if (cols[i]!.name) q('#dt-' + k + 'n').value = cols[i]!.name;
    });
    if (into.includes('b') && kind === 'one') {
      kind = 'two';
      showKind();
    }
    binW = null;
    binStart = null;
    draw();
    link();
    const left = cols[0]!.left;
    V.toast(
      cols.length > 1
        ? `Two columns pasted: ${q('#dt-an').value || 'Set A'} and ${q('#dt-bn').value || 'Set B'}.${left ? ` ${left === 1 ? 'One row was' : `${left} rows were`} left out, without a number in both columns.` : ''}`
        : `A column of ${cols[0]!.text.split(' ').length} numbers pasted.`,
    );
  });
  wrap.addEventListener('input', (ev) => {
    if ((ev.target as HTMLElement).id !== 'dt-wr') return;
    const sets = [read(q('#dt-a').value), q('#dt-bbox').hidden ? null : read(q('#dt-b').value)]
      .filter((r) => r && r.vals.length)
      .map((r) => r!.vals);
    const all = ([] as number[]).concat(...sets),
      span = all.length ? Math.max(...all) - Math.min(...all) : 1,
      ws = widths(span || 1).reverse();
    binW = ws[Number((ev.target as HTMLInputElement).value)] || null;
    binStart = null;
    draw();
    const r = q('#dt-wr');
    if (r) r.focus();
  });
  wrap.addEventListener('change', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.id === 'dt-w') {
      const v = Number(el.value);
      binW = v > 0 ? v : null;
      binStart = null;
      return draw();
    }
    if (el.id === 'dt-s') {
      const v = Number(el.value);
      binStart = el.value !== '' && Number.isFinite(v) ? v : null;
      return draw();
    }
    if (el.id === 'dt-ex' && el.value !== '') {
      const ex = EXAMPLES[Number(el.value)]![1];
      q('#dt-a').value = ex.a;
      q('#dt-an').value = ex.an;
      q('#dt-b').value = ex.b || '';
      q('#dt-bn').value = ex.bn || (ex.k === 'pairs' ? 'y' : 'Set B');
      kind = ex.k === 'pairs' ? 'pairs' : ex.b ? 'two' : 'one';
      showKind();
      el.value = '';
      binW = null;
      binStart = null;
      draw();
      link();
    }
  });
  wrap.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b || !wrap.contains(b)) return;
    if (b.closest('#dt-kind') && b.dataset.v && b.dataset.v !== kind) {
      kind = b.dataset.v as Kind;
      showKind();
      binW = null;
      binStart = null;
      draw();
      link();
      if (kind !== 'one' && !q('#dt-b').value.trim()) q('#dt-b').focus(); // the new box, ready to fill
      return;
    }
    if (b.dataset.ptab) {
      ptab = b.dataset.ptab;
      wrap.querySelectorAll('[data-ptab]').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-selected', String(x === b));
      });
      wrap.querySelectorAll<HTMLElement>('[data-ppane]').forEach((p) => {
        p.hidden = p.dataset.ppane !== ptab;
      });
      return;
    }
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      wrap.querySelectorAll('[data-tab]').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-selected', String(x === b));
      });
      wrap.querySelectorAll<HTMLElement>('[data-pane]').forEach((p) => {
        p.hidden = p.dataset.pane !== tab;
      });
    }
  });
  showKind();
  draw();
}

export const DATA = { page, stats, read, bins, EXAMPLES, columns, widths };
window.DATA = DATA;
