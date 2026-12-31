/*
 * A computer's sidebar (app.css, 1000 px and wider): the header's menu down the side with an icon for each page,
 * the learner's courses and recent pages under it (each recent page with its X, and Clear: recent.tsx), and the
 * profile at the bottom. Settings puts it on the left or
 * the right; the panel button folds it to a rail of icons and back, and so does a swipe on a touch screen such as an
 * iPad (side-swipe.ts: the menu's edge follows the finger). Kept on this device (procademy.device.v1:
 * side 'right', sideRail true; src/shell/boot.js sets the classes before the first paint).
 *
 * The menu and the panel button are the header's own (header.tsx draws them with NavLabel below). The
 * lists under the menu are one React root, drawn afresh (a new key) each time, as innerHTML did, so the menus'
 * language switch (LANG) still translates the words of the nodes as they are added.
 */
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Course, CpmBook } from '../core/types.ts';
import { favKey, onRecentChange, type PageLink, recentPages } from './favorites.ts';
import { type OnRecent, RecentClear, RecentX, removeRecent } from './recent.tsx';
import { bindSideOrder } from './side-order.ts';
import { bindSideSwipe } from './side-swipe.ts';
import { PAGES, type TabsAndMore } from './tabbar.tsx';

export const SIDE_DEV = 'procademy.device.v1';
export type SideAt = 'left' | 'right';

/** what this device keeps (procademy.device.v1), or nothing when it isn't an object */
export function deviceSaved(raw: string | null): object {
  try {
    const o: unknown = JSON.parse(raw || 'null');
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
}

/* ---------- the menu ---------- */
const NAV_IC: Record<string, string> = {
  home: 'home',
  courses: 'book',
  unlimited: 'unlimited',
  cpm: 'bookmark',
  tutor: 'sparkle',
  tools: 'calc',
  progress: 'trophy',
};
export const navIcon = (nav: string | undefined): string => (nav && NAV_IC[nav]) || 'more';
const isPage = (nav: string): nav is keyof typeof PAGES => Object.hasOwn(PAGES, nav);
/** what a menu item says when pointed at, or null for one with nothing to add */
export const navTitle = (nav: string | undefined): string | null =>
  nav && isPage(nav) ? PAGES[nav][3] : nav === 'home' ? 'Today’s plan, your streak and your courses' : null;

function Icon({ cls, name, size }: { cls: string; name: string; size: number }) {
  // the app's own icons (src/shell/icons.ts), never page or saved text
  return <span className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS.svg(name, size) }} />;
}

/** a menu item's insides: its icon, then its name (hidden on the rail, app.css) */
export function NavLabel({ nav, label }: { nav: string | undefined; label: string }) {
  return (
    <>
      <Icon cls="nav-ic" name={navIcon(nav)} size={18} />
      <span className="nav-tx">{label}</span>
    </>
  );
}

/* ---------- the panel button ---------- */
export const railLabels = (rail: boolean) => ({
  label: rail ? 'Expand the sidebar' : 'Collapse the sidebar',
  title: rail ? 'Show the menu with its names' : 'Fold the menu to icons',
  expanded: String(!rail),
});
/** --side-slide (app.css) in milliseconds: 0.45 s when it can't be read */
export const slideMs = (v: string): number => (/ms$/.test(v) ? parseFloat(v) : (parseFloat(v) || 0.45) * 1000);

/* ---------- the lists under the menu, and the profile ---------- */
export interface SideRow {
  h: string;
  t: string;
  /** a saved course's or book's id in profile.enrolled (cpm:<id> for a book), to put My courses in order */
  id?: string;
  /** the page on screen */
  here: boolean;
  /** a course's or book's badge: its hue and short label */
  badge?: { hue: string; icon: string };
}
export interface SideData {
  mine: SideRow[];
  recent: SideRow[];
}
/** a saved course or book, as the sidebar lists it */
export interface Mine {
  /** its id in profile.enrolled */
  id: string;
  h: string;
  t: string;
  c: { readonly [k: string]: unknown };
}
export interface SideInput {
  mine: Mine[];
  /** the menu's addresses: Recent leaves them out */
  menu: string[];
  recent: PageLink[];
  /** favKey of the address on screen */
  hereKey: string;
}

