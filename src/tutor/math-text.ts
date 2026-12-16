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

/** escaped text with its math laid out as HTML */
export function mathText(text: string): string {
  const held: string[] = [];
  // a piece of HTML already made, kept out of the way of the next steps until the end
  const hold = (html: string) => `\u0000${held.push(html) - 1}\u0001`;
  const layOut = (s: string): string => {
    // square roots, with what is in their brackets laid out too
    const rootAt = /(?:sqrt|√)\s*\(/g;
    for (let m = rootAt.exec(s); m; m = rootAt.exec(s)) {
      const open = m.index + m[0].length - 1,
        close = closing(s, open);
      if (close < 0 || close - open > LONGEST) continue;
      const piece = hold(ROOT(layOut(s.slice(open + 1, close).trim())));
      s = s.slice(0, m.index) + piece + s.slice(close + 1);
      rootAt.lastIndex = m.index + piece.length;
    }
    s = s.replace(/√(\d+(?:\.\d+)?|[a-zA-Z])(?![\w(])/g, (_m, x) => hold(ROOT(x)));
    // fractions
    for (let at = s.indexOf('/'); at >= 0; at = s.indexOf('/', at + 1)) {
      let from: number, top: string, group: boolean;
      if (s[at - 1] === ')') {
        from = opening(s, at - 1);
        if (from < 0 || at - from > LONGEST || /[\w^/.)\]]/.test(s[from - 1] || '')) continue;
        top = s.slice(from + 1, at - 1).trim();
        group = true;
      } else {
        const m = /(\d+(?:\.\d+)?[a-zA-Z]?|[a-zA-Z])$/.exec(s.slice(0, at));
        if (!m) continue;
        from = at - m[0].length;
        if (/[\w^/.\\)\]&#\u0001]/.test(s[from - 1] || '')) continue;
        top = m[0];
        group = false;
      }
      let to: number, bottom: string;
      if (s[at + 1] === '(') {
        const close = closing(s, at + 1);
        if (close < 0 || close - at > LONGEST) continue;
        to = close + 1;
        bottom = s.slice(at + 2, close).trim();
        group = true;
      } else {
        const m = /^(\d+(?:\.\d+)?|[a-zA-Z])(?![\w/]|\.\d)/.exec(s.slice(at + 1));
        if (!m) continue;
        to = at + 1 + m[0].length;
        bottom = m[0];
      }
      if (/^[\w/]/.test(s.slice(to)) || (!group && !/\d/.test(top + bottom))) continue;
      const piece = hold(FRAC(layOut(top), layOut(bottom)));
      s = s.slice(0, from) + piece + s.slice(to);
      at = from + piece.length - 1;
    }
    // powers
    return s.replace(
      /\^(-?\d+(?:\.\d+)?|[a-zA-Z]\b|\([^()]*\))/g,
      (_m, e: string) => '<sup>' + e.replace(/^\(|\)$/g, '') + '</sup>',
    );
  };
  let out = layOut(text);
  while (/\u0000\d+\u0001/.test(out)) out = out.replace(/\u0000(\d+)\u0001/g, (_m, k) => held[Number(k)]!);
  return out;
}

/** LaTeX a model or a learner writes, as plain math that mathText can lay out: \( \) \[ \] and $ go, \frac{a}{b}
    becomes (a)/(b), \sqrt{x} becomes √(x), and the usual symbols become their own characters */
export function plainLatex(s: string): string {
  return s
    .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
    .replace(/\$\$?/g, '')
    .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
    .replace(/\\(cdot|times)/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\(le|leq)\b/g, '≤')
    .replace(/\\(ge|geq)\b/g, '≥')
    .replace(/\\neq?\b/g, '≠')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\circ\b/g, '°')
    .replace(/\^\{?\\circ\}?/g, '°')
    .replace(/\\(text|mathrm|mathbf)\{([^{}]*)\}/g, '$2')
    .replace(/\^\{([^{}]*)\}/g, (_m, e: string) => (/^\d+$/.test(e) ? '^' + e : '^(' + e + ')'))
    .replace(/_\{([^{}]*)\}/g, '_$1')
    .replace(/\\left|\\right/g, '')
    .replace(/\\,/g, ' ');
}
