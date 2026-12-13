// Links made by this version keep opening: a challenge, moving progress to another computer, and a shared tutor
// chat (the fixture's links).
import { expect, LINKS, test } from '../../utils/index.ts';

test('a challenge link shows who sent it and starts the same questions', async ({ pageHelper, practiceHelper }) => {
  await pageHelper.goto(LINKS.challenge);
  await expect(pageHelper.getMain()).toContainText('Sam');
  await pageHelper.page.getByRole('button', { name: 'Accept the challenge' }).click();
  await expect(practiceHelper.answerArea).toBeVisible();
});

test('a move link adds its progress to this computer', async ({ pageHelper }) => {
  await pageHelper.goto(LINKS.move);
  await pageHelper.page
    .getByRole('button', { name: /Add to this computer’s progress|Use this progress on this computer/ })
    .click();
  await pageHelper.goto('#/');
  await expect(pageHelper.getHeading()).toHaveText('Good afternoon, Sam');
  await pageHelper.goto('#/progress');
  await expect(pageHelper.getMain()).toContainText('Mastered');
});

test('a shared tutor chat opens and reads as it was sent', async ({ pageHelper }) => {
  await pageHelper.goto(LINKS.sharedChat);
  await expect(pageHelper.getMain()).toContainText('What is 3/4 of 12?');
  await expect(pageHelper.getMain()).toContainText('12 ÷ 4 = 3');
});
