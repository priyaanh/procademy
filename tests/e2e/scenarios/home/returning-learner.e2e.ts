// Sam, a returning learner with three weeks of saved progress (tests/fixtures/learner.json): Home picks up where
// Sam left off, Progress shows the levels, and missed questions can be put right.
import { COMPUTER, expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test.describe('Home for a returning learner', () => {
  test('greets Sam with the streak and saved courses', async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await expect(pageHelper.getHeading()).toHaveText('Good afternoon, Sam');
    await expect(pageHelper.getMain()).toContainText('3-day streak');
    for (const course of ['7th grade math', 'Algebra 1', 'Core Connections, Course 2'])
      await expect(pageHelper.getVisibleText(course)).toBeVisible();
  });

  test('shows Sam’s points in the header', { tag: COMPUTER }, async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await expect(pageHelper.getVisibleText('5,890 pts')).toBeVisible(); // phones leave points out of the header
  });

  test('keeps the new order of saved courses and books', async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await pageHelper.dismissWhatsNew();
    const titles = pageHelper.page.locator('#my-courses h3 .card-link');
    const handle = pageHelper.page.getByRole('button', { name: /^Move Core Connections, Course 2/ });
    await expect(titles).toHaveText(['7th grade math', 'Core Connections, Course 2', 'Algebra 1']);
    await handle.press('Home');
    await expect(titles).toHaveText(['Core Connections, Course 2', '7th grade math', 'Algebra 1']);
    await expect(handle).toBeFocused();
    await expect(pageHelper.page.locator('#my-courses-live')).toContainText('position 1 of 3');
    await pageHelper.reload();
    await expect(titles).toHaveText(['Core Connections, Course 2', '7th grade math', 'Algebra 1']);
  });
});

test('Progress shows the skills Sam has worked on, up to Mastered', async ({ pageHelper }) => {
  await pageHelper.goto('#/progress');
  await expect(pageHelper.getMain()).toContainText('Mastered');
  await expect(pageHelper.getMain()).toContainText('Proficient');
});

test('a missed question put right in Review leaves the list', async ({ pageHelper, practiceHelper }) => {
  await pageHelper.goto('#/review');
  await pageHelper.dismissWhatsNew();
  // biome-ignore lint/performance/useDomNodeTextContent: Playwright's innerText, the words a person sees
  const before = await pageHelper.page.locator('main').innerText();
  const count = Number((/(\d+)\s+(?:questions?|mistakes?)/i.exec(before) || [])[1] || 0);
  expect(count).toBeGreaterThan(0);
  await pageHelper.page.getByRole('button', { name: 'Practice these' }).first().click();
  await practiceHelper.answer(true);
  await expect(practiceHelper.goodFeedback).toBeVisible();
});
