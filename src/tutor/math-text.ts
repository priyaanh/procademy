/* Math that reads like math in the tutor's answers (issue #15): stacked fractions, square roots with their bar and
   raised powers, written into text that is already escaped HTML.

   - A fraction stacks when each side is a plain number (or a number with a letter, like 3x), a letter, or a group
     in brackets, which may hold brackets of its own: (2 + √7)/3, (-b ± √(b^2 - 4ac))/(2a), 3/(2x). Dates such as
     11/12/2026, units such as m/s and words such as and/or stay as written, and so does f(x)/2.
   - A square root gets its bar over everything in its brackets, brackets inside included: sqrt(4^2 - 4(-3)(1)).
   - What is inside a fraction or a root is made to read like math too.

   The slash of a fraction stays in the page, hidden, so copying it or a screen reader still gets 3/4. */

const FRAC = (a: string, b: string): string =>
  `<span class="frac"><span class="num">${a}</span><span class="visually-hidden">/</span><span class="den">${b}</span></span>`;
const ROOT = (x: string): string => `<span class="sqrt">√<span class="rad">${x}</span></span>`;
/** the longest a side of a fraction or a root may be and still be laid out */
const LONGEST = 60;
/** a letter that can be a side of a fraction on its own: x, or a Greek one such as π or θ */
const LETTER = 'a-zA-Z\\u03b1-\\u03c9';
/** a fraction's top written on one line: a number (1,000 too), a number with a letter, a letter, or a root (2√3) */
const TOP = new RegExp(
  `(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|(?:\\d+(?:\\.\\d+)?)?\\u0000(\\d+)\\u0001|\\d+(?:\\.\\d+)?[${LETTER}]?|[${LETTER}])$`,
);
/** a fraction's bottom written on one line: a number (1,000 too), a letter, or a root */
const BOTTOM = new RegExp(
  `^(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|[${LETTER}]|\\u0000(\\d+)\\u0001)(?![\\w/]|\\.\\d)`,
);
/** a power after ^ that needs no brackets: 2, -1, 2.5, x, −n */
const POWER = new RegExp(`^[-−]?(?:\\d+(?:\\.\\d+)?|[${LETTER}](?!\\w))`);
/** words just before a month and day that make it a date, not a fraction: "due 5/12", "Christmas is on 12/25" */
const DATE =
  /\b(?:dates?|dated|due|born|birthdays?|deadlines?|holidays?|christmas|halloween|anniversary)\b(?:\s+(?:is|was|on|by|falls|until))*\s*[:,]?\s*$/i;

/** where the bracket that closes the one at `open` is, or -1 */
function closing(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return i;
  }
  return -1;
}
/** where the bracket that opens the one at `close` is, or -1 */
function opening(s: string, close: number): number {
  let depth = 0;
  for (let i = close; i >= 0; i--) {
    if (s[i] === ')') depth++;
    else if (s[i] === '(' && --depth === 0) return i;
  }
  return -1;
}
/** where a power that starts with the ^ at `at` ends, or -1: ^2, ^-n, ^−3, ^(n + 1) with brackets inside */
function powerEnd(s: string, at: number): number {
  if (s[at + 1] === '(') {
    const close = closing(s, at + 1);
    return close < 0 ? -1 : close + 1;
  }
  const m = POWER.exec(s.slice(at + 1));
  return m ? at + 1 + m[0].length : -1;
}
/** where a subscript that starts with the _ at `at` ends, or -1. It drops after one letter (x_1, a_n, x_(n+1)), a
    chemical formula (H_2O, CO_2) or log (log_2); words joined with an underscore (my_var, file_1) stay as written */
function subEnd(s: string, at: number): number {
  const base = /[a-zA-Z]*$/.exec(s.slice(0, at))![0];
  if (/[\\/.@~_]/.test(s[at - base.length - 1] || '')) return -1; // a file's path or an address: C:\my_files\a_b
  const after = base.length === 1 || base === 'log' || /^(?:[A-Z][a-z]?)+$/.test(base);
  if (!after && !(base === '' && /[)α-ω]/.test(s[at - 1] || ''))) return -1;
  if (s[at + 1] === '(') {
    const close = closing(s, at + 1);
    return close < 0 ? -1 : close + 1;
  }
  const m = /^(?:\d+|[a-zA-Z](?!\w))/.exec(s.slice(at + 1));
  return m ? at + 1 + m[0].length : -1;
}
/** a side of a fraction written on one line: bare when it is one number, letter or root, else in brackets */
const oneLine = (t: string) => (/^[-−]?(?:[\d.,]+|[a-zA-Zα-ω]|\u0000\d+\u0001)$/.test(t) ? t : `(${t})`);

