// Procademy redoes the calculations in the tutor's answers (TUTORUI.checkCalcs): every "this = that" with numbers
// is worked out again, and a slip is flagged with Procademy's result. These are the lines a tutor really writes:
// right math must never be flagged, a piece the scan can't see whole is left alone, and a slip is still caught.
import { describe, expect, test } from 'vitest';

const UI = TUTORUI;

/** what Procademy checked in an answer: [text, ok] for each line */
const checked = (s: string) => UI.checkCalcs(s).map((x) => [x.text, x.ok]);
/** the lines Procademy flags in an answer, with what it gets for each */
const flagged = (s: string) =>
  UI.checkCalcs(s)
    .filter((x) => !x.ok)
    .map((x) => [x.text, x.right]);
/** the line Procademy reads under an answer */
const summary = (content: string) => {
  const d = document.createElement('div');
  d.innerHTML = UI.checksHtml(UI.verify({ role: 'assistant', content }, null));
  return d.querySelector('summary')?.textContent ?? '';
};

describe('right math is not flagged', () => {
  test('tutor calc check: a full stop ends a sentence, so 4. 4 + 1 isn’t read as 4 × 4 + 1', () => {
    expect(checked('2 + 2 = 4. 4 + 1 = 5.')).toEqual([
      ['2 + 2 = 4', true],
      ['4 + 1 = 5', true],
    ]);
    expect(checked('First, 3 × 4 = 12. 12 + 5 = 17.')).toEqual([
      ['3 × 4 = 12', true],
      ['12 + 5 = 17', true],
    ]);
    expect(checked('It costs 5. 5 × 3 = 15')).toEqual([['5 × 3 = 15', true]]);
  });

  test('tutor calc check: a list’s numbers and bullets aren’t part of the math (2. 3 + 4 = 7, - 2 + 2 = 4)', () => {
    expect(checked('2. 3 + 4 = 7\n3. 12 ÷ 4 = 3')).toEqual([
      ['3 + 4 = 7', true],
      ['12 ÷ 4 = 3', true],
    ]);
    expect(checked('- 2 + 2 = 4\n- 3 × 4 = 12')).toEqual([
      ['2 + 2 = 4', true],
      ['3 × 4 = 12', true],
    ]);
    expect(checked('1. **3 × 4 = 12.** Then add 5.')).toEqual([['3 × 4 = 12', true]]);
    expect(flagged('1) 3 + 4 = 8')).toEqual([['3 + 4 = 8', '7']]);
  });

  test('tutor calc check: a step with a variable in it isn’t checked as if the numbers were all of it', () => {
    for (const s of [
      '1. **Subtract 5 from both sides.** 2x + 5 - 5 = 13 - 5, so 2x = 8.',
      '2x/2 = 8/2',
      '3x ÷ 3 = 12 ÷ 3',
      'x - 3 + 3 = 5 + 3',
      'x^2 + 3^2 = 25',
      'e^0 + 1 = 2',
      '2 times 3 + 4 = 10',
      '7 minus 3 + 1 = 5',
    ])
      expect(checked(s)).toEqual([]);
    expect(checked('3(x + 2) = 3(5 + 2) = 21')).toEqual([['3(5 + 2) = 21', true]]);
    expect(checked('2x^2 = 2(3)^2 = 18')).toEqual([['2(3)^2 = 18', true]]);
    expect(checked('A = bh/2 = 6 × 4/2 = 12')).toEqual([['6 × 4/2 = 12', true]]);
  });

  test('tutor calc check: f(2), P(5), sin(30) and log_2(8) aren’t read as the number in brackets', () => {
    expect(checked('f(2) = 2(2) + 3 = 7')).toEqual([['2(2) + 3 = 7', true]]);
    for (const s of [
      'g(3) = 3^2 + 1',
      'P(5) = 1/6',
      'cos(60) = 1/2',
      'sin(π/6) = 1/2',
      'log_2(8) = 3',
      'log_10(1000) = 3',
      'sin^2(30) + cos^2(30) = 1',
      'abs(-3) + 1 = 4',
    ])
      expect(checked(s)).toEqual([]);
  });

  test('tutor calc check: powers written small (3², 10⁻³) are powers', () => {
    expect(checked('b² - 4ac = (-3)² - 4(1)(2) = 9 - 8 = 1')).toEqual([
      ['(-3)^2 - 4(1)(2) = 9 - 8', true],
      ['9 - 8 = 1', true],
    ]);
    expect(checked('3² + 2 × 4 = 9 + 8 = 17').every((x) => x[1])).toBe(true);
    expect(checked('2³ = 8')).toEqual([['2^3 = 8', true]]);
    expect(checked('10 − 2² = 6')).toEqual([['10 - 2^2 = 6', true]]);
    expect(checked('10⁻³ = 0.001')).toEqual([['10^(-3) = 0.001', true]]);
    expect(flagged('2³ = 9')).toEqual([['2^3 = 9', '8']]);
  });

  test('tutor calc check: π is part of the calculation (π × 5^2 = 78.5)', () => {
    expect(checked('π × 5^2 = 78.5')).toEqual([['π × 5^2 = 78.5', true]]);
    expect(checked('V = (4/3)π(3)^3 = 36π')).toEqual([['(4/3)π(3)^3 = 36π', true]]);
    expect(flagged('π × 5^2 = 75')).toEqual([['π × 5^2 = 75', '78.539816']]);
  });

  test('tutor calc check: a cube root is a cube root (³√27, ∛27, cbrt(27))', () => {
    expect(checked('³√27 = 3')).toEqual([['∛27 = 3', true]]);
    expect(checked('³√8 = 2')).toEqual([['∛8 = 2', true]]);
    expect(checked('∛27 + 1 = 4')).toEqual([['∛27 + 1 = 4', true]]);
    expect(checked('cbrt(27) + 1 = 4')).toEqual([['∛(27) + 1 = 4', true]]);
    expect(checked('⁴√16 = 2')).toEqual([]);
    expect(flagged('∛27 = 4')).toEqual([['∛27 = 4', '3']]);
  });

  test('tutor calc check: dividing by a fraction divides by all of it (3/4 ÷ 1/2 = 3/2)', () => {
    for (const s of [
      '3/4 ÷ 1/2 = 3/2',
      '2 ÷ 1/2 = 4',
      '6 ÷ 1/3 = 18',
      '1/2 ÷ 1/4 = 2',
      '4 ÷ 2/3 = 4 × 3/2 = 6',
      '2 1/2 ÷ 1/2 = 5',
      '(3)/(4) ÷ (1)/(2) = (3)/(2)',
      '6 ÷ 2(1 + 2) = 9',
    ]) {
      const got = checked(s);
      expect(got.length).toBeGreaterThan(0);
      expect(got.every((x) => x[1])).toBe(true);
    }
    expect(flagged('3/4 ÷ 1/2 = 3/8')).toEqual([['3/4 ÷ 1/2 = 3/8', '3/2']]);
  });

  test('tutor calc check: every comma in 1,000,000 is a thousands comma', () => {
    expect(checked('10^6 = 1,000,000')).toEqual([['10^6 = 1000000', true]]);
    expect(checked('3 × 10^8 = 300,000,000')).toEqual([['3 × 10^8 = 300000000', true]]);
    expect(checked('1234567 × 8901 = 10,988,880,867')).toEqual([['1234567 × 8901 = 10988880867', true]]);
    expect(checked('12,345,678 + 1 = 12,345,679')).toEqual([['12345678 + 1 = 12345679', true]]);
  });

  test('tutor calc check: a percent is a percent (3/4 = 75%, 15% of 200)', () => {
    expect(checked('3/4 = 75%')).toEqual([['3/4 = 75%', true]]);
    expect(checked('1/2 = 50% and 1/3 = 33.3%')).toEqual([
      ['1/2 = 50%', true],
      ['1/3 = 33.3%', true],
    ]);
    expect(checked('15% of 200 = 0.15 × 200 = 30')).toEqual([
      ['15/100 × 200 = 0.15 × 200', true],
      ['0.15 × 200 = 30', true],
    ]);
    expect(checked('(60 - 50)/50 × 100 = 20%')).toEqual([['(60 - 50)/50 × 100 = 20%', true]]);
    expect(flagged('3/4 = 70%')).toEqual([['3/4 = 70%', '75%']]);
  });

  test('tutor calc check: a right side that goes on into a letter (3 × 4 = 2n, = 10 - x) is left alone', () => {
    for (const s of ['3 × 4 = 2n', '5 + 7 = 3x, so x = 4', '4 + 8 = 4x', '3 + 4 = 10 - x'])
      expect(checked(s)).toEqual([]);
  });

  test('tutor calc check: ½ and 3½ are fractions', () => {
    expect(checked('A = ½ × 6 × 4 = 12')).toEqual([['1/2 × 6 × 4 = 12', true]]);
    expect(checked('7/2 = 3½')).toEqual([['7/2 = 3 1/2', true]]);
    expect(checked('1½ + 1 + 1 = 3½')).toEqual([['1 1/2 + 1 + 1 = 3 1/2', true]]);
  });

  test('tutor calc check: 3!, [ ], ⋅, ⁄ and a no-break space are read; …, ⋯ and |x| don’t leave a tail to check', () => {
    expect(checked('3! × 2 + 1 = 13')).toEqual([['3! × 2 + 1 = 13', true]]);
    expect(checked('5! = 120')).toEqual([['5! = 120', true]]);
    expect(checked('[8 − 2] ÷ 3 + 1 = 3')).toEqual([['(8 - 2) ÷ 3 + 1 = 3', true]]);
    expect(checked('2 ⋅ 3 + 1 = 7 and 2 ∙ 3 + 1 = 7')).toEqual([
      ['2 × 3 + 1 = 7', true],
      ['2 × 3 + 1 = 7', true],
    ]);
    expect(checked('3⁄4 + 1 = 7⁄4')).toEqual([['3/4 + 1 = 7/4', true]]);
    expect(checked('2\u00a0+ 3 × 4 = 14')).toEqual([['2 + 3 × 4 = 14', true]]);
    expect(checked('Great job! 2 + 2 = 4!')).toEqual([['2 + 2 = 4', true]]);
    for (const s of ['|−8| ÷ 2 + 1 = 5', '1 + 2 + … + 99 + 100 = 5050', '1 + 2 + ⋯ + 99 + 100 = 5050'])
      expect(checked(s)).toEqual([]);
  });

  test('tutor calc check: x for times works next to a bracket (2 x (3 + 4) = 14)', () => {
    expect(checked('2 x (3 + 4) = 14')).toEqual([['2×(3 + 4) = 14', true]]);
    expect(checked('(2 + 3) x 4 + 1 = 21')).toEqual([['(2 + 3)×4 + 1 = 21', true]]);
  });

  test('tutor calc check: half of a bracket isn’t compared (a midpoint, the slope formula)', () => {
    expect(checked('Midpoint = ((2 + 4)/2, (3 + 5)/2) = (3, 4)')).toEqual([]);
    expect(checked('m = (y2 - y1)/(x2 - x1) = (7 - 3)/(4 - 2) = 2')).toEqual([['(7 - 3)/(4 - 2) = 2', true]]);
    expect(checked('m = (y_2 - y_1)/(x_2 - x_1) = (7 - 3)/(4 - 2) = 2')).toEqual([['(7 - 3)/(4 - 2) = 2', true]]);
  });

  test('tutor calc check: ratios and clock times aren’t read as math (6:4 = 3:2, 1:30)', () => {
    expect(checked('6:4 = (6÷2):(4÷2) = 3:2')).toEqual([]);
    expect(checked('1:30 + 2 = 3:30')).toEqual([]);
    expect(checked('At 2:30, 2 + 3 = 5')).toEqual([['2 + 3 = 5', true]]);
  });

  test('tutor calc check: a division with a remainder is checked as one (17 ÷ 5 = 3 R 2)', () => {
    expect(checked('17 ÷ 5 = 3 R 2')).toEqual([['17 ÷ 5 = 3 R 2', true]]);
    expect(checked('17 ÷ 5 = 3 remainder 2')).toEqual([['17 ÷ 5 = 3 R 2', true]]);
    expect(flagged('17 ÷ 5 = 3 R 1')).toEqual([['17 ÷ 5 = 3 R 1', '3 R 2']]);
  });

  test('tutor calc check: sqrt without a bracket keeps its root (sqrt 16 + 9 = 13)', () => {
    expect(checked('sqrt 16 + 9 = 13')).toEqual([['√16 + 9 = 13', true]]);
    expect(flagged('sqrt 16 + 9 = 5')).toEqual([['√16 + 9 = 5', '13']]);
  });

  test('tutor calc check: a number that ends a phrase (half of 10, the sum of 3 and 4) isn’t the left side', () => {
    expect(checked('half of 10 = 10/2 = 5')).toEqual([['10/2 = 5', true]]);
    expect(checked('The sum of 3 and 4 = 3 + 4 = 7')).toEqual([['3 + 4 = 7', true]]);
  });

  test('tutor calc check: a remark in brackets beside a line doesn’t hide it (3 × 4 = 13 (four groups))', () => {
    expect(UI.checkCalcs('3 × 4 = 13 (four groups of three). Then 13 + 1 = 14.')).toEqual([
      { text: '3 × 4 = 13', ok: false, right: '12' },
      { text: '13 + 1 = 14', ok: true, right: '14' },
    ]);
    expect(summary('3 × 4 = 13 (four groups of three). Then 13 + 1 = 14.')).toMatch(/one doesn’t match/);
    expect(flagged('(Step 1) 3 + 4 = 8')).toEqual([['3 + 4 = 8', '7']]);
    expect(checked('2 + 2 = 4 (2 + 2 is 4)')).toEqual([['2 + 2 = 4', true]]);
  });

  test('tutor calc check: numbers side by side aren’t multiplied (1 000 × 3, 2**3)', () => {
    expect(checked('1 000 × 3 = 4 000')).toEqual([]);
    expect(checked('In Python, 2**3 + 1 = 9')).toEqual([]);
  });

  test('tutor calc check: a struck-through mistake and a range (1990–2000) aren’t flagged', () => {
    expect(checked('~~2 + 2 = 5~~ 2 + 2 = 4')).toEqual([['2 + 2 = 4', true]]);
    expect(checked('The years 1990–2000 = 10 years')).toEqual([]);
    expect(checked('5 – 3 = 2')).toEqual([['5 - 3 = 2', true]]);
  });
});

