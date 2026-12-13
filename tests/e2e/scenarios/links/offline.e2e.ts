// Once opened, the site keeps working with the network off (its service worker keeps every file).
import { expect, test } from '../../utils/index.ts';

test('once opened, the site works with the network off', async ({ pageHelper, context }) => {
  await pageHelper.goto('#/');
  await pageHelper.page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
  });
  await pageHelper.reload();
  await context.setOffline(true);
  await pageHelper.reload();
  await pageHelper.goto('#/course/math-7');
  await expect(pageHelper.getHeading()).toContainText('7th grade math');
  await context.setOffline(false);
});
