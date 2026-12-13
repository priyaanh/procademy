// Getting around: on a phone the main pages are in a bar along the bottom and More opens the rest; on a computer
// they are in the header, and the keyboard's skip link reaches the content.
import { COMPUTER, expect, PHONE, test } from '../../utils/index.ts';

test('the bottom bar takes a phone to each main page', { tag: PHONE }, async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  const bar = pageHelper.page.locator('.tabbar');
  await expect(bar).toBeVisible();
  await bar.getByRole('link', { name: /Courses/ }).click();
  await expect(pageHelper.page).toHaveURL(/#\/courses/);
  await expect(pageHelper.getHeading()).toHaveText('Courses');
  await bar.getByRole('button', { name: 'More' }).click();
  await expect(pageHelper.page.getByRole('navigation', { name: 'More pages' })).toBeVisible();
});

test('a computer has the main pages in the header, and no bottom bar', { tag: COMPUTER }, async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  await expect(pageHelper.page.locator('.tabbar')).toBeHidden();
  await pageHelper.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }).click();
  await expect(pageHelper.getHeading()).toHaveText('Progress');
});

test(
  'the page has one main heading and a skip link that reaches the content',
  { tag: COMPUTER },
  async ({ pageHelper }) => {
    await pageHelper.goto('#/courses');
    await expect(pageHelper.getHeading()).toHaveCount(1);
    await pageHelper.page.keyboard.press('Tab');
    await expect(pageHelper.page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await pageHelper.page.keyboard.press('Enter');
    await expect(pageHelper.page.locator('main')).toBeFocused();
  },
);
