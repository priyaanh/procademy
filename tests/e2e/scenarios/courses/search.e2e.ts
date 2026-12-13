// The search box suggests skills, courses and tools as you type.
import { expect, test } from '../../utils/index.ts';

test('search suggests skills as you type and opens one', async ({ pageHelper, isMobile }) => {
  await pageHelper.goto('#/');
  // phones open search from the header
  if (isMobile) await pageHelper.page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click();
  const box = pageHelper.page.getByRole('combobox', { name: 'Search skills, courses and tools' });
  await box.fill('fraction');
  await expect(pageHelper.page.getByRole('option').first()).toBeVisible();
  await box.press('Enter');
  await expect(pageHelper.page).toHaveURL(/#\/(skill|search|course|unit)/);
});
