/*
 * What the app tests share: go to a page and wait until it is drawn, the page's main part, and a userEvent for
 * clicks, typing and keys. Find things as a person does (screen / within(main()) by role, label and words); read
 * the app's own state (STORE, ENGINE…) only where nothing on screen shows it.
 */
import { waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { skipWelcome } from '../../src/core/welcome.ts';

/** userEvent with no delay between keys, so typing doesn't wait on timers */
export const user = userEvent.setup({ delay: null });

/** the page's own part (<main id="main">) */
export const main = (): HTMLElement => document.getElementById('main')!;

/** Testing Library queries inside the page's main part */
export const page = () => within(main());

/** a moment for the app to draw what a change started (a macrotask, as a browser's next frame) */
export const tick = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

/** go to a page by its address ('#/courses') and wait until it is drawn */
export async function go(hash: string): Promise<HTMLElement> {
  const here = location.hash || '#/';
  if (here !== hash) {
    const changed = new Promise<void>((r) => addEventListener('hashchange', () => r(), { once: true }));
    location.hash = hash;
    await changed;
  } else APP.render(); // the same address: draw the page again, with what has changed since
  await tick(20);
  await waitFor(() => {
    if (!main().childElementCount || main().querySelector('.boot-wait')) throw new Error(`${hash} is still drawing`);
  });
  return main();
}

/** the words in an element, spaces tidied (the old suite's text(); jsdom has no layout, so no innerText) */
export const text = (el: Element | null | undefined): string => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** type into a box the way the old pages listen (an input event), replacing what is there */
export async function typeInto(box: HTMLElement, value: string): Promise<void> {
  await user.clear(box);
  if (value) await user.type(box, value);
}

/** a learner who has been here before: the welcome done and what's new read, so Home shows its usual sections */
export function returningLearner(): void {
  skipWelcome();
}
