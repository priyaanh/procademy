// The practice player, as a learner uses it: a set of seven, right and wrong answers, hints, the summary and the
// level it earns, and that the level is still there after the page is reloaded; a shorter set, skipping and
// revealing an answer, the keypad and the number line, and leaving a set and coming back to it.
import { expect, test } from '../../utils/index.ts';

const SKILL = 'math7.add-negatives';

test.describe('a practice set', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto(`#/practice/${SKILL}`);
  });

  test('a perfect set earns Proficient, and the level is kept', async ({ pageHelper, practiceHelper }) => {
    await expect(pageHelper.getHeading()).toContainText('Adding negative numbers');
    await practiceHelper.playSet(7);
    await expect(pageHelper.page.locator('.summary .score')).toHaveText('7 / 7');
    await expect(pageHelper.page.locator('.summary')).toContainText('Proficient');

    await pageHelper.page.reload();
    await pageHelper.goto(`#/skill/${SKILL}`);
    await expect(pageHelper.getMain()).toContainText('Proficient');
  });

  test('a wrong answer can be tried again', async ({ practiceHelper }) => {
    await practiceHelper.answer(false);
    await expect(practiceHelper.badFeedback).toBeVisible();
    await expect(practiceHelper.checkButton).toBeVisible(); // practice allows a retry
    await practiceHelper.answer(true);
    await expect(practiceHelper.goodFeedback).toBeVisible();
  });

  test('the first press is a nudge, and the next ones show the hints', async ({ practiceHelper, pageHelper }) => {
    await practiceHelper.answer(true);
    await practiceHelper.next();
    // the first press is a nudge (a reminder that doesn't count); the next ones show the hints, one step at a time
    const help = pageHelper.page.locator('#hint');
    await expect(help).toHaveText(/Nudge/);
    for (let i = 0; i < 3 && !(await pageHelper.page.locator('.hints .hint').count()); i++) await help.click();
    await expect(pageHelper.page.locator('.hints .hint').first()).toBeVisible();
  });

  test('the learner can change set length, skip, and reveal an answer', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.locator('.ex').getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('radio', { name: '5' }).click();
    await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 1 of 5/);
    await page.getByRole('button', { name: 'Close the settings' }).click();

    const before = ((await page.locator('.question').textContent()) ?? '').trim();
    await page.getByRole('button', { name: 'Skip for now' }).click();
    await expect(page.locator('.question')).not.toHaveText(before);

    // I don't know asks first (a hint might be enough), then shows the answer
    await page.getByRole('button', { name: 'I don’t know' }).click();
    await page.getByRole('button', { name: 'Show the answer' }).click();
    await expect(page.locator('.feedback')).toContainText('Here’s the answer');
  });

  test('number input supports the keypad and number-line answer', async ({ pageHelper, practiceHelper }) => {
    const { page } = pageHelper;
    const question = await practiceHelper.currentQuestion();
    expect(question.type).toBe('number');

    const padToggle = page.locator('#pad-toggle');
    if ((await padToggle.getAttribute('aria-expanded')) !== 'true') await padToggle.click();
    await page.getByRole('button', { name: '7', exact: true }).click();
    await page.getByRole('button', { name: 'Minus', exact: true }).click();
    await page.getByRole('button', { name: 'Undo the last key' }).click();
    await expect(page.locator('#ans')).toHaveValue('7');
    await page.getByRole('button', { name: 'Clear the answer' }).click();

    // where the answer sits on the number line (drawn 640 wide on a computer and 340 on a phone, as its viewBox
    // says, with 18 to spare at each end)
    const line = page.getByRole('slider', { name: 'Number line: drag the marker to your answer' });
    await line.scrollIntoViewIfNeeded();
    const bounds = await line.boundingBox();
    const min = Number(await line.getAttribute('aria-valuemin'));
    const max = Number(await line.getAttribute('aria-valuemax'));
    const drawn = Number((await line.getAttribute('viewBox'))!.split(' ')[2]);
    const padding = 18 / drawn;
    const ratio = padding + (((question.answer as number) - min) / (max - min)) * (1 - padding * 2);
    await line.click({ position: { x: ratio * bounds!.width, y: bounds!.height / 2 } });
    await expect(page.locator('#ans')).toHaveValue(String(question.answer));
    await page.getByRole('button', { name: /^Check$/ }).click();
    await expect(practiceHelper.goodFeedback).toBeVisible();
  });

  test('leaving a practice set lets the learner resume at the saved question', async ({
    pageHelper,
    practiceHelper,
  }) => {
    const { page } = pageHelper;
    await practiceHelper.answer(true);
    await practiceHelper.next();
    await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 2 of 7/);

    await page.getByRole('link', { name: 'Procademy home' }).click();
    const notice = page.locator('#left-note');
    await expect(notice).toContainText('question 2 of 7');
    await notice.getByRole('button', { name: 'Back to it' }).click();

    await expect(page.locator('.dots')).toHaveAttribute('aria-label', /Question 2 of 7/);
    await expect(practiceHelper.goodFeedback).toHaveCount(0);
  });
});
