// Settings that must stick.
import { expect, test } from '../../utils/index.ts';

test('dark mode stays on after a reload', async ({ pageHelper }) => {
  await pageHelper.goto('#/settings');
  await pageHelper.page.getByRole('radio', { name: 'Dark' }).check();
  await expect(pageHelper.page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await pageHelper.reload();
  await expect(pageHelper.page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
