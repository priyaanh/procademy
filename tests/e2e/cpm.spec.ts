// The CPM books: a lesson marked as the class lesson appears on Home.
import { expect, open, test } from './fixtures';

test('a lesson marked as the class lesson shows on Home', async ({ page }) => {
  await open(page, '#/cpm/cc1/1.1.1');
  await page.getByRole('button', { name: 'Mark as my class lesson' }).click();
  await expect(page.getByRole('button', { name: 'In class now' })).toBeVisible();
  const pace = page.getByRole('radiogroup', { name: 'Move the class lesson ahead by itself' });
  await pace.getByRole('radio', { name: 'Off', exact: true }).press('ArrowRight');
  await expect(pace.getByRole('radio', { name: 'Every school day', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.reload();
  await expect(pace.getByRole('radio', { name: 'Every school day', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await open(page, '#/');
  await expect(page.getByText('In class now').filter({ visible: true }).first()).toBeVisible();
  await expect(page.locator('main')).toContainText('1.1.1');
});

test('a CPM lesson opens its glossary and tutor and prints its worked example', async ({ page }) => {
  await open(page, '#/cpm/cc1/1.1.1');
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Venn diagram', exact: true }).click();
  const glossary = page.getByRole('dialog', { name: 'Venn diagram', exact: true });
  await expect(glossary).toBeVisible();
  await glossary.getByRole('button', { name: 'Close', exact: true }).click();

  await page.evaluate(() => {
    window.print = () => {
      const sheet = document.getElementById('skill-print');
      document.body.dataset.printedSummary = sheet?.textContent ?? '';
      document.body.dataset.printedInMode = String(document.body.classList.contains('print-skill'));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await main.getByRole('button', { name: 'Print a one-page summary' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed-in-mode', 'true');
  await expect(page.locator('body')).toHaveAttribute(
    'data-printed-summary',
    /Lesson 1\.1\.1: Visualizing Information.*Example:.*Answer:.*My notes/s,
  );
  await expect(main.locator('#skill-print')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveClass(/\bprint-skill\b/);
  await expect(main.getByRole('button', { name: 'Venn diagram', exact: true })).toBeVisible();

  await main.getByRole('button', { name: 'Explain this lesson' }).click();
  await expect(page.getByRole('complementary', { name: 'Procademy tutor' })).toBeVisible();
});

test('the class lesson label stays translated when toggled', async ({ page }) => {
  await open(page, '#/settings');
  await page
    .getByRole('radiogroup', { name: 'Menus and buttons', exact: true })
    .getByRole('radio', { name: 'Español', exact: true })
    .click();
  await open(page, '#/cpm/cc1/1.1.1');
  const main = page.getByRole('main');
  const mark = main.getByRole('button', { name: 'Mark as my class lesson', exact: true });
  await mark.click();
  const current = main.getByRole('button', { name: 'En clase ahora', exact: true });
  await expect(current).toBeVisible();
  await current.click();
  await expect(mark).toBeVisible();
});

test('a CPM book can be saved and filtered', async ({ page }) => {
  await open(page, '#/cpm/cc1');
  const main = page.getByRole('main');
  const book = 'Core Connections, Course 1';
  const save = main.getByRole('button', { name: `Save ${book} to your home page` });
  await save.click();
  const remove = main.getByRole('button', { name: `Remove ${book} from your home page` });
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  const chapters = main.locator('details.chapter');
  await main.getByRole('button', { name: 'Open all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(await chapters.count());
  await main.getByRole('button', { name: 'Close all chapters' }).click();
  await expect(main.locator('details.chapter[open]')).toHaveCount(0);

  const search = main.getByRole('searchbox', { name: 'Filter lessons' });
  await search.fill('visualizing information');
  await expect(main.getByRole('link', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Perimeter and Area Relationships', exact: true })).toHaveCount(0);
  await remove.click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');

  await main.getByRole('link', { name: 'Visualizing Information', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'Visualizing Information', exact: true })).toBeVisible();
  await page.goBack();
  await expect(main.getByRole('heading', { name: book, exact: true })).toBeVisible();
});

test('CPM book cards share saved status across the catalog and Home', async ({ page }) => {
  const main = page.getByRole('main');
  const book = 'Core Connections, Course 1';
  const bookLink = page.getByRole('link', { name: book, exact: true });
  const card = main.locator('.course-card').filter({ has: bookLink });
  const save = card.getByRole('button', { name: `Save ${book} to your home page` });
  const remove = card.getByRole('button', { name: `Remove ${book} from your home page` });

  await open(page, '#/cpm/cc1/1.1.1');
  await main.getByRole('button', { name: 'Mark as my class lesson' }).click();
  await open(page, '#/cpm');
  await expect(card.getByText('In class', { exact: true })).toBeVisible();
  await expect(card.getByText(/% mastered/)).toBeVisible();
  await save.click();
  await expect(remove).toHaveAttribute('aria-pressed', 'true');

  await open(page, '#/courses/cpm');
  const highSchoolBook = main.getByRole('link', { name: 'Core Connections Integrated I', exact: true });
  await expect(highSchoolBook).toBeVisible();
  await main.getByRole('searchbox', { name: 'Find a course' }).fill('middle school');
  await expect(card.getByRole('link', { name: book, exact: true })).toBeVisible();
  await expect(highSchoolBook).toHaveCount(0);

  await open(page, '#/');
  await expect(card.getByRole('link', { name: /^Continue: 1\.1\.1/ })).toHaveAttribute('href', '#/cpm/cc1/1.1.1');

  await open(page, '#/courses/saved');
  await remove.click();
  await expect(main.getByRole('link', { name: book, exact: true })).toHaveCount(0);
  await open(page, '#/cpm');
  await expect(save).toHaveAttribute('aria-pressed', 'false');
});
