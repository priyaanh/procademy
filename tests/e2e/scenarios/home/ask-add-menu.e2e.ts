// Home's question box: + opens the Tutor's own add menu right there on Home, under the +, as on the Tutor page.
// (The menu's parts, and a file added on Home going with the question to the Tutor page:
// tests/app/home/home-today.test.ts.)
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test('Home’s + opens the Tutor’s add menu on Home, below the +', async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  await pageHelper.dismissWhatsNew();
  const { page } = pageHelper;
  const box = page.getByRole('textbox', { name: 'Ask the tutor' });
  await box.fill('Is my answer right?');
  const plus = page.locator('#home-ask').getByRole('button', { name: 'Add to your question' });
  await plus.click();
  const menu = page.locator('#home-ask-add-menu');
  await expect(menu).toBeVisible();
  await expect(plus).toHaveAttribute('aria-expanded', 'true');
  for (const name of ['Upload files', 'Take a photo', 'Canvas', 'Guided learning']) {
    await expect(menu.getByRole('button', { name })).toBeVisible();
  }
  expect(new URL(page.url()).hash).toBe('#/');
  const menuBox = (await menu.boundingBox())!;
  const plusBox = (await plus.boundingBox())!;
  expect(menuBox.y).toBeGreaterThanOrEqual(plusBox.y + plusBox.height);
  await menu.getByRole('button', { name: 'Guided learning' }).click();
  await expect(menu).toBeHidden();
  await expect(plus).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#home-ask-mode')).toHaveValue('socratic');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('Is my answer right?');
});
