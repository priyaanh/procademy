// The CPM books: a book is saved and its lessons filtered, and its card shows the same saved state everywhere.
import { expect, test } from '../../utils/index.ts';

const BOOK = 'Core Connections, Course 1';

test('a CPM book can be saved and filtered', async ({ pageHelper }) => {
  await pageHelper.goto('#/cpm/cc1');
  const main = pageHelper.getMain();
  const save = main.getByRole('button', { name: `Save ${BOOK} to your home page` });
  await save.click();
  const remove = main.getByRole('button', { name: `Remove ${BOOK} from your home page` });
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  const chapters = main.locator('details.chapter');
  await main.getByRole('button', { name: 'Open all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(await chapters.count());
  await main.getByRole('button', { name: 'Close all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(0);

  await main.getByRole('searchbox', { name: 'Filter lessons' }).fill('visualizing information');
  await expect(main.getByRole('link', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Perimeter and Area Relationships', exact: true })).toHaveCount(0);
  await remove.click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');

  await main.getByRole('link', { name: 'Visualizing Information', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await pageHelper.page.goBack();
  await expect(main.getByRole('heading', { name: BOOK, exact: true })).toBeVisible();
});

test('CPM book cards share saved status across the catalog and Home', async ({ pageHelper }) => {
  const main = pageHelper.getMain();
  const bookLink = pageHelper.page.getByRole('link', { name: BOOK, exact: true });
  const card = main.locator('.course-card').filter({ has: bookLink });
  const save = card.getByRole('button', { name: `Save ${BOOK} to your home page` });
  const remove = card.getByRole('button', { name: `Remove ${BOOK} from your home page` });

  await pageHelper.goto('#/cpm/cc1/1.1.1');
  await main.getByRole('button', { name: 'Mark as my class lesson' }).click();
  await pageHelper.goto('#/cpm');
  await expect(card.getByText('In class', { exact: true })).toBeVisible();
  await expect(card.getByText(/% mastered/)).toBeVisible();
  await save.click();
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  await pageHelper.goto('#/courses/cpm');
  const highSchoolBook = main.getByRole('link', { name: 'Core Connections Integrated I', exact: true });
  await expect(highSchoolBook).toBeVisible();
  await main.getByRole('searchbox', { name: 'Find a course' }).fill('middle school');
  await expect(card.getByRole('link', { name: BOOK, exact: true })).toBeVisible();
  await expect(highSchoolBook).toHaveCount(0);

  await pageHelper.goto('#/');
  await expect(card.getByRole('link', { name: /^Continue: 1\.1\.1/ })).toHaveAttribute('href', '#/cpm/cc1/1.1.1');

  await pageHelper.goto('#/courses/saved');
  await remove.click();
  await expect(main.getByRole('link', { name: BOOK, exact: true })).toHaveCount(0);
  await pageHelper.goto('#/cpm');
  await expect(save).toHaveAttribute('aria-pressed', 'false');
});
