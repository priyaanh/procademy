// Reading a photo of a question: the usual mix-ups between letters and numbers in math. (Photos checked before they
// are read, how sure the reader is, and the crop dialog need a real canvas: tests/e2e/scenarios/practice/
// practice-page-photos.e2e.ts.)
import { expect, test } from 'vitest';

test('how sure: the usual math mix-ups, never in plain words or algebra', () => {
  expect(FILES.mathAlts('2S')).toContain('25');
  expect(FILES.mathAlts('1O')).toContain('10');
  expect(FILES.mathAlts('2x')).toHaveLength(0);
  expect(FILES.mathAlts('Solve')).toHaveLength(0);
  expect(FILES.mathAlts('3x4')).toContain('3 × 4');
});
