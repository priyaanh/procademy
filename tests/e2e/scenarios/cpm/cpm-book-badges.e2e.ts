// The CPM books page: every book's badge is drawn the same size, its series over its number.
import { expect, test } from '../../utils/index.ts';

test('cpm: every book badge is the same size, its series over its number (CC 2, INT 1)', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/cpm');
  // the six books with a series and a number (CC 1 to 3, INT 1 to 3)
  expect(await page.evaluate(() => ACADEMY.cpm.filter((b) => /^(CC|INT)\d$/.test(b.icon ?? '')).length)).toBe(6);
  const badges = page.locator('#cpm-books .icon.mono.stack');
  expect(await badges.count()).toBeGreaterThanOrEqual(6);
  const sizes = await badges.evaluateAll((els) =>
    els.map((x) => `${(x as HTMLElement).offsetWidth}x${(x as HTMLElement).offsetHeight}`),
  );
  expect(new Set(sizes).size).toBe(1);
  for (const label of await badges.allInnerTexts()) expect(label.replace(/\s/g, '')).toMatch(/^(CC|INT)\d$/);
});
