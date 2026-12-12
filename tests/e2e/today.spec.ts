import { expect, open, test } from './fixtures';

test.use({ learner: 'sam' });

test.beforeEach(async ({ page }) => {
  await open(page, '#/');
  await page.getByRole('complementary', { name: 'New in Procademy' }).getByRole('button', { name: 'Got it' }).click();
});

test('Today keeps the homework and chapter test after reload', async ({ page }) => {
  const today = page.getByRole('region', { name: 'Today', exact: true });
  await today.getByRole('button', { name: 'Homework due date' }).click();
  const description = today.getByRole('textbox', { name: 'What’s due' });
  await expect(description).toBeFocused();
  await expect(description).toHaveValue('Course 2 3.1.2');
  await today.getByLabel('Due', { exact: true }).fill('2026-10-15');
  await today.getByRole('button', { name: 'Save', exact: true }).click();
  const homework = today.getByRole('link', { name: 'practice it' });
  await expect(homework).toHaveAttribute('href', '#/cpm-practice/cc2/3.1.2');

  await today.getByRole('button', { name: 'Test date' }).click();
  await today.getByRole('combobox', { name: 'Book', exact: true }).selectOption('cc3');
  await today.getByRole('combobox', { name: 'Chapter', exact: true }).selectOption('2');
  await today.getByLabel('Test date', { exact: true }).fill('2026-10-20');
  await today.getByRole('button', { name: 'Make a plan' }).click();
  const testPlan = today.getByRole('link', { name: 'Course 3 chapter 2 test', exact: true });
  await expect(testPlan).toHaveAttribute('href', '#/prep/cc3/2');
  const reminder = page.getByRole('region', { name: 'Chapter 2 test in 6 days' });
  await expect(reminder.getByRole('link', { name: 'Start', exact: true })).toHaveAttribute('href', '#/prep/cc3/2/prep');
  await expect(reminder.getByRole('link', { name: 'View plan' })).toHaveAttribute('href', '#/prep/cc3/2');

  await page.reload();
  await expect(homework).toBeVisible();
  await expect(testPlan).toBeVisible();
  await today.getByRole('button', { name: 'Handed in' }).click();
  await expect(homework).toHaveCount(0);
  await page.reload();
  await expect(today.getByRole('button', { name: 'Homework due date' })).toBeVisible();
  await expect(testPlan).toBeVisible();
  await expect(reminder).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-10-20T15:30:00Z'));
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Chapter 2 test today' }).getByRole('link', { name: 'Start' }),
  ).toHaveAttribute('href', '#/prep/cc3/2/warmup');
});

test('Today preserves focus and updates the shared goal without closing streak details', async ({ page }) => {
  const today = page.getByRole('region', { name: 'Today', exact: true });
  const openHomework = today.getByRole('button', { name: 'Homework due date' });
  await openHomework.click();
  await today.getByRole('button', { name: 'Cancel' }).click();
  await expect(openHomework).toBeFocused();
  await expect(openHomework).toHaveAttribute('aria-expanded', 'false');

  const streak = today.getByRole('button', { name: 'What is this?' });
  await streak.click();
  const rest = today.getByRole('combobox', { name: 'A rest day each week' });
  await rest.selectOption('5');
  await expect(rest).toHaveValue('5');
  await expect(streak).toHaveAttribute('aria-expanded', 'true');

  await today.getByRole('button', { name: 'Busy day? Lower today’s goal to 10' }).click();
  await expect(page.getByRole('button', { name: /Daily goal: 7 of 10 questions/ })).toBeVisible();
  await expect(rest).toBeVisible();
  await today.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('button', { name: /Daily goal: 7 of 20 questions/ })).toBeVisible();

  await page.reload();
  await streak.click();
  await expect(rest).toHaveValue('5');
});
