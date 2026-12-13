// The look, with the real CSS: a blue shade changes the whole site's blue, high contrast turns the text black,
// OpenDyslexic can be the reading font, and every course badge wears the one blue. The rest of the look (Settings'
// controls, Reset to defaults) is in tests/app/look/look-and-finish.test.ts.
import { expect, test } from '../../utils/index.ts';

test.describe('Settings: the look', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
  });

  test('look: a blue shade changes the whole site’s blue', async ({ pageHelper }) => {
    const { page } = pageHelper;
    const primary = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
    const classic = await primary();
    await page.getByRole('radiogroup', { name: 'Blue' }).getByRole('radio', { name: 'Navy' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-blue', 'navy');
    expect(await primary()).not.toBe(classic);
  });

  test('look: high contrast turns the text black', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.getByRole('checkbox', { name: /^High contrast/ }).check();
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-contrast', 'high');
    await expect(html).not.toHaveAttribute('data-blue');
    // --ink as a color (the built CSS writes #000000 as #000)
    const ink = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'var(--ink)';
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(ink).toBe('rgb(0, 0, 0)');
  });

  test('look: OpenDyslexic can be chosen as the reading font', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.getByRole('checkbox', { name: /^Easier-to-read text/ }).check();
    await page.getByRole('radiogroup', { name: 'Reading font' }).getByRole('radio', { name: 'OpenDyslexic' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-font', 'dyslexic');
    expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/OpenDyslexic/);
  });
});

test('look: every course badge is the same blue, and each course card has its drawing', async ({ pageHelper }) => {
  await pageHelper.goto('#/courses');
  const main = pageHelper.getMain();
  const badge = main.locator('.course-card .icon.mono').first();
  const save = main.locator('.save-btn').first();
  await expect(badge).toBeAttached();
  const badgeBlue = await badge.evaluate((el) => getComputedStyle(el).backgroundColor);
  const saveBlue = await save.evaluate((el) => getComputedStyle(el).color);
  expect(badgeBlue).toBe(saveBlue);
  expect(await main.locator('.course-card .course-art').count()).toBeGreaterThanOrEqual(20);
});
