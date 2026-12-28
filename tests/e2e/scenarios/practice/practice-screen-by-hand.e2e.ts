// Answering by hand where it takes a real layout: dropping the number line's marker, clicking a point on the grid
// (partly right, then right), writing a digit on the canvas and taking it back; and focus mode hiding the menus.
// The rest of the practice screen is checked in tests/app/practice/practice-screen-*.test.ts.
import type { Page } from '@playwright/test';
import { expect, type PageHelper, test } from '../../utils/index.ts';

type Point = [number, number];

/**
 * A practice set whose first question is the first one (seeds pp0, pp1…) of the kind asked for, drawn by the player
 * on the page, as the old suite set it up: an integer sum (it has a number line), or a point question answered on a
 * grid that has a choice with one coordinate right. Returns what the test needs to aim at.
 */
async function put(pageHelper: PageHelper, kind: 'line' | 'grid') {
  await pageHelper.goto('#/');
  return pageHelper.page.evaluate((kind) => {
    const A = ACADEMY,
      E = ENGINE;
    const sid = kind === 'line' ? 'math7.add-negatives' : 'math8.transformations';
    const half = (q: ReturnType<typeof A.question>) =>
      q.choices!.findIndex((_c, i) => i !== q.answerIndex && (E.parts(q, i) ?? { right: 0 }).right === 1);
    let seed = '',
      q: ReturnType<typeof A.question> | null = null;
    for (let k = 0; k < 800 && !q; k++) {
      const c = A.question(sid, 'pp' + k);
      if (kind === 'line' || (E.hands(c) && half(c) >= 0)) [seed, q] = ['pp' + k, c];
    }
    const sx = E.start('practice', { skillId: sid, seed: 'pp' });
    sx.items[0] = { skillId: sid, seed, q: q! };
    VIEWS._h.exercise(document.getElementById('main')!, sx, { back: '#/', backLabel: 'Home', again: () => {} });
    const h = E.hands(q!) as { min: number; answer: Point; choices: Point[]; said(p: Point): string } | null;
    return kind === 'line'
      ? { answer: q!.answer as number, partly: null, partlySaid: '', right: null }
      : { answer: 0, partly: h!.choices[half(q!)]!, partlySaid: h!.said(h!.choices[half(q!)]!), right: h!.answer };
  }, kind);
}

/** what the player kept for the first question: what was answered, as shown */
const firstSaid = (page: Page) =>
  page.evaluate(
    () =>
      (document.getElementById('main') as HTMLElement & { __session: { results: { said?: unknown }[] } }).__session
        .results[0]!.said,
  );

test.describe('the number line', () => {
  test('number line: dropping the marker writes its number in the answer box', async ({ pageHelper }) => {
    const page = pageHelper.page,
      { answer } = await put(pageHelper, 'line');
    const line = page.getByRole('slider', { name: 'Number line: drag the marker to your answer' });
    // to the middle of the screen: at the bottom edge of a phone it can sit under the tab bar, yet count as in view
    await line.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    // where the answer is on the line: its drawing's units, scaled to the size it is shown at
    const [min, u, pad, w] = await line.evaluate((el) => [
      Number(el.getAttribute('aria-valuemin')),
      Number(el.getAttribute('data-u')),
      Number(el.getAttribute('data-pad')),
      Number(el.getAttribute('data-w')),
    ]);
    const box = (await line.boundingBox())!;
    const x = box.x + ((pad! + (answer - min!) * u!) * box.width) / w!;
    await page.mouse.move(x, box.y + 40);
    await page.mouse.down();
    await page.mouse.up();
    const typed = page.getByRole('textbox', { name: 'Your answer' });
    await expect
      .poll(async () => typed.evaluate((el) => ACADEMY.parseNumber((el as HTMLInputElement).value)))
      .toBe(answer);
    await expect(line).toHaveAttribute('aria-valuenow', String(answer));
  });
});

