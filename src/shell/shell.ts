/*
 * The page frame around every page, started once: the breadcrumbs, the menus, the header and the sidebar, then the
 * router (react-router picks the page, router.tsx; page-flow.ts draws it), then the parts that make the site easier
 * on every device. The parts run in this order on purpose: several listen to the same events, and a later one
 * wraps APP.applyPrefs as an earlier one left it.
 */
import { installAccessAndSpeed } from './access-and-speed.ts';
import { crumbsLine } from './crumbs.tsx';
import { isFav, notePage } from './favorites.ts';
import { frame } from './frame.ts';
import { HEADER } from './header.tsx';
import { keyboardShortcuts } from './keys.tsx';
import { installLearnerMenu } from './learner-menu.ts';
import {
  installCrumbButtons,
  installCrumbsKeeper,
  installFullScreen,
  installRememberedTabs,
  rememberedTab,
  restoreTabs,
  toolFull,
  wordTabs,
} from './page-frame.ts';
import { installLeftNoteAndFocus, installToTopAndOffline, installWideTables } from './page-frame-aids.ts';
import { LAZY, render } from './page-flow.ts';
import { installPhones, installReaderWarmup, installTouchNav } from './phone.ts';
import { sessionOnScreen } from './phone-device.ts';
import { hearAddress, startRouter } from './router.tsx';
import { sectionOf } from './sections.ts';
import { brandHome, sidebar } from './sidebar.tsx';
import { tabsAndMore } from './tabbar.tsx';
import { installTips } from './tips.ts';
import { installTour } from './tour.ts';
import { installWhatsNew } from './whats-new.ts';

const LEFT_FROM =
  /^\/(practice|daily|test|challenge|mastery|quiz|boss|speed|cpm-practice|review|warmup|weekly|summer|ready)(\/|$)/;

/** the page being left (render calls this first, while it is still on screen): a practice set left halfway is
    remembered for the note on the next page */
function noteLeaving(from: string, to: string): void {
  frame.leftSet = null;
  const s = sessionOnScreen(),
    E = window.ENGINE,
    key = '#' + from;
  if (
    !s ||
    !E ||
    !from ||
    from === to ||
    !LEFT_FROM.test(from) ||
    ['endless', 'placement', 'testout'].includes(s.kind) ||
    E.isDone(s) ||
    !(s.results || []).some((r) => r?.done)
  )
    return;
  if ((STORE.get().profile.paused || {})[key]) return; // paused on purpose: it waits on Home
  try {
    frame.leftSet = { key, packed: E.pack(s), title: ACADEMY.stripTags(s.title || ''), i: s.i, n: s.items.length };
  } catch {
    frame.leftSet = null;
  }
}

const toggleAttr = (name: string, value: string | null) => {
  if (value === null) document.documentElement.removeAttribute(name);
  else document.documentElement.setAttribute(name, value);
};

function applyPrefs(): void {
  const p = STORE.get().profile;
  const theme = new URLSearchParams(location.search).get('theme') || p.theme; // ?theme=dark wins, for screenshots and tests
  toggleAttr('data-theme', theme && theme !== 'system' ? theme : null);
  toggleAttr('data-size', p.textSize && p.textSize !== 'normal' ? p.textSize : null);
  toggleAttr('data-read', p.easyRead ? 'easy' : null);
  toggleAttr('data-font', p.easyRead && p.readFont === 'dyslexic' ? 'dyslexic' : null);
  toggleAttr('data-blue', p.blue && p.blue !== 'classic' ? String(p.blue) : null);
  toggleAttr('data-contrast', p.contrast === 'high' ? 'high' : null);
  document.querySelectorAll('[data-brand]').forEach((el) => {
    el.textContent = VIEWS.brand();
  });
  // the menus' language: from English it changes in place; any other change (to English, between two languages,
  // another learner's choice) starts the page afresh, since the words on screen are already changed
  const want = p.lang || 'en';
  if (window.LANG && LANG.get() !== want) {
    if (LANG.get() === 'en') LANG.set(want);
    else location.reload();
  }
}

