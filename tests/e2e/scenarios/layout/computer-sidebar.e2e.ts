// A computer's sidebar: the menu runs down the left with an icon for each page and the learner's courses under it;
// the panel button folds it to a rail of icons (sliding, unless motion is reduced) and back, and remembers; Settings
// puts it down the right; and the calculator's keys never cover it.
import { COMPUTER, expect, test } from '../../utils/index.ts';
import type { Page } from '@playwright/test';

test.use({ learner: 'sam' });

const header = (page: Page) => page.locator('header.top');
const html = (page: Page) => page.locator('html');
const panelButton = (page: Page) => page.locator('#side-toggle');
const menuLink = (page: Page, name: string) =>
  header(page).getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true });
/** what this device keeps about the menu (procademy.device.v1) */
const kept = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('procademy.device.v1') || '{}') as Record<string, unknown>);
/** the menu's own slide: the transition of its width, or the names fading back in */
const slides = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter(
        (x) =>
          (x as CSSTransition).transitionProperty === '--side-w' ||
          /^side-show/.test((x as CSSAnimation).animationName || ''),
      )
      .map((x) => (x as CSSTransition).transitionProperty || (x as CSSAnimation).animationName),
  );
type Press = { classes: string; slides: string[] };
/** press the panel button, and note what the page looks like straight after the press (the slide is over in
    half a second): a listener of the test's own, run just after the app's, in the same click */
async function pressPanelButton(page: Page): Promise<Press> {
  await page.evaluate(() => {
    const w = window as unknown as { __press?: Press };
    delete w.__press;
    document.getElementById('side-toggle')!.addEventListener(
      'click',
      () => {
        document.querySelector('header.top')!.getBoundingClientRect(); // the styles are worked out, so the slide starts
        w.__press = {
          classes: document.documentElement.className,
          slides: document
            .getAnimations()
            .filter(
              (x) =>
                (x as CSSTransition).transitionProperty === '--side-w' ||
                /^side-show/.test((x as CSSAnimation).animationName || ''),
            )
            .map((x) => (x as CSSTransition).transitionProperty || (x as CSSAnimation).animationName),
        };
      },
      { once: true },
    );
  });
  await panelButton(page).click();
  return page.evaluate(() => (window as unknown as { __press: Press }).__press);
}
const width = async (page: Page) => (await header(page).boundingBox())!.width;
/** fold to the rail (or open again), and wait until the slide is over */
async function foldAndSettle(page: Page) {
  await panelButton(page).click();
  await expect(html(page)).not.toHaveClass(/\bside-anim\b/);
}
const bodyPadding = (page: Page, side: 'Left' | 'Right') =>
  page.evaluate((s) => parseFloat(getComputedStyle(document.body)[`padding${s}`]), side);
/** Settings' choice of where the menu goes on a wide screen */
const sideChoice = (page: Page, name: 'Left' | 'Right') =>
  page.getByRole('radiogroup', { name: 'Menu on a wide screen' }).getByRole('radio', { name });

