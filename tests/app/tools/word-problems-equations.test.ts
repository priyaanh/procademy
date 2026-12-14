// Word problems → equations: every kind of story checks out, any correct way of writing its equation counts, a wrong
// one gets advice of its own; and the page: write the equation, solve it in the step checker, answer, a summary.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user, hook } from '../helpers/index.ts';
import { toolCard } from '../helpers/tools.ts';

const S = STORE;
const J = SETUP.judge;
type Story = ReturnType<(typeof SETUP.T)[number]>;
const eqOf = (p: Story) => p.model.replace(/\{v\}/g, p.v);
/** what a judgement says (an equation that is right says nothing) */
const msgOf = (j: ReturnType<typeof J>) => ('msg' in j ? j.msg : '');

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('judging an equation', () => {
  test('word problems: every kind of story makes sense, and its own equation and answer check out', () => {
    SETUP.T.forEach((t, k) => {
      for (let n = 0; n < 40; n++) {
        const p = t(RNG.make('tm' + k + ':' + n)),
          e = eqOf(p),
          j = J(p, e),
          pr = STEPS.parse(e) as { F: (x: number) => number; op?: string };
        const where = `template ${k}: ${p.story} → ${e}: ${msgOf(j)}`;
        expect(j.ok, where).toBe(true);
        expect(p.story + p.hint + p.check(p.ans + 1), where).not.toMatch(/undefined|NaN/);
        expect(Number.isInteger(p.ans), where).toBe(true);
        expect(p.ans, where).toBeGreaterThan(k === 5 ? -10 : 0);
        if (!p.ineq) {
          const z = STEPS.zeros(pr.F);
          expect(Array.isArray(z) && z.length === 1, where).toBe(true);
          expect(Math.abs((z as number[])[0]! - p.ans), where).toBeLessThan(1e-9);
        } else if (pr.op === '>=') {
          // the smallest whole number that works
          expect(pr.F(p.ans), where).toBeGreaterThanOrEqual(-1e-9);
          expect(pr.F(p.ans - 1), where).toBeLessThan(-1e-9);
        } else {
          // the largest whole number that works
          expect(pr.F(p.ans), where).toBeLessThanOrEqual(1e-9);
          expect(pr.F(p.ans + 1), where).toBeGreaterThan(1e-9);
        }
      }
    });
  });

  const gym = SETUP.T[0]!(RNG.make('gym')),
    [fee, rate, tot] = gym.nums as [number, number, number];

  test('word problems: any correct way of writing the equation counts, in any letter, with or without $', () => {
    expect(J(gym, `${fee} + ${rate}m = ${tot}`).ok).toBe(true);
    expect(J(gym, `${rate}x + ${fee} = ${tot}`).ok).toBe(true);
    expect(J(gym, `${tot} = ${fee} + ${rate} * m`).ok).toBe(true);
    expect(J(gym, `$${fee} + $${rate}m = $${tot}`).ok).toBe(true);
  });

  test('word problems: the answer on its own is not an equation from the story', () => {
    const solved = J(gym, `m = ${gym.ans}`);
    expect(solved.ok).toBe(false);
    expect(msgOf(solved)).toMatch(/answer, not the equation/);
  });

  test('word problems: an equation that skips the story’s numbers is pointed out', () => {
    expect(msgOf(J(gym, `${rate}m = ${tot - fee}`))).toMatch(/True, but/);
  });

  test('word problems: a wrong equation has its own answer checked in the story', () => {
    const wrong = J(gym, `${fee}m + ${rate} = ${tot}`);
    expect(wrong.ok).toBe(false);
    expect(msgOf(wrong)).toMatch(/Your equation says m = /);
    expect(msgOf(wrong)).toMatch(/Maya paid/);
  });

  test('word problems: one letter, and an inequality where the story says “at least”', () => {
    expect(msgOf(J(gym, `${fee} + ${rate}m = ${tot} + x`))).toMatch(/one letter/);
    expect(msgOf(J(SETUP.T[10]!(RNG.make('k')), '50 + 10h = 120'))).toMatch(/needs an inequality/);
  });

  const kai = SETUP.T[10]!(RNG.make('kai')),
    [have, krate, goal] = kai.nums as [number, number, number];

  test('word problems: an inequality story takes ≥ (or >=)', () => {
    expect(J(kai, `${have} + ${krate}h >= ${goal}`).ok).toBe(true);
    expect(J(kai, `${have} + ${krate}h ≥ ${goal}`).ok).toBe(true);
  });

  test('word problems: “at least” with > or ≤ gets its own advice', () => {
    expect(msgOf(J(kai, `${have} + ${krate}h > ${goal}`))).toMatch(/Nearly/);
    expect(msgOf(J(kai, `${have} + ${krate}h <= ${goal}`))).toMatch(/direction/);
  });
});

