// Dragging a point on the graphing page needs real layout (where the point is drawn on screen), so it is checked in
// the browser: a point written in a line is grabbed and moved, and the line follows.
import { COMPUTER, expect, test } from '../../utils/index.ts';

test('graphing: a point written in a line can be grabbed to drag', { tag: COMPUTER }, async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/graph');
  await page.getByRole('group', { name: 'Start with' }).getByRole('button', { name: 'A best-fit line' }).click();
  const line1 = page.getByRole('textbox', { name: 'Line 1' });
  await expect(line1).toHaveValue(/^points \(1, 2\) /);
  const fig = page.locator('#calc-graph .viz');
  const plot = fig.locator('.viz-plot svg');
  await expect(plot).toBeVisible();
  // the cards pop in as the page arrives: find where a point is drawn once they have settled. Some animations never
  // end and don't move the graph: one that loops, and one that follows scrolling instead of the clock (the side
  // menu's faded edges), which stays "running" for as long as the page is open
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== 'running' ||
          a.timeline !== document.timeline ||
          a.effect?.getTiming().iterations === Infinity,
      ),
  );
  // the graph's view (nothing on screen gives its exact edges), to find where a point is drawn
  const v = await fig.evaluate((el: HTMLElement) => DRAW.getView(el)!.view);
  const r = (await plot.boundingBox())!;
  const at = (x: number, y: number) =>
    [r.x + ((x - v.x0) / (v.x1 - v.x0)) * r.width, r.y + ((v.y1 - y) / (v.y1 - v.y0)) * r.height] as const;
  // grab the first point, (1, 2), and drag it up to (1, 4)
  await page.mouse.move(...at(1, 2));
  await page.mouse.down();
  await page.mouse.move(...at(1, 3), { steps: 4 });
  await page.mouse.move(...at(1, 4), { steps: 4 });
  await page.mouse.up();
  await expect(line1).toHaveValue(/^points \(1, 4\) \(2, 3\.5\)/);
});
