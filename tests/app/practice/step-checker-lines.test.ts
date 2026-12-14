// The step checker: a solution checked line by line, slips named where they happen, the step checker page, and a box
// under a "Solve…" practice question to work it out (checking a finished line counts as a hint).
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { go, main, page, typeInto, user } from '../helpers/index.ts';
import { session } from '../helpers/player.ts';

const A = ACADEMY,
  S = STORE,
  St = STEPS;
/** each line's verdict, in order */
const sts = (ls: string[]) =>
  St.check(ls)
    .map((x) => x.status)
    .join();

beforeAll(() => S.reset());

describe('checked line by line', () => {
  test('steps: a right solution is checked line by line, and the answer is checked in the first line', () => {
    expect(sts(['2x + 3 = 11', '2x = 8', 'x = 4'])).toBe('start,ok,solved');
    expect(St.check(['2x + 3 = 11', '2x = 8', 'x = 4'])[2]!.msg).toMatch(/2\(4\) \+ 3 = 11 → 11 = 11/);
  });

  test('steps: dividing an inequality by a negative without flipping it is caught', () => {
    expect(St.check(['-2x + 5 > 11', '-2x > 6', 'x > -3'])[2]!.msg).toMatch(/flip/);
    expect(sts(['-2x + 5 > 11', '-2x > 6', 'x < -3'])).toBe('start,ok,solved');
  });

  test('steps: a sign lost moving a term is named, and later lines say where the slip was', () => {
    expect(St.check(['2x + 3 = 11', '2x = 14'])[1]!.msg).toMatch(/\+ becomes −/);
    expect(St.check(['2x + 3 = 11', '2x = 14', 'x = 7'])[2]!.msg).toMatch(/line above has a slip/);
  });

  test('steps: a lost solution, and expressions checked for every value', () => {
    expect(St.check(['x^2 = 9', 'x = 3'])[1]!.msg).toMatch(/went missing/);
    expect(St.check(['4(x + 2) - 3x', '4x + 2 - 3x'])[1]!.msg).toMatch(/Try x = 2/);
    expect(sts(['4(x + 2) - 3x', '4x + 8 - 3x', 'x + 8'])).toBe('start,ok,ok');
  });
});

test('steps page: an example, checked as it is typed, with a box for the next line', async () => {
  await go('#/steps');
  await user.selectOptions(page().getByRole('combobox', { name: 'Examples' }), '0');
  await typeInto(page().getByRole('textbox', { name: 'Step 2' }), '2x = 8');
  await typeInto(await page().findByRole('textbox', { name: 'Step 3' }), 'x = 4');
  await expect.poll(() => main().querySelector('.step.is-solved'), { timeout: 3000 }).toBeTruthy();
  expect(main().querySelectorAll('.step.is-ok')).toHaveLength(1);
  expect(main().querySelectorAll('.step')).toHaveLength(4);
});

describe('under a "Solve…" practice question', () => {
  const solves = (q: Question) => q.type === 'number' && !!St.fromQuestion(q);
  const solveSid = Object.keys(A.skills)
    .filter((id) => /^(math7|math8|alg1)\./.test(id))
    .find((id) => [0, 1, 2, 3].some((k) => solves(A.question(id, 'st' + k))));
  let found: { q: Question } | null = null;

  test('steps: some practice questions ask to solve an equation', () => {
    expect(solveSid).toBeTruthy();
  });

  test('steps: a "Solve…" question comes up in 30 fresh practice sets', async () => {
    for (let k = 0; k < 30 && !found; k++) {
      await go('#/practice/' + encodeURIComponent(solveSid!));
      const it = session().items[0]!;
      if (solves(it.q)) found = it;
    }
    expect(found).toBeTruthy();
  });

  test('steps: a "Solve…" question offers a box to work it out, starting from its equation', () => {
    expect(document.getElementById('work')).toBeInTheDocument();
    expect(main().querySelector<HTMLInputElement>('#work-box .step-in[readonly]')!.value).toBe(
      St.fromQuestion(found!.q),
    );
  });

  test('steps: checking a finished line counts as a hint, so mastery stays honest', async () => {
    const work = document.getElementById('work') as HTMLDetailsElement;
    await user.click(within(work).getByText(/^Show your work/));
    const eq = St.fromQuestion(found!.q)!,
      line = St.parse(eq).vars![0] + ' = ' + found!.q.answer;
    await typeInto(within(work).getAllByRole('textbox')[1]!, line);
    await expect.poll(() => main().querySelector('#work-box .step.is-solved'), { timeout: 3000 }).toBeTruthy();
    expect(session().results[0]).toBeTruthy();
    expect(session().results[0]!.hinted).toBeTruthy();
  });
});
