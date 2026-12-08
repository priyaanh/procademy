// On a phone the main pages are in a bar along the bottom, and More opens the rest; on a computer they are in the
// header.
import { expect, open, test } from './fixtures';

test('the bottom bar takes a phone to each main page', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await open(page, '#/');
  const bar = page.locator('.tabbar');
  await expect(bar).toBeVisible();
  await bar.getByRole('link', { name: /Courses/ }).click();
  await expect(page).toHaveURL(/#\/courses/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Courses');
  await bar.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('navigation', { name: 'More pages' })).toBeVisible();
});

test('a computer has the main pages in the header, and no bottom bar', async ({ page, isMobile }) => {
  test.skip(isMobile, 'computers only');
  await open(page, '#/');
  await expect(page.locator('.tabbar')).toBeHidden();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Progress');
});
