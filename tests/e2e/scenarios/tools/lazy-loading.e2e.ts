// Tools load the first time they are opened; a download that fails late never replaces the page opened since.
import { expect, test } from '../../utils/index.ts';

test.use({ serviceWorkers: 'block' });

test('a failed calculator download leaves the next page in place', async ({ pageHelper }) => {
  const calculatorChunk = /\/assets\/calculator-[^/]+\.js$/;
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await pageHelper.page.route(calculatorChunk, async (route) => {
    await released;
    await route.abort('failed');
  });

  try {
    await pageHelper.goto('#/help');
    const requested = pageHelper.page.waitForRequest(calculatorChunk);
    await pageHelper.page.goto('./#/calc');
    await requested;
    await expect(pageHelper.page.locator('main .boot-wait')).toBeVisible();
    await pageHelper.goto('#/courses');
    await expect(pageHelper.page.getByRole('heading', { name: 'Courses', exact: true })).toBeVisible();

    const failed = pageHelper.page.waitForEvent('requestfailed', (request) => calculatorChunk.test(request.url()));
    release();
    await failed;
    await expect(pageHelper.page.getByRole('heading', { name: 'Courses', exact: true })).toBeVisible();

    await pageHelper.goto('#/help');
    await expect(pageHelper.page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
  } finally {
    release();
  }
});
