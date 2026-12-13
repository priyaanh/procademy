/* What the hands-on tool tests share (word problems, tiles, the probability simulator, the calculator page, the number
   explorer, data, shapes, percents, Leap, the fraction lab, integer tiles): the state each page leaves on main for
   tests (main.__tiles, main.__chance…), read only where nothing on screen shows it, and the links to a tool that a
   skill or CPM lesson's top card offers. */
import { main } from '../helpers.ts';

/** a tool page's test hook on main (main.__tiles…), typed as the test reads it */
export function hook<T = Record<string, unknown>>(name: string): T {
  return (main() as unknown as Record<string, T>)[`__${name}`]!;
}

/** the links in the top card of a skill or CPM lesson page (where it offers its hands-on tools) */
export const heroLinks = (): HTMLAnchorElement[] => [
  ...(main().querySelector('.hero')?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []),
];
/** does the top card offer a link to exactly this address? */
export const offers = (href: string): boolean => heroLinks().some((a) => a.getAttribute('href') === href);
/** does the top card offer a link to any address starting with this? */
export const offersAny = (prefix: string): boolean =>
  heroLinks().some((a) => (a.getAttribute('href') ?? '').startsWith(prefix));

/** the cards on the Tools page (or in search), by the address each opens */
export const toolCard = (href: string): HTMLAnchorElement | null =>
  main().querySelector<HTMLAnchorElement>(`.tool[href="${href}"]`);
