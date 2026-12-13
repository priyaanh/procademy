// Phones: the main pages in a tab bar along the bottom (app.css shows it below 700 px), and More for the rest.
import type { Page } from '@playwright/test';
import { expect, PHONE, test } from '../../utils/index.ts';

test.describe('the phone’s tab bar and More', { tag: PHONE }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/unlimited');
  });

  const bar = (page: Page) => page.locator('nav.tabbar');
  const sheet = (page: Page) => page.getByRole('navigation', { name: 'More pages' });

  test('tab bar: Home, Practice, Courses and Tutor, with the current page marked', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await expect(bar(page)).toBeVisible();
    await expect(bar(page).getByRole('link')).toHaveText(['Home', 'Practice', 'Courses', 'Tutor']);
    const current = bar(page).getByRole('link', { name: 'Practice' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(current).toHaveClass(/\bactive\b/);
    await expect(current).toHaveAttribute('data-nav', 'unlimited');
  });

  test('tab bar: More opens CPM books, Tools, Progress, Family and class, Profile, Settings, Help and All pages', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    const more = bar(page).getByRole('button', { name: 'More' });
    await more.click();
    await expect(sheet(page)).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    const pages = sheet(page).locator('.more-page');
    const hrefs = await pages.evaluateAll((els) => els.map((a) => a.getAttribute('href')));
    expect(hrefs.join(' ')).toBe('#/cpm #/tools #/progress #/family #/profile #/settings #/help #/sitemap');
  });

  test('tab bar: a page chosen from More opens, More closes, and More is marked as where you are', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    const more = bar(page).getByRole('button', { name: 'More' });
    await more.click();
    await sheet(page)
      .getByRole('link', { name: /^Tools\b/ })
      .first()
      .click();
    await expect(page).toHaveURL(/#\/tools$/);
    await expect(sheet(page)).toBeHidden();
    await expect(more).toHaveClass(/\bactive\b/);
    await expect(bar(page).locator('a.active')).toHaveCount(0);
  });

  test('tab bar: Escape closes More', async ({ pageHelper }) => {
    const { page } = pageHelper;
    const more = bar(page).getByRole('button', { name: 'More' });
    await more.click();
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  });
});
