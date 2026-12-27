/* Back and Forward in the side menu (history-nav.tsx), on their own in jsdom, with a stand-in for the browser's
   Navigation API: each is dimmed when there is nowhere to go, follows the page as it changes, and steps the tab's
   history when pressed. */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { type HistoryNavigation, HistoryNav } from './history-nav.tsx';

function standIn(canGoBack: boolean, canGoForward: boolean) {
  const listeners = new Set<() => void>();
  const nav = {
    canGoBack,
    canGoForward,
    back: vi.fn(),
    forward: vi.fn(),
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    /** the page changed: a new place in the tab's history */
    move(back: boolean, forward: boolean) {
      nav.canGoBack = back;
      nav.canGoForward = forward;
      act(() => listeners.forEach((fn) => fn()));
    },
    listeners,
  };
  return nav;
}
const back = () => screen.getByRole('button', { name: 'Back' });
const forward = () => screen.getByRole('button', { name: 'Forward' });

describe('Back and Forward', () => {
  test('two buttons in a named group, each with an arrow', () => {
    render(<HistoryNav nav={standIn(true, true) as HistoryNavigation} />);
    const group = screen.getByRole('group', { name: 'Page history' });
    expect(group).toContainElement(back());
    expect(group).toContainElement(forward());
    expect(back().querySelector('svg')).toBeInTheDocument();
    expect(forward().querySelector('svg')).toBeInTheDocument();
  });

  test('on the first page opened, Back and Forward are both dimmed', () => {
    render(<HistoryNav nav={standIn(false, false) as HistoryNavigation} />);
    expect(back()).toBeDisabled();
    expect(forward()).toBeDisabled();
  });

  test('after opening another page, Back can be pressed and goes back', async () => {
    const nav = standIn(false, false);
    render(<HistoryNav nav={nav as HistoryNavigation} />);
    nav.move(true, false);
    expect(back()).toBeEnabled();
    expect(forward()).toBeDisabled();
    await userEvent.click(back());
    expect(nav.back).toHaveBeenCalledOnce();
  });

  test('after going back, Forward can be pressed and goes forward', async () => {
    const nav = standIn(true, false);
    render(<HistoryNav nav={nav as HistoryNavigation} />);
    nav.move(false, true);
    expect(back()).toBeDisabled();
    expect(forward()).toBeEnabled();
    await userEvent.click(forward());
    expect(nav.forward).toHaveBeenCalledOnce();
  });

  test('it stops listening once it is gone', () => {
    const nav = standIn(true, true);
    const { unmount } = render(<HistoryNav nav={nav as HistoryNavigation} />);
    expect(nav.listeners.size).toBe(1);
    unmount();
    expect(nav.listeners.size).toBe(0);
  });

  test('without the Navigation API, both stay on and use the browser’s history', async () => {
    const spy = vi.spyOn(history, 'back').mockImplementation(() => {});
    render(<HistoryNav nav={undefined} />);
    expect(back()).toBeEnabled();
    expect(forward()).toBeEnabled();
    await userEvent.click(back());
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});
