/* The sidebar following a finger (side-swipe.ts), on its own in jsdom: which swipes take the menu and which way it
   goes, how wide it is drawn on the way, where it settles when let go, and the swipes the page keeps for itself.
   (The menu's real width and slide need layout: tests/e2e/scenarios/layout/computer-sidebar.e2e.ts.) */
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  bindSideSwipe,
  claims,
  dragWidth,
  HOLD_MS,
  type SideSwipe,
  type SideSwipeOptions,
  settleMs,
  settlesFolded,
} from './side-swipe.ts';
import type { SideAt } from './sidebar.tsx';

const SIZES = { rail: 68, open: 280 };

describe('claims', () => {
  test('a finger that has hardly moved could still be anything', () => {
    expect(claims(6, 2, 'left', false)).toBeNull();
    expect(claims(-11, 0, 'left', false)).toBeNull();
  });
  test('a move mostly up or down is a scroll, never the menu’s', () => {
    expect(claims(-8, 30, 'left', false)).toBe(false);
    expect(claims(20, -20, 'left', true)).toBe(false);
  });
  test('a slanted move waits until it is clearly sideways', () => {
    expect(claims(-14, 11, 'left', false)).toBeNull();
    expect(claims(-30, 11, 'left', false)).toBe(true);
  });
  test('down the left: open, a swipe left takes it; on the rail, a swipe right', () => {
    expect(claims(-20, 0, 'left', false)).toBe(true);
    expect(claims(20, 0, 'left', false)).toBe(false);
    expect(claims(20, 0, 'left', true)).toBe(true);
    expect(claims(-20, 0, 'left', true)).toBe(false);
  });
  test('down the right, the other way round', () => {
    expect(claims(20, 0, 'right', false)).toBe(true);
    expect(claims(-20, 0, 'right', false)).toBe(false);
    expect(claims(-20, 0, 'right', true)).toBe(true);
    expect(claims(20, 0, 'right', true)).toBe(false);
  });
});

describe('dragWidth', () => {
  test('follows the finger, between the rail and open', () => {
    expect(dragWidth(280, -100, 'left', SIZES)).toBe(180);
    expect(dragWidth(68, 100, 'left', SIZES)).toBe(168);
    expect(dragWidth(280, -400, 'left', SIZES)).toBe(68);
    expect(dragWidth(68, 400, 'left', SIZES)).toBe(280);
  });
  test('down the right, a finger moving left widens it', () => {
    expect(dragWidth(68, -100, 'right', SIZES)).toBe(168);
    expect(dragWidth(280, 100, 'right', SIZES)).toBe(180);
  });
});

describe('settlesFolded', () => {
  test('let go slowly, it settles on the nearer side', () => {
    expect(settlesFolded(150, 0, SIZES)).toBe(true);
    expect(settlesFolded(200, 0.1, SIZES)).toBe(false);
  });
  test('a flick goes the way it was going, however far it got', () => {
    expect(settlesFolded(250, -0.5, SIZES)).toBe(true);
    expect(settlesFolded(90, 0.5, SIZES)).toBe(false);
  });
});

describe('settleMs', () => {
  test('the part of the slide left to go, never too quick or longer than the whole slide', () => {
    expect(settleMs(174, true, SIZES)).toBe(225);
    expect(settleMs(70, true, SIZES)).toBe(140);
    expect(settleMs(68, false, SIZES)).toBe(450);
  });
});

/* ---------- listening on the page ---------- */

type Point = { x: number; y: number };
/** a touch event as a browser sends it, with the fingers on the screen */
function touch(target: Element, type: string, points: Point[]) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  const list = points.map((p) => ({ clientX: p.x, clientY: p.y, target }));
  Object.defineProperty(ev, 'touches', { value: type === 'touchend' || type === 'touchcancel' ? [] : list });
  Object.defineProperty(ev, 'changedTouches', { value: list });
  target.dispatchEvent(ev);
}
/** a finger from one place to another in steps, a frame apart */
function swipe(target: Element, from: Point, to: Point, { end = 'touchend', steps = 6 } = {}) {
  touch(target, 'touchstart', [from]);
  for (let i = 1; i <= steps; i++) {
    vi.advanceTimersByTime(16);
    touch(target, 'touchmove', [
      { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps },
    ]);
  }
  vi.advanceTimersByTime(16);
  touch(target, end, [to]);
}

