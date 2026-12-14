// Easier on every device: the header's points follow every save, the offline note, toasts screen readers hear, less
// motion, focus after a menu choice, and a wrong file to load says which one to choose. (Back to top, swipes, full
// rows and how a saved course or a skill map looks need a real browser: tests/e2e/scenarios/access/every-device.e2e.ts.)
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, text, user } from '../helpers/index.ts';

const S = STORE;
/** the header across the top (jsdom has no CSS to hide the phone's tab bar, which repeats the menu) */
const header = () => within(document.querySelector<HTMLElement>('header.top')!);

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true });
  await go('#/courses');
});
afterAll(() => S.reset());

test('header: the points follow every save, with no page asking', async () => {
  S.addPoints(1500);
  await waitFor(() => expect(text(document.getElementById('stats'))).toMatch(/1,500 pts/));
});

describe('offline', () => {
  test('offline: a note says so, and that practice still works', () => {
    fireEvent(window, new Event('offline'));
    const note = screen.getByText(/You’re offline/);
    expect(note).toBeVisible();
    expect(note).toHaveTextContent(/offline/);
    expect(note).toHaveTextContent(/Practice/);
  });

  test('offline: coming back online says so', async () => {
    fireEvent(window, new Event('online'));
    expect(screen.getByText(/You’re offline/)).not.toBeVisible();
    await waitFor(() => expect(text(document.querySelector('.toast'))).toMatch(/back online/));
  });
});

test('toasts: screen readers hear them', async () => {
  VIEWS.toast('Saved your note');
  await waitFor(() =>
    expect(
      screen
        .getAllByRole('status')
        .some((x) => x.getAttribute('aria-live') === 'polite' && x.textContent === 'Saved your note'),
    ).toBe(true),
  );
});

test('less motion: the setting turns animations off and on', () => {
  S.setProfile({ reduceMotion: true });
  APP.applyPrefs();
  expect(document.documentElement).toHaveAttribute('data-motion', 'reduce');
  S.setProfile({ reduceMotion: false });
  APP.applyPrefs();
  expect(document.documentElement).not.toHaveAttribute('data-motion');
});

test('focus: choosing a page from the menu moves focus to the page', async () => {
  const progress = within(header().getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /^Progress/ });
  const changed = new Promise<void>((r) => addEventListener('hashchange', () => r(), { once: true }));
  await user.click(progress);
  await changed;
  await waitFor(() => expect(main()).toHaveFocus());
});

test('load a copy: a wrong file says which file to choose', () => {
  expect(() => S.importJSON('{"hello":1}')).toThrow(/Save a copy/);
});
