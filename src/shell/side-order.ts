/*
 * Putting a list in the sidebar in any order (issue #12): the menu (Home, Courses, Practice…) and My courses.
 *
 * - With a mouse, press an item and drag it up or down; on a touch screen, press and hold it first.
 * - With the keyboard, Alt+Up and Alt+Down move the focused item (Escape puts a drag back where it started).
 * - The others slide out of the way (not with reduced motion: app.css), and the new place is said aloud.
 *
 * The items move in the page while they are dragged; when one is let go, done() is told the new order (to save it
 * and draw the list again). A click that ends a drag doesn't follow the link.
 */

/** the saved order applied to a list: the keys saved first, in their order, then any new ones in their own order;
    a key no longer in the list is left out */
export function inOrder<T>(items: readonly T[], keyOf: (item: T) => string, saved: unknown): T[] {
  const keys = Array.isArray(saved) ? saved.filter((k): k is string => typeof k === 'string') : [];
  const rank = (item: T) => {
    const at = keys.indexOf(keyOf(item));
    return at < 0 ? keys.length + items.indexOf(item) : at;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

export interface SideOrderOptions {
  /** the items that move: list's children matching this */
  item: string;
  /** an item's key (a menu item's data-nav, a course's id) */
  keyOf(el: HTMLElement): string;
  /** what an item is called, for the place said aloud */
  nameOf(el: HTMLElement): string;
  /** whether the list can be put in order now (the menu only where it runs down the side) */
  enabled(): boolean;
  /** where the new place is said aloud */
  live: HTMLElement;
  /** the new order, once an item is let go (or moved with the keyboard: by: 'keys') */
  done(keys: string[], moved: string, by: 'drag' | 'keys'): void;
}

const HOLD_MS = 380;

/** start listening on list; returns what stops it */
export function bindSideOrder(list: HTMLElement, o: SideOrderOptions): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  const items = () =>
    [...list.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.matches(o.item));
  const keys = () => items().map(o.keyOf);
  const say = (el: HTMLElement) => {
    const all = items();
    o.live.textContent = `${o.nameOf(el)}: position ${all.indexOf(el) + 1} of ${all.length}`;
  };

  /** put el before `before` (null: last), sliding the others from where they were */
  function place(el: HTMLElement, before: Element | null) {
    if (before === el || el.nextElementSibling === before) return;
    const was = items()
      .filter((x) => x !== el)
      .map((x) => ({ x, top: x.offsetTop }));
    list.insertBefore(el, before);
    for (const { x, top } of was) {
      const dy = top - x.offsetTop;
      if (!dy) continue;
      x.style.transition = 'none';
      x.style.transform = `translateY(${dy}px)`;
      void x.offsetWidth;
      x.style.transition = '';
      x.style.transform = '';
    }
  }

  let press: { el: HTMLElement; y: number; x: number; mouse: boolean; timer: number } | undefined;
  let drag: { el: HTMLElement; grab: number; from: string[]; moved: boolean } | undefined;
  const clearPress = () => {
    if (press) window.clearTimeout(press.timer);
    press = undefined;
  };
  /* Everything while dragging is measured from where the items sit in the list (offsetTop, the list being their
     offsetParent while sorting: app.css), never from where they are drawn: the others slide for a moment after each
     move, and reading their sliding boxes made the order flip back and forth, so the list bobbed about. */
  /** where the list's items start, on the screen */
  const origin = () => list.getBoundingClientRect().top + list.clientTop;
  /** the dragged item drawn under the pointer, where it was picked up */
  const follow = (y: number) => {
    if (!drag) return;
    const { el, grab } = drag;
    el.style.setProperty('--sb-dy', `${y - grab - (origin() + el.offsetTop)}px`);
  };
  function start(el: HTMLElement, y: number) {
    clearPress();
    list.classList.add('sb-sorting');
    drag = { el, grab: y - (origin() + el.offsetTop), from: keys(), moved: false };
    el.classList.add('sb-lifted');
    document.body.classList.add('sorting-cards');
    try {
      navigator.vibrate?.(12);
    } catch {
      /* not every browser allows it */
    }
  }
  function over(y: number) {
    if (!drag) return;
    drag.moved = true;
    follow(y);
    const { el } = drag;
    const others = items().filter((x) => x !== el);
    // the first item whose middle (where it sits, not where it is sliding) is below the pointer: the dragged one goes
    // before it. A move shifts that item by the dragged one's height, so the pointer must come back past it by as much
    // to undo the move: the order can't flicker at a boundary.
    const at = y - origin();
    const before = others.find((x) => at < x.offsetTop + x.offsetHeight / 2);
    const after = before ?? others[others.length - 1]?.nextElementSibling ?? null;
    place(el, before ?? after);
    follow(y);
  }
  function finish(cancel: boolean) {
    clearPress();
    if (!drag) return;
    const { el, from, moved } = drag;
    drag = undefined;
    el.classList.remove('sb-lifted');
    el.style.removeProperty('--sb-dy');
    list.classList.remove('sb-sorting');
    document.body.classList.remove('sorting-cards');
    if (cancel) {
      for (const k of from) {
        const x = items().find((i) => o.keyOf(i) === k);
        if (x) list.appendChild(x);
      }
      return;
    }
    if (!moved) return;
    // the click that ends the drag doesn't open the page
    const eat = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener('click', eat, { capture: true, once: true });
    window.setTimeout(() => window.removeEventListener('click', eat, { capture: true }), 0);
    const now = keys();
    if (now.join() !== from.join()) {
      say(el);
      o.done(now, o.keyOf(el), 'drag');
    }
  }

  list.addEventListener(
    'pointerdown',
    (ev) => {
      if (!(ev.target instanceof Element) || ev.button > 0 || drag || !o.enabled()) return;
      const el = ev.target.closest<HTMLElement>(o.item);
      if (!el || el.parentElement !== list) return;
      clearPress();
      const mouse = ev.pointerType === 'mouse';
      const { clientX: x, clientY: y } = ev;
      press = { el, x, y, mouse, timer: mouse ? 0 : window.setTimeout(() => press && start(press.el, y), HOLD_MS) };
    },
    { signal },
  );
  window.addEventListener(
    'pointermove',
    (ev) => {
      if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 6) {
        if (press.mouse) start(press.el, press.y);
        else clearPress(); // a touch that moves first is a scroll
      }
      if (drag) over(ev.clientY);
    },
    { signal },
  );
  window.addEventListener('pointerup', () => finish(false), { signal });
  window.addEventListener('pointercancel', () => finish(true), { signal });
  window.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key === 'Escape' && drag) {
        ev.preventDefault();
        finish(true);
      }
    },
    { signal, capture: true },
  );
  list.addEventListener('dragstart', (ev) => ev.preventDefault(), { signal });
  list.addEventListener(
    'touchmove',
    (ev) => {
      if (drag) ev.preventDefault();
    },
    { signal, passive: false },
  );
  list.addEventListener(
    'contextmenu',
    (ev) => {
      if (drag || press) ev.preventDefault();
    },
    { signal },
  );

  list.addEventListener(
    'keydown',
    (ev) => {
      if (!ev.altKey || ev.ctrlKey || ev.metaKey || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown')) return;
      if (!(ev.target instanceof Element) || !o.enabled()) return;
      const el = ev.target.closest<HTMLElement>(o.item);
      if (!el || el.parentElement !== list) return;
      ev.preventDefault();
      const all = items();
      const from = all.indexOf(el);
      const to = from + (ev.key === 'ArrowUp' ? -1 : 1);
      if (to < 0 || to >= all.length) return;
      place(el, ev.key === 'ArrowUp' ? all[to]! : all[to]!.nextElementSibling);
      el.focus(); // moving it took the focus away
      say(el);
      o.done(keys(), o.keyOf(el), 'keys');
    },
    { signal },
  );

  return () => {
    finish(true);
    stop.abort();
  };
}
