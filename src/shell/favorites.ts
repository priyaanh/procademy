/*
 * Favorites (profile.favs, per learner, kept with the account) and recent pages (this device, per learner, in
 * procademy.recentpages.v1.<learner>). The breadcrumbs' star adds and removes a favorite; More lists both, and the
 * sidebar lists the recent pages. In both, an X takes a page off Recent and Clear empties it (recent.tsx).
 */
import { type CrumbsPage, noCrumbs } from './crumbs.tsx';
import { dec } from './route-table.ts';

export interface PageLink {
  h: string;
  t: string;
}

/** the same page whatever slashes end its address */
export const favKey = (h: string | null | undefined): string => String(h || '').replace(/\/+$/, '') || '#';

const isLink = (x: unknown): x is PageLink =>
  !!x && typeof x === 'object' && 'h' in x && typeof x.h === 'string' && 't' in x && typeof x.t === 'string';
/** the well-formed links of a saved list (anything else in it is left out) */
export const linksIn = (v: unknown): PageLink[] => (Array.isArray(v) ? v.filter(isLink) : []);

export const favs = (): PageLink[] => linksIn(STORE.get().profile.favs);
export const isFav = (h: string): boolean => favs().some((x) => favKey(x.h) === favKey(h));

const recentKey = (): string =>
  'procademy.recentpages.v1' + (window.LEARNERS && LEARNERS.active ? '.' + LEARNERS.active() : '');
export function recentPages(): PageLink[] {
  try {
    return linksIn(JSON.parse(localStorage.getItem(recentKey()) || '[]'));
  } catch {
    return [];
  }
}

/** a page's name in Favorites and Recent: a search says what was searched */
export const pageName = (here: CrumbsPage): string => {
  const q = /^\/search\/(.+)$/.exec(here.path);
  return q ? `Search: ${dec(q[1]!)}` : here.title;
};

/** the list with this page first (and once), at most eight */
export const withRecent = (list: PageLink[], page: PageLink): PageLink[] =>
  [page].concat(list.filter((x) => favKey(x.h) !== favKey(page.h))).slice(0, 8);

function saveRecent(list: PageLink[]) {
  try {
    localStorage.setItem(recentKey(), JSON.stringify(list));
  } catch {
    /* fine */
  }
}

/** the page on screen goes to the top of Recent (not Home, a practice set, or a page still loading) */
export function notePage(here: CrumbsPage, main: HTMLElement) {
  if (noCrumbs(here, main) || !here.title || /^\/(search\/?$|sitemap|move|vs|family\/add)/.test(here.path)) return;
  const h = location.hash.length > 300 ? '#' + here.path.split('/').slice(0, 2).join('/') : location.hash;
  saveRecent(withRecent(recentPages(), { h, t: pageName(here) }));
}

/** the list without this page (whatever slashes end its address), or empty for null */
export const withoutRecent = (list: PageLink[], h: string | null): PageLink[] =>
  h === null ? [] : list.filter((x) => favKey(x.h) !== favKey(h));

const recentHeard: (() => void)[] = [];
/** fn runs each time Recent loses a page or is cleared: the sidebar and More redraw (at once, so the keyboard can
    move on in what they draw) */
export const onRecentChange = (fn: () => void): void => {
  recentHeard.push(fn);
};
/** Recent's X takes one page off the list; its Clear (null) empties it */
export function forgetRecent(h: string | null) {
  saveRecent(withoutRecent(recentPages(), h));
  for (const fn of recentHeard) fn();
}

/** the favorites with this page taken out (on: it is one) or put first, at most twelve */
export const toggledFavs = (list: PageLink[], page: PageLink, on: boolean): PageLink[] =>
  on ? list.filter((x) => favKey(x.h) !== favKey(page.h)) : [page].concat(list).slice(0, 12);

/** the star: the page on screen in or out of the favorites; true when it is one now */
export function toggleFav(here: CrumbsPage): boolean {
  const h = location.hash || '#/',
    on = isFav(h);
  STORE.setProfile({ favs: toggledFavs(favs(), { h, t: pageName(here) }, on) });
  return !on;
}
