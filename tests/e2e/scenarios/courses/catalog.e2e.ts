// The course list: filters by school level, and its cards save, archive and restore a course.
import { expect, test } from '../../utils/index.ts';

test('the course list filters by school level', async ({ pageHelper }) => {
  await pageHelper.goto('#/courses');
  await pageHelper.page.getByRole('tab', { name: 'High school' }).click();
  await expect(pageHelper.getVisibleText('Algebra 1')).toBeVisible();
  await expect(pageHelper.page.getByText('Kindergarten math').filter({ visible: true })).toHaveCount(0);
});

test('a catalog card can save, archive and restore a course', async ({ pageHelper }) => {
  const main = pageHelper.getMain();
  const title = 'Coding and logic';
  const link = pageHelper.page.getByRole('link', { name: title, exact: true });
  const card = main.locator('.course-card').filter({ has: link });
  const save = card.getByRole('button', { name: `Save ${title} to your home page` });
  const remove = card.getByRole('button', { name: `Remove ${title} from your home page` });

  await pageHelper.goto('#/courses');
  await main.getByRole('button', { name: title, exact: true }).click();
  await main.getByRole('searchbox', { name: 'Find a course' }).fill('algorithms');
  await expect(card.getByRole('link', { name: title, exact: true })).toBeVisible();
  await save.click();
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  await pageHelper.goto('#/');
  await expect(card.getByRole('link', { name: /^Continue:/ })).toHaveAttribute('href', /^#\/practice\/logic\./);
  await card.getByRole('link', { name: title, exact: true }).click();
  await main.getByRole('button', { name: 'Archive', exact: true }).click();

  await pageHelper.goto('#/courses/saved');
  const archive = main.getByRole('heading', { name: 'Archived', exact: true });
  await expect(archive).toBeVisible();
  await expect(card.getByText('Archived', { exact: true })).toBeVisible();
  await save.click();
  await expect(archive).toHaveCount(0);
  await expect(remove).toHaveAttribute('aria-pressed', 'true');
  await remove.click();
  await expect(card).toHaveCount(0);
});
