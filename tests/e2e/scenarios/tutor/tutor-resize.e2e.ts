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

  test('Tutor in the menu opens the tutor’s own page', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await page.locator('#tutor-close').click();
    await page.locator('header a[href="#/tutor"]:visible').first().click();
    await expect(page).toHaveURL(/#\/tutor/);
    await expect(page.locator('.ai-main')).toBeVisible();
  });

  test('layout: the header search keeps its size while the tutor is open', async ({ pageHelper }) => {
    // the side menu's Search bar, which opens the search box
    const box = (await pageHelper.page
      .locator('header.top')
      .getByRole('button', { name: 'Search', exact: true })
      .boundingBox())!;
    expect(box.width).toBeGreaterThan(240);
  });

  test('resizing the floating tutor keeps the page in place', async ({ pageHelper }) => {
    const before = (await pageHelper.getMain().boundingBox())!;
    await dragEdgeTo(pageHelper, 300);
    expect(await pageHelper.getMain().boundingBox()).toMatchObject({ x: before.x, width: before.width });
  });
});

/** where the tutor panel is on screen, rounded to whole pixels */
const boxOf = async (pageHelper: PageHelper) => {
  const b = (await pageHelper.page.locator('#tutor').boundingBox())!;
  return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
};
/** press at one point, drag to another and let go */
async function dragFromTo(pageHelper: PageHelper, from: [number, number], to: [number, number]) {
  const { mouse } = pageHelper.page;
  await mouse.move(...from);
  await mouse.down();
  await mouse.move(...to, { steps: 6 });
  await mouse.up();
}

test.describe('moving the tutor and resizing it both ways', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper, tutorHelper }) => {
    await pageHelper.goto('#/course/math-7');
    await tutorHelper.open();
  });

  test('move: dragging the top bar moves the panel, and it stays where it was put after a reload', async ({
    pageHelper,
    tutorHelper,
  }) => {
    const before = await boxOf(pageHelper);
    const title = (await tutorHelper.panel.getByText('Procademy tutor', { exact: true }).boundingBox())!;
    await dragFromTo(pageHelper, [title.x + 10, title.y + 5], [title.x - 290, title.y + 5]);
    const moved = await boxOf(pageHelper);
    expect(Math.abs(moved.x - (before.x - 300))).toBeLessThan(3);
    expect(moved.w).toBe(before.w);
    await pageHelper.reload();
    await tutorHelper.open();
    expect(await boxOf(pageHelper)).toEqual(moved);
  });

  test('resize: a corner makes the panel wider and shorter at once, and the bottom edge taller again', async ({
    pageHelper,
  }) => {
    const before = await boxOf(pageHelper);
    await dragFromTo(pageHelper, [before.x + 3, before.y + before.h - 3], [before.x - 97, before.y + before.h - 203]);
    const after = await boxOf(pageHelper);
    expect(Math.abs(after.w - (before.w + 100))).toBeLessThan(3);
    expect(Math.abs(after.h - (before.h - 200))).toBeLessThan(3);
    const bottom = (await pageHelper.page.getByRole('separator', { name: /^Make the tutor taller/ }).boundingBox())!;
    const x = bottom.x + bottom.width / 2,
      y = bottom.y + bottom.height / 2;
    await dragFromTo(pageHelper, [x, y], [x, y + 80]);
    expect(Math.abs((await boxOf(pageHelper)).h - (after.h + 80))).toBeLessThan(3);
  });

  test('a double-click on the top bar puts the panel back on the right', async ({ pageHelper, tutorHelper }) => {
    const docked = await boxOf(pageHelper);
    const title = (await tutorHelper.panel.getByText('Procademy tutor', { exact: true }).boundingBox())!;
    await dragFromTo(pageHelper, [title.x + 10, title.y + 5], [title.x - 400, title.y + 60]);
    expect((await boxOf(pageHelper)).x).toBeLessThan(docked.x - 300);
    await tutorHelper.panel.getByText('Procademy tutor', { exact: true }).dblclick();
    expect(await boxOf(pageHelper)).toEqual(docked);
  });
});
