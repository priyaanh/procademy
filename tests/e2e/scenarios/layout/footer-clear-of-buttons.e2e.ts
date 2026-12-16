// The footer at the bottom of a long page: its words stay clear of the tutor button and back to top, which float
// over the bottom corners (and, on a phone, above the tab bar).
import type { Page } from '@playwright/test';
import { expect, test } from '../../utils/index.ts';

/** where a floating button rests (from its own bottom and height, so a slide in or out is not measured) */
const restingTop = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const el = document.querySelector<HTMLElement>(s)!;
    return innerHeight - parseFloat(getComputedStyle(el).bottom) - el.offsetHeight;
  }, selector);

test('footer: scrolled to the end of a long page, its words are above the tutor button and back to top', async ({
  pageHelper,
}) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/geometry/construct');
  // at once (the clock is stopped, so a smooth scroll would never get there), and again until the page has stopped
  // growing (its drawing settles after the first scroll)
  let lastHeight = -1;
  const atEnd = async () => {
    const { height, end } = await page.evaluate(() => {
      const el = document.scrollingElement!;
      scrollTo({ top: el.scrollHeight, behavior: 'instant' });
      return { height: el.scrollHeight, end: Math.ceil(scrollY + innerHeight) >= el.scrollHeight };
    });
    const settled = end && height === lastHeight;
    lastHeight = height;
    return settled;
  };
  await expect.poll(atEnd, { intervals: [250] }).toBe(true);
  const footer = page.locator('footer');
  // the bottom of the footer's last line of words
  const wordsEnd = await footer.evaluate((f) => {
    const range = document.createRange();
    range.selectNodeContents(f);
    return Math.max(...[...range.getClientRects()].map((r) => r.bottom));
  });
  expect(wordsEnd).toBeLessThanOrEqual(await restingTop(page, '#tutor-fab'));
  expect(wordsEnd).toBeLessThanOrEqual(await restingTop(page, '.to-top'));
});
