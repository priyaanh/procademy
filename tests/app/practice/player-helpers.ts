/* What the practice player's tests share: the set on screen (the player's own hook on its root, as the old suite
   read it), the answer box and Check, answering the question on screen right or wrong as a learner would, and the
   keypad's and other per-device choices. */
import { within } from '@testing-library/react';
import type { EndlessSession, Session } from '../../../src/core/engine.ts';
import type { PlayerPref } from '../../../src/core/store.ts';
import { wrongFor } from '../engine/drive.ts';
import { go, main, typeInto, user } from '../helpers.ts';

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
