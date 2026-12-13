// Pointing at a graph the tutor drew: where the two lines meet reads (1, 3), and a spot on a line reads a point on
// it. The graph is drawn on the page exactly as an answer's graph block is (TUTOR.render), then pointed at.
import { COMPUTER, expect, type PageHelper, test } from '../../utils/index.ts';

/** draw two lines on the page, above everything else, and give back a way to point at a spot on the graph */
async function drawTwoLines(pageHelper: PageHelper) {
  const { page } = pageHelper;
  await pageHelper.goto('#/settings');
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'drawn';
    box.style.cssText = 'position:fixed;left:0;top:0;width:560px;z-index:2147483000;background:#fff;padding:16px';
    box.innerHTML = TUTOR.render('```graph\ny = 2x + 1\ny = -x + 4\n```');
    document.body.appendChild(box);
  });
  const fig = page.locator('#drawn figure.viz');
  const plot = fig.locator('.viz-plot svg');
  await expect(plot).toBeVisible();
  // the graph's first view (nothing on screen gives its exact edges)
  const view = await fig.evaluate((el: HTMLElement) => DRAW._reg.get(el.dataset.viz!)!.view!);
  return {
    fig,
    async pointAt(x: number, y: number) {
      const r = (await plot.boundingBox())!;
      await page.mouse.move(
        r.x + ((x - view.x0) / (view.x1 - view.x0)) * r.width,
        r.y + ((view.y1 - y) / (view.y1 - view.y0)) * r.height,
      );
    },
  };
}

test.describe('pointing at a graph', { tag: COMPUTER }, () => {
  test('draw: pointing at where the lines meet reads (1, 3)', async ({ pageHelper }) => {
    const { fig, pointAt } = await drawTwoLines(pageHelper);
    await pointAt(1, 3);
    const read = fig.locator('.viz-read');
    await expect(read).toContainText('(1, 3)');
    await expect(read).toContainText('intersection');
    await expect(fig.locator('.vz-hover text').first()).toBeAttached();
  });

  test('draw: pointing at a line reads a point on it', async ({ pageHelper }) => {
    const { fig, pointAt } = await drawTwoLines(pageHelper);
    await pointAt(3, 7);
    await expect(fig.locator('.viz-read')).toContainText('(3, 7)');
  });
});
