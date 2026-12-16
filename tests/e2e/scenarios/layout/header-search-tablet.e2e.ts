// The bar along the top beside the whole menu (a tablet, or a window too short for the sidebar) has no room for the
// search box: there it is the round search button, as on a phone, and opens a box over the menu that shows its words.
import { COMPUTER, expect, test } from '../../utils/index.ts';

test.describe('search in the bar along the top', { tag: COMPUTER }, () => {
  for (const [width, height] of [
    [820, 1000],
    [1280, 500],
  ] as const) {
    test(`header search: a round button at ${width} × ${height} that opens a box with room for its words`, async ({
      pageHelper,
    }) => {
      const { page } = pageHelper;
      await page.setViewportSize({ width, height });
      await pageHelper.goto('#/courses');
      const header = page.locator('header.top');
      // every link of the menu still shows, with the round button beside them
      await expect(
        header.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }),
      ).toBeVisible();
      const button = header.getByRole('button', { name: 'Search', exact: true });
      await expect(button).toBeVisible();
      await button.click();
      const box = header.getByRole('combobox', { name: 'Search skills, courses and tools' });
      await expect(box).toBeFocused();
      // the room inside the box (less its icon and the voice button) holds the whole hint
      const room = await box.evaluate((input: HTMLInputElement) => {
        const s = getComputedStyle(input);
        const pen = document.createElement('canvas').getContext('2d')!;
        pen.font = s.font;
        return {
          inside: input.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
          words: pen.measureText(input.placeholder).width,
        };
      });
      expect(room.inside).toBeGreaterThanOrEqual(room.words);
    });
  }
});
