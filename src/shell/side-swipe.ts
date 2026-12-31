/*
 * The sidebar follows a finger, as the side menus of the Claude, Gemini and Google apps do: on an iPad held sideways
 * (any touch screen wide enough for the menu down the side). Where the menu is open, a swipe toward the screen's
 * edge folds it to the rail of icons; where it is a rail, a swipe toward the page opens it. Down the left that is left
 * to fold and right to open; down the right, the other way round. The swipe can start on the menu or anywhere on the
 * page, and the menu's edge moves with the finger: let go past halfway, or with a flick, and it settles there;
 * otherwise it slides back.
 *
 * The page keeps the swipes it has its own use for: Next and Previous in a practice set (phone.ts), drawings, graphs
 * and sliders, a row or table that scrolls sideways, and text being typed. The strip of the page right beside the
 * menu is still the menu's. A swipe up or down still scrolls, the screen's left edge is for Back (phone.ts), and a
 * press and hold still picks up a page to put in order (side-order.ts) or selects words.
 */
import type { SideAt } from './sidebar.tsx';

/** whether the menu runs down the side of the screen (app.css), rather than along the top */
export const sideDown = (): boolean =>
  !!window.matchMedia && matchMedia('(min-width: 1000px) and (min-height: 560px)').matches;

/** the menu's two widths, in CSS pixels */
export interface SideSizes {
  rail: number;
  open: number;
}

/** how far a finger moves before it is a swipe or a scroll */
export const SLOP = 12;
/** a finger held this long before it moves is a press and hold, not a swipe */
export const HOLD_MS = 350;
/** a flick this fast (px per ms) settles the menu the way it was going, however far it got */
export const FLICK = 0.35;
/** the strip of the page beside the menu where a swipe is always the menu's */
export const BESIDE = 24;
/** the screen's left edge, kept for Back */
export const BACK_EDGE = 22;

/** +1 where a finger moving right opens the menu (down the left), -1 down the right */
export const opensToward = (at: SideAt): 1 | -1 => (at === 'left' ? 1 : -1);

/** whether a finger that has moved (dx, dy) has the menu (true), never will in this touch (false), or can't tell
    yet (null): a sideways move the way the menu can go, before it goes far up or down */
export function claims(dx: number, dy: number, at: SideAt, rail: boolean): boolean | null {
  const ax = Math.abs(dx),
    ay = Math.abs(dy);
  if (ay >= SLOP && ay >= ax) return false; // a scroll
  if (ax < SLOP || ax <= ay * 1.5) return null; // clearly sideways first: a slanted scroll never moves the menu
  const opening = Math.sign(dx) === opensToward(at);
  return rail ? opening : !opening;
}

/** the menu's width with the finger dx from where it started, between the rail and open */
export function dragWidth(start: number, dx: number, at: SideAt, s: SideSizes): number {
  return Math.round(Math.min(s.open, Math.max(s.rail, start + dx * opensToward(at))));
}

/** where the menu settles when let go at width, moving at speed (px per ms, + toward open): a flick goes its way,
    otherwise the nearer of the two. true: folded to the rail */
export function settlesFolded(width: number, speed: number, s: SideSizes): boolean {
  if (speed >= FLICK) return false;
  if (speed <= -FLICK) return true;
  return width < (s.rail + s.open) / 2;
}

/** how long the rest of the slide takes, in ms: the part of the way left to go, of the whole slide's time */
export function settleMs(width: number, folded: boolean, s: SideSizes, whole = 450): number {
  const left = Math.abs((folded ? s.rail : s.open) - width) / Math.max(1, s.open - s.rail);
  return Math.round(Math.max(140, Math.min(whole, left * whole)));
}

/** where a finger starting on target belongs to the page rather than the menu */
const PAGE_OWN =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), canvas, svg:not(.ic), .viz, .mtable, .cx-page, .calc, [data-noswipe], dialog';
/** on the menu itself, only typing and the search results keep their swipes */
const MENU_OWN = 'input, textarea, select, .qs-panel, [data-noswipe]';
/** a practice question, or a page with Next and Previous: a sideways swipe on it presses them (phone.ts), so it
    stays the page's before the question is answered too, and never folds the menu by surprise */
const NEXT_PREV = '.ex, #next, #prev, [data-swipe]';

