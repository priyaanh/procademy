// Questions like a picture: a screenshot is read on this device (a real canvas draws it for the reader; the reader
// itself is a stand-in, as there is no network) and matched to its skill. The typed question's journey is in
// tests/app/practice-page/like-a-picture.test.ts.
import { expect, test } from '../../utils/index.ts';

/** a small white PNG, as a screenshot would be */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test.beforeEach(async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/unlimited/pictures');
  await page.evaluate(() => {
    FILES.ocr = async () => 'Lesson 4 Homework\n5. Solve 2x + 5 = 17';
  });
  const chooser = page.waitForEvent('filechooser');
  await pageHelper.clickButton(/Choose a picture or PDF/, pageHelper.getMain());
  await (await chooser).setFiles({ name: 'shot.png', mimeType: 'image/png', buffer: PNG });
});

test('like a picture: what was read is shown, to fix if need be', async ({ pageHelper }) => {
  await expect(pageHelper.getMain().getByRole('textbox', { name: /What Procademy read/ })).toHaveValue(/2x \+ 5 = 17/);
});

test('like a picture: a screenshot is read on this device and matched to its skill', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper
    .getMain()
    .getByRole('link', { name: /^Best match/ })
    .click();
  await expect(page).toHaveURL(/#\/unlimited\/similar\//);
  await expect(pageHelper.getMain().getByText(/From your picture/)).toBeVisible();
  const firstId = decodeURIComponent(new URL(page.url()).hash.split('/')[3]!.split(',')[0]!);
  const title = await page.evaluate((id) => ACADEMY.skills[id]?.title ?? '', firstId);
  expect(title).toMatch(/Two-step equations/);
});
