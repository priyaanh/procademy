// The tutor's answers read as written (src/tutor/tutor.ts): symbols such as ♭ ♥ ♀ kept, |x| equations and * products
// left alone, decimals, ratios and code kept exactly, ```latex blocks shown as math, ``` mid-line read as code, and
// links, lines across, quotes, bold around code and lists inside lists drawn; copying an answer's math gives the math.
// (Each rule of the math layout on its own: tests/unit/math-layout.test.ts.)
import { describe, expect, test } from 'vitest';

/** a reply as the tutor draws it, tidied first as a reply from a service is */
const drawn = (said: string) => {
  const box = document.createElement('div');
  box.innerHTML = TUTOR.render(TUTOR.clean(said));
  return box;
};

describe('symbols', () => {
  test('tutor answer: music, card, sex, chess, shape and arrow symbols stay; emojis still go', () => {
    const said = TUTOR.clean(
      'B\u266D major has two flats: B\u266D and E\u266D, then F\u266F and A\u266E. P(\u2665) = 1/4. ' +
        'A \u2640 and a \u2642, \u2654 \u2B21 \u2B06 \u2714 \u2605. Great \u{1F600}\u{1F389} \u2705 \u2B50 \u2764\uFE0F',
    );
    expect(said).toContain('B\u266D major has two flats: B\u266D and E\u266D, then F\u266F and A\u266E.');
    expect(said).toContain('P(\u2665) = 1/4.');
    expect(said).toContain('A \u2640 and a \u2642, \u2654 \u2B21 \u2B06 \u2714 \u2605.');
    expect(said).not.toMatch(/\u{1F600}|\u{1F389}|\u2705|\u2B50|\u2764|\uFE0F/u);
    expect(TUTOR.noEmoji('F\u266F \u{1F600}')).toBe('F\u266F');
  });
});

