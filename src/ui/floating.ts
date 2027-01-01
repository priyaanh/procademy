/*
 * A popup that can be moved by its top bar and made bigger or smaller from every side and corner, with a mouse, a
 * finger or the arrow keys. It never leaves the screen, and comes back where it was left. On a phone it fills the
 * screen (app.css), so there it does neither.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Room {
  w: number;
  h: number;
  minW: number;
  minH: number;
}
/** a side (n, e, s, w) or a corner (ne…) */
export const EDGES = ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw'] as const;
export type Edge = (typeof EDGES)[number];

const GAP = 8; // it keeps this far from the screen's edges
const between = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** the box, small enough for the screen and all on it */
export function inRoom(b: Box, r: Room): Box {
  const w = between(b.w, Math.min(r.minW, r.w - 2 * GAP), r.w - 2 * GAP),
    h = between(b.h, Math.min(r.minH, r.h - 2 * GAP), r.h - 2 * GAP);
  return { x: between(b.x, GAP, r.w - GAP - w), y: between(b.y, GAP, r.h - GAP - h), w, h };
}

/** the box with one side or corner dragged this far: the sides across from it stay where they are */
export function pulled(b: Box, edge: Edge, dx: number, dy: number, r: Room): Box {
  let { x, y, w, h } = b;
  if (edge.includes('e')) w = between(b.w + dx, r.minW, r.w - GAP - b.x);
  if (edge.includes('s')) h = between(b.h + dy, r.minH, r.h - GAP - b.y);
  if (edge.includes('w')) {
    w = between(b.w - dx, r.minW, b.x + b.w - GAP);
    x = b.x + b.w - w;
  }
  if (edge.includes('n')) {
    h = between(b.h - dy, r.minH, b.y + b.h - GAP);
    y = b.y + b.h - h;
  }
  return { x, y, w, h };
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export interface FloatingOptions {
  /** what it is dragged by (buttons in it still press), and the part of it that takes the arrow keys */
  bar: HTMLElement;
  mover: HTMLElement;
  minW: number;
  minH: number;
  /** where its place is kept on this device */
  key: string;
  /** the screen is wide enough for it to float */
  floats: () => boolean;
}

/** makes the popup movable and resizable; returns what stops it listening to the window */
export function floating(el: HTMLElement, o: FloatingOptions): () => void {
  const room = (): Room => ({ w: window.innerWidth, h: window.innerHeight, minW: o.minW, minH: o.minH });
  let box: Box | null = null;
  try {
    const b = JSON.parse(localStorage.getItem(o.key) || 'null') as Box | null;
    if (b && [b.x, b.y, b.w, b.h].every(Number.isFinite)) box = b;
  } catch {
    /* nothing kept */
  }
  const put = () => {
    const at = box && o.floats() ? inRoom(box, room()) : null;
    el.classList.toggle('is-placed', !!at);
    for (const [name, v] of Object.entries({ left: at?.x, top: at?.y, width: at?.w, height: at?.h }))
      el.style.setProperty(name, v === undefined ? '' : `${Math.round(v)}px`);
  };
  const keep = () => {
    try {
      if (box) localStorage.setItem(o.key, JSON.stringify(box));
      else localStorage.removeItem(o.key);
    } catch {
      /* no room: it opens where it always does */
    }
  };
  const now = (): Box => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  const moved = (b: Box, dx: number, dy: number) => inRoom({ ...b, x: b.x + dx, y: b.y + dy }, room());

  const drag = (ev: PointerEvent, on: HTMLElement, change: (b: Box, dx: number, dy: number) => Box) => {
    if (ev.button !== 0 || !o.floats()) return;
    ev.preventDefault();
    const start = now(),
      stop = new AbortController(),
      { signal } = stop;
    try {
      on.setPointerCapture(ev.pointerId);
    } catch {
      /* the pointer is already up */
    }
    el.classList.add('is-dragged');
    on.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== ev.pointerId) return;
        box = change(start, e.clientX - ev.clientX, e.clientY - ev.clientY);
        put();
      },
      { signal },
    );
    const end = (e: PointerEvent) => {
      if (e.pointerId !== ev.pointerId) return;
      stop.abort();
      el.classList.remove('is-dragged');
      keep();
    };
    on.addEventListener('pointerup', end, { signal });
    on.addEventListener('pointercancel', end, { signal });
  };
  const keys = (on: HTMLElement, change: (b: Box, dx: number, dy: number) => Box) =>
    on.addEventListener('keydown', (ev) => {
      const a = ARROWS[ev.key];
      if (!a || !o.floats()) return;
      ev.preventDefault();
      box = change(now(), a[0] * 24, a[1] * 24);
      put();
      keep();
    });

  for (const edge of EDGES) {
    // the corner at the bottom right is also a button, for the arrow keys
    const grip: HTMLElement = document.createElement(edge === 'se' ? 'button' : 'span');
    grip.className = `float-grip at-${edge}`;
    grip.dataset.edge = edge;
    const pull = (b: Box, dx: number, dy: number) => pulled(b, edge, dx, dy, room());
    if (grip instanceof HTMLButtonElement) {
      grip.type = 'button';
      grip.title = 'Drag any side to resize, or use the arrow keys here';
      grip.setAttribute('aria-label', 'Resize with the arrow keys');
      keys(grip, pull);
    } else grip.setAttribute('aria-hidden', 'true');
    grip.addEventListener('pointerdown', (ev) => drag(ev, grip, pull));
    el.append(grip);
  }
  const pressable = (t: EventTarget | null) => {
    const b = t instanceof Element ? t.closest('button, a, input') : null;
    return b && b !== o.mover;
  };
  o.bar.addEventListener('pointerdown', (ev) => pressable(ev.target) || drag(ev, o.bar, moved));
  o.bar.addEventListener('dblclick', (ev) => {
    if (pressable(ev.target)) return;
    box = null; // back to its usual size, in the middle
    put();
    keep();
  });
  keys(o.mover, moved);
  put();
  window.addEventListener('resize', put);
  return () => window.removeEventListener('resize', put);
}