/** laid-out math (a fraction, a root, a power or a subscript, inside any HTML) as text again, the way it was written:
    3/4, (x + 1)/(x - 1), √(x + 1), x^2, 2^10, x_1. Copying an answer gives this, so it pastes as the same math. */
export function mathPlain(root: Node): string {
  const one = (t: string) => (/^[-−]?(?:[\d.,]+|\p{L})$/u.test(t.trim()) ? t.trim() : `(${t.trim()})`);
  const side = (t: string) => (/[\s+\-−×÷±/]/.test(t.trim()) ? `(${t.trim()})` : t.trim());
  const walk = (n: Node): string => {
    if (n.nodeType === 3) return n.nodeValue || '';
    if (n.nodeType !== 1 && n.nodeType !== 11) return '';
    const kids = () => [...n.childNodes].map(walk).join('');
    if (n.nodeType === 11) return kids();
    const el = n as Element,
      tag = el.tagName.toUpperCase();
    if (el.classList.contains('visually-hidden') || /^(SVG|BUTTON|SCRIPT|STYLE)$/.test(tag)) return '';
    if (el.classList.contains('frac')) {
      const num = el.querySelector(':scope > .num'),
        den = el.querySelector(':scope > .den');
      return `${side(num ? walk(num) : '')}/${side(den ? walk(den) : '')}`;
    }
    if (el.classList.contains('rad')) return one(kids());
    if (tag === 'SUP') return '^' + one(kids());
    if (tag === 'SUB') return '_' + one(kids());
    if (tag === 'BR') return '\n';
    if (tag === 'TD' || tag === 'TH') return kids() + '\t';
    if (tag === 'LI' || tag === 'TR') return kids().replace(/\t$/, '') + '\n';
    if (/^(P|H\d|BLOCKQUOTE|PRE|HR)$/.test(tag)) return '\n\n' + kids() + '\n\n';
    if (/^(DIV|UL|OL|TABLE|FIGURE)$/.test(tag)) return '\n' + kids() + '\n';
    return kids();
  };
  return walk(root)
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** escaped text with its math laid out as HTML */
export function mathText(text: string): string {
  const held: string[] = [];
  /** each fraction held, written on one line (1/2, (x + 1)/2), for a power, where a stacked one would be too small */
  const line: Record<number, string> = {};
  const roots = new Set<number>();
  // a piece of HTML already made, kept out of the way of the next steps until the end
  const hold = (html: string) => held.push(html) - 1;
  const at = (k: number) => `\u0000${k}\u0001`;
  /** a power or a subscript's text with its fractions written on one line again */
  const flat = (s: string): string => s.replace(/\u0000(\d+)\u0001/g, (m, k) => (k in line ? flat(line[k]!) : m));
  /** powers raised and subscripts dropped, what is in their brackets laid out too */
  const scripts = (s: string): string => {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!,
        end = c === '^' ? powerEnd(s, i) : c === '_' ? subEnd(s, i) : -1;
      if (end < 0) {
        out += c;
        continue;
      }
      let e = s.slice(i + 1, end);
      if (e[0] === '(' && closing(e, 0) === e.length - 1) e = e.slice(1, -1);
      const tag = c === '^' ? 'sup' : 'sub';
      out += `<${tag}>${scripts(flat(e))}</${tag}>`;
      i = end - 1;
    }
    return out;
  };
  const layOut = (s: string): string => {
    // square roots, with what is in their brackets laid out too
    const rootAt = /(?:sqrt|√)\s*\(/g;
    for (let m = rootAt.exec(s); m; m = rootAt.exec(s)) {
      const open = m.index + m[0].length - 1,
        close = closing(s, open);
      if (close < 0 || close - open > LONGEST) continue;
      const k = hold(ROOT(layOut(s.slice(open + 1, close).trim())));
      roots.add(k);
      s = s.slice(0, m.index) + at(k) + s.slice(close + 1);
      rootAt.lastIndex = m.index + at(k).length;
    }
    s = s.replace(/√(\d+(?:\.\d+)?|[a-zA-Z])(?![\w(])/g, (_m, x) => {
      const k = hold(ROOT(x));
      roots.add(k);
      return at(k);
    });
    // fractions
    for (let a = s.indexOf('/'); a >= 0; a = s.indexOf('/', a + 1)) {
      let from: number, top: string, group: boolean;
      if (s[a - 1] === ')') {
        from = opening(s, a - 1);
        if (from < 0 || a - from > LONGEST || /[\w^/.)\]]/.test(s[from - 1] || '')) continue;
        top = s.slice(from + 1, a - 1).trim();
        group = true;
      } else {
        const m = TOP.exec(s.slice(0, a));
        if (!m || (m[1] && !roots.has(Number(m[1])))) continue;
        from = a - m[0].length;
        if (/[\w^/.\\)\]&#\u0001]/.test(s[from - 1] || '')) continue;
        // 1,000/12 is taken whole above; what is left after a comma is part of a number written oddly
        if (s[from - 1] === ',' && /\d/.test(s[from - 2] || '')) continue;
        top = m[0];
        group = false;
      }
      let to: number, bottom: string;
      if (s[a + 1] === '(') {
        const close = closing(s, a + 1);
        if (close < 0 || close - a > LONGEST) continue;
        to = close + 1;
        bottom = s.slice(a + 2, close).trim();
        group = true;
      } else {
        const m = BOTTOM.exec(s.slice(a + 1));
        if (!m || (m[1] && !roots.has(Number(m[1])))) continue;
        to = a + 1 + m[0].length;
        bottom = m[0];
      }
      // a number on one side at least, or a bracket: 3/4 and x/2 stack, units such as m/s and m/s^2 stay as written
      if (!group && !/\d/.test(top + bottom)) continue;
      // a power on the bottom belongs to the bottom: 2/x^2 is 2 over x², not (2/x)²
      if (s[to] === '^') {
        const end = powerEnd(s, to);
        if (end > 0) {
          bottom = s.slice(a + 1, end).trim();
          to = end;
        }
      }
      if (/^[\w/]/.test(s.slice(to))) continue;
      // a sign just before the fraction stays on its line with it (never "-" at the end of a line and 3/4 on the next)
      const sign = /[-−±]/.test(s[from - 1] || '') ? s[from - 1]! : '';
      if (sign && s[from - 2] === '^') continue; // x^-1/2 is x to the power -1, over 2
      if (!group && !sign && /^\d+$/.test(top + bottom)) {
        const before = s.slice(0, from).trimEnd().slice(-1),
          next = s.slice(to).trimStart()[0] || '',
          inMath = /[=+\-−×÷*(±<>≤≥]/.test(before) || /[=+\-−×÷*)±<>≤≥]/.test(next);
        // "open 24/7" and a date in a sentence about one ("due 5/12") stay as written
        if (!inMath && top === '24' && bottom === '7') continue;
        if (!inMath && +top >= 1 && +top <= 12 && +bottom >= 1 && +bottom <= 31 && DATE.test(s.slice(0, from)))
          continue;
      }
      if (sign) from--;
      const frac = FRAC(layOut(top), layOut(bottom)),
        k = hold(sign ? `<span class="nowrap">${sign}${frac}</span>` : frac);
      line[k] = sign + oneLine(top) + '/' + oneLine(bottom);
      s = s.slice(0, from) + at(k) + s.slice(to);
      a = from + at(k).length - 1;
    }
    return scripts(s);
  };
  let out = layOut(text);
  while (/\u0000\d+\u0001/.test(out)) out = out.replace(/\u0000(\d+)\u0001/g, (_m, k) => held[Number(k)]!);
  return out;
}

