// Asking the tutor by voice, where the browser can listen, and cropping a picture before it is read: only the part
// dragged across is kept, cut out on this device (a real browser's canvas).
import { COMPUTER, expect, test } from '../../utils/index.ts';

test('tutor page: a microphone where the browser can listen, saying where the sound may go', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor/new');
  const canListen = await pageHelper.page.evaluate(
    () => 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
  );
  const mic = pageHelper.getMain().getByRole('button', { name: 'Speak your question' });
  await expect(mic).toHaveCount(canListen ? 1 : 0);
  if (canListen) await expect(mic).toHaveAttribute('title', /may send the recording/);
});

test('crop: only the part chosen is kept, cut out on this device', { tag: COMPUTER }, async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/settings');
  // a 400 × 200 picture to crop, made on the page and handed to the crop window
  await page.evaluate(async () => {
    const cv = document.createElement('canvas');
    cv.width = 400;
    cv.height = 200;
    cv.getContext('2d')!.fillRect(0, 0, 400, 200);
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
    (window as { cropping?: Promise<File | null> }).cropping = FILES.crop(
      new File([blob!], 'page.png', { type: 'image/png' }),
    );
  });
  const dialog = page.getByRole('dialog', { name: 'Crop or turn the picture' });
  const picture = dialog.getByRole('img', { name: 'Your picture' });
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // drag across part of it
  const box = (await picture.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.05, box.y + box.height * 0.1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4, { steps: 5 });
  await page.mouse.up();
  await dialog.getByRole('button', { name: 'Read this part' }).click();
  const part = await page.evaluate(async () => {
    const f = await (window as { cropping?: Promise<File | null> }).cropping;
    if (!f) return null;
    const bmp = await createImageBitmap(f);
    return { type: f.type, width: bmp.width, height: bmp.height };
  });
  expect(part).not.toBeNull();
  expect(part!.type).toBe('image/png');
  expect(part!.width).toBeLessThan(400);
  expect(part!.height).toBeLessThan(200);
  await expect(dialog).toHaveCount(0);
});
