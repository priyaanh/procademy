// A unit test: no hints, one try, and the answer is shown after a miss.
import { expect, test } from '../../utils/index.ts';

test('a unit test has no hints and shows the answer after a miss', async ({ pageHelper, practiceHelper }) => {
  await pageHelper.goto('#/test/math-7/negatives-add');
  await expect(pageHelper.page.getByRole('button', { name: /Nudge|hint/i })).toHaveCount(0);
  await practiceHelper.answer(false);
  await expect(practiceHelper.badFeedback).toBeVisible();
  await expect(practiceHelper.checkButton).toHaveCount(0);
});
