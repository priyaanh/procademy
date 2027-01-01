/* The tutor by touch (tutor-touch.ts), on its own in jsdom: Your chats following a finger as a drawer (its slide
   moved and let go), a press and hold opening a chat's menu, and dragging the conversation down putting the keyboard
   away. (The real drawer and its slide: tests/e2e/scenarios/tutor/tutor-touch.e2e.ts.) */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  bezierOf,
  bindDrawerSwipe,
  bindHoldMenus,
  bindKeyboardAway,
  bindStayAtEnd,
  timeFor,
  touchScreen,
} from './tutor-touch.ts';

describe('bezierOf and timeFor', () => {
  test('reads a cubic-bezier easing, and anything else is taken as linear', () => {
    expect(bezierOf('cubic-bezier(0.16, 1, 0.3, 1)')).toEqual([0.16, 1, 0.3, 1]);
    expect(bezierOf('ease')).toBeNull();
    expect(bezierOf(undefined)).toBeNull();
  });
  test('linear: the share of the time is the share of the way', () => {
    expect(timeFor(0.25, null)).toBe(0.25);
    expect(timeFor(2, null)).toBe(1);
    expect(timeFor(-1, null)).toBe(0);
  });
  test('a quick start: half the way is reached well before half the time, and the ends stay the ends', () => {
    const b: [number, number, number, number] = [0.16, 1, 0.3, 1];
    expect(timeFor(0.5, b)).toBeLessThan(0.2);
    expect(timeFor(0, b)).toBeCloseTo(0, 3);
    expect(timeFor(1, b)).toBeCloseTo(1, 3);
    expect(timeFor(0.9, b)).toBeGreaterThan(timeFor(0.5, b));
  });
});

