// Finding things: the search box, the course filters, and saving a course to Home.
import { expect, open, test } from './fixtures';

test('search suggests skills as you type and opens one', async ({ page, isMobile }) => {
  await open(page, '#/');
  if (isMobile) await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click(); // phones open search from the header
  const box = page.getByRole('combobox', { name: 'Search skills, courses and tools' });
  await box.fill('fraction');
  const first = page.getByRole('option').first();
  await expect(first).toBeVisible();
  await box.press('Enter');
  await expect(page).toHaveURL(/#\/(skill|search|course|unit)/);
});

test('the course list filters by school level', async ({ page }) => {
  await open(page, '#/courses');
  await page.getByRole('tab', { name: 'High school' }).click();
  await expect(page.getByText('Algebra 1').filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText('Kindergarten math').filter({ visible: true })).toHaveCount(0);
});

test('saving a course puts it on Home, and unsaving takes it off', async ({ page }) => {
  await open(page, '#/course/geometry');
  const toggle = page.getByRole('button', { name: /Geometry (to|from) your home page/ }).first();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await open(page, '#/courses/saved');
  await expect(page.getByText('Geometry').filter({ visible: true }).first()).toBeVisible();
  await open(page, '#/course/geometry');
  await page.getByRole('button', { name: 'Remove Geometry from your home page' }).first().click();
  await expect(page.getByRole('button', { name: /Geometry (to|from) your home page/ }).first()).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('a catalog card can save and restore a course', async ({ page }) => {
  const main = page.getByRole('main');
  const title = 'Coding and logic';
  const link = page.getByRole('link', { name: title, exact: true });
  const card = main.locator('.course-card').filter({ has: link });
  const save = card.getByRole('button', { name: `Save ${title} to your home page` });
  const remove = card.getByRole('button', { name: `Remove ${title} from your home page` });

  await open(page, '#/courses');
  await main.getByRole('button', { name: title, exact: true }).click();
  await main.getByRole('searchbox', { name: 'Find a course' }).fill('algorithms');
  await expect(card.getByRole('link', { name: title, exact: true })).toBeVisible();
  await save.click();
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  await open(page, '#/');
  await expect(card.getByRole('link', { name: /^Continue:/ })).toHaveAttribute('href', /^#\/practice\/logic\./);
  await card.getByRole('link', { name: title, exact: true }).click();
  await main.getByRole('button', { name: 'Archive', exact: true }).click();

  await open(page, '#/courses/saved');
  const archive = main.getByRole('heading', { name: 'Archived', exact: true });
  await expect(archive).toBeVisible();
  await expect(card.getByText('Archived', { exact: true })).toBeVisible();
  await save.click();
  await expect(archive).toHaveCount(0);
  await expect(remove).toHaveAttribute('aria-pressed', 'true');
  await remove.click();
  await expect(card).toHaveCount(0);
});