/* ---------- LaTeX as plain math ----------
   What a model or a learner writes in LaTeX, as plain text that reads as math, and that mathText can lay out: the
   math markers go (\( \) \[ \] $$, and $…$ when it pairs up as math, never the $ of a price), commands become their
   own characters (\approx ≈, \alpha α, \sin sin), wrappers give their contents (\boxed{x = 4}, \text{cm}), and
   \frac, \sqrt, powers and subscripts become a/b, √x, x^2 and x_1, from the innermost braces out. */

/** commands that become a character or a word: each name, then what it becomes */
const WORDS = new Map<string, string>();
const add = (list: string, as?: string) => {
  const w = list.trim().split(/\s+/);
  if (as !== undefined) w.forEach((n) => WORDS.set(n, as));
  else for (let k = 0; k < w.length; k += 2) WORDS.set(w[k]!, w[k + 1]!);
};
add(`alpha α beta β gamma γ delta δ epsilon ε varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ
  mu μ nu ν xi ξ pi π rho ρ sigma σ tau τ upsilon υ phi φ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ
  Lambda Λ Xi Ξ Pi Π Sigma Σ Phi Φ Psi Ψ Omega Ω`);
add(`cdot · times × div ÷ pm ± mp ∓ le ≤ leq ≤ leqslant ≤ ge ≥ geq ≥ geqslant ≥ ne ≠ neq ≠ lt < gt > approx ≈ sim ~
  simeq ≃ cong ≅ equiv ≡ propto ∝ infty ∞ to → rightarrow → Rightarrow ⇒ implies ⇒ leftarrow ← Leftarrow ⇐
  leftrightarrow ↔ Leftrightarrow ⇔ iff ⇔ mapsto ↦ angle ∠ measuredangle ∡ triangle △ perp ⊥ parallel ∥ therefore ∴
  because ∵ in ∈ notin ∉ subset ⊂ subseteq ⊆ supset ⊃ cup ∪ cap ∩ emptyset ∅ varnothing ∅ forall ∀ exists ∃ neg ¬
  mid | dots … ldots … cdots ⋯ vdots ⋮ circ ° degree ° prime ′ sum Σ prod Π int ∫ partial ∂ nabla ∇ bullet •
  langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ ell ℓ percent %`);
