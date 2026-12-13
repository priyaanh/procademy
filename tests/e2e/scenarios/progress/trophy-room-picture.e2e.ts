// The trophy room's picture of it all is drawn on a canvas, made on this device (jsdom has no canvas, so it is
// checked in the browser). A new learner: nothing new to announce over the button.
import { expect, test } from '../../utils/index.ts';

test('trophy room: a picture of it all, made on this device, to save or share', async ({ pageHelper }) => {
  await pageHelper.goto('#/trophies');
  const main = pageHelper.getMain();
  await main.getByRole('button', { name: 'Make the picture' }).click();
  const picture = main.getByRole('img', { name: /^A summary picture:/ });
  await expect(picture).toBeVisible();
  const src = (await picture.getAttribute('src'))!;
  expect(src).toMatch(/^data:image\/png/);
  expect(src.length).toBeGreaterThan(1000);
  await expect(main.getByRole('link', { name: 'Save the picture' })).toHaveAttribute('download', /\.png$/);
});