describe('rounding and size', () => {
  test('tutor calc check: a repeating decimal is right however it is written (0.666..., 0.6̅, 0.333⋯)', () => {
    expect(checked('2/3 = 0.666...')).toEqual([['2/3 = 0.666...', true]]);
    expect(checked('1/6 = 0.1666...')).toEqual([['1/6 = 0.1666...', true]]);
    expect(checked('2/3 = 0.6̅')).toEqual([['2/3 = 0.666666...', true]]);
    expect(checked('1/6 = 0.16̅')).toEqual([['1/6 = 0.1666666...', true]]);
    expect(checked('1/7 = 0.1̅4̅2̅8̅5̅7̅')).toEqual([['1/7 = 0.142857...', true]]);
    expect(checked('1/3 = 0.333⋯')).toEqual([['1/3 = 0.333...', true]]);
    expect(flagged('2/3 = 0.555...')).toEqual([['2/3 = 0.555...', '0.666667']]);
  });

  test('tutor calc check: an exact side written again with rounded decimals passes (√2 × 3 = 1.41 × 3)', () => {
    expect(checked('√2 × 3 = 1.41 × 3 = 4.23')).toEqual([
      ['√2 × 3 = 1.41 × 3', true],
      ['1.41 × 3 = 4.23', true],
    ]);
    expect(checked('1/3 + 1/2 = 0.33 + 0.5 = 0.83')).toEqual([
      ['1/3 + 1/2 = 0.33 + 0.5', true],
      ['0.33 + 0.5 = 0.83', true],
    ]);
    expect(checked('1/3 = .33')).toEqual([['1/3 = .33', true]]);
    expect(flagged('√2 × 3 = 1.41 × 4').map((x) => x[0])).toEqual(['√2 × 3 = 1.41 × 4']);
  });

  test('tutor calc check: a slip in a very small number is caught (1.6 × 10^-19 × 2 isn’t 3.2 × 10^-15)', () => {
    expect(flagged('1.6 × 10^-19 × 2 = 3.2 × 10^-15')).toHaveLength(1);
    expect(flagged('2 × 10^-10 = 5 × 10^-10')).toHaveLength(1);
    expect(checked('1.6 × 10^-19 × 2 = 3.2 × 10^-19')).toEqual([['1.6 × 10^-19 × 2 = 3.2 × 10^-19', true]]);
  });

  test('tutor calc check: a whole-number answer has to be exact, however large', () => {
    expect(flagged('1234567 × 8901 = 10988880872')).toEqual([['1234567 × 8901 = 10988880872', '10988880867']]);
    expect(checked('1234567 × 8901 = 10988880867')).toEqual([['1234567 × 8901 = 10988880867', true]]);
    expect(checked('123456 × 7891 = 974191296')).toEqual([['123456 × 7891 = 974191296', true]]);
  });

  test('tutor calc check: a rounded decimal has to be rounded correctly (0.5 × 0.5 is 0.3, not 0.2)', () => {
    expect(flagged('0.5 × 0.5 = 0.2')).toEqual([['0.5 × 0.5 = 0.2', '0.25']]);
    expect(flagged('1.5 × 1.5 = 2.2')).toEqual([['1.5 × 1.5 = 2.2', '2.25']]);
    expect(flagged('2.01 × 0.5 = 1.00')).toHaveLength(1);
    for (const s of [
      '0.5 × 0.5 = 0.3',
      '1.5 × 1.5 = 2.3',
      '2.01 × 0.5 = 1.01',
      '3.14 × 2.5^2 = 19.63',
      '1000(1.05)^3 = 1157.63',
      '0.33 = 1/3',
      '-1/3 = -0.33',
    ])
      expect(checked(s)).toEqual([[s, true]]);
  });

  test('tutor calc check: a value the answer says is rounded is checked as rounded (100/3 = 33, rounded)', () => {
    expect(checked('100/3 = 33 rounded to the nearest whole number')).toEqual([['100/3 = 33', true]]);
    expect(checked('100/3 = 33 (rounded)')).toEqual([['100/3 = 33', true]]);
    expect(flagged('100/3 = 34 (rounded)')).toHaveLength(1);
  });
});

