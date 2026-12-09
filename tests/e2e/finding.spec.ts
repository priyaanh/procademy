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
