/*
 * The header: the logo, the menu, search, streak and points, More, the profile and Settings. On a computer it is
 * also the sidebar (app.css): the bell, the panel button and the lists under the menu sit in it too.
 *
 * It is drawn before the parts that read it load (src/app-modules.ts). Some of them still attach to its elements by
 * id and change them in place: quick search adds its panel and voice button, the study timer its chip, the account
 * the avatar, the sidebar the panel button's name. A redraw changes only what React was given differently (the lit
 * menu item, streak and points, the page's name), so it leaves theirs alone.
 */
import { type FormEvent, useEffect, useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Icon } from '../ui/icon.tsx';
import { HistoryNav } from './history-nav.tsx';
import { sectionOf } from './sections.ts';
import { bindSideOrder, inOrder } from './side-order.ts';
import { deviceSaved, NavLabel, navTitle, SIDE_DEV } from './sidebar.tsx';
import { isPhone } from './tabbar.tsx';

/** the menu: each page's section (data-nav, sections.ts), address and name */
export const MENU: readonly (readonly [nav: string, href: string, name: string])[] = [
  ['home', '#/', 'Home'],
  ['courses', '#/courses', 'Courses'],
  ['unlimited', '#/unlimited', 'Practice'],
  ['cpm', '#/cpm', 'CPM'],
  ['tutor', '#/tutor', 'Tutor'],
  ['tools', '#/tools', 'Tools'],
  ['progress', '#/progress', 'Progress'],
];

function Logo() {
  return (
    <svg className="logo" aria-hidden="true" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82ff" />
          <stop offset="1" stopColor="#1650e0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logo-g)" />
      <g transform="rotate(40 32 32)">
        <path d="M21.5 27C15 30 12.5 36 13 42.5L21.5 38.5Z" fill="#fff" />
        <path d="M42.5 27C49 30 51.5 36 51 42.5L42.5 38.5Z" fill="#fff" />
        <path d="M32 6C41.5 12.5 45 24.5 43 38H21C19 24.5 22.5 12.5 32 6Z" fill="#fff" />
        <circle cx="32" cy="22.5" r="5.6" fill="#1a5ae8" />
        <circle cx="30.3" cy="20.8" r="1.9" fill="#fff" fillOpacity=".55" />
        <path d="M26 38H38L36.5 41.5H27.5Z" fill="#cfe0ff" />
        <path d="M27.5 41.5C27.5 48 30 52.5 32 56C34 52.5 36.5 48 36.5 41.5Z" fill="#ffb020" />
        <path d="M30 41.5C30 45.5 31 48.5 32 50.5C33 48.5 34 45.5 34 41.5Z" fill="#ffe08a" />
      </g>
    </svg>
  );
}

// the search magnifiers are drawn a little differently from ICONS' search
function BoxMagnifier() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ButtonMagnifier() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M15.5 15.5 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Gear() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
        transform="translate(-1 0)"
      />
    </svg>
  );
}

export interface Stats {
  days: number;
  points: number;
}

/** what the header shows that changes as the learner goes */
export interface HeaderState {
  /** the section lit in the menu (sections.ts) */
  section: string | null;
  /** streak and points, once the app has read them */
  stats: Stats | null;
  /** each reading of streak and points is drawn afresh, as innerHTML did, so the language switch translates it */
  statsDrawn: number;
  /** the page's name a phone shows once the heading scrolls under the header */
  title: string;
  /** the menu in the order the learner put it in (procademy.device.v1 menuOrder), when they have */
  menu?: readonly string[];
}

function StatPills({ days, points }: Stats) {
  return (
    <>
      <span className={days ? 'stat-pill' : 'stat-pill cold'} title="Practice streak in days">
        {`Streak ${days}`}
      </span>
      <span className="stat-pill" title="Points">{`${points.toLocaleString('en-US')} pts`}</span>
    </>
  );
}

const QUIET: HeaderState = { section: null, stats: null, statsDrawn: 0, title: '' };