add(
  'sin cos tan sec csc cot arcsin arccos arctan sinh cosh tanh log ln exp lim max min gcd lcm det mod'.replace(
    /(\w+)/g,
    '$1 $1',
  ),
);
add('displaystyle textstyle left right big Big bigg Bigg bigl bigr Bigl Bigr limits hline nonumber', '');
add('quad qquad', ' ');
add('newline', '\n');
/** wrappers whose contents are shown as they are */
const SHOW =
  /^(text|textrm|textbf|textit|textsf|texttt|textnormal|emph|mathrm|mathbf|mathit|mathsf|mathtt|mathcal|boldsymbol|operatorname|boxed|ce|pu|underline|mbox|hbox|displaystyle)$/;
const DOUBLE: Record<string, string> = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ' };
/** accents as combining marks: a line over every letter, the others over the last */
const ACCENT: Record<string, [string, boolean]> = {
  overline: ['̅', true],
  bar: ['̄', true],
  vec: ['⃗', false],
  overrightarrow: ['⃗', false],
  hat: ['̂', false],
  widehat: ['̂', false],
  tilde: ['̃', false],
  dot: ['̇', false],
};
const isNum = (x: string) => /^\s*\d+(\.\d+)?\s*$/.test(x);
/** one number or one letter: needs no brackets */
const isOne = (x: string) => /^\s*(\d+(\.\d+)?|\p{L})\s*$/u.test(x);
/** what sits beside a fraction and would read as part of it, so the fraction keeps brackets: 2(1/2) is not 21/2 */
const GLUED_BEFORE = /[\p{L}\d)\]}]/u,
  GLUED_AFTER = /[\p{L}\d(\\{]/u;

function frac(a: string, b: string, before: string, after: string): string {
  const f = `${isNum(a) ? a.trim() : `(${a.trim()})`}/${isNum(b) ? b.trim() : `(${b.trim()})`}`;
  if (/\d/.test(before) && isNum(a) && isNum(b)) return ' ' + f; // 2\frac{1}{2}: the mixed number 2 1/2
  return GLUED_BEFORE.test(before) || GLUED_AFTER.test(after) ? `(${f})` : f;
}
const root = (x: string, after: string) => (isOne(x) && !/[\p{L}\d(]/u.test(after) ? `√${x.trim()}` : `√(${x.trim()})`);
function nthRoot(n: string, x: string): string {
  const k = n.trim(),
    sym = k === '3' ? '∛' : k === '4' ? '∜' : '';
  if (k === '' || k === '2') return `√(${x.trim()})`;
  return sym ? `${sym}(${x.trim()})` : `(${x.trim()})^(1/${k})`;
}
function wrapped(cmd: string, x: string): string | null {
  if (SHOW.test(cmd)) return x;
  if (cmd === 'mathbb') return [...x].map((c) => DOUBLE[c] ?? c).join('');
  if (cmd === 'pmod') return `(mod ${x.trim()})`;
  const acc = ACCENT[cmd];
  if (acc) {
    const [mark, every] = acc,
      cs = [...x.trim()];
    return every ? cs.map((c) => (/\s/.test(c) ? c : c + mark)).join('') : cs.join('') + mark;
  }
  return null;
}
/** a matrix or a set of cases: one row a line (\\), the columns (&) spaced out */
function environment(env: string, body: string): string {
  const rows = body
    .split(/\\\\/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (/matrix$/.test(env)) {
    const [o, c] = { p: ['(', ')'], b: ['[', ']'], v: ['|', '|'] }[env[0]!] ?? ['', ''];
    return (
      '\n' +
      rows
        .map(
          (r) =>
            o +
            r
              .split('&')
              .map((x) => x.trim())
              .join('   ') +
            c,
        )
        .join('\n') +
      '\n'
    );
  }
  // cases: a value, a comma, then when (x, x ≥ 0); aligned lines: the & that lines them up goes
  return '\n' + rows.map((r) => r.replace(/\s*,?\s*&\s*/g, env === 'cases' ? ', ' : ' ').trim()).join('\n') + '\n';
}

export function plainLatex(s: string): string {
  if (!/[\\$]|[\^_]\{/.test(s)) return s;
  const latex = /\\[a-zA-Z]|[\^_]\{/.test(s);
  // escaped characters are kept out of the way: \$ is a dollar, \{ a brace, \% a percent sign
  let t = s
    .replace(/\\([${}_])/g, (_m, c: string) => ({ $: '\uE001', '{': '\uE002', '}': '\uE003', _: '\uE004' })[c]!)
    .replace(/\\([%&#])/g, '$1');
  t = t
    .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
    .replace(/\$\$/g, '')
    // $…$ that pairs up as math ($2x + 3 = 11$), never the $ of a price ($12 and $5)
    .replace(/\$(?=[^\s$])([^$\n]*?[^\s$])\$(?!\d)/g, '$1')
    .replace(/\\begin\{(\w+)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_m, env: string, body: string) => environment(env, body))
    .replace(/\\\\/g, '\n')
    .replace(/\^\{?\\circ\}?/g, '°')
    // an accent on one letter written without braces: \vec a
    .replace(/\\(vec|hat|bar|tilde|dot|overline)(?![a-zA-Z])\s*([a-zA-Z0-9])/g, '\\$1{$2}')
    .replace(/\\([dtc]?frac)\s*(\d)\s*(\d)/g, '\\$1{$2}{$3}'); // \frac12
  // from the innermost braces out
  for (let was = ''; was !== t;) {
    was = t;
    t = t
      .replace(/\\[dtc]?frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, a: string, b: string, at: number, all: string) =>
        frac(a, b, all[at - 1] || '', all[at + m.length] || ''),
      )
      .replace(/\\sqrt\[([^\]{}]*)\]\{([^{}]*)\}/g, (_m, n: string, x: string) => nthRoot(n, x))
      .replace(/\\sqrt\{([^{}]*)\}/g, (m, x: string, at: number, all: string) => root(x, all[at + m.length] || ''))
      .replace(/\\([a-zA-Z]+)\{([^{}]*)\}/g, (m, cmd: string, x: string) => wrapped(cmd, x) ?? m)
      .replace(/\^\{([^{}]*)\}/g, (_m, e: string) => (isOne(e) ? '^' + e.trim() : `^(${e.trim()})`))
      .replace(/_\{([^{}]*)\}/g, (_m, e: string) => (isOne(e) ? '_' + e.trim() : `_(${e.trim()})`));
  }
  t = t
    // a letter or a shape's name takes the letters after it: \Delta x is Δx, \angle ABC is ∠ABC (the mark ends the name)
    .replace(/\\([a-zA-Z]+) (?=[\p{L}\d])/gu, (m, name: string) =>
      (/^\p{L}$/u.test(WORDS.get(name) || '') && name !== 'mid') || /^(angle|measuredangle|triangle)$/.test(name)
        ? `\\${name}\uE005`
        : m,
    )
    .replace(/\\([a-zA-Z]+)/g, (_m, name: string) => WORDS.get(name) ?? name) // an unknown command: its name
    .replace(/\\[,;:> ]/g, ' ')
    .replace(/\\!/g, '');
  if (latex)
    t = t
      .replace(/[{}]/g, '')
      .replace(/([([]) +/g, '$1')
      .replace(/ +([)\]])/g, '$1');
  const back: Record<string, string> = { '\uE001': '$', '\uE002': '{', '\uE003': '}', '\uE004': '_' };
  return t.replace(/[\uE001-\uE005]/g, (c) => back[c] ?? '');
}
