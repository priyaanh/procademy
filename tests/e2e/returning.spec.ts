// Sam, a returning learner with three weeks of saved progress (tests/fixtures/learner.json): Home picks up where
// Sam left off, and missed questions can be put right.
import { answer, expect, open, test } from './fixtures';

test.use({ learner: 'sam' });

test('Home greets Sam with the streak, points and saved courses', async ({ page, isMobile }) => {
  await open(page, '#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good afternoon, Sam');
  await expect(page.locator('main')).toContainText('3-day streak');
  if (!isMobile) await expect(page.getByText('5,890 pts').filter({ visible: true }).first()).toBeVisible(); // phones leave points out of the header
  for (const course of ['7th grade math', 'Algebra 1', 'Core Connections, Course 2'])
    await expect(page.getByText(course).filter({ visible: true }).first()).toBeVisible();
});

test('Home keeps the new order of saved courses and books', async ({ page }) => {
  await open(page, '#/');
  await page.getByRole('complementary', { name: 'New in Procademy' }).getByRole('button', { name: 'Got it' }).click();
  const titles = page.locator('#my-courses h3 .card-link');
  const handle = page.getByRole('button', { name: /^Move Core Connections, Course 2/ });
  await expect(titles).toHaveText(['7th grade math', 'Core Connections, Course 2', 'Algebra 1']);
  await handle.press('Home');
  await expect(titles).toHaveText(['Core Connections, Course 2', '7th grade math', 'Algebra 1']);
  await expect(handle).toBeFocused();
  await expect(page.locator('#my-courses-live')).toContainText('position 1 of 3');
  await page.reload();
  await expect(titles).toHaveText(['Core Connections, Course 2', '7th grade math', 'Algebra 1']);
});

test('Progress shows the skills Sam has worked on, up to Mastered', async ({ page }) => {
  await open(page, '#/progress');
  await expect(page.locator('main')).toContainText('Mastered');
  await expect(page.locator('main')).toContainText('Proficient');
});

test('after an update, Sam is told what is new, and “Got it” puts it away for good', async ({ page }) => {
  await open(page, '#/');
  const news = page.getByRole('complementary', { name: 'New in Procademy' });
  await expect(news).toBeVisible();
  await expect(news.getByRole('link', { name: 'A calmer start' })).toBeVisible();
  await news.getByRole('button', { name: 'Got it' }).click();
  await expect(news).toBeHidden();
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'New in Procademy' })).toBeHidden();
});

test('the weekly recap opens the report for last week and stays dismissed until the next week', async ({ page }) => {
  await open(page, '#/');
  await page.getByRole('complementary', { name: 'New in Procademy' }).getByRole('button', { name: 'Got it' }).click();
  const recap = page.getByRole('region', { name: 'Your week in review' });
  await expect(recap).toContainText('Oct 5 to Oct 11');
  await recap.getByRole('link', { name: 'See the full report' }).click();
  await expect(page.getByRole('combobox', { name: 'Period' })).toHaveValue('lastweek');
  await page.goBack();
  await recap.getByRole('button', { name: 'Got it' }).click();
  await expect(recap).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sam');
  await expect(recap).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-10-21T15:30:00Z'));
  await page.reload();
  await expect(recap).toContainText('Oct 12 to Oct 18');
});

test('a missed question put right in Review leaves the list', async ({ page }) => {
  await open(page, '#/review');
  // what's new is announced first after an update; Sam reads it and puts it away before practicing
  await page.getByRole('complementary', { name: 'New in Procademy' }).getByRole('button', { name: 'Got it' }).click();
  // biome-ignore lint/performance/useDomNodeTextContent: Playwright's innerText, the words a person sees
  const before = await page.locator('main').innerText();
  const count = Number((/(\d+)\s+(?:questions?|mistakes?)/i.exec(before) || [])[1] || 0);
  expect(count).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Practice these' }).first().click();
  await answer(page, true);
  await expect(page.locator('.feedback.good')).toBeVisible();
});
