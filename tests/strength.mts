#!/usr/bin/env node
/* Checks that each skill's verify() in one course file can fail: handed every wrong choice, or a number off by more
   than its tolerance, it must not say true (the rule tests/unit/verify-strength.test.ts runs over every course).
   For a file while it is being written, before it is listed in src/app-modules.ts:
     node tests/strength.mts src/courses/amc8.ts
     WRONG_SEEDS=200 node tests/strength.mts src/courses/amc8.ts     more seeds per skill (default 40) */
import { core, load, verifyStrength } from './lib/checks.mts';

const A = core();
const files = process.argv.slice(2);
const SEEDS = Number(process.env.WRONG_SEEDS || 40);
if (!files.length) {
  console.log('FAIL: name a course file, as node tests/strength.mts src/courses/amc8.ts');
  process.exit(1);
}
const broken = load(files);
for (const [f, e] of broken) console.log(`FAIL ${f} threw while loading: ${e.message}`);
let fails = broken.length,
  tried = 0;
for (const course of A.courses)
  for (const id of A.courseSkills(course).filter((x: string) => A.skills[x]?.verify))
    for (const hard of A.hasChallenge(id) ? [false, true] : [false]) {
      const r = verifyStrength(A, id, hard, SEEDS);
      tried += r.tried;
      for (const p of r.problems) {
        fails++;
        console.log(`FAIL ${id}${hard ? ' (challenge)' : ''}: ${p}`);
      }
    }
console.log(`${fails ? 'FAIL' : 'PASS'}: ${tried} wrong answers tried; ${fails} problem${fails === 1 ? '' : 's'}`);
process.exit(fails ? 1 : 0);
