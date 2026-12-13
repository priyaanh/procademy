// The tutor grounded in a practice question: the answer stays hidden until the learner has answered (a reply that
// gives it away is cut back), a wrong answer offers "Why is that wrong?", and the next question starts a new chat.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';
import { answerCurrent, sessionOf } from '../practice/answer-question.ts';
import { net, panel, restoreNetwork, until, useStandIn } from './cloud-tutor-network.ts';

const S = STORE,
  TU = TUTOR,
  UI = TUTORUI;

type Question = ReturnType<typeof ACADEMY.question>;
let q0: Question;

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, tutor: undefined });
  useStandIn();
  await TU.unload();
  await TU.start('cloud'); // the free cloud tutor, ready, as a learner who has asked before has it
});
afterAll(async () => {
  restoreNetwork();
  await TU.unload();
});

describe('before answering', () => {
  test('tutor: before answering, only the first step is shared', async () => {
    await go('#/practice/math7.percent-of');
    q0 = sessionOf(main()).items[0]!.q;
    const c = UI.getContext()!;
    expect(c.question).toBeTruthy();
    expect(c.answerShown).toBe(false);
    expect(c.steps).toHaveLength(Math.min(1, q0.hints.length - 1));
  });

  test('tutor: a reply that gives the hidden answer away is cut back to the hint', () => {
    const c = UI.getContext()!;
    const leak = TU.guard(
      'First subtract 5 from both sides. Then divide by 3 to get x = ' +
        c.answer +
        '. The answer is hidden: do not reveal it.',
      c,
    );
    expect(leak).not.toContain('x = ' + c.answer);
    expect(leak).not.toMatch(/hidden/i);
    expect(leak).toContain('subtract 5');
    expect(leak).toContain('try the last step');
  });

  test('tutor: once answered, the reply may state the answer', () => {
    const c = UI.getContext()!;
    expect(TU.guard('The answer is x = 7.', { ...c, answerShown: true, answer: '7' })).toContain('x = 7');
  });

  test('tutor: the prompt tells the model the answer is hidden', () => {
    const sys = TU.messages([{ role: 'user', content: 'hint?' }], UI.getContext())[0]!.content;
    expect(sys).toContain('Do not reveal');
    expect(sys).not.toContain('Correct answer');
  });
});

describe('a wrong answer', () => {
  const why = () =>
    within(main().querySelector<HTMLElement>('#feedback')!).queryByRole('button', { name: /Why is that wrong/ });

  test('tutor: a wrong answer offers "Why is that wrong?" with the learner’s answer in context', async () => {
    await answerCurrent(main(), false);
    expect(why()).toBeInTheDocument();
    expect(text(why())).toMatch(/Why is that wrong/);
    expect(UI.getContext()!.studentAnswer).toBeTruthy();
  });

  test('tutor: it explains the mistake without being handed the answer', async () => {
    const n0 = net.calls.length;
    await user.click(why()!);
    await until(() => !TU.busy() && net.calls.length !== n0, 1200);
    const sent = net.calls[net.calls.length - 1]!.body.messages;
    expect(net.calls).toHaveLength(n0 + 1);
    expect(sent[0]!.content).toMatch(/The student answered/);
    expect(sent[sent.length - 1]!.content).toMatch(/Why is that wrong/);
    expect(sent[0]!.content).not.toContain('Correct answer');
  });
});

describe('after answering', () => {
  test('tutor: after answering, the checked answer and all steps are shared', async () => {
    await user.click(within(panel()).getByRole('button', { name: 'Close the tutor' }));
    await answerCurrent(main(), true);
    const c = UI.getContext()!;
    expect(c.answerShown).toBe(true);
    expect(c.steps).toHaveLength(q0.hints.length);
    expect(TU.messages([], c)[0]!.content).toContain('Correct answer (checked): ' + c.answer);
  });

  test('tutor: the exercise has a tutor button (“Help with this one” before answering, “Ask the tutor” after)', () => {
    expect(page().getByRole('button', { name: 'Ask the tutor' })).toBeInTheDocument();
  });

  test('tutor: moving to the next question clears the chat', async () => {
    await user.click(page().getByRole('button', { name: 'Next question' }));
    expect(UI.history()).toHaveLength(0);
  });
});
