// Settings that must stick, and the calculators.
import { expect, open, test } from './fixtures';

test('dark mode stays on after a reload', async ({ page }) => {
  await open(page, '#/settings');
  await page.getByRole('radio', { name: 'Dark' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the graphing calculator draws a line as it is typed', async ({ page }) => {
  await open(page, '#/graph');
  await page.getByRole('textbox', { name: 'Line 1' }).fill('y = 2x + 1');
  await expect(page.locator('main svg path').first()).toBeVisible();
  await expect(page.locator('main')).toContainText('y = 2x + 1');
});

test('the calculator works out an expression in the right order', async ({ page }) => {
  await open(page, '#/calc/' + encodeURIComponent('2 + 3 × 4'));
  await expect(page.locator('main')).toContainText('14');
});