describe('what Procademy reports', () => {
  test('tutor calc check: a slip after the first 12 lines is still shown, and the summary says so', () => {
    const answer = [...Array(12)].map((_, i) => `${i + 1} + 1 = ${i + 2}`).join('\n') + '\n7 × 8 = 54';
    const lines = UI.checkCalcs(answer);
    expect(lines).toHaveLength(12);
    expect(lines.filter((x) => !x.ok)).toEqual([{ text: '7 × 8 = 54', ok: false, right: '56' }]);
    expect(summary(answer)).toMatch(/12 calculations in this answer: one doesn’t match/);
  });

  test('tutor calc check: when every calculation is right, nothing is said under the answer', () => {
    expect(UI.checksHtml(UI.verify({ role: 'assistant', content: '2 + 2 = 4 and 3 × 4 = 12' }, null))).toBe('');
  });

  test('tutor calc check: Procademy’s result is for the side with the work (12 = 3 × 5: it gets 15)', () => {
    expect(flagged('12 = 3 × 5')).toEqual([['12 = 3 × 5', '15']]);
    expect(flagged('3 × 4 = 12 = 2 × 5')).toEqual([['12 = 2 × 5', '10']]);
  });

  test('tutor calc check: Procademy’s result reads well, large or small (6.02 × 10^24, not 6.019999999999999e+24)', () => {
    expect(flagged('6.02 × 10^23 × 10 = 6.02 × 10^25')).toEqual([['6.02 × 10^23 × 10 = 6.02 × 10^25', '6.02 × 10^24']]);
    expect(flagged('10^21 = 10^22')).toEqual([['10^21 = 10^22', '1 × 10^21']]);
    expect(flagged('2^-20 = 1/1000000')).toEqual([['2^-20 = 1/1000000', '9.536743 × 10^-7']]);
    expect(flagged('1.6 × 10^-19 × 2 = 3.2 × 10^-15')).toEqual([['1.6 × 10^-19 × 2 = 3.2 × 10^-15', '3.2 × 10^-19']]);
    expect(flagged('1/7 = 0.14285715')).toEqual([['1/7 = 0.14285715', '0.1428571429']]);
    expect(flagged('0.1 + 0.2 = 0.4')).toEqual([['0.1 + 0.2 = 0.4', '0.3']]);
  });
});