function refreshStats(): void {
  // streak savers: a missed day kept, or a new saver earned, is said once, when it happens
  const k = STORE.keepStreak ? STORE.keepStreak() : null,
    days = STORE.streak().days;
  if (k?.used.length) VIEWS.toast(`A streak saver kept your ${days}-day streak going.`);
  else if (k?.earned) VIEWS.toast(`You earned a streak saver for your ${days}-day streak.`);
  HEADER.stats();
  if (window.BADGES) BADGES.check();
  if (window.ACCOUNT) ACCOUNT.avatarButton();
}

/** a new version took over: said once, with one tap to see it */
function updateBar(): void {
  if (document.getElementById('update-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'update-bar';
  bar.className = 'update-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `<span>A new version of Procademy is ready.</span><button type="button" class="btn sm primary" id="update-go">Refresh</button><button type="button" class="iconbtn sm" id="update-x" aria-label="Later">${ICONS.svg('close', 18)}</button>`;
  document.body.appendChild(bar);
  bar.querySelector('#update-go')?.addEventListener('click', () => location.reload());
  bar.querySelector('#update-x')?.addEventListener('click', () => bar.remove());
}

function serviceWorker(): void {
  if (
    !('serviceWorker' in navigator) ||
    !/^https?:$/.test(location.protocol) ||
    window.PROCADEMY_OFFLINE ||
    import.meta.env.DEV
  )
    return;
  const hadOne = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('sw.js')
    .then((reg) => {
      // look for a new version when the learner comes back to the tab
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch(() => {
      /* offline support is optional */
    });
  // a first visit has nothing to refresh; never in the middle of a practice set: it waits for the set to end
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadOne || document.getElementById('update-bar')) return;
    (APP.whenFree || ((fn: () => void) => fn()))(updateBar);
  });
}

/** less motion when the learner asks for it (profile.reduceMotion), as well as when the device does */
function motionPrefs(): void {
  const basePrefs = APP.applyPrefs;
  APP.applyPrefs = () => {
    basePrefs();
    toggleAttr('data-motion', STORE.get().profile.reduceMotion ? 'reduce' : null);
  };
  APP.applyPrefs();
  frame.calm = () =>
    document.documentElement.dataset.motion === 'reduce' ||
    (typeof window.matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function startShell(): void {
  const main = document.getElementById('main');
  if (!main) return;
  frame.main = main;
  const crumbs = crumbsLine(main, (h) => isFav(h));
  installRememberedTabs();
  installFullScreen();
  installCrumbsKeeper();

  // the other members are set by the parts below as they start
  window.APP = { render, applyPrefs, refreshStats, LAZY, toolFull, sectionOf } as typeof window.APP;

  installTour();
  const tabs = tabsAndMore(render);
  const side = sidebar(tabs);
  Object.assign(frame, { render, tabs, side, crumbs });
  APP.sideAt = side.sideAt;
  APP.placeSide = side.placeSide;
  APP.railSide = side.railSide;
  APP.foldForHistory = side.foldForHistory;
  APP.resetMenu = HEADER.resetMenu;
  brandHome(document.querySelector('header.top .brand'), tabs, main, () => frame.calm());
  installCrumbButtons();
  keyboardShortcuts();
  window.addEventListener('hashchange', hearAddress); // the new page draws here, between the listeners before and after
  installWideTables();
  APP.applyPrefs();
  APP.refreshStats();
  if (window.PREP) PREP.timerChip();
  if (window.TUTORUI) TUTORUI.init();
  startRouter({
    leaving: noteLeaving,
    redirect: rememberedTab,
    shown(page) {
      frame.here = page;
      if (page.none) return;
      crumbs.place(frame.here, false);
      wordTabs();
      restoreTabs();
    },
    settled(path) {
      notePage(frame.here, main);
      side.draw(false);
      // the menu item, tab or More for the page's section is lit, on every page inside it too (a skill lights Courses)
      HEADER.settled(path);
      tabs.light(sectionOf(path));
    },
  });
  if (window.ACCOUNT) ACCOUNT.start?.(); // a signed-in learner: merge in what other computers saved
  serviceWorker();

  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1'); // focus can land on the page itself
  motionPrefs();
  installToTopAndOffline();
  installTouchNav();
  installLeftNoteAndFocus();
  installReaderWarmup();
  installLearnerMenu();
  installWhatsNew();
  installTips();
  installPhones();
  installAccessAndSpeed();
}
