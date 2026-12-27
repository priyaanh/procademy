/*
 * What happens each time a page is drawn into <main>: the history mark and the scroll place to come back to, a
 * tool's code fetched the first time its page opens, the page-in animation, the error card, the window title, and
 * the Courses filter. react-router picks the route (router.tsx); this draws it. The rest of the page frame
 * (breadcrumbs, tabs, the sidebar, the menus) is the frame's (shell.ts), which it hands over as hooks.
 */
import type { Crumb } from './crumbs.tsx';
import { dec, legacyRoutes, type Picked, pick, routeObjects } from './route-table.ts';
import { whileDrawing } from './page-drawing.ts';

/** the page the learner is on, as the frame shows it (none: not found) */
export interface Here {
  path: string;
  title: string;
  none?: boolean;
  crumbs?: Crumb[];
}

/** the frame's part in each page drawn (shell.ts) */
export interface FrameHooks {
  /** the page being left, while it is still on screen */
  leaving(from: string, to: string): void;
  /** the tab a tabbed page opens on instead (Words, Algebra tiles), or null */
  redirect(path: string): string | null;
  /** a page drawn (not while a tool's code loads) */
  shown(here: Here): void;
  /** after every draw: the menus, the sidebar and the search box */
  settled(path: string): void;
}

/* Tools whose code a page needs only when it opens: each is its own file in the build, fetched then, so a first
   visit downloads less. Every other page works without them; the one-file build and the service worker's offline
   copy still hold them all. Each list is in load order (calculator.ts uses calc.ts). */
type Load = () => Promise<unknown>;
const load = {
  calc: () => import('../tools/calc.ts'),
  calculator: () => import('../tools/calculator.ts'),
  shapes: () => import('../tools/shapes.ts'),
  geometry: () => import('../tools/geometry.ts'),
  measure: () => import('../tools/measure.ts'),
  numbers: () => import('../tools/numbers.ts'),
  data: () => import('../tools/data.ts'),
  percent: () => import('../tools/percent.ts'),
  fractions: () => import('../tools/fractions.ts'),
  integers: () => import('../tools/integers.ts'),
  chance: () => import('../tools/chance.ts'),
  tiles: () => import('../tools/tiles.ts'),
  setup: () => import('../practice/setup.ts'),
  leap: () => import('../tools/leap.ts'),
  check: () => import('../tutor/tutor-check.ts'),
} satisfies Record<string, Load>;
export const LAZY: Record<string, Load[]> = {
  CALC: [load.calc, load.calculator],
  CALCULATOR: [load.calc, load.calculator],
  GEOMETRY: [load.shapes, load.geometry],
  SHAPES: [load.shapes],
  MEASURE: [load.measure],
  NUMBERS: [load.numbers],
  DATA: [load.data],
  PERCENT: [load.percent],
  FRACTIONS: [load.fractions],
  INTEGERS: [load.integers],
  CHANCE: [load.chance],
  TILES: [load.tiles],
  SETUP: [load.setup],
  LEAP: [load.leap],
  TUTORCHECK: [load.check],
};
const loaded = (g: string) => !!(window as unknown as Record<string, unknown>)[g];
/** the tool modules a route's code names that haven't loaded yet */
export const missingFor = (fn: (...args: never[]) => unknown): string[] => {
  const code = String(fn);
  return Object.keys(LAZY).filter((g) => !loaded(g) && new RegExp('\\b' + g + '\\.').test(code));
};
export const need = (names: string[]): Promise<unknown> =>
  [...new Set(names.filter((g) => !loaded(g)).flatMap((g) => LAZY[g] ?? []))].reduce<Promise<unknown>>(
    (p, get) => p.then(() => get()),
    Promise.resolve(),
  );

/* the Courses page opens on the filter last chosen there, unless All was just chosen on it */
const UI_COURSES = 'procademy.ui.courses';
let lastPath = '';
export function lastCourses(): string {
  if (/^\/courses(\/|$)/.test(lastPath)) {
    try {
      localStorage.setItem(UI_COURSES, 'all');
    } catch {
      /* fine */
    }
    return 'all';
  }
  try {
    return localStorage.getItem(UI_COURSES) || 'all';
  } catch {
    return 'all';
  }
}