test.describe('the sidebar on a computer', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/courses');
  });

  test('sidebar: on a computer the menu runs down the left', async ({ pageHelper }) => {
    const { page } = pageHelper;
    const box = (await header(page).boundingBox())!;
    const viewHeight = await page.evaluate(() => window.innerHeight);
    await expect(header(page)).toHaveCSS('position', 'fixed');
    expect(box.x).toBe(0);
    expect(box.height).toBeGreaterThanOrEqual(viewHeight - 1);
    expect(box.width).toBeLessThan(400);
  });

  test('sidebar: every page in the menu has an icon, and the section you are in is lit', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await expect(menuLink(page, 'Courses')).toHaveClass(/\bactive\b/);
    const items = header(page).locator('.nav a[data-nav]');
    expect(await items.count()).toBeGreaterThan(0);
    await expect(header(page).locator('.nav a[data-nav] .nav-ic svg')).toHaveCount(await items.count());
  });

  test('sidebar: your saved courses are listed under the menu, and your name at the bottom', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/progress');
    await expect(page.locator('#side-extra')).toContainText('7th grade math');
    await expect(page.getByRole('link', { name: 'Your profile' }).first()).toHaveAttribute('data-who', /\S/);
  });

  test('sidebar: the app icon leads the menu, and the panel button sits at the top right', async ({ pageHelper }) => {
    const { page } = pageHelper;
    const toggle = (await panelButton(page).boundingBox())!;
    const brand = (await page.getByRole('link', { name: 'Procademy home' }).boundingBox())!;
    expect(toggle.x).toBeGreaterThan(brand.x);
    expect(toggle.y).toBeLessThan(60);
  });

  test('sidebar: folding slides the menu to the rail, slowly', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await expect(page.getByRole('button', { name: 'Collapse the sidebar' })).toBeVisible();
    const pressed = await pressPanelButton(page);
    expect(pressed.classes).toMatch(/\bside-rail\b/);
    expect(pressed.classes).toMatch(/\bside-anim\b/);
    expect(pressed.slides).toContain('--side-w');
  });

  test('sidebar: and the slide ends cleanly', async ({ pageHelper }) => {
    const { page } = pageHelper;
    expect((await pressPanelButton(page)).classes).toMatch(/\bside-anim\b/); // sliding
    await expect(html(page)).not.toHaveClass(/\bside-anim\b/);
  });

  test('sidebar: the panel button folds it to a rail of icons, and remembers', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await foldAndSettle(page);
    await expect(html(page)).toHaveClass(/\bside-rail\b/);
    await expect(header(page)).toHaveCSS('position', 'fixed');
    await expect.poll(() => width(page)).toBeLessThan(80);
    expect(await bodyPadding(page, 'Left')).toBe(await width(page));
    expect((await kept(page)).sideRail).toBe(true);
    await expect(panelButton(page)).toHaveAttribute('aria-label', 'Expand the sidebar');
    await expect(panelButton(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test("sidebar: the rail keeps each page's name for screen readers, and search behind an icon", async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await foldAndSettle(page);
    const courses = header(page).locator('.nav a[data-nav="courses"]');
    expect((await courses.textContent())!.trim()).toBe('Courses');
    expect((await courses.locator('.nav-tx').boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
    await expect(page.locator('#side-extra')).toHaveCSS('display', 'none');
    await expect(page.locator('#search-open')).not.toHaveCSS('display', 'none');
  });

  test('sidebar: opening slides too', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await foldAndSettle(page);
    await expect(page.getByRole('button', { name: 'Expand the sidebar' })).toBeVisible();
    expect((await pressPanelButton(page)).slides).toContain('--side-w');
  });

  test('sidebar: the same button brings it back', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await foldAndSettle(page);
    await foldAndSettle(page);
    await expect(html(page)).not.toHaveClass(/\bside-rail\b/);
    expect((await kept(page)).sideRail).toBe(false);
    await expect.poll(() => width(page)).toBeGreaterThan(200);
    await expect(panelButton(page)).toHaveAttribute('aria-expanded', 'true');
  });

  test('sidebar: with reduced motion it folds at once, without sliding', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const pressed = await pressPanelButton(page);
    expect(pressed.classes).toMatch(/\bside-rail\b/);
    expect(pressed.classes).not.toMatch(/\bside-anim\b/);
    expect(pressed.slides).toEqual([]);
    expect(await slides(page)).toEqual([]);
    expect(await width(page)).toBeLessThan(80);
  });

  test('sidebar: search on the rail opens the menu to its full width with the box ready', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await foldAndSettle(page);
    await page.locator('#search-open').click();
    await expect(html(page)).not.toHaveClass(/\bside-rail\b/);
    await expect(page.locator('#search-input')).toBeFocused();
  });
});

test.describe('the sidebar in Settings', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
  });

  test('sidebar: Settings puts the menu down the right, and the page moves over', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await sideChoice(page, 'Right').click();
    await expect(html(page)).toHaveClass(/\bside-right\b/);
    const box = (await header(page).boundingBox())!;
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(Math.abs(box.x + box.width - clientWidth)).toBeLessThan(1);
    expect(await bodyPadding(page, 'Right')).toBe(box.width);
    expect(await bodyPadding(page, 'Left')).toBe(0);
    expect((await kept(page)).side).toBe('right');
  });

  test('sidebar: on the right, the Ask button moves in beside it', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await sideChoice(page, 'Right').click();
    await expect(html(page)).toHaveClass(/\bside-right\b/);
    const menu = (await header(page).boundingBox())!;
    const fab = await page.locator('#tutor-fab').boundingBox();
    if (fab) expect(fab.x + fab.width).toBeLessThanOrEqual(menu.x);
  });

  test('sidebar: folded and back, it returns to the right', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await sideChoice(page, 'Right').click();
    await foldAndSettle(page);
    await foldAndSettle(page);
    expect(await page.evaluate(() => APP.sideAt!())).toBe('right');
    await expect(sideChoice(page, 'Right')).toHaveAttribute('aria-checked', 'true');
  });

  test('sidebar: on a computer the menu stays down the side; there is no bar along the top', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await expect(sideChoice(page, 'Left')).toBeAttached();
    await expect(page.locator('#side [data-v="top"]')).toHaveCount(0);
  });

  test('sidebar: Reset to defaults puts the menu back on the left', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await sideChoice(page, 'Right').click();
    await expect(html(page)).toHaveClass(/\bside-right\b/);
    await page.getByRole('button', { name: 'Reset to defaults' }).first().click();
    await expect.poll(() => page.evaluate(() => APP.sideAt!())).toBe('left');
    await expect(html(page)).not.toHaveClass(/\bside-right\b/);
    await expect(header(page)).toHaveCSS('position', 'fixed');
  });
});

test(
  "sidebar: the calculator's keys stay on the calculator and leave the menu showing",
  { tag: COMPUTER },
  async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/calc');
    const keys = page.getByRole('main').locator('.cx-k');
    await expect(keys.first()).toBeAttached();
    const positions = await keys.evaluateAll((ks) => ks.map((k) => getComputedStyle(k).position));
    expect(positions).not.toContain('fixed');
    const onTop = await page.evaluate(() => {
      const mid = document.querySelector('header.top')!.getBoundingClientRect();
      return !!document.elementFromPoint(mid.left + mid.width / 2, innerHeight / 2)?.closest('header.top');
    });
    expect(onTop).toBe(true);
  },
);