describe('a guard set', () => {
  test('tutor calc check: right lines a tutor writes are checked and pass', () => {
    for (const s of [
      '2 + 2 = 4',
      '12 ÷ 4 = 3',
      '2(3) + 1 = 7',
      '6/2(1+2) = 9',
      '2^-1 = 0.5',
      '2^(1/2) = √2',
      '10^3 = 1,000',
      '5^0 = 1',
      '1/3 = 0.33',
      '22/7 = 3.14',
      '0.25 × 80 = 20',
      '2 1/2 + 1 1/2 = 4',
      '3/4 ÷ 1/2 = 3/4 × 2/1 = 6/4 = 3/2 = 1 1/2',
      '2 X 3 = 6',
      '2·3 = 6',
      '2 * 3 = 6',
      '2x3 = 6',
      '√16 = 4',
      '√(9) + √(16) = 7',
      'sqrt(4^2 - 4(-3)(1)) = √(28)',
      '−5 + 3 = −2',
      '-3^2 = -9',
      '(-3)^2 = 9',
      '4 − (−3) = 7',
      '2.5 × 4 = 10.0',
      '0.1 + 0.2 = 0.3',
      '1/2 + 1/3 = 3/6 + 2/6 = 5/6',
      '2/3 × 3/4 = 6/12 = 1/2',
      '1 1/2 × 2 2/3 = 3/2 × 8/3 = 24/6 = 4',
      '3 1/4 − 1 3/4 = 1 2/4 = 1 1/2',
      '√50 = 7.07',
      '27^(1/3) = 3',
      '(-8)^(1/3) = -2',
      '3² + 4² = 9 + 16 = 25',
      'Step 2: 3 + 4 = 7',
      '| 3 × 4 = 12 | 12 |',
      '**2 + 2** = **4**',
      '*3 + 4 = 7*',
      'y = 3/4x + 2 → 3/4(8) + 2 = 8',
      'When x = 2: 3(2)^2 - 2 = 10',
      'Check: 2(4) + 3 = 11 ✓',
      'C = 2π(5) = 10π',
      'Area = 5 × 3 = 15 square units',
      '45 min = 45/60 = 3/4 h',
      'Ratio 2:3 means 2 + 3 = 5 parts, so 40 ÷ 5 = 8',
      'x = 4 + 3 = 7',
      '2^3 = 2 × 2 × 2 = 8',
      'That means 3 × 4 = 12! Next, 12 + 1 = 13.',
      '12 × 3 = 36',
    ]) {
      const got = UI.checkCalcs(s);
      expect(got.length, s).toBeGreaterThan(0);
      expect(
        got.filter((x) => !x.ok),
        s,
      ).toEqual([]);
    }
  });

  test('tutor calc check: lines it can’t check are left alone, not flagged', () => {
    for (const s of [
      '22/7 ≈ 3.14',
      '2x + 3 = 11',
      '3:4 = 6:8',
      'square root of 16 = 4',
      '5 m × 3 m = 15 m²',
      '90° + 45° = 135°',
      '|−3| = 3',
      '3 ± 2 = 5 or 1',
      'y - 3 = 2(x - 1)',
      'x = (5 ± √(25 - 24))/2 = (5 ± 1)/2',
      '50% = 0.5',
      '5 — 3 = 2',
    ])
      expect(flagged(s), s).toEqual([]);
  });

  test('tutor calc check: wrong lines are still flagged', () => {
    for (const s of [
      '2 + 2 = 5',
      '7 × 8 = 54',
      '2/3 × 3/4 = 1/3',
      '0.2 × 0.3 = 0.6',
      '√16 = 5',
      'sqrt(16) = 5',
      '3/4 + 1/4 = 4/8',
      '2^3 = 6',
      '-3 + 5 = -2',
      '1/2 + 1/3 = 2/5',
      '(2 + 3) × 4 = 14',
      '6 ÷ 1/2 = 3',
      '3 × 10^8 = 30,000,000',
      '1/4 = 0.2',
      '2/3 = 0.6',
      '25% of 80 = 25',
      '5! = 100',
      '2 1/2 + 1 1/2 = 3',
      '2. 3 + 4 = 8',
      '- 2 + 2 = 5',
    ])
      expect(flagged(s).length, s).toBe(1);
  });
});
