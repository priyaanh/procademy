/* Math that reads like math in the tutor's answers (src/tutor/math-text.ts, issue #15): fractions stack, roots get
   their bar over everything in their brackets, powers rise; dates, units and words with a slash stay as written. */
import { describe, expect, test } from 'vitest';
import { mathText, plainLatex } from '../../src/tutor/math-text.ts';

/** the HTML as a reader sees it: [a over b], √[x], x^2 as x², without the hidden slash */
const read = (s: string) =>
  mathText(s)
    .replace(/<span class="visually-hidden">\/<\/span>/g, '')
    .replace(/<span class="num">/g, '[')
    .replace(/<\/span><span class="den">/g, ' over ')
    .replace(/<span class="rad">/g, '[')
    .replace(/<sup>(.*?)<\/sup>/g, '^{$1}')
    .replace(/<span class="(frac|sqrt)">/g, '')
    .replace(/<\/span><\/span>/g, ']')
    .replace(/<\/span>/g, ']');

describe('fractions', () => {
  test('plain ones stack', () => {
    expect(read('3/4 + 1/6')).toBe('[3 over 4] + [1 over 6]');
    expect(read('3x/4')).toBe('[3x over 4]');
  });

  test('a side in brackets stacks, brackets inside included', () => {
    expect(read('x = (2 + √7)/3')).toBe('x = [2 + √[7] over 3]');
    expect(read('(-4 ± √28)/(-6)')).toBe('[-4 ± √[28] over -6]');
    expect(read('3/(2x)')).toBe('[3 over 2x]');
    expect(read('x = (-b ± √(b^2 - 4ac))/(2a)')).toBe('x = [-b ± √[b^{2} - 4ac] over 2a]');
  });

  test('dates, units, words and a function’s value stay as written', () => {
    expect(read('11/12/2026')).toBe('11/12/2026');
    expect(read('5 m/s')).toBe('5 m/s');
    expect(read('and/or')).toBe('and/or');
    expect(read('f(x)/2')).toBe('f(x)/2');
  });
});

describe('square roots', () => {
  test('the bar covers everything in the brackets, brackets inside included', () => {
    expect(read('sqrt(4^2 - 4(-3)(1))')).toBe('√[4^{2} - 4(-3)(1)]');
    expect(read('√(b^2 - 4ac)')).toBe('√[b^{2} - 4ac]');
  });

  test('a number or a letter on its own', () => {
    expect(read('√7 and √x')).toBe('√[7] and √[x]');
  });

  test('a bracket that never closes stays as written', () => {
    expect(read('sqrt(4 + 1')).toBe('sqrt(4 + 1');
  });
});

describe('powers', () => {
  test('rise', () => {
    expect(read('x^2 + y^(n+1)')).toBe('x^{2} + y^{n+1}');
  });
});

test('escaped text keeps its entities', () => {
  expect(mathText('it&#39;s 1/2 &lt; 3/4')).toBe(
    'it&#39;s <span class="frac"><span class="num">1</span><span class="visually-hidden">/</span><span class="den">2</span></span> &lt; <span class="frac"><span class="num">3</span><span class="visually-hidden">/</span><span class="den">4</span></span>',
  );
});

