// Reading answers and checking them: numbers in every form, text with accents, choices; and that a question is
// rebuilt exactly from its skill and seed.
import { describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';

const A = ACADEMY;
const P = A.parseNumber;
/** a question made by hand: only what checking reads */
const question = (q: Partial<Question>): Question => ({ prompt: '', hints: [], type: 'number', answer: 0, ...q });

test('content loaded: every course and skill', () => {
  expect(A.courses.length).toBeGreaterThanOrEqual(1);
  expect(Object.keys(A.skills).filter((id) => A.whereIs(id)).length).toBeGreaterThanOrEqual(10);
});

describe('parseNumber', () => {
  test('parseNumber: integers, minus signs, decimals', () => {
    expect([P('12'), P('-3'), P('−3'), P(' 4.50 ')]).toEqual([12, -3, -3, 4.5]);
  });
  test('parseNumber: fractions and mixed numbers', () => {
    expect([P('3/4'), P('-1/2'), P('1 1/2'), P('-2 1/4')]).toEqual([0.75, -0.5, 1.5, -2.25]);
  });
  test('parseNumber: %, $, commas and degrees are stripped', () => {
    expect([P('75%'), P('$1,250.50'), P('45°')]).toEqual([75, 1250.5, 45]);
  });
  test('parseNumber: nonsense is NaN', () => {
    for (const s of ['abc', '', '1/0', '3 4']) expect(P(s), s).toBeNaN();
  });
});

test('normText: case, accents, punctuation, spacing', () => {
  expect(A.normText('¿Cómo estás?')).toBe('como estas');
  expect(A.normText('  Él   HABLA. ')).toBe('el habla');
});

describe('check', () => {
  test('check: number answers accept equivalent forms', () => {
    const q = question({ type: 'number', answer: 0.75 });
    expect(A.check(q, '3/4').correct).toBe(true);
    expect(A.check(q, '0.75').correct).toBe(true);
    expect(A.check(q, '0.7').correct).toBe(false);
    expect(A.check(q, 'x').unreadable).toBe(true);
  });
  test('check: tolerance', () => {
    const q = question({ type: 'number', answer: 31.4, tolerance: 0.05 });
    expect(A.check(q, '31.42').correct).toBe(true);
    expect(A.check(q, '31.5').correct).toBe(false);
  });
  test('check: text answers, alternates, empty', () => {
    const q = question({ type: 'text', answer: 'hablamos', accept: ['nosotros hablamos'] });
    expect(A.check(q, 'Hablamos').correct).toBe(true);
    expect(A.check(q, 'nosotros hablamos').correct).toBe(true);
    expect(A.check(q, 'hablan').correct).toBe(false);
    expect(A.check(q, '').correct).toBe(false);
  });
  test('check: choice by index or by text', () => {
    const q = A.question('math7.proportional-table', 'x');
    expect(A.check(q, q.answerIndex).correct).toBe(true);
    expect(A.check(q, q.answer).correct).toBe(true);
    expect(A.check(q, (q.answerIndex! + 1) % q.choices!.length).correct).toBe(false);
  });
});

test('fixAngles: loose inequality signs become entities, tags survive', () => {
  expect(A.fixAngles('<i>x</i> < 4 and y > 2')).toBe('<i>x</i> &lt; 4 and y &gt; 2');
});

test('questions are deterministic from (skill, seed)', () => {
  const q1 = A.question('math7.add-negatives', 'seed-1');
  const q2 = A.question('math7.add-negatives', 'seed-1');
  const q3 = A.question('math7.add-negatives', 'seed-2');
  expect(JSON.stringify(q1)).toBe(JSON.stringify(q2));
  expect(q1.prompt).not.toBe(q3.prompt);
});
