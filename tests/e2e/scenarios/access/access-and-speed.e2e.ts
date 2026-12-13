// Access and speed, where it takes a real browser's styles, layout and voice: how a fraction and a power are read, a
// set's dots, line and word spacing, fewer extras, the reading ruler, chart colors for color-blind eyes, worksheet
// questions drawn as they come into view, and a caption for what is read aloud. (What screen readers are told, the
// skip links, time limits, storage and the rest are in tests/app/access/access-and-speed.test.ts.)
import type { Page } from '@playwright/test';
import { COMPUTER, expect, test } from '../../utils/index.ts';

const radio = (page: Page, group: string, name: string) =>
  page.getByRole('radiogroup', { name: group }).getByRole('radio', { name });
/** Settings' Reading and access switches */
const EXTRAS = [/^Fewer extras on screen/, /^Bigger focus outline/, /^Reading ruler/];

test('screen readers: a fraction is read as 3 over 4 and a power as to the power 2, with the page text unchanged', async ({
  pageHelper,
}) => {
  await pageHelper.goto('#/');
  // the words are in the stylesheet, for screen readers only: nothing on screen shows them
  const read = await pageHelper.page.evaluate(() => {
    const fr = document.createElement('div');
    fr.innerHTML = `${M.frac(3, 4)} and x<sup>2</sup>`;
    document.getElementById('main')!.appendChild(fr);
    return {
      over: getComputedStyle(fr.querySelector('.frac .num')!, '::after').content,
      power: getComputedStyle(fr.querySelector('sup')!, '::before').content,
      text: fr.textContent,
    };
  });
  expect(read.over).toMatch(/over/);
  expect(read.power).toMatch(/to the power/);
  expect(read.text).toBe('34 and x2');
});

test('charts: a set’s dots say what their colors mean, and a right-after-a-retry dot is half filled, not only amber', async ({
  pageHelper,
  practiceHelper,
}) => {
  await pageHelper.goto('#/practice/math7.add-negatives');
  await practiceHelper.answer(false);
  await expect(practiceHelper.badFeedback).toBeVisible();
  await practiceHelper.answer(true);
  await expect(practiceHelper.goodFeedback).toBeVisible();
  const dots = pageHelper.page.getByRole('img', { name: /^Question \d+ of \d+/ });
  await expect(dots).toHaveAttribute('aria-label', /: 1 right after a hint or another try$/);
  await expect(dots.locator('span.hinted')).toHaveCSS('background-image', /gradient/);
});

test.describe('reading and access, on Settings', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
  });

  test('reading: line spacing and word spacing are kept and applied', async ({ pageHelper }) => {
    const page = pageHelper.page,
      html = page.locator('html');
    await radio(page, 'Line spacing', 'More').click();
    await radio(page, 'Word spacing', 'Most').click();
    await pageHelper.reload(); // kept
    await expect(html).toHaveAttribute('data-lines', 'more');
    await expect(html).toHaveAttribute('data-words', 'most');
    const lineHeight = await page
      .locator('.set-help')
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) / parseFloat(getComputedStyle(el).fontSize));
    expect(lineHeight).toBeGreaterThan(1.7);
    expect(await page.evaluate(() => parseFloat(getComputedStyle(document.body).wordSpacing))).toBeGreaterThan(3);
  });

  test('reading: fewer extras hides the streak and points; a bigger focus outline; a reading ruler', async ({
    pageHelper,
  }) => {
    const page = pageHelper.page,
      html = page.locator('html');
    for (const name of EXTRAS) await page.getByRole('checkbox', { name }).check();
    await expect(html).toHaveAttribute('data-clutter', 'less');
    await expect(page.locator('#stats')).toBeHidden();
    await expect(html).toHaveAttribute('data-focus', 'strong');
    await expect(page.locator('.reading-ruler')).toHaveCount(1);
  });

  test('reading: the ruler follows the pointer', { tag: COMPUTER }, async ({ pageHelper }) => {
    const page = pageHelper.page;
    await page.getByRole('checkbox', { name: /^Reading ruler/ }).check();
    await page.mouse.move(10, 300);
    // the ruler is drawn for sighted readers only (it has no role): where its middle is
    const offCentre = () =>
      page.locator('.reading-ruler').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return Math.abs(r.top + r.height / 2 - 300);
      });
    await expect.poll(offCentre).toBeLessThan(2);
  });
});

test('charts: the six chart colors stay apart for color-blind eyes, in light and dark', async ({ pageHelper }) => {
  const page = pageHelper.page;
  /** the smallest difference (CIE Lab) between any two of the six chart colors, as anyone sees them and with
      deuteranopia, protanopia and tritanopia */
  const separation = () =>
    page.evaluate(() => {
      const cvd = [
        [
          [0.367, 0.861, -0.228],
          [0.28, 0.673, 0.047],
          [-0.012, 0.043, 0.969],
        ],
        [
          [0.152, 1.053, -0.205],
          [0.115, 0.786, 0.099],
          [-0.004, -0.048, 1.052],
        ],
        [
          [1.256, -0.077, -0.179],
          [-0.078, 0.931, 0.148],
          [0.005, 0.691, 0.304],
        ],
      ];
      const lab = (hex: string, mx: number[][] | null) => {
        let c = [1, 3, 5]
          .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        if (mx) c = mx.map((r) => Math.min(1, Math.max(0, r[0]! * c[0]! + r[1]! * c[1]! + r[2]! * c[2]!)));
        const [r, g, b] = c as [number, number, number];
        const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
          Y = 0.2126 * r + 0.7152 * g + 0.0722 * b,
          Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
          f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
        return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))] as const;
      };
      const pal = [1, 2, 3, 4, 5, 6].map((k) =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--vz' + k)
          .trim(),
      );
      let worst = 99;
      for (const mx of [null, ...cvd]) {
        const L = pal.map((h) => lab(h, mx));
        L.forEach((a, i) => {
          for (const b of L.slice(i + 1)) worst = Math.min(worst, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
        });
      }
      return worst;
    });
  await pageHelper.goto('#/settings');
  const light = await separation();
  await radio(page, 'Colors', 'Dark').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const dark = await separation();
  expect(light).toBeGreaterThan(15);
  expect(dark).toBeGreaterThan(15);
});

test('speed: worksheet questions are drawn as they come into view', async ({ pageHelper }) => {
  await pageHelper.goto('#/worksheet/unit/math-7/negatives-add?set=parity');
  await expect(pageHelper.page.locator('.ws-q').first()).toHaveCSS('content-visibility', 'auto');
});

test('read aloud: what is read is shown as text', async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  // nothing is heard: the volume is 0, and it stops at once
  const read = await pageHelper.page.evaluate(() => {
    const voice = !!window.speechSynthesis && !!APP._caption;
    const u = new SpeechSynthesisUtterance('Three over four');
    u.volume = 0;
    speechSynthesis.speak(u);
    u.dispatchEvent(new Event('start'));
    const caption = APP._caption ? APP._caption() : null;
    speechSynthesis.cancel();
    return { voice, caption };
  });
  expect(read.voice).toBe(true);
  expect(read.caption).toBe('Three over four');
});
