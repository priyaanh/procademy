/*
 * What the site does out of the learner's way: an update that waits for the end of a practice set, the likely next
 * page's code fetched ahead, catching up once back online, and the search's word lists made early.
 */
import { pageRoot } from './app-notice.ts';
import { frame } from './frame.ts';
import { missingFor, need, routeFor } from './page-flow.ts';

/** an update waits for the end of a practice set: returns what runs the waiting work once the set is over */
export function installUpdateWait(): () => void {
  /** a practice set (or a sprint) is under way on the page */
  function inSet(): boolean {
    const main = pageRoot(),
      s = main.__session;
    if (s && main.querySelector('.ex .ex-foot')) return !(window.ENGINE && ENGINE.isDone && ENGINE.isDone(s));
    return !!main.querySelector('#sp-in');
  }
  const waiting: (() => void)[] = [];
  /** fn now, or once no practice set is under way */
  function whenFree(fn: () => void): void {
    if (!inSet()) fn();
    else waiting.push(fn);
  }
  const flushFree = () => {
    if (waiting.length && !inSet())
      waiting.splice(0).forEach((fn) => {
        try {
          fn();
        } catch (e) {
          console.error(e);
        }
      });
  };
  APP.inSet = inSet;
  APP.whenFree = whenFree;
  const wn = document.getElementById('wn-pop'); // what's new waits too, when the site opens on a set
  if (wn && inSet()) {
    wn.hidden = true;
    whenFree(() => {
      wn.hidden = false;
    });
  }
  return flushFree;
}

type SavingNavigator = Navigator & { connection?: { saveData?: boolean } };

/** the likely next page's code is fetched ahead (a tool's code loads when it first opens): returns what fetches
    ahead for the main buttons on the page drawn */
export function installFetchAhead(): () => void {
  const S = window.STORE;
  const tried = new Set<string>();
  const nav = navigator as SavingNavigator;
  const canFetchAhead = () =>
    /^https?:$/.test(location.protocol) &&
    !window.PROCADEMY_OFFLINE &&
    !(nav.connection && nav.connection.saveData) &&
    !S.get().profile.dataSaver;
  // a tool's module is imported ahead (it only defines the tool, so loading it early changes nothing on screen)
  function fetchAhead(href: string | null): void {
    if (!href || tried.has(href) || !canFetchAhead()) return;
    tried.add(href);
    const r = routeFor(href.replace(/^#/, '') || '/');
    if (r) need(missingFor(r.draw)).catch(() => tried.delete(href));
  }
  APP.fetchAhead = fetchAhead;
  const linkAt = (ev: Event) => {
    const t = ev.target as Element | null;
    const a = t && t.closest && t.closest('a[href^="#/"]');
    if (a) fetchAhead(a.getAttribute('href'));
  };
  document.addEventListener('pointerover', linkAt, { passive: true });
  document.addEventListener('touchstart', linkAt, { passive: true });
  document.addEventListener('focusin', linkAt);
  /** after a page draws: its main buttons are where the learner most likely goes next */
  return () =>
    [...frame.main.querySelectorAll('a.btn.primary[href^="#/"], .tool[href^="#/"]')]
      .slice(0, 4)
      .forEach((a) => fetchAhead(a.getAttribute('href')));
}

/** back online, progress saved to an account catches up, and the offline copy is refreshed */
export function installBackOnline(): void {
  window.addEventListener('online', () => {
    try {
      const c = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (c) c.postMessage({ type: 'online' });
    } catch {
      /* fine */
    }
    setTimeout(() => {
      if (window.ACCOUNT && ACCOUNT.user && ACCOUNT.user() && !ACCOUNT.user()!.waiting && ACCOUNT.pull)
        ACCOUNT.pull(true);
    }, 2500);
  });
  if (window.ACCOUNT && ACCOUNT.on && ACCOUNT.push) {
    let retry: ReturnType<typeof setTimeout> | 0 = 0,
      gap = 15000; // a save that failed is tried again: 15 s, 30 s, 1 min … up to 10 min
    ACCOUNT.on(() => {
      const st = ACCOUNT.status();
      if (st.state === 'saved') {
        gap = 15000;
        clearTimeout(retry);
        retry = 0;
        return;
      }
      if (st.state !== 'error' || retry || navigator.onLine === false) return;
      retry = setTimeout(() => {
        retry = 0;
        if (ACCOUNT.status().state === 'error' && ACCOUNT.user() && navigator.onLine !== false) ACCOUNT.push();
      }, gap);
      gap = Math.min(gap * 2, 600000);
    });
  }
}

/** the search's word lists are made while the learner starts typing, not after */
export function installSearchWarmup(): void {
  const V = window.VIEWS;
  let warmed = false;
  const warmSearch = () => {
    if (warmed || !V.find) return;
    warmed = true;
    setTimeout(() => {
      try {
        V.find('fraction');
      } catch {
        /* the first search makes them instead */
      }
    }, 0);
  };
  const si = document.getElementById('search-input');
  if (si) si.addEventListener('focus', warmSearch);
}
