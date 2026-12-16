// A practice set's heading beside its back link and question dots: never squeezed to a syllable a line; when the row
// has no room for it, the dots go on a line of their own instead.
import { COMPUTER, expect, test } from '../../utils/index.ts';

test.describe('the heading of a practice set', { tag: COMPUTER }, () => {
  for (const width of [820, 1440]) {
    test(`heading: a course challenge's name keeps its words whole at ${width} px`, async ({ pageHelper }) => {
      const { page } = pageHelper;
      await page.setViewportSize({ width, height: 1000 });
      await pageHelper.goto('#/challenge/math-k');
      const heading = pageHelper.getHeading();
      await expect(heading).toHaveText('Course challenge: Kindergarten math');
      // 14rem at least: room for "Kindergarten" on one line, and no more than two lines
      const box = (await heading.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(224 - 1);
      const lineHeight = await heading.evaluate((h) => parseFloat(getComputedStyle(h).lineHeight));
      expect(box.height).toBeLessThanOrEqual(lineHeight * 2 + 1);
    });
  }
});
