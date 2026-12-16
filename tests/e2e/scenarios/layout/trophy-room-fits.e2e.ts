// The trophy room fits the screen: no sideways scrolling, the week's numbers each show their name in full, and the
// streak calendar's month buttons stay inside their card.
import type { Page } from '@playwright/test';
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

async function check(page: Page) {
  await expect(page.getByRole('heading', { name: 'This week' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // each number's name ("questions", "skills leveled up") inside its tile
  const cut = await page
    .locator('.wk-stats span')
    .evaluateAll((spans) => spans.filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent));
  expect(cut).toEqual([]);
  // the calendar's month and its arrows inside the calendar's card
  const past = await page.locator('.tr-cal-nav').evaluate((nav) => {
    const card = nav.closest('.card')!.getBoundingClientRect();
    return Math.round(nav.getBoundingClientRect().right - card.right);
  });
  expect(past).toBeLessThanOrEqual(0);
}

test('trophy room: fits the screen on this device', async ({ pageHelper }) => {
  await pageHelper.goto('#/trophies');
  await check(pageHelper.page);
});

test('trophy room: fits a narrow phone and a small laptop', async ({ pageHelper }) => {
  const { page } = pageHelper;
  for (const [width, height] of [
    [360, 740],
    [1024, 768],
  ] as const) {
    await page.setViewportSize({ width, height });
    await pageHelper.goto('#/trophies');
    await check(page);
  }
});
