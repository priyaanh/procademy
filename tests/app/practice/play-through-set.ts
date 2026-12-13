/* Playing a practice set on screen, as a learner does: the question on the page answered right or wrong (a choice
   pressed, or a number typed), Check, and on to the next. The session itself is read from the page's hook
   (main.__session) only to know the answer. */
import { within } from '@testing-library/react';
import type { Session } from '../../../src/core/engine.ts';
import { main, page, typeInto, user } from '../helpers.ts';

/** the practice session on the page */
export const session = (): Session => (main() as HTMLElement & { __session: Session }).__session;

/** answer the question on screen, right or wrong; after a wrong one, "I don't know" when asked to (and offered) */
export async function answerAndGoOn(right: boolean, giveUpWhenWrong = false): Promise<void> {
  const s = session(),
    q = s.items[s.i]!.q;
  if (q.type === 'choice') {
    const k = right ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await user.click(within(document.getElementById('choices')!).getAllByRole('button')[k]!);
  } else {
    // a wrong answer: one more than a number, or a stray 1 after a written answer (as the old suite typed answer + 1)
    const wrong = typeof q.answer === 'number' ? String(q.answer + 1) : String(q.answer) + '1';
    await typeInto(page().getByRole('textbox', { name: 'Your answer' }), right ? String(q.answer) : wrong);
  }
  await user.click(page().getByRole('button', { name: 'Check' }));
  if (!right && giveUpWhenWrong) {
    const giveUp = page().queryByRole('button', { name: 'I don’t know' });
    if (giveUp) await user.click(giveUp);
  }
  await user.click(page().getByRole('button', { name: /^(Next question|Finish|See how you did)$/ }));
}

/** play the set on screen to its end; the questions numbered in wrong are answered wrong (counting from 0) */
export async function playAll(wrong: number[] = [], giveUpWhenWrong = false): Promise<void> {
  for (let k = 0; k < 40 && !ENGINE.isDone(session()); k++) await answerAndGoOn(!wrong.includes(k), giveUpWhenWrong);
}
