/* What the navigation tests share: the learner the old suite's "moving around" block started as, the breadcrumb
   line at the top of the page, the header's own parts, and a key pressed on the page (the shortcuts listen on
   the body). */
import { fireEvent, within } from '@testing-library/react';
import type { Session } from '../../../src/core/engine.ts';
import { main, typeInto, user } from '../helpers.ts';

export type { Session };

/** answer the question on screen right, by picking the choice or typing in the box, then pressing Check */
export async function answerRight(el: HTMLElement): Promise<void> {
  const s = (el as HTMLElement & { __session?: Session }).__session!;
  const q = s.items[s.i]!.q;
  if (q.type === 'choice')
    await user.click(el.querySelector<HTMLElement>(`#choices button[data-k="${q.answerIndex}"]`)!);
  else await typeInto(within(el).getByRole('textbox', { name: 'Your answer' }), String(q.answer));
  await user.click(within(el).getByRole('button', { name: 'Check' }));
}

/** a 7th grader who has been here before, in CPM's Core Connections 2 */
export function seventhGrader(): void {
  STORE.reset();
  STORE.setProfile({ grade: 7, welcomed: true, seenNews: 'n12', cpm: { book: 'cc2', lesson: '1.1.1' } });
  for (const k of ['procademy.searches.v1', 'procademy.ui.searchfilter']) localStorage.removeItem(k);
  (document.activeElement as HTMLElement | null)?.blur?.();
}

/** the breadcrumb line of the page on screen, or null */
export const crumbs = (): HTMLElement | null =>
  within(main()).queryByRole('navigation', { name: 'Breadcrumb' }) as HTMLElement | null;

/** the header at the top (jsdom has no CSS, so the phone's tab bar is in the page too: scope to the header) */
export const header = () => within(document.querySelector<HTMLElement>('header.top')!);

/** a key pressed with nothing focused: the shortcuts listen on the page's body */
export const pressKey = (key: string) => fireEvent.keyDown(document.body, { key });
