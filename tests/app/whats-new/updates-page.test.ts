// What's new: every update, newest first, each linking to a page that exists; Home's news card links to it, someone
// brand new sees the welcome instead, and after Dismiss it is still in Settings.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';

const S = STORE;

beforeAll(() => S.reset());

describe('the updates page', () => {
  test('what’s new: every update, newest first', async () => {
    await go('#/new');
    const days = [...main().querySelectorAll('.whatsnew time')].map((t) => t.getAttribute('datetime')!);
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Updates/);
    expect(days.length).toBeGreaterThanOrEqual(8);
    expect(days).toEqual([...days].sort().reverse());
    expect(new Set(days).size).toBe(days.length);
    expect(main().querySelectorAll('.wn-list li').length).toBeGreaterThanOrEqual(30);
  });

  test('what’s new: the privacy page is linked on the website', () => {
    const links = [...main().querySelectorAll<HTMLAnchorElement>('.wn-list a')];
    expect(links.some((a) => /\/privacy\.html$/.test(a.href))).toBe(true);
  });

  test('what’s new: every link opens a page', async () => {
    const lost: string[] = [];
    const pages = new Set(
      WHATSNEW.UPDATES.flatMap(([, items]) => items.map((x) => x[0])).filter((h) => h.startsWith('#')),
    );
    for (const h of pages) {
      const p = await go(h);
      if (/Not here/.test(text(p.querySelector('h1')))) lost.push(h);
    }
    expect(lost).toEqual([]);
  }, 120_000); // opens every page an update links to: a minute or more on a busy computer
});

describe('on Home and in Settings', () => {
  const news = () => page().queryByRole('region', { name: 'New in Procademy' });

  test('what’s new: Home’s news card links to it', async () => {
    S.setProfile({ welcomed: true });
    await go('#/');
    expect(within(news()!).getByRole('link', { name: /View all updates/ })).toHaveAttribute('href', '#/new');
  });

  test('what’s new: a new visitor sees Home without the updates card', async () => {
    S.setProfile({ welcomed: false });
    await go('#/settings');
    await go('#/');
    expect(page().getByRole('region', { name: 'Today' })).toBeVisible();
    expect(document.getElementById('welcome')).not.toBeInTheDocument();
    expect(news()).not.toBeInTheDocument();
  });

  test('what’s new: after Got it, it is still in Settings', async () => {
    S.setProfile({ welcomed: true });
    await go('#/settings');
    await go('#/');
    await user.click(within(news()!).getByRole('button', { name: 'Dismiss' }));
    await go('#/settings');
    expect(main().querySelector('a[href="#/new"]')).toBeInTheDocument();
    expect(document.getElementById('news')).not.toBeInTheDocument();
  });
});
