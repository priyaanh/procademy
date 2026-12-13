/* The exercise player as a learner meets it: the set on screen (the player keeps it on its element for tests), and
   answering the question shown, right or wrong, by picking a choice or typing in the box, then pressing Check. */
import { within } from '@testing-library/react';
import type { Session } from '../../../src/core/engine.ts';
import { wrongFor } from '../engine/drive.ts';
import { typeInto, user } from '../helpers.ts';

/** the set a player element is running (views.js keeps it on the element as __session, for the tests) */
export const sessionOf = (el: HTMLElement): Session => {
  const s = (el as HTMLElement & { __session?: Session }).__session;
  if (!s) throw new Error('no practice set on screen');
  return s;
};

/** the question on screen */
export const currentQuestion = (el: HTMLElement) => {
  const s = sessionOf(el);
  return s.items[s.i]!.q;
};

/** answer the question on screen, right or wrong, then press Check */
export async function answerCurrent(el: HTMLElement, correct: boolean): Promise<void> {
  const q = currentQuestion(el);
  if (q.type === 'choice') {
    const k = correct ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    // the choices are named by their words (often math markup), so the one to press is found by its place
    await user.click(el.querySelector<HTMLElement>(`#choices button[data-k="${k}"]`)!);
  } else {
    const typed = correct ? String(q.answer) : String(wrongFor(q));
    await typeInto(within(el).getByRole('textbox', { name: 'Your answer' }), typed);
  }
  await user.click(within(el).getByRole('button', { name: 'Check' }));
}
