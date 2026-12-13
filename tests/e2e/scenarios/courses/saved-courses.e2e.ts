// Saving a course from its own page puts it on Home; unsaving takes it off.
import { expect, test } from '../../utils/index.ts';

test('saving a course puts it on Home, and unsaving takes it off', async ({ pageHelper }) => {
  await pageHelper.goto('#/course/geometry');
  const toggle = pageHelper.page.getByRole('button', { name: /Geometry (to|from) your home page/ }).first();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await pageHelper.goto('#/courses/saved');
  await expect(pageHelper.getVisibleText('Geometry')).toBeVisible();
  await pageHelper.goto('#/course/geometry');
  await pageHelper.page.getByRole('button', { name: 'Remove Geometry from your home page' }).first().click();
  await expect(
    pageHelper.page.getByRole('button', { name: /Geometry (to|from) your home page/ }).first(),
  ).toHaveAttribute('aria-pressed', 'false');
});
