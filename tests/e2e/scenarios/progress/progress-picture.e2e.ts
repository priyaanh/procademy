// The progress picture on Progress: a real canvas drawn to a PNG, the week at a glance with the learner's first name,
// to save or share (jsdom has no canvas, so this is checked in the browser).
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test('progress: a progress picture to save or share', async ({ pageHelper }) => {
  await pageHelper.goto('#/progress');
  const main = pageHelper.getMain();
  // the Share menu opens from its summary (a <summary>, which has no button role), named by its label
  await main.getByLabel('Share or print').click();
  await main.getByRole('button', { name: 'Save a progress picture' }).click();
  const picture = main.getByRole('img', { name: /^Sam’s progress this week/ });
  await expect(picture).toBeVisible();
  await expect(picture).toHaveAttribute('src', /^data:image\/png/);
  // the picture is drawn 1200 pixels wide (the canvas the page made)
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200);
  await expect(main.getByRole('link', { name: 'Download the picture' })).toBeVisible();
});
