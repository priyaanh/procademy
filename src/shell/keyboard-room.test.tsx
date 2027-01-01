/* The on-screen keyboard (keyboard-room.ts), on its own in jsdom, which has no visual viewport: a stand-in one, whose
   height shrinks as the keyboard comes up. */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { keepFieldInView } from './keyboard-room.ts';

const FULL = 1180;
const root = document.documentElement;
let view: EventTarget & { height: number; pageTop: number; offsetTop: number; scale: number };
let field: HTMLTextAreaElement;
let stop: () => void;
const seen = () => root.style.getPropertyValue('--seen-bottom');
const keyboard = (height: number) => {
  view.height = FULL - height;
  view.dispatchEvent(new Event('resize'));
};

beforeEach(() => {
  view = Object.assign(new EventTarget(), { height: FULL, pageTop: 0, offsetTop: 0, scale: 1 });
  vi.stubGlobal('visualViewport', view);
  vi.stubGlobal('innerHeight', FULL);
  vi.stubGlobal('scrollTo', vi.fn());
  document.body.innerHTML = '<main><textarea aria-label="Your question"></textarea></main>';
  field = document.querySelector('textarea')!;
  field.scrollIntoView = vi.fn();
  stop = keepFieldInView(document.querySelector('main')!);
});
afterEach(() => {
  stop();
  root.removeAttribute('style');
  document.body.className = '';
  vi.unstubAllGlobals();
});

describe('keepFieldInView', () => {
  test('the keyboard up, then away: where the page is seen to end follows it', () => {
    field.focus();
    keyboard(350);
    expect(document.body).toHaveClass('kb-open');
    expect(seen()).toBe('830px');
    field.blur();
    keyboard(0);
    expect(document.body).not.toHaveClass('kb-open');
    expect(seen()).toBe('');
  });
  test('the row of keys over a plugged-in keyboard takes its room, but is not the keyboard', () => {
    field.focus();
    keyboard(55);
    expect(document.body).not.toHaveClass('kb-open');
    expect(seen()).toBe('1125px');
  });
  test('zooming in, or nothing being typed in, changes nothing', () => {
    keyboard(350);
    expect(seen()).toBe('');
    field.focus();
    view.scale = 2;
    keyboard(590);
    expect(seen()).toBe('');
  });
  test('the page slid up by the browser still ends at the keyboard, and the tutor slides back', () => {
    field.focus();
    view.pageTop = 120;
    keyboard(350);
    expect(seen()).toBe('950px');
    expect(window.scrollTo).not.toHaveBeenCalled();
    document.body.classList.add('on-ai-page');
    keyboard(350);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    view.pageTop = 0;
    view.dispatchEvent(new Event('scroll'));
    expect(seen()).toBe('830px');
  });
});
