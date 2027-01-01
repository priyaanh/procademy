/*
 * The tutor by touch, as the Claude, Gemini and ChatGPT apps work on an iPad or a phone:
 *
 * - Your chats, where it is a drawer (a narrow page: an iPad held upright, a phone), follows a finger: a swipe left on
 *   the conversation pulls it in from the right, and a swipe right on it pushes it away. Let go past halfway, or with
 *   a flick, and it settles there; otherwise it slides back. The finger moves the drawer's own slide (its entrance
 *   animation in app.css), so letting go carries on from wherever the finger left it. With less motion it simply
 *   opens or closes once the swipe is clear.
 * - Press and hold a chat to open its menu (Pin, Rename, Delete…): on a touch screen its button shows only on the
 *   chat that is open.
 * - Dragging the conversation down while typing puts the on-screen keyboard away.
 *
 * Every listener is on the page's own elements, which are drawn afresh with the page, so nothing piles up.
 */
import { BACK_EDGE, claims, FLICK, HOLD_MS } from '../shell/side-swipe.ts';

/* ---------- following an eased slide with a finger ---------- */

/** the four numbers of a cubic-bezier() easing, or null for any other easing (taken as linear) */
export function bezierOf(easing: string | undefined): [number, number, number, number] | null {
  const m = /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(easing || '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])] : null;
}

/** the share of a slide's time (0 to 1) at which its easing has gone `progress` of the way, so the slide can be
    put exactly where the finger is */
export function timeFor(progress: number, bezier: [number, number, number, number] | null): number {
  const p = Math.min(1, Math.max(0, progress));
  if (!bezier) return p;
  const [x1, y1, x2, y2] = bezier;
  const at = (a: number, b: number, s: number) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (at(y1, y2, mid) < p) lo = mid;
    else hi = mid;
  }
  return at(x1, x2, (lo + hi) / 2);
}

/* ---------- Your chats as a drawer ---------- */

export interface DrawerSwipeOptions {
  /** the tutor page (.ai-page): a swipe on it can pull the drawer in, a swipe on the drawer push it away */
  page: HTMLElement;
  /** the drawer (#ai-side) */
  drawer: HTMLElement;
  /** whether Your chats is a drawer now (a narrow page) */
  enabled(): boolean;
  isOpen(): boolean;
  /** open or close it, as its buttons do (its slide starts; the finger then moves it) */
  open(): void;
  close(): void;
  /** the slide's name in app.css */
  slide?: string;
}

/** where a swipe on the page belongs to what is under the finger */
const OWN =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), canvas, svg:not(.ic), [popover], [data-noswipe], .ai-history-filter-menu';

