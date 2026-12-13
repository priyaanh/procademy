// The calculators.
import { expect, test } from '../../utils/index.ts';

test('the graphing calculator draws a line as it is typed', async ({ pageHelper }) => {
  await pageHelper.goto('#/graph');
  await pageHelper.page.getByRole('textbox', { name: 'Line 1' }).fill('y = 2x + 1');
  await expect(pageHelper.page.locator('main svg path').first()).toBeVisible();
  await expect(pageHelper.getMain()).toContainText('y = 2x + 1');
});

test('the calculator works out an expression in the right order', async ({ pageHelper }) => {
  await pageHelper.goto('#/calc/' + encodeURIComponent('2 + 3 × 4'));
  await expect(pageHelper.getMain()).toContainText('14');
});