export function HeaderBar({
  version,
  state = QUIET,
  input,
  onSearch,
  onSearchOpen,
  nav,
}: {
  version: string;
  state?: HeaderState;
  input?: React.Ref<HTMLInputElement>;
  onSearch?: (ev: FormEvent<HTMLFormElement>) => void;
  onSearchOpen?: () => void;
  /** the menu itself, to put it in order (drawn afresh, a new key, each time the order changes) */
  nav?: React.Ref<HTMLElement>;
}) {
  const menu = inOrder(MENU, ([key]) => key, state.menu);
  return (
    <div className="bar">
      <a className="brand" href="#/" aria-label="Procademy home">
        <Logo />
        <span className="brand-text">
          <span className="word" data-brand="">
            Procademy
          </span>
          {/* shown in the sidebar only (app.css) */}
          <span className="brand-version">{`Version ${version}`}</span>
        </span>
      </a>
      {/* a phone shows the page's name here once its heading scrolls under the header */}
      <span className="top-title" aria-hidden="true">
        {state.title}
      </span>
      <a className="iconbtn side-bell" href="#/new" aria-label="Updates" title="What’s new in Procademy">
        <Icon name="bell" size={19} />
      </a>
      {/* its name and state follow the rail (sidebar.tsx) */}
      <button type="button" className="iconbtn side-toggle" id="side-toggle">
        <Icon name="panel" size={19} />
      </button>
      {/* Back and Forward: shown in the side menu only (bold.css) */}
      <HistoryNav />
      <nav className="nav" aria-label="Main" ref={nav} key={menu.map(([key]) => key).join()}>
        {menu.map(([nav, href, name]) => (
          <a
            key={nav}
            href={href}
            data-nav={nav}
            title={navTitle(nav) ?? undefined}
            className={nav === state.section ? 'active' : undefined}
            aria-current={nav === state.section ? 'page' : undefined}
          >
            <NavLabel nav={nav} label={name} />
          </a>
        ))}
      </nav>
      <div className="search">
        {/* biome-ignore lint/a11y/useSemanticElements: a form, so Enter searches; app.css and quick search use it */}
        <form id="search-form" role="search" onSubmit={onSearch}>
          <span className="qs-field">
            <span className="icon" aria-hidden="true">
              <BoxMagnifier />
            </span>
            <input
              ref={input}
              id="search-input"
              type="search"
              placeholder="Search skills, courses and tools"
              aria-label="Search skills, courses and tools"
              autoComplete="off"
            />
          </span>
        </form>
      </div>
      {/* the sidebar's lists (sidebar.tsx draws them in their own root) */}
      <div className="side-extra" id="side-extra" />
      <button type="button" className="search-open" id="search-open" aria-label="Search" onClick={onSearchOpen}>
        <ButtonMagnifier />
      </button>
      <div className="stats" id="stats">
        {state.stats && <StatPills key={state.statsDrawn} {...state.stats} />}
      </div>
      <button
        type="button"
        className="iconbtn top-more"
        id="top-more"
        aria-expanded="false"
        aria-controls="more-sheet"
        aria-label="More"
        title="More pages, your favorites and recent pages"
      >
        <Icon name="more" size={20} />
      </button>
      {/* biome-ignore lint/a11y/useAnchorContent: named by its aria-label; the account draws the learner's avatar in it */}
      <a className="avatar-btn" id="avatar-btn" href="#/profile" aria-label="Your profile" title="Your profile" />
      <a className="iconbtn" href="#/settings" aria-label="Settings" title="Settings">
        <Gear />
      </a>
    </div>
  );
}

/* ---------- what changes ---------- */
let state = QUIET;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const current = () => state;
/** sync: drawn before this returns (never from inside a React commit, such as the router drawing a page) */
function change(patch: Partial<HeaderState>, sync = false) {
  state = { ...state, ...patch };
  if (sync) flushSync(() => listeners.forEach((fn) => fn()));
  else listeners.forEach((fn) => fn());
}

let herePath = '';
const searchBox = () => document.getElementById('search-input') as HTMLInputElement | null;

/** the search box, with the menu opened to its full width when it is folded to a rail (no room for the box there) */
export function focusSearch(): void {
  if (
    document.documentElement.classList.contains('side-rail') &&
    matchMedia('(min-width: 1000px) and (min-height: 560px)').matches
  )
    APP.railSide?.(false);
  searchBox()?.focus();
}

function search(ev: FormEvent<HTMLFormElement>) {
  ev.preventDefault();
  location.hash = '#/search/' + encodeURIComponent((searchBox()?.value || '').trim());
}

/** the menu's order kept on this device, or nothing (procademy.device.v1 menuOrder) */
const keptMenu = (): string[] | undefined => {
  const o = deviceSaved(localStorage.getItem(SIDE_DEV)) as { menuOrder?: unknown };
  return Array.isArray(o.menuOrder) ? o.menuOrder.filter((k): k is string => typeof k === 'string') : undefined;
};
function keepMenu(keys: string[] | undefined) {
  try {
    const o = deviceSaved(localStorage.getItem(SIDE_DEV)) as Record<string, unknown>;
    if (keys) o.menuOrder = keys;
    else delete o.menuOrder;
    localStorage.setItem(SIDE_DEV, JSON.stringify(o));
  } catch {
    /* this visit only */
  }
}
/** the menu runs down the side (app.css), where it can be put in order */
const sideMenu = () =>
  !!window.matchMedia && matchMedia('(min-width: 1000px) and (min-height: 560px)').matches && !isPhone();

