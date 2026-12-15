/*
 * The page frame's own behaviour around each page: tabs that open on the tab last chosen, a tool on the whole
 * screen, the breadcrumbs put back after a page redraws itself (and the Words tab bar), and the breadcrumbs'
 * buttons. Each install runs once, as the shell starts, in the order the shell calls them.
 */
import { toggleFav } from './favorites.ts';
import { CLOSE_IC, frame } from './frame.ts';
import { pagePath } from './page-flow.ts';
import { onPageRedraw } from './page-drawing.ts';

/* ---------- tabbed pages open on the tab last chosen: the tab is remembered when the learner picks it (profile.uiTabs) ---------- */

const ROUTE_TABS: Readonly<Record<string, readonly string[]>> = {
  '/tiles': ['/tiles', '/tiles/compare', '/tiles/factor'],
  '/words': ['/words', '/words/formulas', '/words/cards'],
};
const SKIP_TABS = '.ac-tabs, .words-tabs, .me-tabs';

const uiTabs = (): Record<string, string> => {
  const t = STORE.get().profile.uiTabs;
  return t && typeof t === 'object' && !Array.isArray(t) ? t : {};
};
const tabKeyOf = (b: Element): string => {
  for (const a of b.attributes) if (/^data-/.test(a.name)) return a.name + '=' + a.value;
  return 'text=' + (b.textContent ?? '').trim();
};
const tabListKey = (list: Element): string =>
  frame.here.path.split('/').slice(0, 2).join('/') + '|' + (list.getAttribute('aria-label') || list.className);

/** opening Words or Algebra tiles from elsewhere: the tab last chosen there, or null */
export function rememberedTab(path: string): string | null {
  const tabs = ROUTE_TABS[path.replace(/\/$/, '')],
    want = tabs && uiTabs()[path.replace(/\/$/, '')];
  if (!tabs || !want || want === path || !tabs.includes(want) || tabs.some((t) => pagePath() === t)) return null;
  return want;
}

/** a page whose tabs are buttons (a tool's views, Progress's days and weeks) opens on the one last chosen */
export function restoreTabs(): void {
  const mem = uiTabs();
  frame.main.querySelectorAll('[role="tablist"]').forEach((list) => {
    if (list.matches(SKIP_TABS)) return;
    const want = mem[tabListKey(list)],
      b = want && [...list.querySelectorAll<HTMLElement>('button[role="tab"]')].find((x) => tabKeyOf(x) === want);
    if (b && b.getAttribute('aria-selected') !== 'true' && !b.classList.contains('on')) b.click();
  });
}

export function installRememberedTabs(): void {
  frame.main.addEventListener('click', (ev) => {
    const b = ev.target instanceof Element ? ev.target.closest('[role="tablist"] [role="tab"]') : null;
    if (!b || !ev.isTrusted) return; // the learner's own choice, not one put back here
    const list = b.closest('[role="tablist"]'),
      patch: Record<string, string> = {};
    if (!list || (list.matches(SKIP_TABS) && !list.matches('.words-tabs'))) return;
    if (b.tagName === 'A') {
      const to = (b.getAttribute('href') || '').replace(/^#/, ''),
        group = Object.keys(ROUTE_TABS).find((g) => ROUTE_TABS[g]?.includes(to));
      if (!group) return;
      patch[group] = to;
    } else patch[tabListKey(list)] = tabKeyOf(b);
    STORE.setProfile({ uiTabs: Object.assign({}, uiTabs(), patch) });
  });
}

/* ---------- a tool on the whole screen, with Close to come back (and Esc, or leaving the page) ---------- */

let fullClose: HTMLButtonElement | null = null;

export function toolFull(on: boolean): void {
  const html = document.documentElement;
  if (on === html.classList.contains('tool-full')) return;
  html.classList.toggle('tool-full', on);
  if (fullClose) fullClose.hidden = !on;
  try {
    // older browsers return nothing rather than a promise
    if (on && html.requestFullscreen && !document.fullscreenElement) {
      const p: Promise<void> | undefined = html.requestFullscreen();
      if (p?.catch) p.catch(() => {});
    }
    if (!on && document.fullscreenElement && document.exitFullscreen) {
      const p: Promise<void> | undefined = document.exitFullscreen();
      if (p?.catch) p.catch(() => {});
    }
  } catch {
    /* the menus still step aside */
  }
  if (on) fullClose?.focus({ preventScroll: true });
  else {
    const b = frame.main.querySelector<HTMLElement>('.crumb-full');
    if (b) b.focus({ preventScroll: true });
  }
}

export function installFullScreen(): void {
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'full-close';
  close.id = 'full-close';
  close.hidden = true;
  close.innerHTML = `${CLOSE_IC}<span>Close full screen</span>`;
  document.body.appendChild(close);
  fullClose = close;
  frame.toolFull = toolFull;
  close.addEventListener('click', () => toolFull(false));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.documentElement.classList.contains('tool-full')) toolFull(false);
  });
  document.addEventListener('keydown', (ev) => {
    if (
      ev.key === 'Escape' &&
      document.documentElement.classList.contains('tool-full') &&
      !document.querySelector('dialog[open], .wb-wrap, .crop-wrap')
    )
      toolFull(false);
  });
  window.addEventListener('hashchange', () => toolFull(false));
}

