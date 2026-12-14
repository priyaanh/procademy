/* The practice player as a learner meets it: the set on screen (the player's own hook on its root, as the old suite
   read it), the answer box and Check, answering the question on screen right or wrong (answerCurrent), or answering
   and going on through a whole set (answerAndGoOn, playAll), and the keypad's and other per-device choices. */
import { within } from '@testing-library/react';
import type { EndlessSession, Session } from '../../../src/core/engine.ts';
import type { PlayerPref } from '../../../src/core/store.ts';
import { wrongFor } from './engine.ts';
import { go, main, page, typeInto, user } from './index.ts';

/** the element a set is drawn in, with the player's hook on it */
export type PlayerRoot = HTMLElement & { __session?: Session };

/** the set on screen (the player keeps it on its root) */
export function session<T extends Session = Session>(root: HTMLElement = main()): T {
  const s = (root as PlayerRoot).__session;
  if (!s) throw new Error('no set on screen');
  return s as T;
}
/** unlimited practice's set on screen */
export const endless = (): EndlessSession => session<EndlessSession>();
/** is a set on screen? */
export const hasSession = (root: HTMLElement = main()) => Boolean((root as PlayerRoot).__session);
/** the question on screen */
export const current = (root: HTMLElement = main()) => {
  const s = session(root);
  return s.items[s.i]!;
};

/** the answer box */
export const answerBox = (root: HTMLElement = main()) =>
  within(root).getByRole('textbox', { name: 'Your answer' }) as HTMLInputElement;
/** a button found by id, for the player's buttons whose words change (Check, Next, See how you did…) */
export const byId = <T extends HTMLElement = HTMLElement>(id: string, root: HTMLElement = main()) =>
  root.querySelector<T>(`#${id}`);
export const checkButton = (root: HTMLElement = main()) => within(root).getByRole('button', { name: /^Check/ });

/** type an answer (replacing what is there) and press Check */
export async function typeAndCheck(value: string, root: HTMLElement = main()): Promise<void> {
  await typeInto(answerBox(root), value);
  await user.click(checkButton(root));
}

/** answer the question on screen right or wrong, as a learner would: pick the choice or type it, then Check */
export async function answerCurrent(correct: boolean, root: HTMLElement = main()): Promise<void> {
  const q = current(root).q;
  if (q.type === 'choice') {
    const k = correct ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await user.click(root.querySelector<HTMLElement>(`#choices button[data-k="${k}"]`)!);
  } else await typeInto(answerBox(root), String(correct ? q.answer : wrongFor(q)));
  await user.click(checkButton(root));
}

/** press Next (or whatever the button after an answer says: See how you did, Finish…) */
export async function next(root: HTMLElement = main()): Promise<void> {
  await user.click(byId('next', root)!);
}

/** go to a page by way of Settings, so it is drawn afresh even when it is on screen already (the suite's goW) */
export async function fresh(hash: string): Promise<HTMLElement> {
  await go('#/settings');
  return go(hash);
}

/** the player's choices kept on this device (the keypad, writing by hand, the list instead…) */
export const DEVICE_KEY = 'procademy.player.v1';
export const devicePrefs = (): Record<string, unknown> => JSON.parse(localStorage.getItem(DEVICE_KEY) ?? '{}');
export const clearDevicePrefs = () => localStorage.removeItem(DEVICE_KEY);

/** the learner's player choices, including ones kept before they moved to the device (the keypad) */
export const playerPrefs = (p: PlayerPref & { pad?: boolean }) => p as PlayerPref;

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
