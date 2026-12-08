// The CPM books: a lesson marked as the class lesson appears on Home.
import { expect, open, test } from './fixtures';

test('a lesson marked as the class lesson shows on Home', async ({ page }) => {
  await open(page, '#/cpm/cc1/1.1.1');
  await page.getByRole('button', { name: 'Mark as my class lesson' }).click();
  await expect(page.getByRole('button', { name: 'In class now' })).toBeVisible();
  await open(page, '#/');
  await expect(page.getByText('In class now').filter({ visible: true }).first()).toBeVisible();
  await expect(page.locator('main')).toContainText('1.1.1');
});
