// The calculator's graph screen, which draws on a canvas (jsdom has none, so these are checked in the browser): a
// regression line with its points, and lines sent from the graphing page opening as graphs.
import { expect, type PageHelper, test } from '../../utils/index.ts';

/** the calculator, with its first-visit how-to put away */
async function openCalculator(pageHelper: PageHelper) {
  const { page } = pageHelper;
  const how = page.getByRole('note', { name: 'How to use the calculator' });
  if (await how.isVisible()) await how.getByRole('button', { name: 'Got it' }).click();
  return page.getByRole('group', { name: /^Calculator,/ });
}

test('tools: the regression line and the points graph together', async ({ pageHelper }) => {
  await pageHelper.goto('#/calc');
  const calc = await openCalculator(pageHelper);
  const press = async (...keys: string[]) => {
    for (const k of keys) await calc.getByRole('button', { name: k, exact: true }).click();
  };
  // L1 = 1 to 5 and L2 = 3, 5, 7, 9, 11 in the stat editor, then 1-Var Stats and LinReg(ax+b) into Y1
  await press('Stat', '1');
  for (const v of ['1', '2', '3', '4', '5']) await press(v, 'Enter');
  await press('Right');
  for (const v of [['3'], ['5'], ['7'], ['9'], ['1', '1']]) await press(...v, 'Enter');
  await press('Left', 'Stat', 'Right', '1');
  await press('Stat', 'Right', '4');
  await press('Graph');
  const plot = pageHelper.page.locator('canvas.cx-plot');
  await expect(plot).toBeVisible();
  await expect(plot).toHaveAttribute('aria-label', /^The graph of Y1 = 2X\+1/);
});

test('tools: lines sent from the graphing page open as graphs on the calculator', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/graph');
  await page.getByRole('textbox', { name: 'Line 1' }).fill('y = 2x + 1');
  await page.getByRole('textbox', { name: 'Line 2' }).fill('y = -x + 4');
  await page.getByRole('button', { name: 'Open in the calculator' }).click();
  await expect(page).toHaveURL(/#\/calc$/);
  await pageHelper.waitForPage();
  const plot = page.locator('canvas.cx-plot');
  await expect(plot).toBeVisible();
  await expect(plot).toHaveAttribute('aria-label', /^The graph of Y1 = 2X ?\+ ?1, Y2 = [−-]X ?\+ ?4,/);
});