/** the learner's saved courses and books (cpm:<id>), the first six that still exist */
export function myCourses(
  enrolled: readonly string[],
  find: { course(id: string): Course | null; book(id: string): CpmBook | null; courseHref(c: Course): string },
): Mine[] {
  const out: Mine[] = [];
  for (const id of enrolled) {
    if (id.startsWith('cpm:')) {
      const b = find.book(id.slice(4));
      if (b) out.push({ id, h: '#/cpm/' + b.id, t: b.title, c: b });
    } else {
      const c = find.course(id);
      if (c) out.push({ id, h: find.courseHref(c), t: c.title, c });
    }
  }
  return out.slice(0, 6);
}

/** what the sidebar lists: My courses, and the recent pages the menu and My courses haven't */
export function sideData({ mine, menu, recent, hereKey }: SideInput): SideData {
  const known = new Set(mine.map((x) => favKey(x.h)).concat(menu.map(favKey)));
  const row = (x: PageLink): SideRow => ({ h: x.h, t: x.t, here: favKey(x.h) === hereKey });
  return {
    mine: mine.map((x) => ({
      ...row(x),
      id: x.id,
      badge: { hue: String(x.c.hue == null ? 215 : x.c.hue), icon: String(x.c.icon || '').slice(0, 4) },
    })),
    recent: recent
      .filter((r) => !known.has(favKey(r.h)))
      .slice(0, 6)
      .map(row),
  };
}

/** a course's colors, as VIEWS writes them (views.js courseVar) */
export const courseStyle = (hue: string): string =>
  `--course-h:${hue};--course:hsl(${hue} 70% 45%);--course-deep:hsl(${hue} 65% 27%)`;

/** a style attribute written as it is (React would write each custom property with a space after its colon) */
const styleAttr = (css: string) => (el: HTMLElement | null) => {
  el?.setAttribute('style', css);
};

function Row({ row }: { row: SideRow }) {
  return (
    <a
      className={'sb-link' + (row.here ? ' on' : '')}
      href={row.h}
      aria-current={row.here ? 'page' : undefined}
      data-id={row.id}
    >
      {row.badge ? (
        <span className="sb-badge" ref={styleAttr(courseStyle(row.badge.hue))}>
          {row.badge.icon}
        </span>
      ) : null}
      <span>{row.t}</span>
    </a>
  );
}

export function SideLists({
  data,
  onRecent,
  onMine,
}: {
  data: SideData;
  onRecent?: OnRecent;
  /** My courses as drawn, to put in order (returns what stops it) */
  onMine?: (section: HTMLElement) => () => void;
}) {
  const mine = useRef<HTMLElement>(null);
  useEffect(() => (mine.current && onMine ? onMine(mine.current) : undefined), [onMine]);
  return (
    <>
      <section className="sb-sec" aria-labelledby="sb-h-courses" ref={mine}>
        <h2 className="sb-h" id="sb-h-courses">
          My courses
        </h2>
        {data.mine.length ? (
          data.mine.map((x, i) => <Row key={i} row={x} />)
        ) : (
          <p className="sb-none">Save a course and it shows up here.</p>
        )}
        <a className="sb-more" href="#/courses">
          See all courses
        </a>
      </section>
      {data.recent.length ? (
        <section className="sb-sec" aria-labelledby="sb-h-recent">
          <div className="sb-hrow">
            <h2 className="sb-h" id="sb-h-recent">
              Recent
            </h2>
            <RecentClear onClick={() => onRecent?.(null, 0)} />
          </div>
          {data.recent.map((x, i) => (
            <div key={i} className="sb-rec">
              <Row row={x} />
              <RecentX page={x} size={16} onClick={() => onRecent?.(x.h, i)} />
            </div>
          ))}
        </section>
      ) : null}
    </>
  );
}

/** the profile button's two lines in the sidebar (data-who, data-sub: app.css shows them) */
export function profileLine(p: { name?: string; adult?: boolean; grade?: number | null }): {
  who: string;
  sub: string;
} {
  const name = (p.name || '').trim();
  return {
    who: name || 'Your profile',
    sub: p.adult
      ? 'Learning for fun'
      : p.grade != null
        ? p.grade === 0
          ? 'Kindergarten'
          : 'Grade ' + p.grade
        : 'Set your grade',
  };
}

/* ---------- the sidebar, for the whole visit ---------- */
export interface Sidebar {
  /** folded to a rail of icons */
  rail(): boolean;
  railSide(on: boolean): void;
  foldForHistory(open: boolean): void;
  sideAt(): SideAt;
  placeSide(at: string): void;
  /** whether the latest touch moved the menu (side-swipe.ts), so the page's own swipe leaves it alone */
  swiping(): boolean;
  /** the lists and the profile, for the page on screen (sync: drawn before this returns; otherwise at the end of
      the router's commit, which is drawing the page) */
  draw(sync: boolean): void;
}

