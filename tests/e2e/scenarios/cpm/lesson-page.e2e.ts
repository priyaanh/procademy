// A CPM lesson page: its glossary, the one-page summary it prints, and the tutor.
import { expect, test } from '../../utils/index.ts';

test('a CPM lesson opens its glossary and tutor and prints its worked example', async ({ pageHelper }) => {
  await pageHelper.goto('#/cpm/cc1/1.1.1');
  const main = pageHelper.getMain();
  await main.getByRole('button', { name: 'Venn diagram', exact: true }).click();
  const glossary = pageHelper.page.getByRole('dialog', { name: 'Venn diagram', exact: true });
  await expect(glossary).toBeVisible();
  await glossary.getByRole('button', { name: 'Close', exact: true }).click();

  await pageHelper.page.evaluate(() => {
    window.print = () => {
      const sheet = document.getElementById('skill-print');
      document.body.dataset.printedSummary = sheet?.textContent ?? '';
      document.body.dataset.printedInMode = String(document.body.classList.contains('print-skill'));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await main.getByRole('button', { name: 'Print a one-page summary' }).click();
  await expect(pageHelper.page.locator('body')).toHaveAttribute('data-printed-in-mode', 'true');
  await expect(pageHelper.page.locator('body')).toHaveAttribute(
    'data-printed-summary',
    /Lesson 1\.1\.1: Visualizing Information.*Example:.*Answer:.*My notes/s,
  );
  await expect(main.locator('#skill-print')).toHaveCount(0);
  await expect(pageHelper.page.locator('body')).not.toHaveClass(/\bprint-skill\b/);
  await expect(main.getByRole('button', { name: 'Venn diagram', exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Explain this lesson' }).click();
  await expect(pageHelper.page.getByRole('complementary', { name: 'Procademy tutor' })).toBeVisible();
});