/** something between target and the page that scrolls sideways */
function scrollsSideways(target: Element, stop: Element): boolean {
  for (let el: Element | null = target; el && el !== stop && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

export interface SideSwipeOptions {
  /** the menu (header.top) */
  menu: HTMLElement;
  /** the page (<main>) */
  main: HTMLElement;
  /** whether the menu runs down the side now, with nothing over it */
  enabled(): boolean;
  at(): SideAt;
  /** folded to the rail */
  rail(): boolean;
  sizes(): SideSizes;
  /** the finger has the menu: draw it this wide, its contents as when open */
  follow(width: number): void;
  /** let go: settle folded (true) or open, taking ms */
  settle(folded: boolean, ms: number): void;
}

export interface SideSwipe {
  /** whether the latest touch moved the menu (until the next one starts): the page's own swipe then does nothing */
  had(): boolean;
  stop(): void;
}

type Touching = {
  x: number;
  y: number;
  t: number;
  at: SideAt;
  /** folded when the touch started */
  rail: boolean;
  /** has the menu: its width when the finger took it, and the last few places, for the speed */
  start?: number;
  trail?: { x: number; t: number }[];
  width?: number;
};

/** start listening for swipes that move the menu */
export function bindSideSwipe(o: SideSwipeOptions): SideSwipe {
  const stop = new AbortController();
  const { signal } = stop;
  let now: Touching | null = null,
    had = false,
    frame = 0,
    sizes: SideSizes = { rail: 68, open: 280 };

  /** whether a touch at (x, y) on target can move the menu */
  function mayStart(target: Element, x: number): boolean {
    const onMenu = o.menu.contains(target);
    if (onMenu) return !target.closest(MENU_OWN);
    if (x <= BACK_EDGE) return false; // Back's (phone.ts), or the browser's own
    if (target.closest(PAGE_OWN)) return false;
    const r = o.menu.getBoundingClientRect(),
      beside = o.at() === 'left' ? x - r.right : r.left - x;
    if (beside >= 0 && beside <= BESIDE) return true;
    if (o.main.contains(target) && o.main.querySelector(NEXT_PREV)) return false;
    return !scrollsSideways(target, o.main.contains(target) ? o.main : document.body);
  }

  const draw = () => {
    frame = 0;
    if (now?.width != null) o.follow(now.width);
  };
  function letGo(back: boolean) {
    const n = now;
    now = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!n || n.start == null || n.width == null) return;
    const trail = n.trail || [],
      last = trail[trail.length - 1],
      first = trail.find((p) => last && last.t - p.t <= 100) || last,
      speed = last && first && last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * opensToward(n.at) : 0;
    const folded = back ? n.rail : settlesFolded(n.width, speed, sizes);
    o.settle(folded, settleMs(n.width, folded, sizes));
  }

  document.addEventListener(
    'touchstart',
    (ev) => {
      if (now?.start != null) letGo(true); // a second finger: the menu goes back
      now = null;
      had = false;
      const t = ev.touches[0];
      if (ev.touches.length !== 1 || !t || !(ev.target instanceof Element) || !o.enabled()) return;
      if (!mayStart(ev.target, t.clientX)) return;
      now = { x: t.clientX, y: t.clientY, t: ev.timeStamp || Date.now(), at: o.at(), rail: o.rail() };
    },
    { passive: true, signal },
  );
  document.addEventListener(
    'touchmove',
    (ev) => {
      const t = ev.touches[0];
      if (!now || !t) return;
      const dx = t.clientX - now.x,
        stamp = ev.timeStamp || Date.now();
      if (now.start == null) {
        // a press and hold (a page picked up to move, words selected), or a page already being moved: not a swipe
        if (stamp - now.t > HOLD_MS || document.body.classList.contains('sorting-cards')) {
          now = null;
          return;
        }
        const c = claims(dx, t.clientY - now.y, now.at, now.rail);
        if (c === null) return;
        if (!c) {
          now = null;
          return;
        }
        sizes = o.sizes();
        had = true;
        now.start = (now.rail ? sizes.rail : sizes.open) - dx * opensToward(now.at); // no jump as it takes hold
        now.trail = [];
      }
      now.width = dragWidth(now.start, dx, now.at, sizes);
      now.trail!.push({ x: t.clientX, t: stamp });
      if (now.trail!.length > 6) now.trail!.shift();
      if (!frame) frame = requestAnimationFrame(draw);
    },
    { passive: true, signal },
  );
  document.addEventListener('touchend', () => letGo(false), { passive: true, signal });
  document.addEventListener('touchcancel', () => letGo(true), { passive: true, signal });
  return { had: () => had, stop: () => stop.abort() };
}
