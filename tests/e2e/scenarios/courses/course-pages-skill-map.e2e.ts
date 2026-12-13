// The course page's skill map: Show what builds on what draws a line between the skills (placed from where each
// square is laid out, so it needs a real browser), and a skill pointed to or tabbed to says what it builds on.
import { expect, test } from '../../utils/index.ts';

test.describe('what builds on what', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/course/math-7');
    await pageHelper.getMain().getByRole('checkbox', { name: 'Show what builds on what' }).check();
  });

  test('course: Show what builds on what draws the links', async ({ pageHelper }) => {
    await expect.poll(() => pageHelper.getMain().locator('.sm-links path').count()).toBeGreaterThanOrEqual(3);
  });

  test('course: a skill shows what it builds on', async ({ pageHelper }) => {
    const main = pageHelper.getMain();
    await main.getByRole('link', { name: /^Subtracting negative numbers: / }).focus();
    await expect(main.locator('#sm-why')).toContainText('builds on');
    await expect(main.locator('.sm-links path.on').first()).toBeAttached();
  });
});