export const ROUTES = legacyRoutes();
const OBJECTS = routeObjects(ROUTES);
/** the address now, as the routes read it */
export const currentPath = (): string => location.hash.replace(/^#/, '') || '/';
/** the route an address draws (for fetching a tool's code ahead) */
export const routeFor = (path: string) => pick(ROUTES, OBJECTS, path)?.route ?? null;
/** the page last drawn */
export const pagePath = (): string => lastPath;
/** how many pages have been drawn so far (each drawing, a new address or the same one again) */
export const drawCount = (): number => drawVersion;

/* ---------- going back keeps your place: each visit is marked in the browser's history, and a page you go back to
   (with Back, a swipe, or a link to the page you just came from) opens where it was scrolled to ---------- */
try {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
} catch {
  /* fine */
}
/* The places are kept in this tab's sessionStorage too, written as the tab goes out of sight, so a page the browser
   reloads (a tab left in the background a while, which the browser may unload to save memory) opens where it was. */
const SCROLL_KEPT = 'procademy.scroll.v1';
const scrollMem = new Map<string, number>(
    ((): [string, number][] => {
      try {
        const kept: unknown = JSON.parse(sessionStorage.getItem(SCROLL_KEPT) || '[]');
        return Array.isArray(kept) ? kept.filter((e): e is [string, number] => typeof e?.[1] === 'number') : [];
      } catch {
        return [];
      }
    })(),
  ),
  trail: { hash: string; key: string | null }[] = [];
/** where the page was last scrolled to, as its scroll events said (a phone browser can report another place while
    the page is going, so the place isn't read then) */
let lastY = 0;
/** keep the places (the 30 latest) for a reload: this page's place first, unless it is still loading */
function keepPlaces() {
  if (navKey && !document.querySelector('#main > .boot-wait')) {
    scrollMem.delete(navKey);
    scrollMem.set(navKey, restoring ?? lastY);
  }
  try {
    sessionStorage.setItem(SCROLL_KEPT, JSON.stringify([...scrollMem].slice(-30)));
  } catch {
    /* the place just isn't kept */
  }
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) keepPlaces();
  });
  window.addEventListener('pagehide', keepPlaces);
  window.addEventListener(
    'scroll',
    () => {
      lastY = window.scrollY;
    },
    { passive: true },
  );
}
/** where the page was scrolled to just before APP.render drew it again: a screen drawn afresh can be short for a
    moment, and the browser would already have moved the page up by the time showPage reads it */
let heldY: number | null = null;
/** the place a page is on its way back to (scrollBackTo), while it is: the place it was left at, if it is drawn again
    or left before it gets there */
let restoring: number | null = null;
let navKey: string | null = null,
  navI = 0;
/** how many pages deep this visit is in the history (1: the first) */
export const visitIndex = (): number => navI;
/** mark this visit in the history (or find its mark): true when it was there already (Back, Forward, or drawn again) */
function stampVisit(): boolean {
  let st: unknown = history.state;
  if (st && typeof st === 'object' && 'pk' in st && st.pk) {
    navKey = String(st.pk);
    navI = ('pi' in st && Number(st.pi)) || 1;
    return true;
  }
  const mark = {
    pk: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    pi: navI + 1,
  };
  st = Object.assign({}, st && typeof st === 'object' ? st : {}, mark);
  try {
    history.replaceState(st, '');
  } catch {
    /* the place just isn't kept */
  }
  navKey = mark.pk;
  navI = mark.pi;
  return false;
}
/** scroll to y once the page is tall enough: a page can take a moment to draw, and on a phone (or a busy computer)
    the parts below the fold keep coming for a while, so it follows the page down for up to about ten seconds (600
    frames). It stops as soon as the learner scrolls, touches or presses a key, or another page is drawn, so it never
    pulls against them. */
function scrollBackTo(y: number) {
  const version = drawVersion;
  let n = 0,
    theirs = false;
  restoring = y;
  const quit = () => {
    theirs = true;
    restoring = null;
  };
  const ways = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  for (const way of ways) window.addEventListener(way, quit, { capture: true, passive: true });
  const done = () => {
    if (version === drawVersion) restoring = null;
    for (const way of ways) window.removeEventListener(way, quit, { capture: true });
  };
  const go = () => {
    if (theirs || version !== drawVersion) return done();
    const room = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.min(y, Math.max(0, room)));
    if (room >= y - 2 || n++ > 600) return done();
    requestAnimationFrame(go);
  };
  go();
}

let hooks: FrameHooks | null = null;
let redraw: (() => void) | null = null;
let drawVersion = 0;
let arriveTimer = 0;
/** the frame's part in each page drawn (shell.ts) */
export function connect(frame: FrameHooks) {
  hooks = frame;
}
/** how to ask the router to draw the page again (before it has drawn one, its first page is still to come) */
export function onRedraw(again: () => void) {
  redraw = again;
}
/** draw the current page again (APP.render) */
export const render = () => {
  heldY = restoring ?? window.scrollY;
  redraw?.();
};
/** the address a page opens on: the tab last chosen for a tabbed page, else the address itself */
export const openingPath = (raw: string): string => hooks?.redirect(raw) ?? raw;

