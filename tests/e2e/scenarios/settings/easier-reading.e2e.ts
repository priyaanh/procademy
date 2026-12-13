// Easier-to-read text: a clearer typeface (real CSS, so here rather than in jsdom), and it turns off again.
import { expect, test } from '../../utils/index.ts';

test('easier reading: a clearer typeface, and it turns off again', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/settings');
  const easy = page.getByRole('checkbox', { name: /Easier-to-read text/ });
  const bodyFont = () => page.evaluate(() => getComputedStyle(document.body).fontFamily);

  await easy.check();
  await expect(page.locator('html')).toHaveAttribute('data-read', 'easy');
  const easyFont = await bodyFont();
  expect(easyFont).toMatch(/verdana/i);

  // the page is drawn again with the setting: find the switch afresh
  await page.getByRole('checkbox', { name: /Easier-to-read text/ }).uncheck();
  await expect(page.locator('html')).not.toHaveAttribute('data-read');
  expect(await bodyFont()).not.toBe(easyFont);
});
