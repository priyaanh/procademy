// After an update a returning learner is told what is new, and the weekly recap sums up last week.
import { UPDATES } from '../../../../src/shell/whatsnew.ts';
import { expect, test } from '../../utils/index.ts';

test.use({ learner: 'sam' });

test('after an update, Sam is told what is new, and “Got it” puts it away for good', async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  const popup = pageHelper.getWhatsNew();
  const [, latestItems] = UPDATES[0]!;
  await expect(popup).toBeVisible();
  await expect(popup.getByRole('list').getByRole('link')).toHaveText(latestItems.slice(0, 3).map(([, name]) => name));
  await pageHelper.dismissWhatsNew();
  await expect(pageHelper.getWhatsNew()).toBeHidden();
  await pageHelper.reload();
  await expect(pageHelper.getWhatsNew()).toBeHidden();
});

test('the weekly recap opens last week’s report and stays dismissed until the next week', async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  await pageHelper.dismissWhatsNew();
  const recap = pageHelper.getRegion('Your week in review');
  await expect(recap).toContainText('Oct 5 to Oct 11');
  await recap.getByRole('link', { name: 'See the full report' }).click();
  await expect(pageHelper.page.getByRole('combobox', { name: 'Period' })).toHaveValue('lastweek');
  await pageHelper.page.goBack();
  await recap.getByRole('button', { name: 'Got it' }).click();
  await expect(recap).toHaveCount(0);
  await pageHelper.reload();
  await expect(pageHelper.getHeading()).toContainText('Sam');
  await expect(recap).toHaveCount(0);

  await pageHelper.setTime('2026-10-21T15:30:00Z');
  await pageHelper.reload();
  await expect(recap).toContainText('Oct 12 to Oct 18');
});
