// Cropping a picture before it is read (Cancel keeps nothing), and a PDF worksheet on the picture card of Questions
// like yours. Keeping the part chosen needs a real canvas: tests/e2e/scenarios/tutor/tutor-crop-and-voice.e2e.ts.
import { screen, within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { go, page, user } from '../helpers.ts';

/** a picture file: a PNG's first bytes are enough for the crop window to open it */
const png = () =>
  new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13])], 'page.png', { type: 'image/png' });

beforeAll(() => {
  STORE.reset();
  STORE.setProfile({ welcomed: true, grade: 7 });
  // jsdom's object URLs take only Node's own Blobs, not the page's files: a browser gives every file one
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:stand-in');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterAll(() => {
  vi.restoreAllMocks();
});

test('crop: Cancel keeps nothing', async () => {
  const cancelled = FILES.crop(png());
  const dialog = await screen.findByRole('dialog', { name: 'Crop or turn the picture' });
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
  expect(await cancelled).toBeNull();
});

test('questions like yours: a PDF worksheet works as well as a picture', async () => {
  const m = await go('#/unlimited');
  await user.click(page().getByRole('tab', { name: /Pictures/ }));
  expect(m.querySelector<HTMLInputElement>('#shot-file')!.accept).toMatch(/pdf/);
  expect(page().getByRole('button', { name: 'Choose a picture or PDF' })).toHaveTextContent(/PDF/);
});
