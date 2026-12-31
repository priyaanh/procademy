// A computer's sidebar: the menu runs down the left with an icon for each page and the learner's courses under it;
// the panel button folds it to a rail of icons (sliding, unless motion is reduced) and back, and remembers; so does a
// finger on a touch screen such as an iPad, the menu's edge following it; Settings puts it down the right; and the
// calculator's keys never cover it.
import { COMPUTER, expect, test } from '../../utils/index.ts';
import type { Locator, Page } from '@playwright/test';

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

  test('sidebar: search results scroll independently from the search field and page', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.setViewportSize({ width: 1100, height: 600 });
    await sideChoice(page, 'Right').click();
    await foldAndSettle(page);
    await header(page).getByRole('button', { name: 'Search', exact: true }).click();

    const field = header(page).getByRole('combobox', { name: 'Search skills, courses and tools' });
    const results = header(page).getByRole('listbox', { name: 'Search results' });
    await field.fill('fr');
    expect(await results.evaluate((el) => el.scrollHeight)).toBeGreaterThan(
      await results.evaluate((el) => el.clientHeight),
    );

    const fieldBefore = await field.boundingBox();
    const pageBefore = await page.evaluate(() => window.scrollY);
    await results.hover();
    await page.mouse.wheel(0, 420);
    await expect.poll(() => results.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await field.boundingBox()).toEqual(fieldBefore);
    expect(await page.evaluate(() => window.scrollY)).toBe(pageBefore);

    await field.fill('fra');
    expect(await results.evaluate((el) => el.scrollTop)).toBe(0);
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

/** a menu item or a course in My courses, dragged with the mouse from its place onto another's */
async function dragOnto(page: Page, from: Locator, onto: Locator) {
  const a = (await from.boundingBox())!,
    b = (await onto.boundingBox())!;
  await page.mouse.move(a.x + 40, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + 40, b.y + 4, { steps: 12 });
  await page.mouse.up();
}
const menuOrder = (page: Page) =>
  header(page)
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link')
    .evaluateAll((as) => as.map((a) => a.textContent?.trim()));

test.describe('the sidebar in any order', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/courses');
  });

  test('sidebar: drag a page up the menu, and it stays there, without opening it', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await dragOnto(page, menuLink(page, 'Tools'), menuLink(page, 'Home'));
    expect(await menuOrder(page)).toEqual(['Tools', 'Home', 'Courses', 'Practice', 'CPM', 'Tutor', 'Progress']);
    await expect(page).toHaveURL(/#\/courses$/);
    expect((await kept(page)).menuOrder).toEqual(['tools', 'home', 'courses', 'unlimited', 'cpm', 'tutor', 'progress']);
    await pageHelper.reload();
    expect(await menuOrder(page)).toEqual(['Tools', 'Home', 'Courses', 'Practice', 'CPM', 'Tutor', 'Progress']);
  });

  test('sidebar: drag a course in My courses, and Home lists them the same way', async ({ pageHelper }) => {
    const { page } = pageHelper;
    const mine = header(page).locator('#side-extra a.sb-link[data-id]');
    const ids = () => mine.evaluateAll((as) => as.map((a) => a.getAttribute('data-id')));
    expect(await ids()).toEqual(['math-7', 'cpm:cc2', 'algebra-1']);
    await dragOnto(page, mine.nth(2), mine.nth(0));
    await expect.poll(ids).toEqual(['algebra-1', 'math-7', 'cpm:cc2']);
    await pageHelper.goto('#/');
    await expect(page.locator('#my-courses > [data-id]')).toHaveCount(3);
    expect(
      await page.locator('#my-courses > [data-id]').evaluateAll((cs) => cs.map((c) => c.getAttribute('data-id'))),
    ).toEqual(['algebra-1', 'math-7', 'cpm:cc2']);
  });

  test('sidebar: a page dragged slowly stays under the pointer, and the order changes once for each page passed', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    const from = (await menuLink(page, 'Tools').boundingBox())!,
      to = (await menuLink(page, 'Home').boundingBox())!;
    const x = from.x + 40;
    let y = from.y + from.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    y -= 10; // a drag starts once the pointer has moved a little
    await page.mouse.move(x, y);
    let last = (await menuOrder(page)).join(),
      changes = 0;
    const gaps = new Set<number>();
    while (y > to.y + 4) {
      y -= 3;
      await page.mouse.move(x, y);
      const now = (await menuOrder(page)).join();
      if (now !== last) changes++;
      last = now;
      gaps.add(
        await header(page)
          .locator('.sb-lifted')
          .evaluate((el, py) => Math.round(py - el.getBoundingClientRect().top), y),
      );
    }
    await page.mouse.up();
    expect(changes).toBe(5);
    expect([...gaps]).toHaveLength(1);
    expect(await menuOrder(page)).toEqual(['Tools', 'Home', 'Courses', 'Practice', 'CPM', 'Tutor', 'Progress']);
  });

  test('sidebar: Reset to defaults puts the menu back in its first order', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await dragOnto(page, menuLink(page, 'Progress'), menuLink(page, 'Home'));
    expect((await menuOrder(page))[0]).toBe('Progress');
    await pageHelper.goto('#/settings');
    await page.getByRole('button', { name: 'Reset to defaults' }).first().click();
    expect(await menuOrder(page)).toEqual(['Home', 'Courses', 'Practice', 'CPM', 'Tutor', 'Tools', 'Progress']);
    expect((await kept(page)).menuOrder).toBeUndefined();
  });
});

