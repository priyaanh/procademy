// A new learner's short tour of the site, after the welcome and one question tried: four stops, each pointing at
// the part of the screen it names (so it needs a real layout), and it can be skipped for good, or taken again
// from Settings.
import { expect, test } from '../../utils/index.ts';

test.describe('the tour after the welcome', () => {
  test.beforeEach(async ({ pageHelper, practiceHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/');
    const welcome = pageHelper.getRegion('Welcome to Procademy');
    const grade = welcome.getByRole('radio', { name: '7th grade' });
    await grade.click();
    // the choice has taken (a person sees it checked and the plan for it) before trying a question: with a grade,
    // trying one finishes the welcome and queues the tour; without one it would only save a draft
    await expect(grade).toBeChecked();
    await expect(welcome.getByText('7th grade math').first()).toBeVisible();
    await welcome.getByRole('button', { name: 'Try one question' }).click();
    await expect(page).toHaveURL(/#\/unlimited\/sample\/math7\./);
    // the question is on screen, as a learner sees it, before going back Home (going back the same moment the
    // address changes leaves the welcome's page in place)
    await expect(practiceHelper.answerArea).toBeVisible();
    await pageHelper.goto('#/');
  });

  test('tour: after the welcome, a short tour of the site', async ({ pageHelper }) => {
    await expect(pageHelper.getDialog('Home')).toContainText('1 of 4');
  });

  test('tour: it can be skipped, and doesn’t come back by itself', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.clickButton('Skip the tour', pageHelper.getDialog('Home'));
    await expect(page.locator('.tour')).toHaveCount(0);
    const profile = await page.evaluate(() => STORE.get().profile);
    expect(profile.toured).toBeTruthy();
    expect(profile.tourNext).toBeFalsy();
    await pageHelper.reload();
    await expect(page.getByRole('dialog', { name: 'Home' })).toHaveCount(0);
  });
});

test.describe('the tour again', () => {
  test.use({ learner: 'sam' });

  test('settings: Take the tour again', async ({ pageHelper }) => {
    await pageHelper.goto('#/settings');
    await pageHelper.clickButton('Take the tour again');
    await expect(pageHelper.page).toHaveURL(/#\/$/);
    await expect(pageHelper.page.getByRole('dialog', { name: 'Home' })).toBeVisible();
  });
});
