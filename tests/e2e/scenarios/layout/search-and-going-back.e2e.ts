// Two things that need a real page with layout: going back to a list opens it where it was scrolled to, and the
// arrow keys on the search page step through every result shown (only results on screen count).
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test('going back: a list opens where it was scrolled to', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/search/fraction');
  // scroll down the results to one further down the list, and open it
  const result = pageHelper.getMain().locator('a[data-res]').filter({ visible: true }).nth(6);
  await result.scrollIntoViewIfNeeded();
  const was = await page.evaluate(() => window.scrollY);
  expect(was).toBeGreaterThan(0);
  await result.click();
  await expect(page).not.toHaveURL(/#\/search\/fraction$/);
  await pageHelper.waitForPage();
  await page.goBack();
  await expect(page).toHaveURL(/#\/search\/fraction$/);
  const scrolled = () => page.evaluate(() => window.scrollY);
  await expect.poll(async () => Math.abs((await scrolled()) - was)).toBeLessThan(3);
  expect(await scrolled()).toBeGreaterThan(0);
});

test('search page: the arrow keys move through every result', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/search/area');
  const results = pageHelper.getMain().locator('a[data-res]').filter({ visible: true });
  await pageHelper.getMain().getByRole('searchbox', { name: 'Search' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(results.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(results.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(results.nth(0)).toBeFocused();
});
