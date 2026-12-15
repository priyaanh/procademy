// Coming back to the tab keeps your place (it needs a real page with layout): a page the browser reloads (a tab left
// in the background a while, which the browser may unload) opens where it was scrolled to, and so does Home drawn
// again while you are away (a signed-in account's copy arriving draws the page again, with APP.render).
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

const scrolled = (page: import('@playwright/test').Page) => page.evaluate(() => window.scrollY);
/** two frames, so the page has heard its own scroll event (a person never reloads in the same instant) */
const settle = (page: import('@playwright/test').Page) =>
  page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

test('coming back: a page the browser reloads opens where it was scrolled to', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/');
  await page.getByRole('heading', { name: 'Pick up where you left off', level: 2 }).scrollIntoViewIfNeeded();
  const was = await scrolled(page);
  expect(was).toBeGreaterThan(200);
  await settle(page);
  await pageHelper.reload();
  await expect.poll(async () => Math.abs((await scrolled(page)) - was)).toBeLessThan(3);
});

test('coming back: Home drawn again keeps its place', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/');
  await page.getByRole('heading', { name: 'Pick up where you left off', level: 2 }).scrollIntoViewIfNeeded();
  const was = await scrolled(page);
  expect(was).toBeGreaterThan(200);
  await page.evaluate(() => APP.render());
  await expect.poll(async () => Math.abs((await scrolled(page)) - was)).toBeLessThan(3);
  expect(await scrolled(page)).toBeGreaterThan(200);
});

test('coming back: a new page still opens at the top', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/');
  await page.getByRole('heading', { name: 'Pick up where you left off', level: 2 }).scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    location.hash = '#/tools';
  });
  await expect(page.getByRole('heading', { name: 'Tools', level: 1 })).toBeVisible();
  await expect.poll(() => scrolled(page)).toBe(0);
});
