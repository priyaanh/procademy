// The exercise player, driven like a learner: a practice set from first answer to summary; a wrong answer, a retry,
// hints and "I don't know"; an answer it can't read; a unit test with its second chance; and the Enter key.
import { fireEvent } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { answerCurrent, currentQuestion, sessionOf } from './answer-question.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;

/** the row of progress dots, one per question */
const dots = () => page().getByRole('img', { name: /^Question \d+ of \d+/ });
const button = (name: string | RegExp) => page().queryByRole('button', { name });
const next = () => page().getByRole('button', { name: /^(Next question|Finish)$/ });
const feedback = (kind: 'good' | 'bad' | 'note') => main().querySelector(`.feedback.${kind}`);

beforeAll(() => S.reset());

describe('a practice set, all right', () => {
  test('player: practice shows 7 progress dots', async () => {
    await go('#/practice/math7.percent-of');
    expect(sessionOf(main()).kind).toBe('practice');
    expect(dots()).toHaveAccessibleName(/^Question 1 of 7/);
    expect(dots().querySelectorAll('span')).toHaveLength(7);
  });

  test('player: a right answer shows green feedback and Next', async () => {
    await answerCurrent(main(), true);
    expect(feedback('good')).toBeInTheDocument();
    expect(next()).toBeInTheDocument();
    expect(button('Check')).not.toBeInTheDocument();
  });

  test('player: summary shows 7 / 7 and the level-up', async () => {
    await user.click(next());
    for (let i = 1; i < 7; i++) {
      await answerCurrent(main(), true);
      await user.click(next());
    }
    expect(text(main().querySelector('.summary .score'))).toBe('7 / 7');
    expect(S.skill('math7.percent-of').level).toBe(3);
    expect(main()).toHaveTextContent('Proficient');
  });

  test('player: the header stats refresh after a set', () => {
    expect(document.getElementById('stats')).toHaveTextContent(/pts/);
  });
});

describe('wrong, retry, hints, give up', () => {
  test('player: a wrong answer in practice allows a retry', async () => {
    await go('#/practice/math7.unit-rate');
    await answerCurrent(main(), false);
    expect(feedback('bad')).toBeInTheDocument();
    expect(button('Check')).toBeInTheDocument();
    expect(page().getByRole('textbox', { name: 'Your answer' })).toBeInTheDocument();
    expect(button(/^(Next question|Finish)$/)).not.toBeInTheDocument();
  });

  test('player: right on the second try, but it does not count', async () => {
    await answerCurrent(main(), true);
    expect(feedback('good')).toBeInTheDocument();
    expect(next()).toBeInTheDocument();
    expect(E.counts(sessionOf(main()).results[0])).toBeFalsy();
  });

  test('player: the last hint reveals the question and offers Next', async () => {
    await user.click(next());
    const hq = currentQuestion(main());
    // the first press is a nudge (a reminder that is free), then one hint per press until none are left
    const hint = () => page().getByRole('button', { name: /^(Nudge|Hint)/ });
    for (let k = 0; k <= hq.hints.length && !(hint() as HTMLButtonElement).disabled; k++) await user.click(hint());
    expect(main().querySelectorAll('.hints .hint').length).toBeGreaterThanOrEqual(hq.hints.length);
    expect(next()).toBeInTheDocument();
    expect(hint()).toBeDisabled();
  });

  test('player: "I don’t know" shows the answer and moves on', async () => {
    await user.click(next());
    // nothing tried yet: it asks first
    await user.click(page().getByRole('button', { name: 'I don’t know' }));
    await user.click(page().getByRole('button', { name: 'Show the answer' }));
    const s = sessionOf(main());
    const firstWord = String(A.answerText(s.items[2]!.q)).trim().split(' ')[0]!;
    expect(feedback('note')).toBeInTheDocument();
    expect(feedback('note')).toHaveTextContent(firstWord);
    expect(next()).toBeInTheDocument();
  });

  test('player: an unreadable number is not counted as an attempt', async () => {
    await user.click(next());
    await typeInto(page().getByRole('textbox', { name: 'Your answer' }), 'seven');
    await user.click(page().getByRole('button', { name: 'Check' }));
    expect(feedback('note')).toBeInTheDocument();
    expect(sessionOf(main()).results[3]!.tries).toBe(0);
  });
});

describe('a unit test: no hints, one attempt, a second chance', () => {
  let missSid = '',
    missLv = 0;

  test('player: unit test has no hint button', async () => {
    await go('#/test/math-7/negatives-add');
    expect(button(/^(Nudge|Hint)/)).not.toBeInTheDocument();
    expect(dots().querySelectorAll('span')).toHaveLength(3);
  });

  test('player: in a test a wrong answer reveals the answer and the steps', async () => {
    await answerCurrent(main(), false);
    expect(feedback('bad')).toBeInTheDocument();
    expect(next()).toBeInTheDocument();
    expect(button('Check')).not.toBeInTheDocument();
    expect(main().querySelector('details')).toBeInTheDocument();
  });

  test('player: a unit test adds a second-chance question for a skill missed', async () => {
    missSid = sessionOf(main()).items[0]!.skillId;
    missLv = S.skill(missSid).level;
    for (let i = 0; i < 2; i++) {
      await user.click(next());
      await answerCurrent(main(), true);
    }
    expect(sessionOf(main()).items).toHaveLength(4);
    expect(page().getByRole('button', { name: 'Next question' })).toBeInTheDocument();
  });

  test('player: the second chance is a new question on the same skill', async () => {
    await user.click(next());
    const s = sessionOf(main());
    expect(main()).toHaveTextContent(/Second chance/);
    expect(s.items[3]!.skillId).toBe(missSid);
    expect(s.items[3]!.q.prompt).not.toBe(s.items[0]!.q.prompt);
  });

  test('player: unit test summary 3 / 4; right on the second chance, the skill keeps its level', async () => {
    await answerCurrent(main(), true);
    await user.click(next());
    expect(main().querySelector('.summary')).toBeInTheDocument();
    expect(text(main().querySelector('.summary .score'))).toBe('3 / 4');
    expect(S.skill(missSid).level).toBe(Math.max(1, missLv));
  });
});

describe('the keyboard', () => {
  test('player: Enter checks the answer', async () => {
    await go('#/practice/math7.add-negatives');
    const box = page().getByRole('textbox', { name: 'Your answer' });
    await typeInto(box, String(currentQuestion(main()).answer));
    await user.type(box, '{Enter}');
    expect(feedback('good')).toBeInTheDocument();
  });

  test('player: Enter again moves to the next question', async () => {
    // the player listens on its own element: the answer box is gone, so Enter goes to the page
    fireEvent.keyDown(main(), { key: 'Enter' });
    await expect.poll(() => sessionOf(main()).i).toBe(1);
  });
});
