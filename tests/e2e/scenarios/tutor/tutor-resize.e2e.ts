// Resizing the tutor on a computer: dragging its edge, the arrow keys and a double-click; the width is remembered,
// and the tutor floats over the page at every width.
import { COMPUTER, expect, type PageHelper, test } from '../../utils/index.ts';

/** the tutor's width as the page lays it out (its --tutor-w), in pixels */
const tutorWidth = (pageHelper: PageHelper) =>
  pageHelper.page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tutor-w')));

/** the edge on the tutor's left side, which resizes it */
const edgeOf = (pageHelper: PageHelper) =>
  pageHelper.page.getByRole('separator', { name: /^Resize the tutor \(arrow keys/ });

/** drag the tutor's edge from where it is to x */
async function dragEdgeTo(pageHelper: PageHelper, x: number) {
  const box = (await edgeOf(pageHelper).boundingBox())!;
  const { mouse } = pageHelper.page;
  await mouse.move(box.x + box.width / 2, 300);
  await mouse.down();
  await mouse.move(x, 300, { steps: 5 });
  await mouse.up();
}

test.describe('resizing the tutor', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper, tutorHelper }) => {
    await pageHelper.goto('#/unit/math-7/fractions');
    await tutorHelper.open();
  });

  test('resize: the tutor opens at its standard width', async ({ pageHelper }) => {
    expect(Math.round(await tutorWidth(pageHelper))).toBe(420);
  });

  test('resize: dragging the edge widens the tutor, and the width is remembered', async ({ pageHelper }) => {
    const width = pageHelper.page.viewportSize()!.width;
    await dragEdgeTo(pageHelper, width - 600);
    expect(Math.abs((await tutorWidth(pageHelper)) - 582)).toBeLessThan(3);
    const kept = await pageHelper.page.evaluate(() => JSON.parse(localStorage.getItem('procademy.ui.v1') || '{}'));
    expect(kept.w).toBeGreaterThan(570);
  });

  test('resize: the arrow keys resize it too', async ({ pageHelper }) => {
    await edgeOf(pageHelper).focus();
    await pageHelper.page.keyboard.press('ArrowRight'); // narrower by a step
    expect(Math.abs((await tutorWidth(pageHelper)) - (420 - 24))).toBeLessThan(3);
    await pageHelper.page.keyboard.press('ArrowLeft'); // and wider again
    expect(Math.abs((await tutorWidth(pageHelper)) - 420)).toBeLessThan(3);
  });

  test('resize: a double-click resets it', async ({ pageHelper }) => {
    await dragEdgeTo(pageHelper, pageHelper.page.viewportSize()!.width - 600);
    expect(Math.round(await tutorWidth(pageHelper))).not.toBe(420);
    await edgeOf(pageHelper).dblclick();
    expect(Math.round(await tutorWidth(pageHelper))).toBe(420);
  });

  test('opening Tutor from navigation keeps the current page and its layout', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await page.locator('#tutor-close').click();
    const before = (await pageHelper.getMain().boundingBox())!;
    const url = page.url();
    await page.locator('header a[href="#/tutor"]:visible').first().click();
    await expect(page.locator('#tutor')).toBeVisible();
    await expect(page.locator('#tutor')).toHaveCSS('position', 'fixed');
    expect(page.url()).toBe(url);
    expect(await pageHelper.getMain().boundingBox()).toMatchObject({ x: before.x, width: before.width });
  });

  test('layout: the header search keeps its size while the tutor is open', async ({ pageHelper }) => {
    const box = (await pageHelper.page.locator('header.top .search').boundingBox())!;
    expect(box.width).toBeGreaterThan(240);
  });

  test('resizing the floating tutor keeps the page in place', async ({ pageHelper }) => {
    const before = (await pageHelper.getMain().boundingBox())!;
    await dragEdgeTo(pageHelper, 300);
    expect(await pageHelper.getMain().boundingBox()).toMatchObject({ x: before.x, width: before.width });
  });
});
