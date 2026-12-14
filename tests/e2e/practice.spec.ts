// The practice player, as a learner uses it: a set of seven, right and wrong answers, hints, the summary and the
// level it earns, and that the level is still there after the page is reloaded.
import { answer, currentQuestion, expect, open, test } from './fixtures';

const SKILL = 'math7.add-negatives';

test('a perfect set earns Proficient, and the level is kept', async ({ page }) => {
  await open(page, `#/practice/${SKILL}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Adding negative numbers');
  for (let i = 0; i < 7; i++) {
    await answer(page, true);
    await expect(page.locator('.feedback.good')).toBeVisible();
    await page.getByRole('button', { name: /^(Next|See results|Finish)/ }).click();
  }
  await expect(page.locator('.summary .score')).toHaveText('7 / 7');
  await expect(page.locator('.summary')).toContainText('Proficient');

  await page.reload();
  await open(page, `#/skill/${SKILL}`);
  await expect(page.locator('main')).toContainText('Proficient');
});

test('a wrong answer can be tried again, and hints lead to the answer', async ({ page }) => {
  await open(page, `#/practice/${SKILL}`);
  await answer(page, false);
  await expect(page.locator('.feedback.bad')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Check/ })).toBeVisible(); // practice allows a retry
  await answer(page, true);
  await expect(page.locator('.feedback.good')).toBeVisible();
  await page.getByRole('button', { name: /^Next/ }).click();

  // the first press is a nudge (a reminder that doesn't count); the next ones show the hints, one step at a time
  const help = page.locator('#hint');
  await expect(help).toHaveText(/Nudge/);
  for (let i = 0; i < 3 && !(await page.locator('.hints .hint').count()); i++) await help.click();
  await expect(page.locator('.hints .hint').first()).toBeVisible();
});

test('the learner can change set length, skip, and reveal an answer', async ({ page }) => {
  await open(page, `#/practice/${SKILL}`);
  await page.getByRole('radio', { name: '5' }).click();
  await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 1 of 5/);

  const before = (await page.locator('.question').textContent()).trim();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.locator('.question')).not.toHaveText(before);

  await page.getByRole('button', { name: 'I don’t know' }).click();
  await expect(page.locator('.feedback.bad')).toContainText('The answer is');
});

test('number input supports the keypad and number-line answer', async ({ page }) => {
  await open(page, `#/practice/${SKILL}`);
  const question = await currentQuestion(page);
  expect(question.type).toBe('number');

  const padToggle = page.locator('#pad-toggle');
  if ((await padToggle.getAttribute('aria-expanded')) !== 'true') await padToggle.click();
  await page.getByRole('button', { name: 'Seven', exact: true }).click();
  await page.getByRole('button', { name: 'Minus', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('#ans')).toHaveValue('7');
  await page.getByRole('button', { name: 'Clear the answer' }).click();

  const line = page.getByRole('slider', { name: 'Number line: drag the marker to your answer' });
  const bounds = await line.boundingBox();
  const min = Number(await line.getAttribute('aria-valuemin'));
  const max = Number(await line.getAttribute('aria-valuemax'));
  const padding = 18 / 640;
  const ratio = padding + (((question.answer as number) - min) / (max - min)) * (1 - padding * 2);
  await page.mouse.click(bounds!.x + ratio * bounds!.width, bounds!.y + bounds!.height / 2);
  await expect(page.locator('#ans')).toHaveValue(String(question.answer));
  await page.getByRole('button', { name: /^Check$/ }).click();
  await expect(page.locator('.feedback.good')).toBeVisible();
});

test('leaving a practice set lets the learner resume at the saved question', async ({ page }) => {
  await open(page, `#/practice/${SKILL}`);
  await answer(page, true);
  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 2 of 7/);

  await page.getByRole('link', { name: 'Procademy home' }).click();
  const notice = page.locator('#left-note');
  await expect(notice).toContainText('question 2 of 7');
  await notice.getByRole('button', { name: 'Back to it' }).click();

  await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 2 of 7/);
  await expect(page.locator('.feedback.good')).toHaveCount(0);
});

test('a unit test has no hints and shows the answer after a miss', async ({ page }) => {
  await open(page, '#/test/math-7/negatives-add');
  await expect(page.getByRole('button', { name: /Nudge|hint/i })).toHaveCount(0);
  await answer(page, false);
  await expect(page.locator('.feedback.bad')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Check/ })).toHaveCount(0);
});

test('a 30-question challenge fits a tablet and a small laptop, with nothing to scroll sideways', async ({ page }) => {
  for (const size of [
    { width: 820, height: 1180 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(size);
    await open(page, '#/challenge/math-6');
    await expect(page.getByRole('img', { name: 'Question 1 of 30' })).toBeVisible();
    // the row of 30 dots narrows a little to fit its line, rather than pushing the page wider than the screen
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, `${size.width} px wide`).toBe(0);
  }
});
