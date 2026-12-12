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
  await expect(page.locator('#ans, #choices').first()).toBeVisible(); // straight into practice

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

test('an unfinished welcome restores the grade, goal, name, and color after a reload', async ({ page }) => {
  await open(page, '#/');
  const first = page.getByRole('region', { name: 'Welcome to Procademy' });
  await first.getByRole('combobox', { name: 'Or choose by age' }).selectOption('12');
  await expect(first.getByRole('radio', { name: '7th grade' })).toBeChecked();
  await first.getByRole('slider', { name: 'A daily goal' }).press('End');
  await first.getByRole('textbox', { name: 'Your name (optional)' }).fill('Ana');
  await first.getByRole('radio', { name: 'Color 7' }).check();

  await page.reload();
  const resumed = page.getByRole('region', { name: 'Welcome back' });
  await expect(resumed.getByRole('radio', { name: '7th grade' })).toBeChecked();
  await expect(resumed.getByRole('slider', { name: 'A daily goal' })).toHaveAttribute('aria-valuetext', /50 questions/);
  await expect(resumed.getByRole('textbox', { name: 'Your name (optional)' })).toHaveValue('Ana');
  await expect(resumed.getByRole('radio', { name: 'Color 7' })).toBeChecked();
  await expect(resumed.getByText(/Preview the skill map/)).toBeVisible();
  await resumed.getByRole('button', { name: 'Find my starting point' }).click();
  await expect(page).toHaveURL(/#\/placement\/math-7$/);
});

test('a first-visit CPM lesson is saved to Home', async ({ page }) => {
  await open(page, '#/');
  const welcome = page.getByRole('region', { name: 'Welcome to Procademy' });
  await welcome.getByRole('radio', { name: /Find my class lesson/ }).check();
  const lesson = welcome.getByRole('textbox', { name: 'Which lesson is your class on?' });
  await expect(lesson).toBeFocused();
  await lesson.fill('Lesson 3-1-2');
  await welcome.getByRole('button', { name: /Core Connections, Course 2.*3\.1\.2/ }).click();
  await expect(page.getByRole('heading', { name: 'In class now', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '3.1.2 Identifying Terms in Expressions', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'In class now', exact: true })).toBeVisible();
});

test.describe('a Spanish browser at first visit', () => {
  test.use({ locale: 'es-MX' });

  test('choosing Spanish translates the form and its updated goal', async ({ page }) => {
    await open(page, '#/');
    await page.getByRole('button', { name: 'Sí, en español' }).click();
    const welcome = page.getByRole('region', { name: 'Te damos la bienvenida a Procademy' });
    const goal = welcome.getByRole('slider', { name: 'Una meta diaria' });
    await goal.press('ArrowRight');
    await expect(goal).toHaveAttribute('aria-valuetext', /Intensa: 30 preguntas/);
    await expect(welcome.getByText(/30 preguntas al día/)).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sí, en español' })).toHaveCount(0);
    await expect(page.getByRole('slider', { name: 'Una meta diaria' })).toHaveAttribute(
      'aria-valuetext',
      /30 preguntas/,
    );
  });
});

test('the page has one main heading and a skip link that reaches the content', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(isMobile, 'a keyboard check');
  await open(page, '#/courses');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); // Safari moves to links with Option+Tab
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
