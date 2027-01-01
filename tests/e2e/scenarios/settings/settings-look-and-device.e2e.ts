// Settings and practice where it takes a real browser's styles and drawing: the look previewed before it is chosen,
// the text size steps, taps that never zoom, the scratch pad with a stylus, the lesson beside practice on a wide
// screen, and the phone and tablet rules in the stylesheet.
import type { Page } from '@playwright/test';
import { COMPUTER, expect, test } from '../../utils/index.ts';

/** does one rule of the site's stylesheets (a whole @media block counts as one) hold every one of these bits? */
const cssHas = (page: Page, ...bits: string[]) =>
  page.evaluate((bits) => {
    const all: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const r of rules) {
        if ((r as CSSGroupingRule).cssRules) walk((r as CSSGroupingRule).cssRules);
        all.push(r.cssText);
      }
    };
    for (const sh of document.styleSheets)
      try {
        walk(sh.cssRules);
      } catch {
        /* not ours */
      }
    return all.some((t) => bits.every((b) => t.includes(b)));
  }, bits);

test.describe('the look, previewed before it is chosen', () => {
  /** a colour the preview is painted with (the preview is drawn for sighted learners only, so it has no role) */
  const previewVar = (page: Page, k: string) =>
    page.locator('#look-pv').evaluate((el, k) => (el as HTMLElement).style.getPropertyValue(k).trim(), k);
  const radio = (page: Page, group: string, name: string) =>
    page.getByRole('radiogroup', { name: group }).getByRole('radio', { name });

  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
  });

  test('look preview: dark shows in the preview first, and the page itself is unchanged', async ({ pageHelper }) => {
    const page = pageHelper.page,
      bg0 = await previewVar(page, '--bg');
    await radio(page, 'Colors', 'Dark').focus();
    await expect.poll(() => previewVar(page, '--bg')).toBe('#10141c');
    expect(bg0).not.toBe('#10141c');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    await expect(radio(page, 'Colors', 'Device')).toHaveAttribute('aria-checked', 'true');
  });

  test('look preview: a blue shade too, named under the preview', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await radio(page, 'Blue', 'Navy').focus();
    await expect(page.getByText(/Navy blue/)).toBeVisible();
    const pagePrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(),
    );
    const shown = await previewVar(page, '--primary');
    expect(shown).not.toBe('');
    expect(shown).not.toBe(pagePrimary);
  });

  test('look preview: leaving the choices shows the look in use again', async ({ pageHelper }) => {
    const page = pageHelper.page,
      bg0 = await previewVar(page, '--bg');
    await radio(page, 'Colors', 'Dark').focus();
    await expect.poll(() => previewVar(page, '--bg')).toBe('#10141c');
    await page.getByRole('searchbox', { name: 'Search settings' }).focus();
    await expect.poll(() => previewVar(page, '--bg')).toBe(bg0);
  });
});

test.describe('more text size steps', () => {
  const rootSize = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);

  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
  });

  test('text size: six steps, up to Largest', async ({ pageHelper }) => {
    const sizes = pageHelper.page.getByRole('radiogroup', { name: 'Text size' });
    await expect(sizes.getByRole('radio')).toHaveCount(6);
    await sizes.getByRole('radio', { name: 'Largest' }).click();
    await expect.poll(() => rootSize(pageHelper.page)).toBe('25px');
    await expect(pageHelper.page.getByText('Now: Largest')).toBeVisible();
  });

  test('text size: and down to Small', async ({ pageHelper }) => {
    await pageHelper.page.getByRole('radiogroup', { name: 'Text size' }).getByRole('radio', { name: 'Small' }).click();
    await expect.poll(() => rootSize(pageHelper.page)).toBe('14px');
  });
});

