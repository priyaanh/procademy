// My courses on Home, put in any order by dragging (Sam has saved 7th grade math, Core Connections Course 2 and
// Algebra 1, in that order): pressing the handle lifts a card, dragging it moves it while the others make room, a
// click elsewhere still works after a drag, and the new order stays.
import { COMPUTER, expect, type PageHelper, test } from '../../utils/index.ts';

const BOOK = 'Core Connections, Course 2';

/** the saved courses on Home, in the order shown */
const order = (pageHelper: PageHelper) =>
  pageHelper.page
    .locator('#my-courses > [data-id]')
    .evaluateAll((cards) => cards.map((c) => (c as HTMLElement).dataset.id).join(','));
const handleOf = (pageHelper: PageHelper, title: string) =>
  pageHelper.page.getByRole('button', { name: `Move ${title}: drag, or use the arrow keys` });
/** the cards are on screen and have finished gliding into place */
async function settled(pageHelper: PageHelper) {
  await handleOf(pageHelper, BOOK).scrollIntoViewIfNeeded();
  await expect
    .poll(() => pageHelper.page.locator('#my-courses').evaluate((g) => g.getAnimations({ subtree: true }).length))
    .toBe(0);
}

/** drag the book's card by its handle onto the first card, and let go */
async function dragBookFirst(pageHelper: PageHelper) {
  const { mouse } = pageHelper.page;
  await settled(pageHelper);
  const handle = (await handleOf(pageHelper, BOOK).boundingBox())!;
  const first = (await pageHelper.page.locator('#my-courses > [data-id]').first().boundingBox())!;
  await mouse.move(handle.x + 5, handle.y + 5);
  await mouse.down();
  await mouse.move(first.x + 20, first.y + first.height / 2, { steps: 4 });
  await mouse.move(first.x + 12, first.y + first.height / 2);
  await mouse.up();
}

test.use({ learner: 'sam' });

test.describe('my courses in any order', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await pageHelper.dismissWhatsNew();
    expect(await order(pageHelper)).toBe('math-7,cpm:cc2,algebra-1');
  });

  test('my courses: pressing ⠿ lifts the card', async ({ pageHelper }) => {
    await settled(pageHelper);
    const handle = (await handleOf(pageHelper, BOOK).boundingBox())!;
    await pageHelper.page.mouse.move(handle.x + 5, handle.y + 5);
    await pageHelper.page.mouse.down();
    await expect(pageHelper.page.locator('#my-courses [data-id="cpm:cc2"]')).toHaveClass(/\blifted\b/);
    await pageHelper.page.mouse.up();
  });

  test('my courses: dragging a card moves it, and the others make room', async ({ pageHelper }) => {
    await dragBookFirst(pageHelper);
    await expect.poll(() => order(pageHelper)).toMatch(/^cpm:cc2,/);
    const saved = await pageHelper.page.evaluate(
      () => JSON.parse(localStorage.getItem('procademy.v1') || '{}').profile?.enrolled?.[0],
    );
    expect(saved).toBe('cpm:cc2');
    await expect(pageHelper.page.locator('#my-courses [data-id="cpm:cc2"]')).not.toHaveClass(/\blifted\b/);
  });

  test('my courses: after a drag, a click anywhere else still works', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await settled(pageHelper);
    // a short drag of the handle, then straight away a click outside the cards
    const handle = (await handleOf(pageHelper, BOOK).boundingBox())!;
    await page.mouse.move(handle.x + 5, handle.y + 5);
    await page.mouse.down();
    await page.mouse.move(handle.x + 12, handle.y + 12, { steps: 2 });
    await page.mouse.up();
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Progress' }).click();
    await expect(page).toHaveURL(/#\/progress$/);
  });

  test('my courses: the new order stays', async ({ pageHelper }) => {
    await dragBookFirst(pageHelper);
    await expect.poll(() => order(pageHelper)).toMatch(/^cpm:cc2,/);
    await pageHelper.goto('#/courses');
    await pageHelper.goto('#/');
    expect(await order(pageHelper)).toMatch(/^cpm:cc2,/);
  });
});
