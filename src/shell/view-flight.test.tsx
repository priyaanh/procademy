/* One smooth change of page (view-flight.ts), on its own in jsdom with a stand-in for the browser's view transitions:
   without them, or with less motion, the page simply changes; with them, the old page is held until the new one is
   drawn (or the wait is up, when onLate says so), and <html> carries the flight's class only while it runs. */
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fly } from './view-flight.ts';

/** the document as the stand-in sees it: startViewTransition may be there or not */
const vt = document as unknown as { startViewTransition?: unknown };
const html = document.documentElement;

/** a stand-in for document.startViewTransition: runs the update at once, and finishes when told to */
function standIn() {
  let finish!: () => void;
  const finished = new Promise<void>((res) => {
    finish = res;
  });
  const updates: Promise<void>[] = [];
  const start = vi.fn((update: () => Promise<void>) => {
    updates.push(update());
    return { finished };
  });
  vt.startViewTransition = start;
  return { start, updates, finish };
}

afterEach(() => {
  delete vt.startViewTransition;
  delete html.dataset.motion;
  html.className = '';
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('fly', () => {
  test('without view transitions, the page simply changes', () => {
    const go = vi.fn();
    fly(go, { landed: () => true });
    expect(go).toHaveBeenCalledOnce();
    expect(html.classList.contains('flight')).toBe(false);
  });

  test('with less motion chosen, the page simply changes, with no transition', () => {
    const { start } = standIn();
    html.dataset.motion = 'reduce';
    const go = vi.fn();
    fly(go, { landed: () => true });
    expect(go).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  test('the flight’s class is on <html> while it runs, and gone once it has finished', async () => {
    const { start, finish } = standIn();
    fly(() => {}, { landed: () => true, className: 'ask-flight' });
    expect(start).toHaveBeenCalledOnce();
    expect(html.classList.contains('ask-flight')).toBe(true);
    finish();
    await Promise.resolve();
    await Promise.resolve();
    expect(html.classList.contains('ask-flight')).toBe(false);
  });

  test('the old page is held until the new one is drawn', async () => {
    const { updates } = standIn();
    let drawn = false;
    const onLate = vi.fn();
    fly(() => {}, { landed: () => drawn, onLate });
    let released = false;
    void updates[0]!.then(() => {
      released = true;
    });
    await Promise.resolve();
    expect(released).toBe(false);
    drawn = true;
    document.body.append(document.createElement('div')); // the new page draws
    await updates[0];
    expect(released).toBe(true);
    expect(onLate).not.toHaveBeenCalled();
  });

  test('if the new page is late, the flight goes on after the wait, and onLate says so', async () => {
    vi.useFakeTimers();
    const { updates } = standIn();
    const onLate = vi.fn();
    fly(() => {}, { landed: () => false, wait: 500, onLate });
    vi.advanceTimersByTime(499);
    expect(onLate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    await updates[0];
    expect(onLate).toHaveBeenCalledOnce();
  });
});