test.describe('practice on a touch screen', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/practice/math7.circles');
  });

  test('taps: practice never zooms on a double tap, and taps show at once', async ({ pageHelper }) => {
    const page = pageHelper.page;
    expect(await page.locator('#main .ex').evaluate((el) => getComputedStyle(el).touchAction)).toBe('manipulation');
    expect(await cssHas(page, '-webkit-tap-highlight-color')).toBe(true);
  });

  test('scratch pad: a stylus draws, and a palm resting nearby draws nothing', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await page.getByRole('button', { name: 'Scratch pad' }).click();
    await page
      .locator('.draw-page')
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => undefined));
    const pad = page.getByLabel('Scratch pad for working');
    await expect(pad).toBeVisible();
    // a pen and then a palm, as a tablet sends them (Playwright's own pointer is a mouse or a finger, never a pen)
    const [penInk, inkAfterPalm] = await pad.evaluate((cv: HTMLCanvasElement) => {
      const r0 = cv.getBoundingClientRect();
      const ink = () => {
        const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        let n = 0;
        for (let k = 3; k < d.length; k += 4) if (d[k]) n++;
        return n;
      };
      const pe = (type: string, x: number, y: number, kind: string) =>
        cv.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: kind === 'pen' ? 7 : 8,
            pointerType: kind,
            pressure: 0.7,
            clientX: r0.left + x,
            clientY: r0.top + y,
            button: 0,
            buttons: 1,
          }),
        );
      pe('pointerdown', 20, 20, 'pen');
      pe('pointermove', 80, 60, 'pen');
      pe('pointerup', 80, 60, 'pen');
      const pen = ink();
      pe('pointerdown', 150, 100, 'touch');
      pe('pointermove', 200, 120, 'touch');
      pe('pointerup', 200, 120, 'touch');
      return [pen, ink()];
    });
    expect(penInk).toBeGreaterThan(20);
    expect(inkAfterPalm).toBe(penInk);
  });
});

test.describe('a lesson beside practice on a wide screen', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/practice/math7.circles');
  });

  test(
    'lesson beside: practice on a wide screen offers the lesson beside it',
    { tag: COMPUTER },
    async ({ pageHelper }) => {
      await expect(pageHelper.page.getByRole('button', { name: 'Lesson beside' })).toBeVisible();
    },
  );

  test('lesson beside: the skill’s lesson opens next to the questions', { tag: COMPUTER }, async ({ pageHelper }) => {
    const page = pageHelper.page;
    await expect(page.locator('body')).toHaveClass(/\blesson-split\b/);
    const dock = page.getByRole('complementary', { name: 'The lesson' });
    await expect(dock.locator('.learn')).toBeVisible();
    const question = await page.locator('.question').boundingBox();
    const lesson = await dock.boundingBox();
    expect(lesson!.x).toBeGreaterThanOrEqual(question!.x + question!.width - 1);
    expect(((await dock.textContent()) ?? '').replace(/\s+/g, ' ').trim().length).toBeGreaterThan(60);
  });

  test('lesson beside: and closes again', { tag: COMPUTER }, async ({ pageHelper }) => {
    const page = pageHelper.page,
      beside = page.getByRole('button', { name: 'Lesson beside' });
    await expect(page.getByRole('complementary', { name: 'The lesson' })).toBeVisible();
    await beside.click();
    await expect(page.locator('.lesson-dock')).toHaveCount(0);
    await page.reload();
    await expect(beside).toHaveAttribute('aria-pressed', 'false');
    await beside.click();
    await expect(page.getByRole('complementary', { name: 'The lesson' })).toBeVisible();
  });
});

test('phones: bottom sheets, practice held sideways, safe areas, a bigger tablet keypad and comfortable lesson lines are in the stylesheet', async ({
  pageHelper,
}) => {
  const page = pageHelper.page;
  await pageHelper.goto('#/');
  expect(await cssHas(page, 'max-width: 700px', '.opts-panel:not([hidden])', 'sheet-up')).toBe(true);
  expect(await cssHas(page, 'orientation: landscape', '.question', 'float: left')).toBe(true);
  expect(await cssHas(page, '.top', 'safe-area-inset-top')).toBe(true);
  expect(await cssHas(page, 'pointer: coarse', '.ans-key', 'min-height: 62px')).toBe(true);
  expect(await cssHas(page, 'max-width: 480px', '.learn', 'line-height')).toBe(true);
});
