// A 30-question challenge on a tablet and a small laptop: the row of dots fits, nothing scrolls sideways.
import { expect, test } from '../../utils/index.ts';

for (const size of [
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
]) {
  test(`a 30-question challenge fits ${size.width} px, with nothing to scroll sideways`, async ({ pageHelper }) => {
    await pageHelper.page.setViewportSize(size);
    await pageHelper.goto('#/challenge/math-6');
    await expect(pageHelper.page.getByRole('img', { name: 'Question 1 of 30' })).toBeVisible();
    // the row of 30 dots narrows a little to fit its line, rather than pushing the page wider than the screen
    const extra = await pageHelper.page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBe(0);
  });
}
