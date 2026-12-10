#!/usr/bin/env node
/* Checks every course and skill: structure, determinism, variety, answers that round-trip through the
   checker, choice sets without giveaways, and each skill's own verify() where it has one. A skill's challenge()
   maker, where it has one, is run over the same seeds under the same rules, and must pass the same verify().
   The rules are in tests/lib/checks.mts (Vitest runs them too: tests/unit/content.test.ts).
     node tests/content.mts                         every course file the app loads (src/app-modules.ts)
     node tests/content.mts src/courses/int2.ts     just that file, while writing it
     SEEDS=2000 node tests/content.mts              more seeds per skill */
import fs from 'node:fs';
import path from 'node:path';
import { core, listed, load, ROOT, registryProblems, skillProblems } from './lib/checks.mts';

const A = core();
const args = process.argv.slice(2);
const SEEDS = Number(process.env.SEEDS || 300);
const files = args.length ? args : listed('courses');
if (!files.length) {
  console.log('FAIL: no course files found in src/app-modules.ts');
  process.exit(1);
}

let fails = 0;
const seen = new Set();
const fail = (msg: string) => {
  fails++;
  if (!seen.has(msg)) {
    seen.add(msg);
    console.log('FAIL ' + msg);
  }
};
for (const f of files) if (args.length && !fs.existsSync(path.resolve(ROOT, f))) fail(`missing ${f}`);
for (const [f, e] of load(files.filter((f) => fs.existsSync(path.resolve(ROOT, f)))))
  fail(`${f} threw while loading: ${e.message}`);
registryProblems(A).forEach(fail);

let checks = 0,
  challengeMakers = 0;
for (const id of Object.keys(A.skills)) {
  if (!A.whereIs(id)) continue;
  for (const hard of A.hasChallenge(id) ? [false, true] : [false]) {
    if (hard) challengeMakers++;
    const r = skillProblems(A, id, hard, SEEDS);
    r.problems.forEach(fail);
    checks += r.checks;
  }
}
const skillCount = Object.keys(A.skills).filter((id) => A.whereIs(id)).length;
console.log(
  `${fails ? 'FAIL' : 'PASS'}: ${checks} questions checked across ${skillCount} skills (${challengeMakers} with challenge questions) in ${A.courses.length} courses; ${fails} problem${fails === 1 ? '' : 's'}`,
);
if (!skillCount) {
  console.log('FAIL: no skills were checked');
  process.exit(1);
}
process.exit(fails ? 1 : 0);
