// Easier on every device, where it takes a real browser's layout and styles: Back to top on a long page, a swipe
// that presses Next, six course cards in two full rows, a saved course's button, and a skill map's levels as fills.
// (The header's points, the offline note, toasts, less motion and focus are in tests/app/access/.)
import type { Locator, Page } from '@playwright/test';
import { COMPUTER, expect, test } from '../../utils/index.ts';

/** a long page (Courses), scrolled two screens down */
async function scrollDownALongPage(page: Page) {
  await page.evaluate(() => scrollTo(0, innerHeight * 2));
  await expect.poll(() => page.evaluate(() => window.scrollY > innerHeight * 1.5)).toBe(true);
}
/** how far down the page is scrolled */
const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

test.describe('back to top', () => {
  const toTop = (page: Page) => page.getByRole('button', { name: 'Back to top' });

  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/courses');
    await scrollDownALongPage(pageHelper.page);
  });

  test('back to top: it appears on a long page', async ({ pageHelper }) => {
    await expect(toTop(pageHelper.page)).toBeVisible();
    await expect(toTop(pageHelper.page)).toHaveAttribute('aria-label', /Back to top/);
  });

  test('back to top: it goes to the top and puts focus on the page', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await toTop(page).click();
    await expect.poll(() => scrolled(page)).toBe(0);
    await expect(page.locator('main')).toBeFocused();
  });

  test('back to top: it goes away again near the top', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await expect(toTop(page)).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0));
    await expect(toTop(page)).toBeHidden();
  });
});

/** a finger's swipe on an element: down at x0, up at (x1, y1), as quickly as a swipe is */
const swipe = (el: Locator, x0: number, x1: number, y1: number) =>
  el.evaluate(
    (target, [x0, x1, y1]) => {
      const t0 = new Touch({ identifier: 1, target, clientX: x0!, clientY: 300 }),
        t1 = new Touch({ identifier: 1, target, clientX: x1!, clientY: y1! });
      target.dispatchEvent(new TouchEvent('touchstart', { touches: [t0], changedTouches: [t0], bubbles: true }));
      target.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t1], bubbles: true }));
    },
    [x0, x1, y1],
  );

test('swipe: a long swipe to the left presses Next; a short or slanted one does nothing', async ({
  pageHelper,
  practiceHelper,
}) => {
  await pageHelper.goto('#/practice/math7.add-negatives');
  await practiceHelper.answer(true);
  const next = pageHelper.page.getByRole('button', { name: /^Next question/ });
  await expect(next).toBeVisible();
  await swipe(next, 300, 260, 305); // too short
  await swipe(next, 300, 120, 520); // slanted
  await expect(next).toBeVisible();
  await expect(practiceHelper.goodFeedback).toBeVisible();
  await swipe(next, 300, 120, 305); // a long swipe to the left
  await expect(practiceHelper.checkButton).toBeVisible();
  await expect(next).toBeHidden();
});

test('rows: six course cards make two full rows on a laptop', { tag: COMPUTER }, async ({ pageHelper }) => {
  const page = pageHelper.page;
  await pageHelper.goto('#/courses/Elementary');
  const grid = page.locator('main .grid').filter({ visible: true }).first();
  await expect(grid.locator('> *')).toHaveCount(6);
  const { mainWidth, rows, rightGap } = await grid.evaluate((g) => {
    const cards = [...g.children],
      gridRight = g.getBoundingClientRect().right;
    return {
      mainWidth: document.getElementById('main')!.clientWidth,
      rows: new Set(cards.map((c) => Math.round(c.getBoundingClientRect().top))).size,
      rightGap: Math.abs(cards[5]!.getBoundingClientRect().right - gridRight),
    };
  });
  // a narrower page than a laptop's lets the cards wrap as they fit
  if (mainWidth >= 1120) {
    expect(rows).toBe(2);
    expect(rightGap).toBeLessThan(2);
  }
});

test('saved: a saved course’s button has a check and looks different from Save', async ({ pageHelper }) => {
  const page = pageHelper.page;
  await pageHelper.goto('#/courses/Elementary');
  await page.getByRole('button', { name: /^Save Kindergarten math/ }).click();
  await pageHelper.goto('#/courses/Elementary');
  await page.mouse.move(0, 0); // nothing hovered
  const saved = page.getByRole('button', { name: /^Remove Kindergarten math/ });
  await expect(saved).toHaveAttribute('aria-pressed', 'true');
  const save = page
    .getByRole('button', { name: /^Save / })
    .filter({ visible: true })
    .first();
  expect(await saved.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('""');
  // its fill, outline or shadow: the bold look draws Saved as a blue outline on white
  const look = (el: Element) => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.borderTopColor, s.boxShadow].join(' | ');
  };
  expect(await saved.evaluate(look)).not.toBe(await save.evaluate(look));
});

test.describe('the skill map', () => {
  test.use({ learner: 'sam' });

  test('skill map: a level shows as a fill, not only a color', async ({ pageHelper }) => {
    await pageHelper.goto('#/course/math-7');
    const attempted = pageHelper.page
      .locator('.skill-map')
      .getByRole('link', { name: /: Attempted/ })
      .first();
    await expect(attempted).toHaveCSS('background-image', /gradient/);
  });
});
