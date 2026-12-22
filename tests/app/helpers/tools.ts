/* The hands-on tools as the pages offer them: the links to a tool in a skill or CPM lesson's top card, and the cards
   on the Tools page. (The state a tool page keeps for tests, main.__tiles and the like, is hook() in index.ts.) */
import { main } from './index.ts';

/** the links in the top card of a skill or CPM lesson page (where it offers its hands-on tools) */
export const heroLinks = (): HTMLAnchorElement[] => [
  ...(main().querySelector('.hero, .cpm-study-head')?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []),
];
/** does the top card offer a link to exactly this address? */
export const offers = (href: string): boolean => heroLinks().some((a) => a.getAttribute('href') === href);
/** does the top card offer a link to any address starting with this? */
export const offersAny = (prefix: string): boolean =>
  heroLinks().some((a) => (a.getAttribute('href') ?? '').startsWith(prefix));

/** the cards on the Tools page (or in search), by the address each opens */
export const toolCard = (href: string): HTMLAnchorElement | null =>
  main().querySelector<HTMLAnchorElement>(`.tool[href="${href}"]`);