/** a finger across the screen, as a touch screen sends it: down on target at x0, a move each frame, then up at x1;
    returns whether the menu was being drawn at the finger's width part of the way */
const fingerSwipe = (target: Locator, x0: number, x1: number, y = 400) =>
  target.evaluate(
    async (el, [x0, x1, y]) => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const at = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y! });
      const send = (type: string, x: number) => {
        const t = at(x);
        const on = type === 'touchend' ? [] : [t];
        el.dispatchEvent(new TouchEvent(type, { touches: on, changedTouches: [t], bubbles: true }));
      };
      let following = false;
      send('touchstart', x0!);
      for (let i = 1; i <= 10; i++) {
        await frame();
        send('touchmove', x0! + ((x1! - x0!) * i) / 10);
        await frame();
        const h = document.documentElement;
        if (h.classList.contains('side-drag') && /--side-w:\s*\d+px/.test(h.style.cssText)) following = true;
      }
      send('touchend', x1!);
      return following;
    },
    [x0, x1, y],
  );

test.describe('the sidebar with a finger', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/courses');
  });

  test('sidebar: a swipe left folds it, following the finger, and a swipe right on the page opens it again', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    expect(await fingerSwipe(menuLink(page, 'Courses'), 220, 30)).toBe(true);
    await expect(html(page)).toHaveClass(/\bside-rail\b/);
    await expect(html(page)).not.toHaveClass(/\bside-(drag|anim)\b/);
    expect(await width(page)).toBeLessThan(80);
    expect((await kept(page)).sideRail).toBe(true);
    await expect(panelButton(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await fingerSwipe(page.locator('main'), 500, 780)).toBe(true);
    await expect(html(page)).not.toHaveClass(/\bside-(rail|drag|anim)\b/);
    expect(await width(page)).toBe(280);
    expect((await kept(page)).sideRail).toBe(false);
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--side-w'))).toBe('');
  });

  test('sidebar: down the right, a swipe right folds it and a swipe left opens it', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/settings');
    await sideChoice(page, 'Right').click();
    const right = await page.evaluate(() => document.documentElement.clientWidth);
    await fingerSwipe(page.locator('main'), right - 700, right - 420);
    await expect(html(page)).toHaveClass(/\bside-rail\b/);
    await expect(html(page)).not.toHaveClass(/\bside-anim\b/);
    expect(await bodyPadding(page, 'Right')).toBeLessThan(80);
    await fingerSwipe(header(page), right - 20, right - 300);
    await expect(html(page)).not.toHaveClass(/\bside-(rail|anim)\b/);
    expect(await bodyPadding(page, 'Right')).toBe(280);
  });
});
