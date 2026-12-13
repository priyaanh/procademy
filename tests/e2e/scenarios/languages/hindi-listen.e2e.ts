// A Hindi lesson: its letters in a grid, and Listen buttons that show only where the device has a Hindi voice (the
// app marks the page hi-voice when it finds one; the stylesheet hides Listen otherwise).
import { expect, test } from '../../utils/index.ts';

test('hindi: the lesson’s letters in a grid; Listen shows only with a Hindi voice', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/skill/hi.vowels');
  const lesson = pageHelper.getMain().locator('.learn');
  expect(await lesson.locator('.hi-cell').count()).toBeGreaterThanOrEqual(11);
  const listen = lesson.locator('.hi-say').first();
  const hadVoice = await page.evaluate(() => document.documentElement.classList.contains('hi-voice'));
  await page.evaluate(() => document.documentElement.classList.remove('hi-voice'));
  await expect(listen).toHaveCSS('display', 'none');
  await page.evaluate(() => document.documentElement.classList.add('hi-voice'));
  await expect(listen).not.toHaveCSS('display', 'none');
  await page.evaluate((had) => document.documentElement.classList.toggle('hi-voice', had), hadVoice);
});
