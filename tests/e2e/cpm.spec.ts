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

test('a CPM book can be saved and filtered', async ({ page }) => {
  await open(page, '#/cpm/cc1');
  const main = page.getByRole('main');
  const book = 'Core Connections, Course 1';
  const save = main.getByRole('button', { name: `Save ${book} to your home page` });
  await save.click();
  const remove = main.getByRole('button', { name: `Remove ${book} from your home page` });
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  const chapters = main.locator('details.chapter');
  await main.getByRole('button', { name: 'Open all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(await chapters.count());
  await main.getByRole('button', { name: 'Close all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(0);

  const search = main.getByRole('searchbox', { name: 'Filter lessons' });
  await search.fill('visualizing information');
  await expect(main.getByRole('link', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Perimeter and Area Relationships', exact: true })).toHaveCount(0);
  await remove.click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');

  await main.getByRole('link', { name: 'Visualizing Information', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await page.goBack();
  await expect(main.getByRole('heading', { name: book, exact: true })).toBeVisible();
});