export const HEADER = {
  /** the menu back in its first order (Settings: Reset) */
  resetMenu(): void {
    keepMenu(undefined);
    change({ menu: undefined }, true);
  },
  /** after every page draw: its section lit in the menu, and the search box emptied off the results page */
  settled(path: string): void {
    herePath = path;
    change({ section: sectionOf(path) });
    const box = searchBox();
    if (box && !path.startsWith('/search')) box.value = '';
  },
  /** streak and points, read now */
  stats(): void {
    change({ stats: { days: STORE.streak().days, points: STORE.get().points }, statsDrawn: state.statsDrawn + 1 });
  },
};

/** phones: once the page's heading scrolls under the header, its name shows there instead of Procademy */
function followTitle(top: Element) {
  let queued = false;
  const place = () => {
    queued = false;
    const h1 = isPhone() && sectionOf(herePath) !== 'home' ? document.querySelector('main h1') : null,
      r = h1 && h1.getBoundingClientRect();
    const show = !!(r && r.height && r.bottom < top.getBoundingClientRect().bottom + 4);
    if (show) change({ title: (h1?.textContent || '').replace(/\s+/g, ' ').trim() }, true);
    top.classList.toggle('show-title', show && !!state.title);
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(place);
    }
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('hashchange', () => setTimeout(queue, 60));
}

// the box's hint: all of it when it fits, else just "Search"
function useFittedHint(input: React.RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const box = input.current,
      pen = document.createElement('canvas').getContext('2d');
    if (!box || !pen || !window.ResizeObserver) return;
    const hint = (t: string) => window.LANG?.tr(t) || t;
    const fit = () => {
      const cs = getComputedStyle(box),
        full = hint('Search skills, courses and tools');
      pen.font = cs.font;
      box.setAttribute(
        'placeholder',
        pen.measureText(full).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) <= box.clientWidth
          ? full
          : hint('Search'),
      );
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, [input]);
}

/* the menu, put in any order where it runs down the side: drag an item, or Alt+Up and Alt+Down (side-order.ts) */
function useMenuOrder(nav: React.RefObject<HTMLElement | null>, live: HTMLElement | null, order: string) {
  useEffect(() => {
    const list = nav.current;
    if (!list || !live) return;
    return bindSideOrder(list, {
      item: 'a[data-nav]',
      keyOf: (el) => el.dataset.nav || '',
      nameOf: (el) => (el.textContent || '').trim(),
      enabled: sideMenu,
      live,
      done(keys, moved, by) {
        keepMenu(keys);
        change({ menu: keys }, true);
        if (by === 'keys') document.querySelector<HTMLElement>(`header.top .nav a[data-nav="${moved}"]`)?.focus();
      },
    });
  }, [nav, live, order]);
}

function Header({ version }: { version: string }) {
  const now = useSyncExternalStore(subscribe, current, current);
  const input = useRef<HTMLInputElement>(null);
  const nav = useRef<HTMLElement>(null);
  useFittedHint(input);
  useMenuOrder(nav, document.getElementById('side-said'), (now.menu || []).join());
  return (
    <HeaderBar version={version} state={now} input={input} nav={nav} onSearch={search} onSearchOpen={focusSearch} />
  );
}

/** draws the header into index.html's <header class="top">, at once, and keeps its streak and points current */
export function drawHeader(): void {
  const top = document.querySelector('header.top');
  if (!top) return;
  // where a new place in the menu or My courses is said aloud
  if (!document.getElementById('side-said')) {
    const said = document.createElement('div');
    said.id = 'side-said';
    said.className = 'visually-hidden';
    said.setAttribute('aria-live', 'polite');
    document.body.appendChild(said);
  }
  state = { ...state, menu: keptMenu() };
  flushSync(() => createRoot(top).render(<Header version={__APP_VERSION__} />));
  followTitle(top);
  // every save, a moment later (not every page reads streak and points itself)
  let wait = 0;
  STORE.onChange(() => {
    clearTimeout(wait);
    wait = window.setTimeout(HEADER.stats, 200);
  });
}
