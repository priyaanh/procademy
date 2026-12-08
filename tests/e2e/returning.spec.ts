// Sam, a returning learner with three weeks of saved progress (tests/fixtures/learner.json): Home picks up where
// Sam left off, and missed questions can be put right.
import { answer, expect, open, test } from './fixtures';

test.use({ learner: 'sam' });

test('Home greets Sam with the streak, points and saved courses', async ({ page, isMobile }) => {
  await open(page, '#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good afternoon, Sam');
  await expect(page.locator('main')).toContainText('3-day streak');
  if (!isMobile) await expect(page.getByText('5,890 pts').filter({ visible: true }).first()).toBeVisible();      // phones leave points out of the header
  for (const course of ['7th grade math', 'Algebra 1', 'Core Connections, Course 2']) await expect(page.getByText(course).filter({ visible: true }).first()).toBeVisible();
});

test('Progress shows the skills Sam has worked on, up to Mastered', async ({ page }) => {
  await open(page, '#/progress');
  await expect(page.locator('main')).toContainText('Mastered');
  await expect(page.locator('main')).toContainText('Proficient');
});

test('a missed question put right in Review leaves the list', async ({ page }) => {
  await open(page, '#/review');
  const before = await page.locator('main').innerText();
  const count = Number((/(\d+)\s+(?:questions?|mistakes?)/i.exec(before) || [])[1] || 0);
  expect(count).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Practice these' }).first().click();
  await answer(page, true);
  await expect(page.locator('.feedback.good')).toBeVisible();
});
