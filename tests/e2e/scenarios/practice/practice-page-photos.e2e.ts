// Photos on the Practice page's Pictures tab: a photo is checked (turned the right way up) before it is read; the
// reader says how sure it is, with other ways to read the words it wasn't sure of; and the crop dialog turns a
// picture. Pictures are decoded, turned and drawn on a real canvas, so this runs in a browser; the text reader (a
// download from the internet) is stood in for by one that reads a handwritten equation, not very surely.
import type { Page } from '@playwright/test';
import { expect, type PageHelper, test } from '../../utils/index.ts';

test.use({ learner: 'sam' }); // a 7th grader

/** a real picture of the size asked, made on this browser's canvas (JPEG for a photo, PNG for a screenshot) */
const picture = (page: Page, width: number, height: number, type: 'image/jpeg' | 'image/png') =>
  page
    .evaluate(
      async ([w, h, t]) => {
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        cv.getContext('2d')!.fillRect(0, 0, w, h);
        const blob = await new Promise<Blob>((r) => cv.toBlob((b) => r(b!), t));
        return [...new Uint8Array(await blob.arrayBuffer())];
      },
      [width, height, type] as const,
    )
    .then((bytes) => Buffer.from(bytes));

/** the Pictures tab with a photo chosen, read by a stand-in that is 52% sure of "Solve 2x + S = l7" */
async function choosePhoto(pageHelper: PageHelper) {
  const { page } = pageHelper;
  await pageHelper.goto('#/unlimited/pictures');
  await pageHelper.dismissWhatsNew(); // Sam is told what is new first
  await page.evaluate(() => {
    FILES.ocr = async () => ({
      text: 'Solve 2x + S = l7',
      confidence: 52,
      words: [
        { text: 'Solve', confidence: 96 },
        { text: '2x', confidence: 90 },
        { text: 'S', confidence: 41, choices: ['5', 's'] },
        { text: 'l7', confidence: 48 },
      ],
    });
  });
  const buffer = await picture(page, 60, 30, 'image/jpeg');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a picture or PDF' }).click();
  await (await chooser).setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
}

/** turn the photo a quarter turn right, then read it */
async function turnAndRead(pageHelper: PageHelper) {
  const { page } = pageHelper;
  await page.getByRole('button', { name: 'Turn right' }).click();
  await page.getByRole('button', { name: 'Read it' }).click();
  await expect(page.getByRole('textbox', { name: /What Procademy read/ })).toBeVisible();
}

test.describe('a photo of a question', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await choosePhoto(pageHelper);
  });

  test('photos: a photo is checked first, before it is read, with tips for photos of handwriting', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await expect(page.locator('.shot-check').getByRole('button', { name: 'Read it' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /What Procademy read/ })).toHaveCount(0);
    await expect(page.locator('.shot-tips')).toContainText('Tips for photos of handwriting');
  });

  test('photos: Turn left and Turn right turn it', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.getByRole('button', { name: 'Turn right' }).click();
    await page.getByRole('button', { name: 'Turn right' }).click();
    await page.getByRole('button', { name: 'Turn left' }).click();
    // the turns the photo will be read with (the page keeps them on its box for tests)
    const turns = await page.evaluate(() =>
      (document.getElementById('shot-out') as HTMLElement & { __turns: () => number }).__turns(),
    );
    expect(turns).toBe(1);
    await expect(page.getByRole('img', { name: 'Your photo' })).toHaveAttribute('style', /rotate\(90deg\)/);
  });

  test('how sure: the reader says how sure it is, and the tips open when it isn’t', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await turnAndRead(pageHelper);
    await expect(page.locator('.shot-sure')).toContainText('Not sure it read this right');
    await expect(page.locator('.shot-sure')).toContainText('52%');
    await expect(page.locator('.shot-tips')).toHaveAttribute('open', '');
  });

  test('how sure: the words it wasn’t sure of come with other readings', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await turnAndRead(pageHelper);
    await expect(page.getByRole('button', { name: 'S → 5' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'l7 → 17' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'S → s' })).toHaveCount(0);
  });

  test('how sure: a tap puts another reading in the box, and the matches follow', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await turnAndRead(pageHelper);
    await page.getByRole('button', { name: 'S → 5' }).click();
    await page.getByRole('button', { name: 'l7 → 17' }).click();
    await expect(page.getByRole('textbox', { name: /What Procademy read/ })).toHaveValue('Solve 2x + 5 = 17');
    await expect(page.getByRole('link', { name: /^Best match/ })).toContainText('Two-step equations');
  });
});

test('turning: the crop dialog turns a picture a quarter turn, on this device', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/unlimited/pictures');
  await pageHelper.dismissWhatsNew();
  const bytes = [...(await picture(page, 80, 40, 'image/png'))];
  // the dialog the Crop buttons open, for a wide picture; what it hands back is kept to measure
  await page.evaluate((b) => {
    const w = window as Window & { __turning?: Promise<File | null> };
    w.__turning = FILES.crop(new File([new Uint8Array(b)], 'wide.png', { type: 'image/png' }));
  }, bytes);
  const dialog = page.getByRole('dialog', { name: 'Crop or turn the picture' });
  const shown = dialog.getByRole('img', { name: 'Your picture' });
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(80);
  await dialog.getByRole('button', { name: 'Turn right' }).click();
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(40);
  await dialog.getByRole('button', { name: 'Use the whole picture' }).click();
  const turned = await page.evaluate(async () => {
    const f = (await (window as Window & { __turning?: Promise<File | null> }).__turning)!,
      bmp = await createImageBitmap(f);
    return { width: bmp.width, height: bmp.height, type: f.type };
  });
  expect(turned).toEqual({ width: 40, height: 80, type: 'image/png' });
});
