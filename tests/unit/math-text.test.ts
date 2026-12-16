/* Math that reads like math in the tutor's answers (src/tutor/math-text.ts, issue #15): fractions stack, roots get
   their bar over everything in their brackets, powers rise; dates, units and words with a slash stay as written. */
import { describe, expect, test } from 'vitest';
import { mathText } from '../../src/tutor/math-text.ts';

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
