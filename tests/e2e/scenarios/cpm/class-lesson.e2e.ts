// The class lesson: marked on a CPM lesson, it moves ahead by itself if asked, shows on Home, and its label
// stays translated.
import { expect, test } from '../../utils/index.ts';

const LESSON = '#/cpm/cc1/1.1.1';

test.describe('the class lesson', () => {
  test('a lesson marked as the class lesson shows on Home', async ({ pageHelper }) => {
    await pageHelper.goto(LESSON);
    await pageHelper.page.getByRole('button', { name: 'Mark as my class lesson' }).click();
    await expect(pageHelper.page.getByRole('button', { name: 'In class now' })).toBeVisible();
    const pace = pageHelper.page.getByRole('radiogroup', { name: 'Move the class lesson ahead by itself' });
    const everyDay = pace.getByRole('radio', { name: 'Every school day', exact: true });
    await pace.getByRole('radio', { name: 'Off', exact: true }).press('ArrowRight');
    await expect(everyDay).toHaveAttribute('aria-checked', 'true');
    await pageHelper.reload();
    await expect(everyDay).toHaveAttribute('aria-checked', 'true');
    await pageHelper.goto('#/');
    await expect(pageHelper.getVisibleText('In class now')).toBeVisible();
    await expect(pageHelper.getMain()).toContainText('1.1.1');
  });

  test('its label stays translated when toggled', async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
    await pageHelper.page
      .getByRole('radiogroup', { name: 'Menus and buttons', exact: true })
      .getByRole('radio', { name: 'Español', exact: true })
      .click();
    await pageHelper.goto(LESSON);
    const mark = pageHelper.getMain().getByRole('button', { name: 'Mark as my class lesson', exact: true });
    await mark.click();
    const current = pageHelper.getMain().getByRole('button', { name: 'En clase ahora', exact: true });
    await expect(current).toBeVisible();
    await current.click();
    await expect(mark).toBeVisible();
  });
});
