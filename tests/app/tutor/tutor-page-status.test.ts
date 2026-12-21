// Tutor details on the tutor's page: while the AI on this device downloads, each step of its progress redraws the
// rows and the bar, but never the checkbox and buttons under them, so a click or the keyboard on them isn't lost.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { go, main } from '../helpers/index.ts';

const T = TUTOR;
const local0 = { ...T.local };
const status = () => main().querySelector<HTMLElement>('#ai-status')!;

beforeAll(async () => {
  localStorage.removeItem('procademy.chats.v1');
  STORE.reset();
  STORE.setProfile({ welcomed: true, grade: 7, tutor: undefined });
  await go('#/tutor');
  // jsdom has no Popover API. Expose the contents to test focus and redraws.
  status().removeAttribute('popover');
});
afterAll(() => {
  T.local = local0;
  T._emit();
});

test('tutor page: a download’s progress moves the bar, and the button with the keyboard keeps it', () => {
  T.local = { ...T.local, state: 'loading', progress: { text: '', fraction: 0.2 } };
  T._emit(); // the download starts
  const settings = within(status()).getByRole('button', { name: 'All tutor settings' });
  settings.focus();
  for (const f of [0.25, 0.31, 0.37]) {
    T.local.progress = { text: '', fraction: f };
    T._emit();
  }
  expect(status().querySelector<HTMLElement>('.pbar > span')!.style.width).toBe('37%');
  expect(within(status()).getByRole('button', { name: 'All tutor settings' })).toBe(settings);
  expect(settings).toHaveFocus();
});

test('tutor page: when the controls do change, the one with the keyboard keeps it', async () => {
  const sizes = [...status().querySelectorAll<HTMLElement>('[data-fs]')];
  expect(sizes.length).toBeGreaterThan(1);
  sizes[1]!.focus();
  sizes[1]!.click();
  const now = status().querySelectorAll<HTMLElement>('[data-fs]')[1]!;
  expect(now).toHaveFocus();
  expect(now).toHaveAttribute('aria-checked', 'true');
  now.click(); // back as it was
  status().querySelectorAll<HTMLElement>('[data-fs]')[0]!.click();
});