function scrollsSideways(target: Element, stop: Element): boolean {
  for (let el: Element | null = target; el && el !== stop; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

/** listen for swipes that move Your chats; returns what stops listening */
export function bindDrawerSwipe(o: DrawerSwipeOptions): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  const name = o.slide || 'ai-history-enter';
  type Touching = {
    x: number;
    y: number;
    t: number;
    /** open when the touch started */
    wasOpen: boolean;
    claimed?: boolean;
    anim?: Animation | null;
    width?: number;
    duration?: number;
    bezier?: [number, number, number, number] | null;
    progress?: number;
    trail?: { x: number; t: number }[];
  };
  let now: Touching | null = null;

  const slideOf = (): Animation | null =>
    o.drawer.getAnimations?.().find((a) => 'animationName' in a && (a as CSSAnimation).animationName === name) ?? null;
  const put = (n: Touching, progress: number) => {
    n.progress = Math.min(1, Math.max(0, progress));
    if (n.anim) n.anim.currentTime = timeFor(n.progress, n.bezier ?? null) * (n.duration || 0);
  };
  function letGo(back: boolean) {
    const n = now;
    now = null;
    if (!n?.claimed) return;
    if (!n.anim) return; // less motion: it opened or closed as the swipe became clear
    const trail = n.trail || [],
      last = trail[trail.length - 1],
      first = trail.find((p) => last && last.t - p.t <= 100) || last,
      speed = last && first && last.t > first.t ? (first.x - last.x) / (last.t - first.t) : 0; // + toward open
    const open = back ? n.wasOpen : speed >= FLICK ? true : speed <= -FLICK ? false : (n.progress ?? 0) >= 0.5;
    if (open) {
      n.anim.playbackRate = 1;
      n.anim.play();
    } else o.close(); // the slide goes back the way it came, from where the finger left it
  }

  o.page.addEventListener(
    'touchstart',
    (ev) => {
      if (now?.claimed) letGo(true); // a second finger
      now = null;
      const t = ev.touches[0];
      if (ev.touches.length !== 1 || !t || !(ev.target instanceof Element) || !o.enabled()) return;
      const open = o.isOpen(),
        onDrawer = o.drawer.contains(ev.target);
      if (open ? !onDrawer : onDrawer || t.clientX <= BACK_EDGE) return;
      if (ev.target !== o.drawer && ev.target.closest(OWN)) return;
      if (!open && scrollsSideways(ev.target, o.page)) return;
      now = { x: t.clientX, y: t.clientY, t: ev.timeStamp || Date.now(), wasOpen: open };
    },
    { passive: true, signal },
  );
  o.page.addEventListener(
    'touchmove',
    (ev) => {
      const t = ev.touches[0];
      if (!now || !t) return;
      const dx = t.clientX - now.x,
        stamp = ev.timeStamp || Date.now();
      if (!now.claimed) {
        if (stamp - now.t > HOLD_MS) {
          now = null; // a press and hold: a chat's menu, or words selected
          return;
        }
        const c = claims(dx, t.clientY - now.y, 'right', !now.wasOpen);
        if (c === null) return;
        if (!c) {
          now = null;
          return;
        }
        now.claimed = true;
        now.trail = [];
        if (!now.wasOpen) o.open();
        const anim = slideOf();
        if (!anim) {
          if (now.wasOpen) o.close(); // less motion: no slide to follow
          return;
        }
        anim.pause();
        const effect = anim.effect as KeyframeEffect | null;
        now.anim = anim;
        now.duration = Number(effect?.getTiming().duration) || 440;
        now.bezier = bezierOf(effect?.getKeyframes?.()[0]?.easing);
        now.width = o.drawer.getBoundingClientRect().width || 360;
      }
      if (!now.anim) return;
      now.trail!.push({ x: t.clientX, t: stamp });
      if (now.trail!.length > 6) now.trail!.shift();
      put(now, now.wasOpen ? 1 - dx / now.width! : -dx / now.width!);
    },
    { passive: true, signal },
  );
  o.page.addEventListener('touchend', () => letGo(false), { passive: true, signal });
  o.page.addEventListener('touchcancel', () => letGo(true), { passive: true, signal });
  return () => stop.abort();
}

/* ---------- press and hold for a menu ---------- */

export interface HoldMenuOptions {
  /** the rows that have a menu: list's descendants matching this */
  row: string;
  /** open row's menu, leaving it open if it already is: it is asked again as the finger lifts, since lifting it is
      a tap outside a menu that has just opened, which puts the menu away */
  open(row: HTMLElement): void;
  /** how long a press is held, in ms */
  ms?: number;
}

/** where a press starts something else: the row's own buttons and its menu */
const HOLD_OWN = 'button, [popover], input, textarea';

/** press and hold a row of list (a touch screen) to open its menu; the tap that ends the hold opens nothing */
export function bindHoldMenus(list: HTMLElement, o: HoldMenuOptions): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  let press: { row: HTMLElement; x: number; y: number; timer: number } | null = null,
    /** the row whose menu the hold opened, until the finger lifts */
    fired: HTMLElement | null = null;
  const clear = () => {
    if (press) clearTimeout(press.timer);
    press = null;
  };
  const lift = () => {
    clear();
    const row = fired;
    fired = null;
    if (row) window.setTimeout(() => row.isConnected && o.open(row), 0); // after the lift's own tap outside
  };
  list.addEventListener(
    'touchstart',
    (ev) => {
      clear();
      const t = ev.touches[0];
      if (ev.touches.length !== 1 || !t || !(ev.target instanceof Element) || ev.target.closest(HOLD_OWN)) return;
      const row = ev.target.closest<HTMLElement>(o.row);
      if (!row || !list.contains(row)) return;
      press = {
        row,
        x: t.clientX,
        y: t.clientY,
        timer: window.setTimeout(() => {
          const held = press?.row;
          press = null;
          if (!held || !held.isConnected) return;
          try {
            navigator.vibrate?.(12);
          } catch {
            /* no buzz here */
          }
          fired = held;
          o.open(held);
          // then the tap that ends the hold doesn't open the chat (after opening: the menu may open with a click)
          const eat = (e: Event) => {
            e.preventDefault();
            e.stopPropagation();
          };
          window.addEventListener('click', eat, { capture: true, once: true });
          window.setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 1500);
        }, o.ms ?? 500),
      };
    },
    { passive: true, signal },
  );
  list.addEventListener(
    'touchmove',
    (ev) => {
      const t = ev.touches[0];
      if (press && t && Math.hypot(t.clientX - press.x, t.clientY - press.y) > 8) clear(); // a scroll
    },
    { passive: true, signal },
  );
  list.addEventListener('touchend', lift, { passive: true, signal });
  list.addEventListener('touchcancel', lift, { passive: true, signal });
  list.addEventListener(
    'contextmenu',
    (ev) => {
      if (ev.target instanceof Element && ev.target.closest(o.row)) ev.preventDefault(); // the menu is ours
    },
    { signal },
  );
  return () => {
    clear();
    stop.abort();
  };
}

