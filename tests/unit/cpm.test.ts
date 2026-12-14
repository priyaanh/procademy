// Every CPM book against CPM's own lesson list (tests/fixtures/cpm-lessons.json), with a topic for every lesson and only
// skills that exist.
import { expect, test } from 'vitest';
import checks from '../lib/checks.mts';

const A = checks.core();
checks.load(checks.listed('courses'));
const files: string[] = checks.listed('cpm');

test('every CPM book the app lists loads', () => {
  expect(files.length).toBe(6);
  expect(checks.load(files).map(([f, e]: [string, Error]) => `${f}: ${e.message}`)).toEqual([]);
  expect(A.cpm.length).toBe(6);
});

test.each(['cc1', 'cc2', 'cc3', 'int1', 'int2', 'int3'])('%s matches CPM and links every lesson to practice', (id) => {
  const book = A.cpmById(id);
  expect(book).toBeTruthy();
  const r = checks.bookProblems(A, book);
  expect(r.problems).toEqual([]);
  expect(r.linked).toBe(r.lessons);
});
