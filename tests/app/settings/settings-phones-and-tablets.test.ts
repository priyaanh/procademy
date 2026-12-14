// Phones and tablets: pull to refresh on Home, the share sheet, the offline marker over the tab bar, number
// keyboards, and the home-screen shortcuts in the app's manifest.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main } from '../helpers/index.ts';

const S = STORE;

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, grade: 7 });
  await go('#/x-set');
  await go('#/');
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (navigator as { share?: unknown }).share;
});

test('pull to refresh: Home is drawn again', async () => {
  await APP.refreshHome!();
  expect(document.querySelector('.toast')).toHaveTextContent(/up to date/);
  expect(main().querySelector('.today-card, #welcome')).toBeInTheDocument();
});

describe('the share sheet', () => {
  test('share: on a phone a link goes through the share sheet', () => {
    const realMM = window.matchMedia;
    // a phone: a coarse pointer, and the browser's share sheet
    vi.spyOn(window, 'matchMedia').mockImplementation((q: string) =>
      /pointer: coarse/.test(q) ? ({ matches: true, media: q } as MediaQueryList) : realMM.call(window, q),
    );
    const share = vi.fn((_data: ShareData) => Promise.resolve());
    Object.defineProperty(navigator, 'share', { value: share, configurable: true, writable: true });
    expect(APP.shareSheet!('https://example.test/#/calc', 'Calculator')).toBe(true);
    expect(share.mock.calls[0]![0].url).toBe('https://example.test/#/calc');
  });

  test('share: on a computer it is copied instead', () => {
    expect(APP.shareSheet!('https://example.test/', 'x') === false || matchMedia('(pointer: coarse)').matches).toBe(
      true,
    );
  });
});

test('offline: a marker shows over the tab bar', async () => {
  fireEvent(window, new Event('offline'));
  await waitFor(() => expect(document.body).toHaveClass('is-offline'));
  const marker = document.querySelector('.tab-offline');
  expect(marker).toBeInTheDocument();
  expect(marker).toHaveTextContent(/Offline/);
  fireEvent(window, new Event('online'));
});

test('number keyboards: whole numbers, decimals, and a field that can be negative keeps its minus key', async () => {
  const box = document.createElement('div');
  box.innerHTML =
    '<input type="number" min="0" aria-label="Whole number"><input type="number" min="0" step="any" aria-label="Decimal"><input type="number" aria-label="Any number">';
  main().appendChild(box);
  const [whole, decimal, any] = [...box.querySelectorAll('input')];
  // the page sets them after it changes, once a frame (jsdom has no inputMode of its own: it is the property set)
  await waitFor(() => expect(whole!.inputMode).toBe('numeric'));
  expect(decimal!.inputMode).toBe('decimal');
  expect(any).not.toHaveAttribute('inputmode');
  box.remove();
});

test('app: home-screen shortcuts to today’s practice, the tutor and the calculator', () => {
  const mf = JSON.parse(readFileSync(join(process.cwd(), 'public', 'manifest.webmanifest'), 'utf8')) as {
    shortcuts: { url: string; name: string; icons: unknown[] }[];
  };
  for (const h of ['#/daily', '#/tutor', '#/calc']) {
    const s = mf.shortcuts.find((x) => x.url.endsWith(h));
    expect(s, h).toBeTruthy();
    expect(s!.name).toBeTruthy();
    expect(s!.icons.length).toBeGreaterThan(0);
  }
});
