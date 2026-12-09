// Links made by this version keep opening: a challenge, moving progress to another computer, a shared tutor chat
// (the fixture's links), and the site keeps working offline once it has been opened.
import { expect, links, open, ready, test } from './fixtures';

test('a challenge link shows who sent it and starts the same questions', async ({ page }) => {
  await open(page, links.challenge!);
  await expect(page.locator('main')).toContainText('Sam');
  await page.getByRole('button', { name: 'Accept the challenge' }).click();
  await expect(page.locator('#ans, #choices').first()).toBeVisible();
});

test('a move link adds its progress to this computer', async ({ page }) => {
  await open(page, links.move!);
  await page
    .getByRole('button', { name: /Add to this computer’s progress|Use this progress on this computer/ })
    .click();
  await open(page, '#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good afternoon, Sam');
  await open(page, '#/progress');
  await expect(page.locator('main')).toContainText('Mastered');
});

test('a shared tutor chat opens and reads as it was sent', async ({ page }) => {
  await open(page, links.sharedChat!);
  await expect(page.locator('main')).toContainText('What is 3/4 of 12?');
  await expect(page.locator('main')).toContainText('12 ÷ 4 = 3');
});

test('once opened, the site works with the network off', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers are checked in Chromium');
  await open(page, '#/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
  });
  await page.reload();
  await ready(page);
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await open(page, '#/course/math-7');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('7th grade math');
  await context.setOffline(false);
});