const html = () => document.documentElement;
const fit = () => {
  if (window.TUTORUI && TUTORUI.fit) TUTORUI.fit();
};
/** whether the menu runs down the side of the screen (app.css), rather than along the top */
export const sideDown = (): boolean =>
  !!window.matchMedia && matchMedia('(min-width: 1000px) and (min-height: 560px)').matches;
const still = () =>
  html().dataset.motion === 'reduce' || (!!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function sidebar(tabs: TabsAndMore): Sidebar {
  const dev = () => deviceSaved(localStorage.getItem(SIDE_DEV));
  const save = (patch: Record<string, unknown>) => {
    try {
      localStorage.setItem(SIDE_DEV, JSON.stringify(Object.assign(dev(), patch)));
    } catch {
      /* this visit only */
    }
  };

  // both drawn by the header (header.tsx)
  const toggle = document.getElementById('side-toggle') ?? document.createElement('button'),
    extra = document.getElementById('side-extra') ?? document.createElement('div');

  const rail = () => html().classList.contains('side-rail');
  const label = () => {
    const l = railLabels(rail());
    toggle.setAttribute('aria-label', l.label);
    toggle.title = l.title;
    toggle.setAttribute('aria-expanded', l.expanded);
  };
  /* folding and opening slide (html.side-anim, app.css) where the menu runs down the side, except with reduced
     motion; the fold itself happens at once, so what reads it (the setting, labels, search) never waits */
  let slideT = 0;
  /** slide the menu's width to where it is going, in ms (the whole slide, --side-slide, when not given) */
  function slide(ms?: number) {
    const h = html();
    if (still() || !sideDown()) return;
    if (ms) h.style.setProperty('--side-slide', `${ms}ms`);
    else h.style.removeProperty('--side-slide');
    h.classList.add('side-anim');
    clearTimeout(slideT);
    slideT = window.setTimeout(
      () => {
        h.classList.remove('side-anim', 'side-settle');
        h.style.removeProperty('--side-slide');
        fit(); // the tutor's panel settles beside the menu's final width
      },
      slideMs(getComputedStyle(h).getPropertyValue('--side-slide').trim()) + 50,
    );
  }
  function setRail(on: boolean) {
    const h = html();
    if (rail() !== on) slide();
    h.classList.toggle('side-rail', on);
    label();
    tabs.showMore(false);
    fit();
  }
  let foldedForHistory = false;
  function railSide(on: boolean) {
    foldedForHistory = false;
    setRail(on);
    save({ sideRail: on, sideTop: false });
  }
  function foldForHistory(open: boolean) {
    // The inline history needs over 820px beside the 280px sidebar and page gutters.
    const shouldFold = open && sideDown() && matchMedia('(max-width: 1132px)').matches;
    if (shouldFold && !rail()) {
      foldedForHistory = true;
      setRail(true);
    } else if (!shouldFold && foldedForHistory) {
      foldedForHistory = false;
      setRail(false);
    }
  }
  const sideAt = (): SideAt => (html().classList.contains('side-right') ? 'right' : 'left');
  function placeSide(at: string) {
    html().classList.toggle('side-right', at === 'right');
    save({ side: at === 'right' ? 'right' : 'left' });
    tabs.showMore(false);
    document
      .querySelectorAll<HTMLElement>('#side [data-v]')
      .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === at))); // Settings, if it's open
    fit(); // the tutor's panel keeps clear of the menu
  }
  toggle.addEventListener('click', () => railSide(!rail()));
  label();

  /* a finger moving the menu (side-swipe.ts): while it moves, the menu is drawn open (html.side-drag), as wide as
     the finger has pulled it; let go, it slides the rest of the way and is kept as the panel button keeps it */
  const menu = toggle.closest<HTMLElement>('header.top');
  const swipe = menu
    ? bindSideSwipe({
        menu,
        main: document.getElementById('main') ?? document.body,
        enabled: () => {
          const h = html();
          return (
            sideDown() &&
            !h.classList.contains('tool-full') &&
            !h.classList.contains('pc-focus') &&
            !menu.classList.contains('qs-open') &&
            !document.body.classList.contains('qs-lock') &&
            !tabs.isOpen() &&
            !document.querySelector('dialog[open], .tour, .wb-wrap, .crop-wrap')
          );
        },
        at: () => sideAt(),
        rail,
        sizes: () => {
          const s = getComputedStyle(html());
          return {
            rail: parseFloat(s.getPropertyValue('--side-rail')) || 68,
            open: parseFloat(s.getPropertyValue('--side-open')) || 280,
          };
        },
        follow(width) {
          const h = html();
          if (!h.classList.contains('side-drag')) {
            clearTimeout(slideT);
            h.classList.remove('side-anim', 'side-settle', 'side-rail');
            h.style.removeProperty('--side-slide');
            h.classList.add('side-drag');
            tabs.showMore(false);
          }
          h.style.setProperty('--side-w', `${width}px`);
        },
        settle(folded, ms) {
          const h = html();
          if (h.classList.contains('side-drag')) {
            slide(ms);
            h.classList.toggle('side-settle', !folded); // its contents are on screen already: no fading in
            h.classList.remove('side-drag');
            h.style.removeProperty('--side-w');
          } else if (rail() !== folded) slide(); // a flick let go before the menu was drawn once
          foldedForHistory = false;
          h.classList.toggle('side-rail', folded);
          label();
          fit();
          save({ sideRail: folded, sideTop: false });
        },
      })
    : null;

  /* My courses in any order, as on Home: drag one, or Alt+Up and Alt+Down (side-order.ts); the order is the saved
     courses' own (profile.enrolled), so Home's My courses follows it too */
  const orderMine = (section: HTMLElement) =>
    bindSideOrder(section, {
      item: 'a.sb-link[data-id]',
      keyOf: (el) => el.dataset.id || '',
      nameOf: (el) => (el.querySelector(':scope > span:last-child')?.textContent || '').trim(),
      enabled: sideDown,
      live: document.getElementById('side-said') ?? document.createElement('div'),
      done(ids, moved, by) {
        STORE.reorderEnrolled(ids);
        draw(true);
        if (by === 'keys') extra.querySelector<HTMLElement>(`a.sb-link[data-id="${moved}"]`)?.focus();
      },
    });
  const root: Root = createRoot(extra);
  let key = 0;
  function draw(sync: boolean) {
    const A = ACADEMY,
      p = STORE.get().profile;
    const data = sideData({
      mine: myCourses(p.enrolled || [], {
        course: (id) => A.courseById(id),
        book: (id) => (A.cpmById ? A.cpmById(id) : null),
        courseHref: (c) => VIEWS._h.courseHref(c),
      }),
      menu: [...document.querySelectorAll('header.top .nav a[href]')].map((a) => a.getAttribute('href') || ''),
      recent: recentPages(),
      hereKey: favKey(location.hash || '#/'),
    });
    const el = (
      <SideLists key={++key} data={data} onRecent={(h, at) => removeRecent(extra, h, at)} onMine={orderMine} />
    );
    if (sync) flushSync(() => root.render(el));
    else root.render(el);
    const av = document.getElementById('avatar-btn');
    if (av) {
      const l = profileLine(p);
      av.dataset.who = l.who;
      av.dataset.sub = l.sub;
    }
  }
  onRecentChange(() => draw(true)); // a page taken off Recent, here or in More
  /* a redraw puts new lists in place of the old ones, which would drop a course being dragged: while a pointer is
     pressed on them, a save waits until it is let go (side-order.ts finishes the drag on the same pointerup) */
  let held = false;
  extra.addEventListener('pointerdown', () => {
    held = true;
  });
  const letGo = () => {
    held = false;
  };
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, letGo);
  let drawT = 0;
  const drawSoon = () => {
    clearTimeout(drawT);
    drawT = window.setTimeout(() => (held ? drawSoon() : draw(true)), 250);
  };
  STORE.onChange(drawSoon);

  return { rail, railSide, foldForHistory, sideAt, placeSide, swiping: () => !!swipe?.had(), draw };
}

/** the logo is Home in one tap from anywhere: it puts away More, the search and any menu on the way, and on Home
    itself it goes back to the top */
export function brandHome(brand: Element | null, tabs: TabsAndMore, main: HTMLElement, calm: () => boolean) {
  if (!(brand instanceof HTMLElement)) return;
  brand.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return; // a new tab stays a new tab
    tabs.showMore(false);
    const qs = window.QUICKSEARCH;
    if (qs && qs.isOpen()) qs.close();
    const kd = document.getElementById('keys-dialog');
    if (kd instanceof HTMLDialogElement && kd.open) kd.close();
    if ((location.hash.replace(/^#\/?/, '') || '') === '') {
      ev.preventDefault();
      window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
      main.focus({ preventScroll: true });
    }
  });
}