let state: { at: SideAt; rail: boolean; on: boolean };
let follow: ReturnType<typeof vi.fn<(w: number) => void>>;
let settle: ReturnType<typeof vi.fn<(folded: boolean, ms: number) => void>>;
let bound: SideSwipe | null = null;

function setUp(page: React.ReactNode = <p>A page</p>) {
  render(
    <>
      <header className="top" data-testid="menu">
        <a href="#/courses">Courses</a>
        <input aria-label="Search" />
      </header>
      <main id="main" data-testid="main">
        {page}
      </main>
    </>,
  );
  const menu = screen.getByTestId('menu');
  // the menu down the left, open: 0 to 280 px (jsdom has no layout)
  menu.getBoundingClientRect = () => ({ left: 0, right: 280, top: 0, bottom: 800, width: 280 }) as DOMRect;
  const o: SideSwipeOptions = {
    menu,
    main: screen.getByTestId('main'),
    enabled: () => state.on,
    at: () => state.at,
    rail: () => state.rail,
    sizes: () => SIZES,
    follow,
    settle,
  };
  bound = bindSideSwipe(o);
  return { menu, main: screen.getByTestId('main') };
}

beforeEach(() => {
  vi.useFakeTimers();
  state = { at: 'left', rail: false, on: true };
  follow = vi.fn<(w: number) => void>();
  settle = vi.fn<(folded: boolean, ms: number) => void>();
});
afterEach(() => {
  bound?.stop();
  bound = null;
  vi.useRealTimers();
});