describe('LaTeX as plain math', () => {
  test('a fraction keeps brackets only where it needs them, and never runs into what is beside it', () => {
    expect(plainLatex('\\frac{3}{4} + \\dfrac{x}{2}')).toBe('3/4 + (x)/2');
    expect(plainLatex('\\frac{x + 1}{2a}')).toBe('(x + 1)/(2a)');
    expect(plainLatex('\\frac{a}{b}')).toBe('(a)/(b)');
    // a whole number before a fraction is a mixed number; a letter or another fraction beside it, a product
    expect(plainLatex('Mix \\(2\\frac{1}{2}\\) cups')).toBe('Mix 2 1/2 cups');
    expect(plainLatex('A = \\frac{1}{2}bh')).toBe('A = (1/2)bh');
    expect(plainLatex('\\frac{1}{2}\\frac{3}{4}')).toBe('(1/2)(3/4)');
    expect(plainLatex('2\\pi\\frac{1}{2}')).toBe('2π(1/2)');
    expect(plainLatex('\\tfrac{1}{2} and \\frac12')).toBe('1/2 and 1/2');
  });

  test('the $ of a price stays; $…$ around math goes', () => {
    expect(plainLatex('Sam has $12 and spends $5.')).toBe('Sam has $12 and spends $5.');
    expect(plainLatex('It costs \\$5')).toBe('It costs $5');
    expect(plainLatex('Solve $2x + 3 = 11$, then $x$ and $$y = 2$$')).toBe('Solve 2x + 3 = 11, then x and y = 2');
  });

  test('braces inside braces: the innermost first, so the quadratic formula comes out whole', () => {
    expect(plainLatex('x = \\frac{-b \\pm \\sqrt{b^{2}-4ac}}{2a}')).toBe('x = (-b ± √(b^2-4ac))/(2a)');
    expect(plainLatex('\\frac{\\sqrt{2}}{2}')).toBe('(√2)/2');
    expect(plainLatex('\\frac{1}{x^{2}}')).toBe('1/(x^2)');
    expect(plainLatex('\\frac{\\text{distance}}{\\text{time}}')).toBe('(distance)/(time)');
    expect(plainLatex('\\frac{1}{\\frac{1}{2}}')).toBe('1/(1/2)');
  });

  test('everyday symbols, Greek letters and function names become their own characters', () => {
    expect(plainLatex('x \\approx 3.14, \\infty, a \\to b, p \\Rightarrow q')).toBe('x ≈ 3.14, ∞, a → b, p ⇒ q');
    expect(plainLatex('\\angle ABC, \\triangle ABC \\cong \\triangle DEF, AB \\perp CD, AB \\parallel CD')).toBe(
      '∠ABC, △ABC ≅ △DEF, AB ⊥ CD, AB ∥ CD',
    );
    expect(plainLatex('25\\% of 80, the set \\{1, 2, 3\\}, 12\\ cm, a\\quad b')).toBe(
      '25% of 80, the set {1, 2, 3}, 12 cm, a  b',
    );
    expect(plainLatex('\\Delta x = 5, \\alpha + \\beta, \\mu')).toBe('Δx = 5, α + β, μ');
    expect(plainLatex('\\sin(30^\\circ) + \\cos 60^{\\circ}, \\ln e')).toBe('sin(30°) + cos 60°, ln e');
  });

  test('wrappers give their contents: boxed answers, bold, accents, number sets, roots of any index', () => {
    expect(plainLatex('\\boxed{x = 4}, \\textbf{Answer:} 5')).toBe('x = 4, Answer: 5');
    expect(plainLatex('\\overline{AB}, \\vec{v}, \\hat{x}, \\bar{x}, \\vec a')).toBe('A̅B̅, v⃗, x̂, x̄, a⃗');
    expect(plainLatex('x \\in \\mathbb{R}, \\ce{CO2}')).toBe('x ∈ ℝ, CO2');
    expect(plainLatex('\\sqrt[3]{27} = 3')).toBe('∛(27) = 3');
  });

  test('a command is read to the end of its name: \\cdots is not \\cdot with an s', () => {
    expect(plainLatex('1 + \\cdots + n')).toBe('1 + ⋯ + n');
    expect(plainLatex('\\rightarrow \\leftarrow \\leftrightarrow')).toBe('→ ← ↔');
    expect(plainLatex('7 \\pmod{3}, 3 \\cdot 4')).toBe('7 (mod 3), 3 · 4');
  });

  test('a degree sign leaves no caret behind', () => {
    expect(plainLatex('30^\\circ and 45^{\\circ}')).toBe('30° and 45°');
  });

  test('cases, aligned steps and matrices: one row a line', () => {
    expect(plainLatex('f(x) = \\begin{cases} x & x \\ge 0 \\\\ -x & x < 0 \\end{cases}')).toBe(
      'f(x) = \nx, x ≥ 0\n-x, x < 0\n',
    );
    expect(plainLatex('\\begin{aligned} 2x + 3 &= 11 \\\\ 2x &= 8 \\end{aligned}')).toBe('\n2x + 3 = 11\n2x = 8\n');
    expect(plainLatex('\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}')).toBe('\n(1   2)\n(3   4)\n');
  });

  test('text with no LaTeX in it is left exactly as it is', () => {
    for (const t of ['plain {braces} and snake_case', 'Cost: $5 or $6', 'x^2 + 1/2', 'Tom & Jerry'])
      expect(plainLatex(t)).toBe(t);
  });
});