describe('tables', () => {
  test('tutor answer: an absolute value equation on its own line stays an equation, not a table', () => {
    const box = drawn('|x + 2| = |x - 4|\n\n|-3| + |3| = 6, and |a|');
    expect(box.querySelector('table')).toBeNull();
    expect([...box.querySelectorAll('p')].map((p) => p.textContent)).toEqual([
      '|x + 2| = |x - 4|',
      '|-3| + |3| = 6, and |a|',
    ]);
  });

  test('tutor answer: a table cell can hold |x|, and rows without a line under the head are still a table', () => {
    const box = drawn('| x | |x| |\n|---|---|\n| -3 | 3 |');
    expect([...box.querySelectorAll('th')].map((c) => c.textContent)).toEqual(['x', '|x|']);
    expect([...box.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['-3', '3']);
    expect(drawn('| a | b |\n| 1 | 2 |').querySelectorAll('td')).toHaveLength(4);
  });
});

describe('stars', () => {
  test('tutor answer: * and ** between numbers are a product and a power, not italics or bold', () => {
    const said = 'Compute 2*3 and 4*5. Then 2*x + 3*y = 12, and in Python 2**3 = 8 and 3**2 = 9.';
    const box = drawn(said);
    expect(box.querySelector('i, b')).toBeNull();
    expect(box.textContent).toBe(said);
    const words = drawn('An *italic* word, a **bold** one and (**this**).');
    expect(words.querySelector('i')).toHaveTextContent(/^italic$/);
    expect([...words.querySelectorAll('b')].map((b) => b.textContent)).toEqual(['bold', 'this']);
  });

  test('tutor answer: bold or italics around code, and italics inside bold', () => {
    const box = drawn('**`x = 2`** is the answer, *the `x` value* and **bold with *italic* inside**.');
    expect(box.querySelector('b > code')).toHaveTextContent(/^x = 2$/);
    expect(box.querySelector('i > code')).toHaveTextContent(/^x$/);
    expect(box.querySelector('b i')).toHaveTextContent(/^italic$/);
    expect(box.textContent).not.toMatch(/\*/);
  });
});

describe('tidying a reply', () => {
  test('tutor answer: a decimal point after a space, and a spaced ratio or time, keep their spaces', () => {
    expect(TUTOR.clean('Multiply by .25, or use .5 instead.')).toBe('Multiply by .25, or use .5 instead.');
    expect(TUTOR.clean('The ratio is 3 : 4 and the time is 2 : 30 .')).toBe(
      'The ratio is 3 : 4 and the time is 2 : 30.',
    );
    expect(TUTOR.clean('What is x ? It is 5 !')).toBe('What is x? It is 5!');
  });

  test('tutor answer: code is kept exactly as written: its spaces, $ signs and LaTeX', () => {
    const py = '```python\ndef f(x):\n    if x > 0:\n        return x  # keep\n    return -x\n```';
    expect(TUTOR.clean(py)).toBe(py);
    expect(drawn(py).querySelector('pre')!.textContent).toContain('\n        return x  # keep');
    const sh = '```bash\necho $HOME and $PATH\n```';
    expect(TUTOR.clean(sh)).toBe(sh);
    const said = TUTOR.clean('Type `\\frac{1}{2}` or `$x` exactly, and \\(\\frac{1}{2}\\) is a half.');
    expect(said).toContain('Type `\\frac{1}{2}` or `$x` exactly');
    expect(said.replace(/`[^`]*`/g, '')).not.toMatch(/\\frac|\\\(/);
    // a drawing's LaTeX is still made plain, so it can be drawn
    expect(TUTOR.clean('```graph\ny = \\frac{1}{2}x\n```')).not.toMatch(/\\frac/);
  });
});

describe('blocks', () => {
  test('tutor answer: a ```latex or ```math block shows as math, not code; a ```math graph is still drawn', () => {
    const latex = drawn('```latex\n\\frac{1}{2} + \\frac{1}{3} = \\frac{5}{6}\n```');
    expect(latex.querySelector('pre')).toBeNull();
    expect(latex.querySelectorAll('.frac')).toHaveLength(3);
    const math = drawn('```math\nx = \\frac{-b}{2a}\n```');
    expect(math.querySelector('pre')).toBeNull();
    expect(math.querySelectorAll('.frac')).toHaveLength(1);
    expect(drawn('```math\ny = 2x + 1\n```').querySelector('figure.viz-graph')).not.toBeNull();
  });

  test('tutor answer: ``` in the middle of a line is code there, and the rest of the answer stays', () => {
    const box = drawn('Type ```2+2``` in the box.\nThen 1/2 + 1/4 is the next part.');
    expect(box.querySelector('pre')).toBeNull();
    expect(box.querySelector('code')).toHaveTextContent(/^2\+2$/);
    expect(box.textContent).toContain('in the box.');
    expect(box.querySelectorAll('.frac')).toHaveLength(2);
  });
});

describe('links, lines, quotes and lists', () => {
  test('tutor answer: a web link opens in a new tab; any other link stays as written', () => {
    const box = drawn(
      'See [Desmos](https://www.desmos.com/calculator?a=1&b=2) or [this](javascript:alert(1)), ' +
        '[Pi](https://en.wikipedia.org/wiki/Pi_(number)) and [a_b 1/2](https://e.com/a_b/1/2).',
    );
    expect([...box.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href'), a.target, a.rel])).toEqual(
      [
        ['Desmos', 'https://www.desmos.com/calculator?a=1&b=2', '_blank', 'noopener'],
        ['Pi', 'https://en.wikipedia.org/wiki/Pi_(number)', '_blank', 'noopener'],
        ['a_b 1/2', 'https://e.com/a_b/1/2', '_blank', 'noopener'],
      ],
    );
    expect(box.textContent).toContain('[this](javascript:alert(1))');
  });

  test('tutor answer: --- is a line across and > a quote, with its math laid out', () => {
    const box = drawn('The answer is 2.\n\n---\n\nNext question.\n> **Tip:** remember 1/2\n> and 3/4');
    expect(box.querySelector('hr')).not.toBeNull();
    expect(box.textContent).not.toMatch(/---|>/);
    const quote = box.querySelector('blockquote')!;
    expect(quote.querySelector('b')).toHaveTextContent(/^Tip:$/);
    expect(quote.querySelectorAll('.frac')).toHaveLength(2);
  });

  test('tutor answer: a list inside a list stays inside it', () => {
    const box = drawn('1. First\n   - sub a\n   - sub b\n2. Second\n\n- outer\n  - inner\n- outer2');
    expect(box.querySelectorAll('ol')).toHaveLength(1);
    const ol = box.querySelector('ol')!;
    expect(ol.querySelectorAll(':scope > li')).toHaveLength(2);
    expect([...ol.querySelectorAll(':scope > li > ul > li')].map((li) => li.textContent)).toEqual(['sub a', 'sub b']);
    const ul = box.querySelector(':scope > ul')!;
    expect(ul.querySelectorAll(':scope > li')).toHaveLength(2);
    expect(ul.querySelector(':scope > li > ul > li')).toHaveTextContent(/^inner$/);
  });
});

describe('copying', () => {
  /** select all of el and copy it, as a learner does: what reaches the clipboard */
  const copy = (el: Element) => {
    const sel = document.getSelection()!,
      range = document.createRange();
    sel.removeAllRanges();
    range.selectNodeContents(el);
    sel.addRange(range);
    const data: Record<string, string> = {};
    const ev = new Event('copy', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'clipboardData', { value: { setData: (t: string, v: string) => (data[t] = v) } });
    el.dispatchEvent(ev);
    sel.removeAllRanges();
    return data;
  };

  test('tutor answer: copying its math gives the math written on one line', () => {
    const page = document.createElement('div');
    page.className = 'ai-page';
    page.innerHTML = `<div class="ai-msg bot"><div class="bubble">${TUTOR.render('y = (x+1)/(x-1), x^2 + 2^10, √(x+1) and x_1')}</div></div>`;
    document.body.appendChild(page);
    expect(copy(page.querySelector('.bubble')!)['text/plain']).toBe('y = (x+1)/(x-1), x^2 + 2^10, √(x+1) and x_1');
    page.remove();
  });

  test('tutor answer: copying outside the tutor is left to the browser', () => {
    const other = document.createElement('div');
    other.innerHTML = TUTOR.render('x^2');
    document.body.appendChild(other);
    expect(copy(other)).toEqual({});
    other.remove();
  });
});