/* ---------- the breadcrumbs back after a page redraws itself, and the Words tab bar ---------- */

/** Words, Formulas and Flashcards share one tab bar: the flashcards' deck page gets it too (not a deck being studied) */
export function wordTabs(): void {
  const main = frame.main;
  if (!/^\/words(\/|$)/.test(frame.here.path) || main.querySelector('.words-tabs')) return;
  const head = main.querySelector('.cards-page > .ex-head');
  if (!head || !main.querySelector('.deck-pick')) return;
  head.insertAdjacentHTML(
    'afterend',
    `<div class="tabs words-tabs" role="tablist" aria-label="Math words">${[
      ['#/words', 'Words'],
      ['#/words/formulas', 'Formulas'],
      ['#/words/cards', 'Flashcards'],
    ]
      .map(
        ([h, l]) =>
          `<a class="tab${h === '#/words/cards' ? ' on' : ''}" role="tab" aria-selected="${h === '#/words/cards'}" href="${h}">${l}</a>`,
      )
      .join('')}</div>`,
  );
}

/** a page drawing itself again (main's own children change, or it says so: page-drawing.ts) gets its breadcrumbs back
    before the screen updates */
export function installCrumbsKeeper(): void {
  let queued = false;
  const keep = () => {
    if (queued) return;
    queued = true;
    Promise.resolve().then(() => {
      queued = false;
      if (frame.here.path === (location.hash.replace(/^#/, '') || '/')) {
        frame.crumbs.place(frame.here, true);
        wordTabs();
      }
    });
  };
  new MutationObserver(keep).observe(frame.main, { childList: true });
  onPageRedraw(keep);
}

/* ---------- the breadcrumbs' buttons: the favorite star, and Copy link on a tool ---------- */

/** a link to the tool on screen as it is now: most tools keep what was typed in their address already; for the
    step checker and algebra tiles it's put in here, and the graphing calculator makes its own */
function shareLink(): void {
  const main = frame.main,
    own = main.querySelector<HTMLElement>('#calc-share');
  if (own) {
    own.click();
    return;
  }
  let url = location.href;
  try {
    const enc = window.DRAW && DRAW.encode,
      base = location.href.split('#')[0];
    if (enc && /^\/steps(\/|$)/.test(frame.here.path)) {
      const ls = [...main.querySelectorAll<HTMLInputElement>('#steps-box .step-in')]
        .map((x) => x.value.trim())
        .filter(Boolean);
      if (ls.length) url = base + '#/steps/' + enc(ls.join('\n') + '\n');
    }
    if (enc && /^\/tiles(\/compare)?\/?$/.test(frame.here.path)) {
      const e = main.querySelector<HTMLInputElement>('#tl-eq');
      if (e && e.value.trim())
        url = base + '#/tiles/' + (/compare/.test(frame.here.path) ? 'cmp/' : 'eq/') + enc(e.value.trim());
    }
  } catch {
    /* the plain address */
  }
  const kept =
    url !== location.href ||
    /^\/(shapes|percent|fractions|integers|numbers|data|chance|leap|balance|geometry|measure)\/./.test(frame.here.path);
  const done = () =>
    VIEWS.toast(kept ? 'Link copied. It opens this tool just as it is now.' : 'Link copied. It opens this tool.');
  if (window.APP.shareSheet?.(url, frame.here.title)) return; // phones: the share sheet
  try {
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard
        .writeText(url)
        .then(done, () => VIEWS.toast('The link couldn’t be copied. Copy it from the address bar.'));
    else VIEWS.toast('Copy the link from the address bar.');
  } catch {
    VIEWS.toast('Copy the link from the address bar.');
  }
}

export function installCrumbButtons(): void {
  frame.main.addEventListener('click', (ev) => {
    const target = ev.target instanceof Element ? ev.target : null,
      fav = target?.closest('.crumb-fav'),
      share = target?.closest('.crumb-share'),
      full = target?.closest('.crumb-full');
    if (fav) {
      const on = toggleFav(frame.here);
      frame.crumbs.fav(on);
      VIEWS.toast(on ? 'Added to favorites. They’re listed under More.' : 'Removed from favorites.');
    }
    if (share) shareLink();
    if (full) toolFull(true);
  });
}
