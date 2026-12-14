// Solving, simplifying and factoring step by step: linear equations and inequalities, quadratics, factoring, and
// the step checker page showing the steps.
import { within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { go, text, user } from '../helpers/index.ts';

const St = STEPS;
/** an answer as plain text: powers as ^2, tags gone */
const plainA = (r: { answer?: unknown }) =>
  String(r.answer)
    .replace(/<sup>(\d+)<\/sup>/g, '^$1')
    .replace(/<[^>]+>/g, '');

test('solver: linear equations and inequalities, with fractions and a flipped sign', () => {
  expect(plainA(St.solve('3(x − 2) = x + 4'))).toBe('x = 5');
  expect(plainA(St.solve('x/2 + 1/3 = 5/6'))).toBe('x = 1');
  expect(plainA(St.solve('−2x + 3 < 9'))).toBe('x > −3');
  expect(plainA(St.solve('2x + 1 = 2x + 3'))).toBe('No solution.');
});

test('solver: quadratics by factoring or the formula, every step shown with a check', () => {
  expect(plainA(St.solve('x² − 5x + 6 = 0'))).toBe('x = 3 or x = 2');
  expect(plainA(St.solve('2x² + 3x − 4 = 0'))).toMatch(/√41/);
  expect(plainA(St.solve('x^2 + 4 = 0'))).toBe('No real solution.');
  expect(St.solve('3(x − 2) = x + 4').steps).toHaveLength(6);
});

test('solver: simplifying and factoring, including difference of squares and a cubic', () => {
  expect(plainA(St.simplify('(x + 3)(x − 2)'))).toBe('x^2 + x − 6');
  expect(plainA(St.factor('6x² + 11x − 10'))).toBe('(3x − 2)(2x + 5)');
  expect(plainA(St.factor('x³ − 6x² + 11x − 6'))).toBe('(x − 1)(x − 3)(x − 2)');
  expect(plainA(St.factor('4x² − 9'))).toBe('(2x − 3)(2x + 3)');
  expect(plainA(St.factor('x^2 + x + 1'))).toMatch(/can’t be factored/);
});

test('solver: the step checker page shows the steps', async () => {
  await go('#/steps');
  await user.click(within(document.getElementById('sv-try')!).getByRole('button', { name: '2x + 5 = 17' }));
  const out = document.getElementById('sv-out')!;
  expect(out.querySelectorAll('.sv-steps li').length).toBeGreaterThanOrEqual(4);
  expect(text(out.querySelector('.sv-answer'))).toMatch(/x = 6/);
});