/* ---------- touches as a browser sends them ---------- */
type Point = { x: number; y: number };
function touch(target: Element, type: string, points: Point[]) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  const list = points.map((p) => ({ clientX: p.x, clientY: p.y, target }));
  Object.defineProperty(ev, 'touches', { value: type === 'touchend' || type === 'touchcancel' ? [] : list });
  Object.defineProperty(ev, 'changedTouches', { value: list });
  target.dispatchEvent(ev);
}
function swipe(target: Element, from: Point, to: Point, { end = 'touchend', steps = 6, ms = 16 } = {}) {
  touch(target, 'touchstart', [from]);
  for (let i = 1; i <= steps; i++) {
    vi.advanceTimersByTime(ms);
    touch(target, 'touchmove', [
      { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps },
    ]);
  }
  vi.advanceTimersByTime(ms);
  touch(target, end, [to]);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('bindDrawerSwipe', () => {
  /** the drawer's slide, as a browser keeps it: paused, moved, played */
  const slide = () => ({
    animationName: 'ai-history-enter',
    currentTime: 440 as number | null,
    playbackRate: 1,
    effect: {
      getTiming: () => ({ duration: 440 }),
      getKeyframes: () => [{ easing: 'linear' }],
    },
    pause: vi.fn(),
    play: vi.fn(),
  });
  let stop = () => {};
  afterEach(() => stop());

  function setUp({ open = false, motion = true, enabled = true } = {}) {
    render(
      <div className="ai-page" data-testid="page">
        <div className="ai-thread" data-testid="thread">
          <p>Your question</p>
        </div>
        <textarea aria-label="Your question" />
        <dialog className="ai-side" data-testid="drawer" open={open}>
          <a href="#/tutor/1">A chat</a>
        </dialog>
      </div>,
    );
    const drawer = screen.getByTestId('drawer');
    drawer.getBoundingClientRect = () => ({ width: 360, left: 460, right: 820 }) as DOMRect;
    const anim = slide();
    let isOpen = open;
    const o = {
      open: vi.fn(() => {
        isOpen = true;
        anim.currentTime = 0;
      }),
      close: vi.fn(() => {
        isOpen = false;
      }),
    };
    (drawer as unknown as { getAnimations: () => unknown[] }).getAnimations = () => (motion && isOpen ? [anim] : []);
    stop = bindDrawerSwipe({
      page: screen.getByTestId('page'),
      drawer,
      enabled: () => enabled,
      isOpen: () => isOpen,
      open: o.open,
      close: o.close,
    });
    return { ...o, anim, drawer, thread: screen.getByTestId('thread') };
  }

  test('a swipe left on the conversation pulls Your chats in, following the finger, and it stays', () => {
    const s = setUp();
    touch(s.thread, 'touchstart', [{ x: 700, y: 300 }]);
    vi.advanceTimersByTime(16);
    touch(s.thread, 'touchmove', [{ x: 660, y: 302 }]);
    expect(s.open).toHaveBeenCalledTimes(1);
    expect(s.anim.pause).toHaveBeenCalled();
    const early = s.anim.currentTime!;
    for (const x of [600, 520, 440]) {
      vi.advanceTimersByTime(40);
      touch(s.thread, 'touchmove', [{ x, y: 302 }]);
    }
    expect(s.anim.currentTime!).toBeGreaterThan(early);
    vi.advanceTimersByTime(200);
    touch(s.thread, 'touchend', [{ x: 440, y: 302 }]);
    expect(s.anim.play).toHaveBeenCalled();
    expect(s.close).not.toHaveBeenCalled();
  });

  test('a short slow pull, let go before halfway, goes back', () => {
    const s = setUp();
    touch(s.thread, 'touchstart', [{ x: 700, y: 300 }]);
    for (let i = 1; i <= 8; i++) {
      vi.advanceTimersByTime(40);
      touch(s.thread, 'touchmove', [{ x: 700 - i * 10, y: 300 }]);
    }
    vi.advanceTimersByTime(200);
    touch(s.thread, 'touchmove', [{ x: 620, y: 300 }]);
    vi.advanceTimersByTime(200);
    touch(s.thread, 'touchend', [{ x: 620, y: 300 }]);
    expect(s.open).toHaveBeenCalledTimes(1);
    expect(s.close).toHaveBeenCalledTimes(1);
  });

  test('a swipe right on the open drawer pushes it away, the slide running back from the finger', () => {
    const s = setUp({ open: true });
    swipe(screen.getByRole('link', { name: 'A chat' }), { x: 500, y: 300 }, { x: 780, y: 300 });
    expect(s.anim.pause).toHaveBeenCalled();
    expect(s.anim.currentTime!).toBeLessThan(440);
    expect(s.close).toHaveBeenCalledTimes(1);
  });

  test('a swipe left on the open drawer, or a scroll in it, leaves it open', () => {
    const s = setUp({ open: true });
    swipe(s.drawer, { x: 700, y: 300 }, { x: 500, y: 300 });
    swipe(s.drawer, { x: 600, y: 600 }, { x: 610, y: 200 });
    expect(s.close).not.toHaveBeenCalled();
    expect(s.anim.pause).not.toHaveBeenCalled();
  });

  test('typing, a press and hold, and the left edge keep their own', () => {
    const s = setUp();
    swipe(screen.getByRole('textbox', { name: 'Your question' }), { x: 700, y: 300 }, { x: 400, y: 300 });
    swipe(s.thread, { x: 10, y: 300 }, { x: 300, y: 300 });
    touch(s.thread, 'touchstart', [{ x: 700, y: 300 }]);
    vi.advanceTimersByTime(600);
    touch(s.thread, 'touchmove', [{ x: 400, y: 300 }]);
    touch(s.thread, 'touchend', [{ x: 400, y: 300 }]);
    expect(s.open).not.toHaveBeenCalled();
  });

  test('a cancelled touch puts it back as it was', () => {
    const s = setUp();
    swipe(s.thread, { x: 700, y: 300 }, { x: 400, y: 300 }, { end: 'touchcancel' });
    expect(s.open).toHaveBeenCalledTimes(1);
    expect(s.close).toHaveBeenCalledTimes(1);
  });

  test('with less motion there is no slide to follow: it opens, or closes, once the swipe is clear', () => {
    const s = setUp({ motion: false });
    swipe(s.thread, { x: 700, y: 300 }, { x: 400, y: 300 });
    expect(s.open).toHaveBeenCalledTimes(1);
    expect(s.close).not.toHaveBeenCalled();
    swipe(s.drawer, { x: 500, y: 300 }, { x: 780, y: 300 });
    expect(s.close).toHaveBeenCalledTimes(1);
  });

  test('nothing moves where Your chats isn’t a drawer', () => {
    const s = setUp({ enabled: false });
    swipe(s.thread, { x: 700, y: 300 }, { x: 400, y: 300 });
    expect(s.open).not.toHaveBeenCalled();
  });
});

describe('bindHoldMenus', () => {
  let stop = () => {};
  afterEach(() => stop());
  function setUp() {
    render(
      <nav aria-label="Your chats" data-testid="list">
        <div className="ai-chat">
          <a href="#/tutor/1">Fractions</a>
          <button type="button">More options for Fractions</button>
        </div>
      </nav>,
    );
    const open = vi.fn();
    stop = bindHoldMenus(screen.getByTestId('list'), { row: '.ai-chat', open });
    return { open, link: screen.getByRole('link', { name: 'Fractions' }) };
  }

  test('a press held on a chat opens its menu, and the tap that ends it doesn’t open the chat', () => {
    const { open, link } = setUp();
    touch(link, 'touchstart', [{ x: 100, y: 100 }]);
    vi.advanceTimersByTime(520);
    expect(open).toHaveBeenCalledWith(link.closest('.ai-chat'));
    touch(link, 'touchend', [{ x: 100, y: 100 }]);
    vi.advanceTimersByTime(1);
    expect(open).toHaveBeenCalledTimes(2); // asked again after the lift, which a menu takes as a tap outside it
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  test('a quick tap, a scroll, or a press on the row’s own button opens no menu', () => {
    const { open, link } = setUp();
    touch(link, 'touchstart', [{ x: 100, y: 100 }]);
    vi.advanceTimersByTime(200);
    touch(link, 'touchend', [{ x: 100, y: 100 }]);
    touch(link, 'touchstart', [{ x: 100, y: 100 }]);
    touch(link, 'touchmove', [{ x: 100, y: 140 }]);
    vi.advanceTimersByTime(600);
    touch(screen.getByRole('button', { name: /More options/ }), 'touchstart', [{ x: 300, y: 100 }]);
    vi.advanceTimersByTime(600);
    expect(open).not.toHaveBeenCalled();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });

  test('a menu that opens with a click of its button still opens: only the tap that ends the hold is swallowed', () => {
    render(
      <nav aria-label="Chats" data-testid="chats">
        <div className="ai-chat">
          <a href="#/tutor/2">Slopes</a>
          <button type="button">More options for Slopes</button>
        </div>
      </nav>,
    );
    let opened = false;
    stop = bindHoldMenus(screen.getByTestId('chats'), {
      row: '.ai-chat',
      open(row) {
        const press = new MouseEvent('click', { bubbles: true, cancelable: true });
        row.querySelector('button')!.dispatchEvent(press);
        opened = !press.defaultPrevented;
      },
    });
    const link = screen.getByRole('link', { name: 'Slopes' });
    touch(link, 'touchstart', [{ x: 100, y: 100 }]);
    vi.advanceTimersByTime(520);
    expect(opened).toBe(true);
    const tap = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(tap);
    expect(tap.defaultPrevented).toBe(true);
  });

  test('the browser’s own long-press menu stays away from the rows', () => {
    const { link } = setUp();
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    link.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });
});

describe('touchScreen', () => {
  afterEach(() => vi.unstubAllGlobals());
  test.each([
    ['a finger as the pointer', true, false, true],
    ['an iPad with a trackpad', false, true, true],
    ['a computer', false, false, false],
  ])('%s', (_name, coarse, ios, touch) => {
    vi.stubGlobal('matchMedia', () => ({ matches: coarse }));
    vi.stubGlobal('CSS', { supports: () => ios });
    expect(touchScreen()).toBe(touch);
  });
});

describe('bindStayAtEnd', () => {
  let resized: () => void;
  const disconnect = vi.fn();
  function conversation(scrollTop: number) {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = disconnect;
        constructor(run: () => void) {
          resized = run;
        }
        observe() {}
      },
    );
    render(<div data-testid="talk" />);
    const talk = screen.getByTestId('talk');
    Object.defineProperties(talk, { scrollHeight: { value: 1000 }, clientHeight: { value: 400 } });
    bindStayAtEnd(talk);
    talk.scrollTop = scrollTop;
    talk.dispatchEvent(new Event('scroll'));
    return talk;
  }
  afterEach(() => vi.unstubAllGlobals());

  test('read to the end, it stays at the end when its room changes', () => {
    const talk = conversation(600);
    resized();
    expect(talk.scrollTop).toBe(1000);
  });
  test('scrolled up, it stays where it is', () => {
    const talk = conversation(200);
    resized();
    expect(talk.scrollTop).toBe(200);
  });
  test('it stops once the conversation has left the page', () => {
    const talk = conversation(600);
    disconnect.mockClear();
    cleanup();
    expect(talk.isConnected).toBe(false);
    resized();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});

describe('bindKeyboardAway', () => {
  let stop = () => {};
  afterEach(() => {
    stop();
    document.body.classList.remove('kb-open');
  });
  function setUp() {
    render(
      <>
        <div data-testid="thread">
          <p>An answer</p>
        </div>
        <textarea aria-label="Your question" />
      </>,
    );
    const field = screen.getByRole('textbox', { name: 'Your question' });
    stop = bindKeyboardAway(screen.getByTestId('thread'), () => field);
    return { field, thread: screen.getByTestId('thread') };
  }

  test('dragging the conversation down while typing on the screen’s keyboard puts it away', () => {
    const { field, thread } = setUp();
    field.focus();
    document.body.classList.add('kb-open');
    swipe(thread, { x: 200, y: 200 }, { x: 205, y: 280 });
    expect(field).not.toHaveFocus();
  });

  test('a drag up, a sideways drag, or a keyboard plugged in keeps typing going', () => {
    const { field, thread } = setUp();
    field.focus();
    document.body.classList.add('kb-open');
    swipe(thread, { x: 200, y: 300 }, { x: 200, y: 200 });
    swipe(thread, { x: 100, y: 300 }, { x: 260, y: 330 });
    expect(field).toHaveFocus();
    document.body.classList.remove('kb-open');
    swipe(thread, { x: 200, y: 200 }, { x: 200, y: 300 });
    expect(field).toHaveFocus();
  });
});