describe('the page', () => {
  type Api = { get: () => { set: Story[]; i: number; phase: string } };
  const api = () => hook<Api>('setupApi');
  const equationBox = () => page().getByRole('textbox', { name: /^Your (equation|inequality)$/ });
  const check = () => user.click(page().getByRole('button', { name: 'Check' }));
  let p0: Story;

  test('word problems: a set of 5 stories, the variable defined for you', async () => {
    await go('#/setup');
    expect(api().get().set).toHaveLength(5);
    expect(main().querySelector('.setup-story')).toBeInTheDocument();
    expect(equationBox()).toBeInTheDocument();
    expect(text(main().querySelector('.setup-steps li'))).toMatch(/Let/);
  });

  test('word problems: a wrong try keeps what you typed and says why', async () => {
    p0 = api().get().set[0]!;
    await typeInto(equationBox(), `${p0.v} = ${p0.ans}`);
    await check();
    expect(main().querySelector('.coach-note')).toBeInTheDocument();
    expect(equationBox()).toHaveValue(`${p0.v} = ${p0.ans}`);
    expect(api().get().phase).toBe('write');
  });

  test('word problems: a right equation goes into the step checker to solve', async () => {
    await typeInto(equationBox(), eqOf(p0));
    await check();
    expect(api().get().phase).toBe('solve');
    const first = page().getByRole('textbox', { name: 'Step 1' });
    expect(first).toHaveAttribute('readonly');
    expect(first).toHaveValue(eqOf(p0));
    expect(page().getByRole('textbox', { name: 'Your answer' })).toBeInTheDocument();
  });

  test('word problems: the right answer is confirmed, and your working stays on screen', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Step 2' }), `${p0.v} = ${p0.ans}`);
    await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(p0.ans));
    await check();
    expect(api().get().phase).toBe('done');
    expect(main().querySelector('.setup .feedback.good')).toBeInTheDocument();
    const steps = within(main().querySelector<HTMLElement>('#su-steps')!).getAllByRole('textbox');
    expect(steps.some((x) => (x as HTMLInputElement).value === `${p0.v} = ${p0.ans}`)).toBe(true);
  });

  test('word problems: a summary; only equations right on the first try, without “Show me”, count', async () => {
    for (let k = 1; k < 5; k++) {
      await user.click(page().getByRole('button', { name: /^Next story/ }));
      if (k % 2) await user.click(page().getByRole('button', { name: /^Show the (equation|inequality)$/ }));
      else {
        await typeInto(equationBox(), eqOf(api().get().set[k]!));
        await check();
      }
      await typeInto(
        page().getByRole('textbox', { name: 'Your answer' }),
        String(api().get().set[k]!.ans + (k === 4 ? 1 : 0)),
      );
      await check();
    }
    await user.click(page().getByRole('button', { name: /^Finish/ }));
    const lg = S.get().log[0]!;
    expect(main().querySelector('.summary')).toBeInTheDocument();
    expect(lg.kind).toBe('setup');
    expect(lg.right).toBe(2);
    expect(lg.total).toBe(5);
    expect(lg.pts).toBe(2 * 15 + 4 * 10);
    expect(text(main().querySelector('.score'))).toMatch(/2 \/ 5/);
  });

  test('word problems: 5 equations right first time earns Story solver', () => {
    S.logEvent({ kind: 'setup', right: 3, total: 5, pts: 0 } as Parameters<typeof S.logEvent>[0]);
    BADGES.check(true);
    expect(S.get().badges.storyteller).toBeTruthy();
  });

  test('word problems: listed with the tools', async () => {
    await go('#/');
    await go('#/tools');
    expect(toolCard('#/setup')).toBeInTheDocument();
  });
});
