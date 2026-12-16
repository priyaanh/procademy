/* More of the tutor's math laid out right (src/tutor/math-text.ts, after issue #15): a power on a fraction's bottom
   stays on the bottom, a fraction in a power is written on one line, every power and subscript rises or drops
   (brackets inside, negative and Unicode minus included), a minus sign stays on its line with its fraction, numbers
   with thousands separators, roots and Greek letters make fractions too, and 24/7 or a date stays as written. */
import { describe, expect, test } from 'vitest';
import { mathText } from '../../src/tutor/math-text.ts';

/** the HTML as a reader sees it: [a over b], √[x], x^{2}, x_{1}, and «…» for what is kept on one line */
function read(s: string): string {
  const html = mathText(s);
  const out: string[] = [];
  const open: string[] = [];
  const tag = /<(\/?)(\w+)([^>]*)>|([^<]+)/g;
  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    if (m[4] !== undefined) {
      if (!open.includes('hidden')) out.push(m[4]);
      continue;
    }
    const cls = /class="([^"]*)"/.exec(m[3]!)?.[1] || m[2]!;
    if (m[1]) {
      const was = open.pop();
      if (was === 'frac' || was === 'rad' || was === 'sup' || was === 'sub')
        out.push(was === 'rad' ? ']' : was === 'frac' ? ']' : '}');
      else if (was === 'nowrap') out.push('»');
      continue;
    }
    const kind = /visually-hidden/.test(cls) ? 'hidden' : cls;
    open.push(kind);
    if (kind === 'frac') out.push('[');
    else if (kind === 'den') out.push(' over ');
    else if (kind === 'rad') out.push('[');
    else if (kind === 'sup') out.push('^{');
    else if (kind === 'sub') out.push('_{');
    else if (kind === 'nowrap') out.push('«');
  }
  return out.join('');
}

describe('a power on the bottom of a fraction', () => {
  test('stays on the bottom, brackets kept', () => {
    expect(read('2/x^2')).toBe('[2 over x^{2}]');
    expect(read('5/(x+1)^2')).toBe('[5 over (x+1)^{2}]');
    expect(read('(a+b)/2^3 and 1/2^n')).toBe('[a+b over 2^{3}] and [1 over 2^{n}]');
  });

  test('a unit with a power still stays as written', () => {
    expect(read('9.8 m/s^2 and a/b^2')).toBe('9.8 m/s^{2} and a/b^{2}');
  });
});

describe('a fraction in a power', () => {
  test('is written on one line, so 2^(3/4) can’t read as 2 and 3 quarters', () => {
    expect(read('x^(1/2) and 2^(3/4)')).toBe('x^{1/2} and 2^{3/4}');
    expect(read('x^(-1/2) and e^((x+1)/2)')).toBe('x^{-1/2} and e^{(x+1)/2}');
    expect(mathText('x^(1/2)')).not.toMatch(/<sup>[\s\S]*class="frac"/);
  });
});

describe('powers', () => {
  test('a negative letter or a Unicode minus rises too', () => {
    expect(read('x^-n and 2^-n and 10^-x')).toBe('x^{-n} and 2^{-n} and 10^{-x}');
    expect(read('10^−3 and x^−2')).toBe('10^{−3} and x^{−2}');
  });

  test('what is in the brackets rises too, brackets inside included', () => {
    expect(read('e^(-x^2/2)')).toBe('e^{-x^{2}/2}');
    expect(read('e^(-(x-μ)^2/(2σ^2))')).toBe('e^{-(x-μ)^{2}/(2σ^{2})}');
    expect(read('2^(2^3)')).toBe('2^{2^{3}}');
  });

  test('x^-1/2 is x to the power -1, over 2, with no caret left', () => {
    expect(read('x^-1/2')).toBe('x^{-1}/2');
  });
});

describe('subscripts', () => {
  test('drop: x_1, a_n, x_(n+1), log_2 and chemical formulas', () => {
    expect(read('x_1 + x_10 = a_n')).toBe('x_{1} + x_{10} = a_{n}');
    expect(read('x_(n+1)')).toBe('x_{n+1}');
    expect(read('H_2O, CO_2 and log_2 8')).toBe('H_{2}O, CO_{2} and log_{2} 8');
  });

  test('words joined with an underscore stay as written', () => {
    expect(read('my_var, snake_case_name, file_1 and x_val')).toBe('my_var, snake_case_name, file_1 and x_val');
    expect(read('C:\\my_files\\a_b and me@a_b.org')).toBe('C:\\my_files\\a_b and me@a_b.org');
  });
});

describe('a minus sign before a fraction', () => {
  test('is kept on the same line as the fraction', () => {
    expect(read('the slope is -3/4')).toBe('the slope is «-[3 over 4]»');
    expect(read('so −(x+1)/2 and ±1/2')).toBe('so «−[x+1 over 2]» and «±[1 over 2]»');
  });
});

describe('thousands separators', () => {
  test('a number with commas is one side of the fraction', () => {
    expect(read('1,000/12 and 12/1,000')).toBe('[1,000 over 12] and [12 over 1,000]');
  });
});

describe('roots and Greek letters', () => {
  test('make fractions too', () => {
    expect(read('√2/2, sqrt(3)/2 and 1/√2')).toBe('[√[2] over 2], [√[3] over 2] and [1 over √[2]]');
    expect(read('π/4, 2π/3 and θ/2')).toBe('[π over 4], [2π over 3] and [θ over 2]');
  });
});

describe('a slash that is not a fraction', () => {
  test('24/7 stays as written, unless it is part of the math', () => {
    expect(read('Help is open 24/7 for you.')).toBe('Help is open 24/7 for you.');
    expect(read('So x = 24/7.')).toBe('So x = [24 over 7].');
  });

  test('a month and day stay as written where the sentence is about a date', () => {
    expect(read('Christmas is on 12/25. Then 12/25 of the money is left.')).toBe(
      'Christmas is on 12/25. Then [12 over 25] of the money is left.',
    );
    expect(read('The project is due 5/12.')).toBe('The project is due 5/12.');
  });
});
