// Resizing the tutor panel smoothly on a computer: while its edge is dragged only the panel moves and the page waits;
// letting go settles the page beside the wider panel; the size button steps through narrow, medium and wide.
import { COMPUTER, expect, type PageHelper, test } from '../../utils/index.ts';

/** the tutor's width as the page lays it out (its --tutor-w), in pixels */
const tutorWidth = (pageHelper: PageHelper) =>
  pageHelper.page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tutor-w')));
const marginRight = (pageHelper: PageHelper) => pageHelper.getMain().evaluate((el) => getComputedStyle(el).marginRight);

test.describe('resizing the panel', { tag: COMPUTER }, () => {
  let before = '';

  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/course/math-7');
    await pageHelper.page.keyboard.press('t'); // the tutor's key
    await expect(pageHelper.page.getByRole('complementary', { name: 'Procademy tutor' })).toBeVisible();
    await expect.poll(() => tutorWidth(pageHelper)).toBe(420);
    before = await marginRight(pageHelper);
  });

  /** press on the tutor's edge and drag it 120 px wider, without letting go */
  async function dragWider(pageHelper: PageHelper) {
    const { mouse } = pageHelper.page;
    const edge = pageHelper.page.getByRole('separator', { name: /^Resize the tutor \(arrow keys/ });
    const box = (await edge.boundingBox())!;
    const x = box.x + box.width / 2;
    await mouse.move(x, 300);
    await mouse.down();
    await mouse.move(x - 120, 300, { steps: 6 });
  }

  test('resize: while dragging only the panel moves, smoothly; the page waits', async ({ pageHelper }) => {
    await dragWider(pageHelper);
    await expect.poll(async () => Math.abs((await tutorWidth(pageHelper)) - 540)).toBeLessThan(2);
    expect(await marginRight(pageHelper)).toBe(before);
    await expect(pageHelper.page.locator('body')).toHaveClass(/\btutor-resizing\b/);
    await pageHelper.page.mouse.up();
  });

  test('resize: letting go settles the page beside the wider panel', async ({ pageHelper }) => {
    await dragWider(pageHelper);
    await pageHelper.page.mouse.up();
    await expect.poll(() => marginRight(pageHelper)).not.toBe(before);
    await expect(pageHelper.page.locator('body')).not.toHaveClass(/\btutor-resizing\b/);
  });

  test('resize: ⇔ steps through narrow, medium and wide', async ({ pageHelper }) => {
    const tutor = pageHelper.page.getByRole('complementary', { name: 'Procademy tutor' });
    await tutor.getByRole('button', { name: 'Change the tutor’s size' }).click();
    expect([360, 460, 640]).toContain(await tutorWidth(pageHelper));
  });
});
