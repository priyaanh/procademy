// A new learner: the welcome asks what they want, who is learning and a daily goal, then practice starts at that
// grade, and Home greets them by name from then on.
import { expect, open, test } from './fixtures';

test('the welcome sets up a 7th grader, and Home remembers them after a reload', async ({ page }) => {
  await open(page, '#/');
  const welcome = page.getByRole('region', { name: 'Welcome to Procademy' });
  await expect(welcome).toBeVisible();
  await expect(welcome.getByRole('button', { name: 'Start practicing now' })).toBeDisabled();
  await welcome.getByRole('radio', { name: '7th grade' }).check();
  await welcome.getByRole('textbox', { name: 'Your name (optional)' }).fill('Alex');
  await welcome.getByRole('button', { name: 'Start practicing now' }).click();
  await expect(page.locator('#ans, #choices').first()).toBeVisible();          // straight into practice

  await open(page, '#/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good afternoon, Alex');
  await expect(page.getByRole('region', { name: 'Welcome to Procademy' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good afternoon, Alex');
});

test('“Look around first” closes the welcome without choosing anything', async ({ page }) => {
  await open(page, '#/');
  await page.getByRole('button', { name: 'Look around first' }).click();
  await expect(page.getByRole('region', { name: 'Welcome to Procademy' })).toHaveCount(0);
});

test('the page has one main heading and a skip link that reaches the content', async ({ page, browserName, isMobile }) => {
  test.skip(isMobile, 'a keyboard check');
  await open(page, '#/courses');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');      // Safari moves to links with Option+Tab
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
