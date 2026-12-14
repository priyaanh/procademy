// A skill's page beside its lesson: real life, slips to watch for and related tools, the last answers, Study later,
// Share, Check your understanding (never scored), the lesson's example with other numbers, a larger text size and
// the lesson in Spanish where it has been written.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { courseLearner, forget } from '../helpers/courses.ts';
import { go, main, page, text, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const sid = 'math7.add-negatives';
let t0 = 0;

/** the Check your understanding box, and the question it holds (its test hook: nothing on screen says the answer) */
type CheckBox = HTMLElement & { __check: { q: Question; good: boolean | null } };
const checkBox = () => document.getElementById('check') as CheckBox;
/** the lesson's example, and the question it was swapped for (it may sit in a step of the lesson not shown yet, so its
    buttons are found as the old suite pressed them) */
type Example = HTMLElement & { __swapped?: Question | null };
const example = () => document.querySelector('#main .learn .example') as Example;
const lesson = () => document.querySelector<HTMLElement>('#main .learn')!;

/** answer the check box's question: right, or the old suite's wrong answer */
async function answerCheck(right: boolean) {
  const box = checkBox(),
    q = box.__check.q;
  if (q.type === 'choice') {
    const k = right ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await user.click(box.querySelector<HTMLElement>(`.ck-choice[data-k="${k}"]`)!);
  } else {
    await user.type(
      within(box).getByRole('textbox', { name: 'Your answer' }),
      String(right ? A.answerText(q) : Number(q.answer) + 1),
    );
    await user.click(within(box).getByRole('button', { name: 'Check' }));
  }
}

beforeAll(() => courseLearner());
afterAll(() => forget('procademy.lesson.v1'));

describe('beside the lesson', () => {
  test('skill: in real life, what to watch out for, and related tools beside the lesson', async () => {
    await go(`#/skill/${sid}`);
    const side = page().getByRole('complementary', { name: 'More about this skill' });
    expect(side).toHaveTextContent(/°F/);
    expect(side.querySelectorAll('.slips-box li').length).toBeGreaterThanOrEqual(2);
    const tools = within(side.querySelector<HTMLElement>('.side-tools')!).getAllByRole('link');
    expect(tools.length).toBeGreaterThanOrEqual(3);
    expect(tools.some((a) => a.getAttribute('href') === '#/calc')).toBe(true);
  });

  test('skill: the last answers, right and not yet', async () => {
    t0 = S.skill(sid).tries;
    const r0 = S.skill(sid).right;
    S.setSkill(sid, { tries: t0 + 1, right: r0 + 1 });
    S.setSkill(sid, { tries: t0 + 2, right: r0 + 1 });
    await go(`#/skill/${sid}`); // the page drawn again
    const marks = [...document.querySelectorAll('#main .la-marks i')].map((i) => i.className);
    expect(marks.slice(-2), marks.join(' ')).toEqual(['ok', 'miss']);
  });

  test('skill: save it to study later', async () => {
    const later = page().getByRole('button', { name: 'Study later' });
    await user.click(later);
    expect((S.get().profile.later as string[] | undefined)?.[0]).toBe(sid);
    expect(later).toHaveAttribute('aria-pressed', 'true');
  });

  test('skill: Share gives a link to the page', async () => {
    await user.click(page().getByRole('button', { name: 'Share' }));
    expect((main() as HTMLElement & { __shared?: string }).__shared ?? '').toMatch(/#\/skill\/math7\.add-negatives$/);
  });
});

describe('Check your understanding', () => {
  test('skill: Check your understanding marks a right answer', async () => {
    await answerCheck(true);
    expect(checkBox().querySelector('.feedback.good')).toBeInTheDocument();
    expect(checkBox().__check.good).toBe(true);
  });

  test('skill: a miss shows the working, and nothing is scored', async () => {
    await user.click(within(checkBox()).getByRole('button', { name: 'Another question' }));
    const q2 = checkBox().__check.q;
    await answerCheck(false);
    expect(checkBox().querySelectorAll('.ck-steps li')).toHaveLength(q2.hints.length);
    expect(checkBox().__check.good).toBe(false);
    expect(S.skill(sid).tries).toBe(t0 + 2);
  });
});

describe('the lesson', () => {
  test('skill: the lesson’s example with other numbers', async () => {
    await user.click(within(example()).getByRole('button', { name: 'Try it with other numbers', hidden: true }));
    const swapped = example().__swapped;
    expect(swapped).toBeTruthy();
    expect(example().querySelectorAll('.ex-steps li')).toHaveLength(swapped!.hints.length);
  });

  test('skill: and back to the lesson’s own example', async () => {
    await user.click(within(example()).getByRole('button', { name: 'Back to the lesson’s example', hidden: true }));
    expect(example().__swapped).toBeFalsy();
    expect(
      within(example()).getByRole('button', { name: 'Try it with other numbers', hidden: true }),
    ).toBeInTheDocument();
  });

  test('lesson: a larger text size, kept on this device', async () => {
    await user.click(document.querySelector<HTMLElement>('#main .learn-body p')!);
    await user.click(page().getByRole('button', { name: 'Larger lesson text' }));
    expect(lesson()).toHaveAttribute('data-size', 'l');
    expect(JSON.parse(localStorage.getItem('procademy.lesson.v1')!).size).toBe('l');
  });

  test('lesson: Spanish lesson text where it has been written', async () => {
    await user.click(page().getByRole('button', { name: 'Smaller lesson text' }));
    await user.click(page().getByRole('button', { name: 'Español' }));
    expect(lesson()).toHaveAttribute('lang', 'es');
    expect(text(document.querySelector('#main .learn-body'))).toMatch(/recta numérica/);
  });

  test('lesson: and back to English', async () => {
    await user.click(page().getByRole('button', { name: 'English' }));
    forget('procademy.lesson.v1');
    expect(lesson()).not.toHaveAttribute('lang');
    expect(text(document.querySelector('#main .learn-body'))).toMatch(/number line/);
  });
});
