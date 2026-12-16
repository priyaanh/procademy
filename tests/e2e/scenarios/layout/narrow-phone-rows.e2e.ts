// On a narrow phone (360 px), rows of chips, buttons and choices stay inside their cards, each word whole and each
// on as few lines as it needs.
import type { Locator } from '@playwright/test';
import { expect, PHONE, test } from '../../utils/index.ts';

/** how far each one runs past the right edge of the box (0 when inside it) */
async function pastEdge(items: Locator, box: Locator) {
  const b = (await box.boundingBox())!;
  return items.evaluateAll(
    (els, right) => els.map((e) => Math.max(0, Math.round(e.getBoundingClientRect().right - right))),
    b.x + b.width,
  );
}
/** how many lines its words take */
const lines = (el: Locator) =>
  el.evaluate((e) => {
    const r = document.createRange();
    r.selectNodeContents(e);
    return new Set([...r.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size;
  });
/** the page scrolls sideways by this much */
const sideways = (box: Locator) => box.page().evaluate(() => document.documentElement.scrollWidth - innerWidth);

test.describe('a narrow phone', { tag: PHONE }, () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('a skill page: each "Good to know first" skill stays inside the card, its name wrapping', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/skill/g2.skip-count');
    const card = page.locator('main > .hero');
    const chips = card.locator('.before-this').getByRole('link');
    await expect(chips.first()).toBeVisible();
    expect(await pastEdge(chips, card)).toEqual(Array(await chips.count()).fill(0));
  });

  test('probability: the marbles in the bag, their remove buttons and Add a color stay inside the card', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/chance/draw2');
    const add = page.getByRole('button', { name: 'Add a color' });
    await expect(add).toBeVisible();
    const card = page.locator('.card').filter({ has: add });
    const buttons = card.getByRole('button', { name: /^Remove / }).or(add);
    expect(await pastEdge(buttons, card)).toEqual(Array(await buttons.count()).fill(0));
    expect(await sideways(card)).toBeLessThanOrEqual(0);
  });

  test('a CPM book: each lesson’s Practice, Explain and Help sit on one line inside the card', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/cpm/cc1');
    const row = page.locator('ul.cpm-lessons > li').filter({ visible: true }).first();
    const help = row.getByRole('link', { name: /CPM homework help/ });
    await expect(help).toBeVisible();
    const actions = row.locator('.actions > *');
    // one row of buttons inside the card, Help's arrow on the same line as its word
    const tops = await actions.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    const card = page.locator('.card').filter({ has: row });
    expect(await pastEdge(actions, card)).toEqual(tops.map(() => 0));
    expect(await lines(help)).toBe(1);
  });

  test('practice: the length choices each show their words in full, apart', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/unlimited');
    const choices = page.getByRole('radiogroup', { name: 'How long do you want to practice?' }).getByRole('radio');
    await expect(choices).toHaveCount(6);
    const cut = await choices.evaluateAll((bs) =>
      bs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent),
    );
    expect(cut).toEqual([]);
    // the words of neighbors never touch: at least 8 px between them
    const gaps = await choices.evaluateAll((bs) =>
      bs.slice(1).map((b, k) => {
        const range = (el: Element) => {
          const r = document.createRange();
          r.selectNodeContents(el);
          return r.getBoundingClientRect();
        };
        const a = range(bs[k]!),
          c = range(b);
        return Math.round(a.top) === Math.round(c.top) ? Math.round(c.left - a.right) : 99;
      }),
    );
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(8);
  });

  test('flashcards: the deck choices’ round buttons keep their shape', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/words/cards');
    const radios = page.getByRole('radio');
    await expect(radios.first()).toBeVisible();
    const sizes = await radios.evaluateAll((rs) =>
      rs.map((r) => {
        const b = r.getBoundingClientRect();
        return Math.round(b.width) === Math.round(b.height);
      }),
    );
    expect(sizes).toEqual(sizes.map(() => true));
  });

  test('graphing: each tool button’s words on one line', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/graph');
    const tools = page.locator('.calc-tools > .btn');
    await expect(page.getByRole('button', { name: 'Open in the calculator' })).toBeVisible();
    const each: [string, number][] = [];
    for (const tool of await tools.all()) each.push([(await tool.textContent()) ?? '', await lines(tool)]);
    expect(each).toEqual(each.map(([t]) => [t, 1]));
  });
});
