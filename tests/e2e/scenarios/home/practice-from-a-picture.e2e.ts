// Questions like a picture of a worksheet: each numbered question gets its skill, all of them can be practiced
// mixed, and the questions come back under Recent. The picture is decoded and drawn on a real canvas; the text
// reader (a download from the internet) is stood in for by one that reads the worksheet below.
import { expect, test } from '../../utils/index.ts';
import type { PageHelper } from '../../utils/index.ts';

/** a real one-pixel PNG, enough for the picture to be opened and drawn */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

async function readWorksheet(pageHelper: PageHelper) {
  const { page } = pageHelper;
  await pageHelper.goto('#/unlimited/pictures');
  await page.evaluate(() => {
    FILES.ocr = async () => 'Worksheet\n1. -7 + 4\n2. 2x + 5 = 17\n3. 15% of 80';
  });
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a picture or PDF' }).click();
  await (await chooser).setFiles({ name: 'sheet.png', mimeType: 'image/png', buffer: PNG });
}

test.describe('a worksheet in a picture: one question at a time', () => {
  test('worksheet: each question gets its skill, and all of them can be practiced mixed', async ({ pageHelper }) => {
    await readWorksheet(pageHelper);
    const sheet = pageHelper.page.locator('.shot-sheet');
    await expect(sheet.getByRole('listitem')).toHaveCount(3);
    await expect(sheet.getByRole('link', { name: 'Practice all of them, mixed' })).toHaveAttribute(
      'href',
      /^#\/unlimited\/set\//,
    );
  });

  test('like a picture: recent questions come back with one tap', async ({ pageHelper }) => {
    await readWorksheet(pageHelper);
    await expect(pageHelper.page.locator('.shot-sheet')).toBeVisible();
    await pageHelper.goto('#/');
    await pageHelper.goto('#/unlimited/pictures');
    const recent = pageHelper.page.locator('.shot-recent').getByRole('link').first();
    await expect(recent).toBeVisible();
    await expect(recent).toHaveAttribute('href', /^#\/unlimited\/similar\//);
  });
});
