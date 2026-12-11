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

test.describe('lazy routes', () => {
  test.use({ serviceWorkers: 'block' });

  test('a failed calculator download leaves the next page in place', async ({ page }) => {
    const calculatorChunk = /\/assets\/calculator-[^/]+\.js$/;
    const release = Promise.withResolvers<void>();
    await page.route(calculatorChunk, async (route) => {
      await release.promise;
      await route.abort('failed');
    });

    try {
      await open(page, '#/help');
      const requested = page.waitForRequest(calculatorChunk);
      await page.goto('./#/calc');
      await requested;
      await expect(page.locator('main .boot-wait')).toBeVisible();
      await open(page, '#/courses');
      await expect(page.getByRole('heading', { name: 'Courses', exact: true })).toBeVisible();

      const failed = page.waitForEvent('requestfailed', (request) => calculatorChunk.test(request.url()));
      release.resolve();
      await failed;
      await expect(page.getByRole('heading', { name: 'Courses', exact: true })).toBeVisible();

      await open(page, '#/help');
      await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
    } finally {
      release.resolve();
    }
  });
});