/* ---------- the prompt bar at the bottom ---------- */

/** a screen worked by touch, where a chat's prompt bar stays at the bottom as in chat apps (app.css, from a tablet's width
    up): an iPad counts with a trackpad plugged in too, when it no longer says its pointer is a finger */
export const touchScreen = (): boolean =>
  !!window.matchMedia?.('(pointer: coarse)').matches || !!window.CSS?.supports?.('-webkit-touch-callout', 'none');

/** a conversation read to its end stays at its end when its room changes (the keyboard coming up, the iPad turned);
    one scrolled up to read something earlier stays where it is */
export function bindStayAtEnd(thread: HTMLElement): () => void {
  if (typeof ResizeObserver !== 'function') return () => {};
  const atEnd = () => thread.scrollHeight - thread.scrollTop - thread.clientHeight < 32;
  let end = true;
  const onScroll = () => {
    end = atEnd();
  };
  thread.addEventListener('scroll', onScroll, { passive: true });
  const stop = () => {
    room.disconnect();
    thread.removeEventListener('scroll', onScroll);
  };
  const room = new ResizeObserver(() => {
    if (!thread.isConnected) stop();
    else if (end) thread.scrollTop = thread.scrollHeight;
  });
  room.observe(thread);
  return stop;
}

/* ---------- the keyboard away ---------- */

/** dragging the conversation down while typing with the on-screen keyboard (body.kb-open, src/shell/phone.ts) puts
    the keyboard away, as chat apps do; a keyboard plugged in, or none on screen, leaves the field alone */
export function bindKeyboardAway(thread: HTMLElement, field: () => HTMLElement | null): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  let from: { x: number; y: number } | null = null;
  thread.addEventListener(
    'touchstart',
    (ev) => {
      const t = ev.touches[0];
      from = ev.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
    },
    { passive: true, signal },
  );
  thread.addEventListener(
    'touchmove',
    (ev) => {
      const t = ev.touches[0],
        f = field();
      if (!from || !t || !f) return;
      const dy = t.clientY - from.y;
      if (dy < 24 || dy < Math.abs(t.clientX - from.x)) return;
      from = null;
      if (document.activeElement === f && document.body.classList.contains('kb-open')) f.blur();
    },
    { passive: true, signal },
  );
  return () => stop.abort();
}