test.describe('a point on a grid: partly right, then right', () => {
  /** click a point on the grid, as a learner taps where it is */
  async function clickAt(page: Page, p: Point, min: number) {
    const grid = page.locator('.grid-pick');
    // the whole grid in view, as a learner scrolls to it: on a phone its lower rows can start under the tab bar
    await grid.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const [u, pad] = await grid.evaluate((el) => [
      Number(el.getAttribute('data-u')),
      Number(el.getAttribute('data-pad')),
    ]);
    const box = (await grid.boundingBox())!,
      k = box.width / 320;
    await page.mouse.click(box.x + (pad! + (p[0] - min) * u!) * k, box.y + (320 - pad! - (p[1] - min) * u!) * k);
  }
  const gridMin = (page: Page) =>
    page.evaluate(() => {
      const s = (document.getElementById('main') as HTMLElement & { __session: { items: { q: unknown }[] } }).__session;
      return (ENGINE.hands(s.items[0]!.q as Parameters<typeof ENGINE.hands>[0]) as { min: number }).min;
    });

  test('grid: a click places the point and says where it is', async ({ pageHelper }) => {
    const page = pageHelper.page,
      { partly } = await put(pageHelper, 'grid');
    await clickAt(page, partly!, await gridMin(page));
    await expect(page.locator('.hands-read')).toContainText('Your point');
    await expect(page.getByRole('button', { name: /^Check/ })).toBeEnabled();
  });

  test('partial credit: the coordinate that is right is named', async ({ pageHelper }) => {
    const page = pageHelper.page,
      { partly, partlySaid } = await put(pageHelper, 'grid');
    await clickAt(page, partly!, await gridMin(page));
    await page.getByRole('button', { name: /^Check/ }).click();
    await expect(page.locator('#feedback')).toContainText(/Partly right: the [xy]-coordinate is right/);
    expect(await firstSaid(page)).toBe(partlySaid);
  });

  test('grid: the right point is right', async ({ pageHelper }) => {
    const page = pageHelper.page,
      { partly, right } = await put(pageHelper, 'grid'),
      min = await gridMin(page);
    await clickAt(page, partly!, min);
    await page.getByRole('button', { name: /^Check/ }).click();
    await expect(page.locator('#feedback')).toContainText(/Partly right/);
    await page.locator('.grid-pick').focus();
    await clickAt(page, right!, min);
    await page.getByRole('button', { name: /^Check/ }).click();
    await expect(page.locator('.feedback.good')).toBeVisible();
    await expect(page.locator('.gr-pt.right')).toBeVisible();
  });
});

test.describe('handwriting: a digit drawn is read and typed in', () => {
  /** write a 7 on the canvas, one stroke, then let the moment pass after which it is read */
  async function writeSeven(page: Page) {
    const canvas = page.getByLabel('Write a digit here');
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    for (const [x, y] of [
      [60, 20],
      [100, 21],
      [140, 22],
      [110, 80],
      [80, 140],
      [70, 170],
    ] as const)
      await page.mouse.move(box.x + x, box.y + y);
    await page.mouse.up();
    await page.clock.runFor(1000);
  }
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    // writing by hand is kept open on this device
    await pageHelper.page.evaluate(() => localStorage.setItem('procademy.player.v1', JSON.stringify({ ink: true })));
    await pageHelper.goto('#/practice/math7.add-negatives');
  });

  test('handwriting: the digit is typed into the answer', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await writeSeven(page);
    await expect(page.getByRole('textbox', { name: 'Your answer' })).toHaveValue('7');
    await expect(page.locator('.ink-last')).toContainText('Read as 7');
  });

  test('handwriting: Undo takes it back', async ({ pageHelper }) => {
    const page = pageHelper.page;
    await writeSeven(page);
    await expect(page.getByRole('textbox', { name: 'Your answer' })).toHaveValue('7');
    await page.locator('.ink').getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('textbox', { name: 'Your answer' })).toHaveValue('');
  });
});

test('focus mode: the menus hide while practicing', async ({ pageHelper }) => {
  const page = pageHelper.page;
  await pageHelper.goto('#/practice/math7.add-negatives');
  await expect(page.locator('header.top')).toBeVisible();
  await page.locator('.ex').getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('group', { name: 'Practice settings' }).getByText('Focus mode').click();
  expect(await page.evaluate(() => STORE.get().profile.player!.focus)).toBe(true);
  await expect(page.locator('html')).toHaveClass(/\bpc-focus\b/);
  await expect(page.locator('header.top')).toBeHidden();
});
