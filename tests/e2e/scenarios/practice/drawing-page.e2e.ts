// The scratch pad: a page over a practice question to draw on, moved and resized like a window. (Its lines and sizes
// worked out on their own: tests/unit/drawing.test.ts.)
import type { Page } from '@playwright/test';
import { COMPUTER, expect, PHONE, test } from '../../utils/index.ts';

const pad = (page: Page) => page.getByRole('dialog', { name: 'Scratch pad' });
const paper = (page: Page) => pad(page).getByLabel('Scratch pad for working');
/** the page has finished opening: it is at its full size, where the pointer will find it */
const still = (page: Page) =>
  expect
    .poll(() => pad(page).evaluate((el: HTMLElement) => Math.abs(el.getBoundingClientRect().width - el.offsetWidth)))
    .toBeLessThan(0.5);
/** how many of the paper's pixels have ink */
const ink = (page: Page) =>
  paper(page).evaluate((cv: HTMLCanvasElement) => {
    const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
    let n = 0;
    for (let k = 3; k < d.length; k += 4) if (d[k]! > 40) n++;
    return n;
  });
async function line(page: Page, y: number) {
  const r = (await paper(page).boundingBox())!;
  await page.mouse.move(r.x + 30, r.y + y);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width - 30, r.y + y, { steps: 12 });
  await page.mouse.up();
}

test.beforeEach(async ({ pageHelper }) => {
  await pageHelper.goto('#/practice/int2.gcf-factoring');
  await pageHelper.page.getByRole('button', { name: 'Scratch pad' }).click();
  await still(pageHelper.page);
});

test('drawing page: draw in a color, erase, undo and clear, and the drawing waits under the question', async ({
  pageHelper,
}) => {
  const { page } = pageHelper;
  const press = (name: string) => pad(page).getByRole('button', { name, exact: true }).click();
  await expect(pad(page)).toContainText('Factor out the greatest common factor.');
  await press('Red');
  await line(page, 60);
  const drawn = await ink(page);
  expect(drawn).toBeGreaterThan(200);
  await press('Eraser');
  await press('Large');
  await line(page, 60);
  expect(await ink(page)).toBeLessThan(drawn / 4);
  await press('Undo');
  expect(await ink(page)).toBeGreaterThan(drawn * 0.9);
  await press('Clear');
  expect(await ink(page)).toBe(0);
  await press('Undo');
  expect(await ink(page)).toBeGreaterThan(drawn * 0.9);
  await press('Done');
  await expect(pad(page)).toBeHidden();
  await page.getByRole('button', { name: 'Open your drawing' }).click();
  await still(page);
  await expect.poll(() => ink(page)).toBeGreaterThan(drawn * 0.9);
});

test(
  'drawing page: it moves by its bar and resizes from every side and corner',
  { tag: COMPUTER },
  async ({ pageHelper }) => {
    const { page } = pageHelper;
    const box = async () => (await pad(page).boundingBox())!;
    const drag = async (sel: string, dx: number, dy: number) => {
      const r = (await pad(page).locator(sel).boundingBox())!;
      const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 4 });
      await page.mouse.up();
    };
    for (const [edge, dx, dy] of [
      ['w', 60, 0],
      ['e', -60, 0],
      ['n', 0, 40],
      ['s', 0, -40],
      ['nw', 20, 15],
      ['ne', -20, 15],
      ['sw', 20, -15],
      ['se', -20, -15],
    ] as const) {
      const a = await box();
      await drag(`.at-${edge}`, dx, dy);
      const b = await box();
      expect(Math.round(a.width - b.width), edge).toBe(Math.abs(dx));
      expect(Math.round(a.height - b.height), edge).toBe(Math.abs(dy));
    }
    const a = await box();
    await drag('.draw-head', -50, 30);
    const b = await box();
    expect([b.x - a.x, b.y - a.y, b.width, b.height].map(Math.round)).toEqual(
      [-50, 30, a.width, a.height].map(Math.round),
    );
    // it opens where it was left
    await pad(page).getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Scratch pad' }).click();
    await still(page);
    expect(Math.round((await box()).x)).toBe(Math.round(b.x));
  },
);

test('drawing page: on a phone it fills the screen', { tag: PHONE }, async ({ pageHelper }) => {
  const r = (await pad(pageHelper.page).boundingBox())!;
  expect(Math.round(r.width)).toBe(pageHelper.page.viewportSize()!.width);
});
