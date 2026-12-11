/*
 * The pure parts of looking after this device and keeping the tutor's answers: sizes in words, the middle of a list
 * of times, and the key a kept answer is filed under.
 */
import { expect, test } from 'vitest';
import { kb, median } from '../../src/shell/device-care.ts';
import { answerKey, normalize, shortHash } from '../../src/shell/tutor-kept.ts';

test('sizes read as bytes, KB or MB', () => {
  expect(kb(0)).toBe('0 bytes');
  expect(kb(999)).toBe('999 bytes');
  expect(kb(1000)).toBe('1 KB');
  expect(kb(1499)).toBe('1 KB');
  expect(kb(999_999)).toBe('1000 KB');
  expect(kb(1_000_000)).toBe('1.0 MB');
  expect(kb(2_345_678)).toBe('2.3 MB');
});

test('the median takes the upper middle and leaves the list alone', () => {
  const l = [30, 10, 20, 40];
  expect(median(l)).toBe(30);
  expect(l).toEqual([30, 10, 20, 40]);
  expect(median([5])).toBe(5);
  expect(median([])).toBe(0);
});

test('a first question gets a key that ignores case, spacing and punctuation', () => {
  const ask = (content: string) => [{ role: 'user', content }];
  const k = answerKey(ask('What is a ratio?'), { skill: 'Ratios' });
  expect(k).toBe(answerKey(ask('  what IS a   ratio '), { skill: 'ratios!' }));
  expect(k).not.toBe(answerKey(ask('What is a ratio?'), { skill: 'Ratios', answerShown: true }));
  expect(k).toBe(shortHash([normalize('What is a ratio?'), 'ratios', '', 0].join('|')));
});

test('follow-ups, attachments, long and empty questions are not kept', () => {
  const user = { role: 'user', content: 'What is a ratio?' };
  expect(answerKey([user, { role: 'assistant', content: 'A comparison.' }], null)).toBeNull();
  expect(answerKey([{ role: 'assistant', content: 'Hi' }], null)).toBeNull();
  expect(answerKey([{ role: 'user', content: 'see [attached: a.png]' }], null)).toBeNull();
  expect(answerKey([{ role: 'user', content: 'x'.repeat(801) }], null)).toBeNull();
  expect(answerKey([{ role: 'user', content: '?!' }], null)).toBeNull();
  expect(answerKey([], null)).toBeNull();
});
