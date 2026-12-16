// Tables and drawings inside a skill's sample questions and a worksheet's questions: those boxes are drawn only as
// they come near, which cuts off whatever spills out of them, so each table and drawing has to fit its box.
import type { Locator } from '@playwright/test';
import { COMPUTER, expect, PHONE, test } from '../../utils/index.ts';

/** each of the boxes' tables or drawings, brought into view (a box far down the page isn't drawn yet): how far it
    runs past its box, and how much of it is hidden inside its own scroller */
async function spills(boxes: Locator, inner: string) {
  const out: { past: number; hidden: number }[] = [];
  for (const box of await boxes.all()) {
    await box.scrollIntoViewIfNeeded();
    out.push(
      ...(await box.evaluate((b, sel) => {
        const edge = b.getBoundingClientRect().right;
        return [...b.querySelectorAll<HTMLElement>(sel)].map((t) => ({
          past: Math.max(0, Math.round(t.getBoundingClientRect().right - edge)),
          hidden: t instanceof HTMLTableElement ? Math.max(0, t.scrollWidth - t.clientWidth - 1) : 0,
        }));
      }, inner)),
    );
  }
  return out;
}

test.describe('tables and drawings in their boxes', { tag: COMPUTER }, () => {
  for (const [width, height] of [
    [820, 1180],
    [1024, 768],
  ] as const) {
    test(`sample questions: a two-way table shows every column at ${width} px`, async ({ pageHelper }) => {
      const { page } = pageHelper;
      await page.setViewportSize({ width, height });
      await pageHelper.goto('#/skill/math8.two-way-tables');
      const samples = page.locator('.sample-list > li');
      await expect(samples.first()).toBeVisible();
      const found = await spills(samples, 'table.mtable');
      expect(found.length).toBeGreaterThan(0);
      expect(found).toEqual(found.map(() => ({ past: 0, hidden: 0 })));
    });
  }

  test('worksheet: its two-way tables stay inside their questions on a tablet', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.setViewportSize({ width: 820, height: 1180 });
    await pageHelper.goto('#/worksheet/unit/math-8/data?set=parity');
    const questions = page.locator('.ws-q').filter({ has: page.locator('table.mtable') });
    await expect(questions.first()).toBeAttached();
    // none runs past its question (one a little too wide for its column scrolls inside its own box)
    const found = await spills(questions, 'table.mtable');
    expect(found.length).toBeGreaterThan(0);
    expect(found.map((f) => f.past)).toEqual(found.map(() => 0));
  });
});

test.describe('drawings in a worksheet', { tag: PHONE }, () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('worksheet: on a narrow phone each graph fits inside its question', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/worksheet/unit/math-8/graphs-lines?set=parity');
    const questions = page.locator('.ws-q').filter({ has: page.locator('svg.figure') });
    await expect(questions.first()).toBeAttached();
    const found = await spills(questions, 'svg.figure');
    expect(found.length).toBeGreaterThan(0);
    expect(found).toEqual(found.map(() => ({ past: 0, hidden: 0 })));
  });
});
