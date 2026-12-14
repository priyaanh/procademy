// Favorites, recent pages and More on a computer: the star adds a page, More lists the other pages, favorites,
// recent pages and the tools by subject, and Recent's X and Clear work in More and in the sidebar, keeping the
// keyboard where it was.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, user } from '../helpers/index.ts';
import { crumbs, header, seventhGrader } from '../helpers/navigation.ts';

const S = STORE;
const sheet = () => document.getElementById('more-sheet')!;
/** Recent in More, and Recent in the computer's sidebar (each a section named by its heading) */
const moreRecent = () => sheet().querySelector<HTMLElement>('.more-recent');
const sideRecent = () => document.querySelector<HTMLElement>('section[aria-labelledby="sb-h-recent"]');
/** the X at the end of each page in a Recent list */
const xs = (list: HTMLElement | null) =>
  list ? within(list).queryAllByRole('button', { name: /^Remove .+ from Recent$/ }) : [];

/** the sidebar draws itself afresh a moment after each save (a new element for every row, so the keyboard's place
    is lost): save once and wait for that redraw, so none is still due while the keyboard is checked */
async function sidebarSettled() {
  const was = document.querySelector('.sb-more');
  S.save();
  await waitFor(() => expect(document.querySelector('.sb-more')).not.toBe(was));
}

beforeAll(async () => {
  seventhGrader();
  // a few pages visited first, so Recent has something to list
  for (const h of ['#/skill/math7.add-negatives', '#/calc', '#/mastered', '#/report', '#/unit/math-7/negatives-add'])
    await go(h);
});

describe('favorites and More on a computer', () => {
  test('favorites: the star adds the page', async () => {
    await go('#/geometry/construct');
    await user.click(within(crumbs()!).getByRole('button', { name: 'Favorite' }));
    const favs = (S.get().profile as { favs?: { h: string }[] }).favs;
    expect(favs?.[0]?.h).toBe('#/geometry/construct');
    expect(within(crumbs()!).getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('More on a computer: the other pages, favorites, recent pages and the tools by subject', async () => {
    await go('#/help');
    await user.click(header().getByRole('button', { name: 'More' }));
    const more = sheet();
    expect(more).toBeVisible();
    expect([...more.querySelectorAll('.more-page')].map((a) => a.getAttribute('href')).join(' ')).toBe(
      '#/family #/profile #/settings #/help #/sitemap',
    );
    expect(more.querySelector('.more-links a[href="#/geometry/construct"] .more-star')).toBeInTheDocument();
    expect(more).toHaveTextContent(/Recent/i);
    expect(more.querySelectorAll('.more-tools .more-sub').length).toBeGreaterThanOrEqual(5);
  });

  test('More: every page is two taps away', () => {
    for (const h of ['#/measure', '#/unlimited/day', '#/report', '#/words/formulas', '#/mastered'])
      expect(sheet().querySelector(`a[href="${h}"]`), h).toBeInTheDocument();
  });
});

describe('Recent: an X takes one page off the list, Clear empties it', () => {
  test('Recent: the X in More takes one page off (from the sidebar too), More stays open, and the keyboard moves to the next X', async () => {
    const x = xs(moreRecent())[0]!;
    expect(x).toBeInTheDocument();
    const gone = x.dataset.recentX!;
    expect(x.getAttribute('aria-label')).toMatch(/^Remove .+ from Recent$/);
    await user.click(x);
    expect(sheet()).toBeVisible();
    expect(sheet().querySelector(`.more-recent a[href="${gone}"]`)).not.toBeInTheDocument();
    expect(sideRecent()?.querySelector(`a[href="${gone}"]`) ?? null).not.toBeInTheDocument();
    const left = xs(moreRecent());
    if (left.length) expect(left[0]).toHaveFocus();
  });

  test('Recent: Clear in More empties the list everywhere, says so, and keeps the keyboard in More', async () => {
    await user.click(within(moreRecent()!).getByRole('button', { name: 'Clear recent pages' }));
    expect(moreRecent()).not.toBeInTheDocument();
    expect(sideRecent()).not.toBeInTheDocument();
    expect(sheet()).toBeVisible();
    expect(sheet()).toContainElement(document.activeElement as HTMLElement);
    expect(document.querySelector('.toast')).toHaveTextContent(/Recent pages cleared/);
  });

  test('the logo puts More away on its way Home', async () => {
    await user.click(header().getByRole('link', { name: 'Procademy home' }));
    expect(sheet()).not.toBeVisible();
  });

  test('Recent: the sidebar’s X takes one page off, and the keyboard moves to the next page’s X', async () => {
    for (const h of ['#/help', '#/calc', '#/mastered', '#/report', '#/help']) await go(h);
    await sidebarSettled();
    const rows = xs(sideRecent());
    expect(rows.length).toBeGreaterThanOrEqual(3);
    const gone = rows[0]!.dataset.recentX!;
    await user.click(rows[0]!);
    expect(sideRecent()!.querySelector(`a[href="${gone}"]`)).not.toBeInTheDocument();
    expect(xs(sideRecent())[0]).toHaveFocus();
  });

  test('Recent: Clear in the sidebar empties the list, and the keyboard moves to See all courses', async () => {
    await user.click(within(sideRecent()!).getByRole('button', { name: 'Clear recent pages' }));
    expect(sideRecent()).not.toBeInTheDocument();
    expect(document.activeElement).toHaveClass('sb-more');
    expect(document.activeElement).toHaveTextContent('See all courses');
  });

  test('Recent: pages visited after clearing are listed again', async () => {
    await go('#/calc');
    await go('#/help');
    expect(sideRecent()).toBeInTheDocument();
    expect(sideRecent()!.querySelector('a[href="#/calc"]')).toBeInTheDocument();
  });
});