describe('bindSideSwipe', () => {
  test('a swipe left across the open menu folds it, drawing it narrower on the way', () => {
    const { menu } = setUp();
    swipe(screen.getByRole('link', { name: 'Courses' }), { x: 220, y: 300 }, { x: 40, y: 304 });
    expect(follow).toHaveBeenCalled();
    const widths = follow.mock.calls.map(([w]) => w);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(Math.min(...widths)).toBeLessThan(140);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle.mock.calls[0]![0]).toBe(true);
    expect(bound!.had()).toBe(true);
    expect(menu).toBeInTheDocument();
  });

  test('on the rail, a swipe right anywhere on the page opens it', () => {
    state.rail = true;
    const { main } = setUp();
    swipe(main, { x: 500, y: 300 }, { x: 760, y: 300 });
    expect(settle).toHaveBeenCalledWith(false, expect.any(Number));
  });

  test('down the right, a swipe right on the page folds it', () => {
    state.at = 'right';
    const { main } = setUp();
    swipe(main, { x: 400, y: 300 }, { x: 640, y: 300 });
    expect(settle).toHaveBeenCalledWith(true, expect.any(Number));
  });

  test('a short slow drag, let go before halfway, goes back', () => {
    state.rail = true;
    const { main } = setUp();
    touch(main, 'touchstart', [{ x: 500, y: 300 }]);
    for (let i = 1; i <= 10; i++) {
      vi.advanceTimersByTime(40);
      touch(main, 'touchmove', [{ x: 500 + i * 6, y: 300 }]);
    }
    vi.advanceTimersByTime(200); // the finger rests before it lifts: no flick
    touch(main, 'touchmove', [{ x: 560, y: 300 }]);
    vi.advanceTimersByTime(200);
    touch(main, 'touchend', [{ x: 560, y: 300 }]);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle).toHaveBeenLastCalledWith(true, expect.any(Number));
  });

  test('a swipe the way the menu can’t go, a scroll and a tap leave it alone', () => {
    const { main } = setUp();
    swipe(main, { x: 400, y: 300 }, { x: 640, y: 300 }); // open: right does nothing down the left
    swipe(main, { x: 600, y: 600 }, { x: 610, y: 200 }); // a scroll
    touch(main, 'touchstart', [{ x: 600, y: 300 }]);
    touch(main, 'touchend', [{ x: 600, y: 300 }]); // a tap
    expect(follow).not.toHaveBeenCalled();
    expect(settle).not.toHaveBeenCalled();
    expect(bound!.had()).toBe(false);
  });

  test('a press and hold before moving is not a swipe (a page picked up to move, words selected)', () => {
    const { menu } = setUp();
    touch(menu, 'touchstart', [{ x: 200, y: 300 }]);
    vi.advanceTimersByTime(HOLD_MS + 50);
    touch(menu, 'touchmove', [{ x: 60, y: 300 }]);
    touch(menu, 'touchend', [{ x: 60, y: 300 }]);
    expect(settle).not.toHaveBeenCalled();
  });

  test('a cancelled touch puts the menu back as it was', () => {
    const { main } = setUp();
    swipe(main, { x: 700, y: 300 }, { x: 420, y: 300 }, { end: 'touchcancel' });
    expect(settle).toHaveBeenCalledWith(false, expect.any(Number));
  });

  test('a second finger puts the menu back', () => {
    const { main } = setUp();
    touch(main, 'touchstart', [{ x: 700, y: 300 }]);
    vi.advanceTimersByTime(16);
    touch(main, 'touchmove', [{ x: 560, y: 300 }]);
    touch(main, 'touchstart', [
      { x: 560, y: 300 },
      { x: 800, y: 500 },
    ]);
    expect(settle).toHaveBeenCalledWith(false, expect.any(Number));
  });

  test('typing in the menu’s search box keeps its own swipes', () => {
    setUp();
    swipe(screen.getByRole('textbox', { name: 'Search' }), { x: 200, y: 100 }, { x: 40, y: 100 });
    expect(settle).not.toHaveBeenCalled();
  });

  test('a practice question keeps its swipes for Next and Previous, but the strip beside the menu is the menu’s', () => {
    const { main } = setUp(
      <div className="ex">
        <p>What is 3 + 4?</p>
      </div>,
    );
    const question = screen.getByText('What is 3 + 4?');
    swipe(question, { x: 800, y: 300 }, { x: 500, y: 300 });
    expect(settle).not.toHaveBeenCalled();
    swipe(main, { x: 295, y: 300 }, { x: 60, y: 300 }); // starts 15 px from the menu's edge
    expect(settle).toHaveBeenCalledWith(true, expect.any(Number));
  });

  test('a row that scrolls sideways keeps its swipes', () => {
    setUp(
      <div data-testid="row" style={{ overflowX: 'auto' }}>
        <span>Chips</span>
      </div>,
    );
    const row = screen.getByTestId('row');
    Object.defineProperty(row, 'scrollWidth', { value: 900 });
    Object.defineProperty(row, 'clientWidth', { value: 400 });
    swipe(screen.getByText('Chips'), { x: 800, y: 300 }, { x: 500, y: 300 });
    expect(settle).not.toHaveBeenCalled();
  });

  test('the screen’s left edge is kept for Back', () => {
    state.at = 'right';
    const { main } = setUp();
    swipe(main, { x: 10, y: 300 }, { x: 260, y: 300 });
    expect(settle).not.toHaveBeenCalled();
  });

  test('nothing moves where the menu isn’t down the side', () => {
    state.on = false;
    const { menu } = setUp();
    swipe(menu, { x: 220, y: 300 }, { x: 40, y: 300 });
    expect(follow).not.toHaveBeenCalled();
    expect(settle).not.toHaveBeenCalled();
  });

  test('once stopped, it listens no more', () => {
    const { menu } = setUp();
    bound!.stop();
    swipe(menu, { x: 220, y: 300 }, { x: 40, y: 300 });
    expect(settle).not.toHaveBeenCalled();
  });
});
