// The course list's cards fill their rows: the grid picks a number of columns (--cols) that leaves no half-empty last
// row, which needs the real page width, so it is checked in the browser.
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test('courses: the cards fill their rows', async ({ pageHelper }) => {
  await pageHelper.goto('#/courses');
  const grid = pageHelper.getMain().locator('.band-section .grid.balanced').first();
  await expect(grid).toBeVisible();
  const rows = () =>
    grid.evaluate((g) => ({
      cols: Number(getComputedStyle(g).getPropertyValue('--cols')),
      n: g.children.length,
    }));
  await expect.poll(async () => (await rows()).cols).toBeGreaterThanOrEqual(1);
  const { cols, n } = await rows();
  expect(n % cols === 0 || cols - (n % cols) <= 1, `${n} cards in rows of ${cols}`).toBe(true);
});
