#!/usr/bin/env node
/* Checks the CPM book files in src/cpm/: every chapter and lesson number matches CPM's own homework-help
   site (tests/fixtures/cpm-lessons.json), every lesson has a topic, and every linked skill exists.
   The rules are in tests/lib/checks.mts (Vitest runs them too: tests/unit/cpm.test.ts).
     node tests/cpm.mts                     every book the app loads (src/app-modules.ts)
     node tests/cpm.mts src/cpm/int2.ts     just that book */
import fs from 'node:fs';
import path from 'node:path';
import { bookProblems, core, listed, load, ROOT } from './lib/checks.mts';

const A = core();
load(listed('courses')).forEach(([f, e]) => console.log(`FAIL ${f} threw while loading: ${e.message}`));
const args = process.argv.slice(2);
const files = args.length ? args : listed('cpm');
if (!files.length) {
  console.log('FAIL: no CPM books found in src/app-modules.ts');
  process.exit(1);
}

let fails = 0;
const fail = (m: string) => {
  fails++;
  console.log('FAIL ' + m);
};
for (const f of files) {
  if (!fs.existsSync(path.resolve(ROOT, f))) {
    fail('missing ' + f);
    continue;
  }
  const before = A.cpm.length;
  const broken = load([f]);
  if (broken.length) {
    fail(`${f} threw while loading: ${broken[0]![1].message}`);
    continue;
  }
  const book = A.cpm[before];
  if (!book) {
    fail(`${f} did not call ACADEMY.cpmBook()`);
    continue;
  }
  const r = bookProblems(A, book);
  r.problems.forEach(fail);
  console.log(
    `${book.id}: ${book.chapters.length} chapters, ${r.lessons} lessons, ${r.titled} titled, ${r.linked} linked to practice (${Math.round((r.linked / Math.max(1, r.lessons)) * 100)}%)`,
  );
}
console.log(
  `${fails ? 'FAIL' : 'PASS'}: ${A.cpm.length} CPM book${A.cpm.length === 1 ? '' : 's'}; ${fails} problem${fails === 1 ? '' : 's'}`,
);
if (!A.cpm.length) {
  console.log('FAIL: no CPM books were checked');
  process.exit(1);
}
process.exit(fails ? 1 : 0);