const LOADING = '<div class="boot-wait" role="status"><span class="boot-dot" aria-hidden="true"></span>Loading…</div>';
const NO_LOAD =
  '<div class="card empty"><h1>This page couldn’t load</h1><p class="muted">Check the internet connection, then try again.</p><div class="btn-row" style="justify-content:center"><button type="button" class="btn primary" id="lazy-again">Try again</button><a class="btn" href="#/">Home</a></div></div>';

/** draw the page react-router picked for raw (path: the address it opens on) into main, with everything around it */
export function showPage(main: HTMLElement, raw: string, path: string, picked: Picked | null) {
  const version = ++drawVersion;
  const V = VIEWS;
  hooks?.leaving(lastPath, raw);
  if (path !== raw) {
    try {
      history.replaceState(history.state, '', '#' + path); // Words or Algebra tiles open on the tab last chosen there
    } catch {
      path = raw; // the first tab, then
      picked = pick(ROUTES, OBJECTS, raw);
    }
  }
  const leftY = heldY ?? restoring ?? window.scrollY;
  heldY = null;
  if (navKey && !main.querySelector(':scope > .boot-wait')) scrollMem.set(navKey, leftY); // where the page being left was scrolled to
  const known = stampVisit();
  let backY = known && navKey ? scrollMem.get(navKey) : undefined;
  if (!known) {
    // a link to the page just left before this one: back to its place too
    const prev = trail[trail.length - 2];
    if (prev && prev.hash === location.hash && prev.key && scrollMem.has(prev.key)) backY = scrollMem.get(prev.key);
  }
  if (!trail.length || trail[trail.length - 1]!.key !== navKey) {
    trail.push({ hash: location.hash, key: navKey });
    if (trail.length > 20) trail.shift();
  }
  if (window.TUTORUI) TUTORUI.setContext(null); // each view says what is on screen
  if (!/^\/tutor(?:\/|$)/.test(path)) window.APP?.foldForHistory?.(false);
  document.body.classList.remove('on-ai-page');
  if (picked) {
    const { route, m } = picked;
    const missing = missingFor(route.draw);
    if (missing.length) {
      // a tool's code comes first, the first time it opens
      const stillHere = () => drawVersion === version && currentPath() === path;
      main.innerHTML = LOADING;
      need(missing).then(
        () => {
          if (stillHere()) render();
        },
        () => {
          if (!stillHere()) return;
          main.innerHTML = NO_LOAD;
          main.querySelector('#lazy-again')!.addEventListener('click', render);
        },
      );
    } else {
      if (/\bTUTORPAGE\./.test(String(route.draw))) need(['CALCULATOR']).catch(() => {}); // the tutor checks homework lines with the calculator
      try {
        whileDrawing(() => route.draw(m, main));
        if (main.classList.contains('page-in')) {
          main.classList.remove('page-in');
          void main.offsetWidth;
        }
        main.classList.add('page-in');
        // the page's parts rise in on arrival (bold.css), not again when the page redraws part of itself later
        main.classList.add('arriving');
        clearTimeout(arriveTimer);
        arriveTimer = window.setTimeout(() => main.classList.remove('arriving'), 1800);
      } catch (e) {
        console.error(e);
        main.innerHTML = `<div class="card empty"><h1>Something went wrong</h1><p class="muted">${M.esc((e as Error).message)}</p><div class="btn-row" style="justify-content:center"><a class="btn primary" href="#/">Home</a></div></div>`;
      }
      const t = typeof route.title === 'function' ? route.title(m) : route.title;
      document.title =
        (t && t !== 'Home' ? t + ' · ' : '') + V.brand() + (window.PROCADEMY_OFFLINE ? ' (offline)' : '');
      hooks?.shown({ path, title: t || '', crumbs: route.crumbs?.(m) });
      const ct = path.match(/^\/courses\/([^/]+)$/);
      if (ct)
        try {
          localStorage.setItem(UI_COURSES, dec(ct[1]!));
        } catch {
          /* fine */
        }
    }
  } else {
    V.notFound(main);
    document.title = 'Not found · ' + V.brand();
    hooks?.shown({ path, title: '', none: true });
  }
  hooks?.settled(path);
  lastPath = path;
  if (backY && backY > 0) scrollBackTo(backY);
  else window.scrollTo(0, 0);
  document.documentElement.classList.remove('booting'); // the loading screen goes (index.html), once the first page is drawn
}
