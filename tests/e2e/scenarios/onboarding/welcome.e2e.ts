// A new learner: the welcome asks what they want, who is learning and a daily goal, then practice starts at that
// grade, and Home greets them by name from then on.
import { expect, test } from '../../utils/index.ts';

test('a new visitor can use the homepage and browse courses immediately', async ({ pageHelper }) => {
  await pageHelper.goto('');
  await expect(pageHelper.getRegion('Today')).toBeVisible();
  await expect(pageHelper.page.getByRole('textbox', { name: 'Ask the tutor' })).toBeVisible();
  await expect(pageHelper.getRegion('Welcome to Procademy')).toHaveCount(0);
  await expect(pageHelper.page.getByRole('dialog')).toHaveCount(0);
  await pageHelper.getMain().getByRole('link', { name: 'Browse courses', exact: true }).click();
  await expect(pageHelper.page).toHaveURL(/#\/courses/);
});

test.describe('the welcome for a new learner', () => {
  test.beforeEach(async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await pageHelper.clickButton('Set up Procademy');
  });

  test('sets up a 7th grader, and Home remembers them after a reload', async ({ pageHelper, practiceHelper }) => {
    const welcome = pageHelper.getRegion('Welcome to Procademy');
    await expect(welcome).toBeVisible();
    await expect(welcome.getByRole('button', { name: 'Start practicing now' })).toBeDisabled();
    await welcome.getByRole('radio', { name: '7th grade' }).check();
    await welcome.getByRole('textbox', { name: 'Your name (optional)' }).fill('Alex');
    await welcome.getByRole('button', { name: 'Start practicing now' }).click();
    await expect(practiceHelper.answerArea).toBeVisible(); // straight into practice

    await pageHelper.goto('#/');
    await expect(pageHelper.getHeading()).toHaveText('Good afternoon, Alex');
    await expect(pageHelper.getRegion('Welcome to Procademy')).toHaveCount(0);
    await pageHelper.reload();
    await expect(pageHelper.getHeading()).toHaveText('Good afternoon, Alex');
  });

  test('“Look around first” closes it without choosing anything', async ({ pageHelper }) => {
    await pageHelper.page.getByRole('button', { name: 'Look around first' }).click();
    await expect(pageHelper.getRegion('Welcome to Procademy')).toHaveCount(0);
  });

  test('an unfinished welcome restores the grade, goal, name and color after a reload', async ({ pageHelper }) => {
    const first = pageHelper.getRegion('Welcome to Procademy');
    await first.getByRole('combobox', { name: 'Or choose by age' }).selectOption('12');
    await expect(first.getByRole('radio', { name: '7th grade' })).toBeChecked();
    await first.getByRole('slider', { name: 'A daily goal' }).press('End');
    await first.getByRole('textbox', { name: 'Your name (optional)' }).fill('Ana');
    await first.getByRole('radio', { name: 'Color 7' }).check();

    await pageHelper.page.reload();
    await expect(pageHelper.getRegion('Today')).toBeVisible();
    await pageHelper.clickButton('Set up Procademy');
    const resumed = pageHelper.getRegion('Welcome back');
    await expect(resumed.getByRole('radio', { name: '7th grade' })).toBeChecked();
    await expect(resumed.getByRole('slider', { name: 'A daily goal' })).toHaveAttribute(
      'aria-valuetext',
      /50 questions/,
    );
    await expect(resumed.getByRole('textbox', { name: 'Your name (optional)' })).toHaveValue('Ana');
    await expect(resumed.getByRole('radio', { name: 'Color 7' })).toBeChecked();
    await expect(resumed.getByText(/Preview the skill map/)).toBeVisible();
    await resumed.getByRole('button', { name: 'Find my starting point' }).click();
    await expect(pageHelper.page).toHaveURL(/#\/placement\/math-7$/);
  });

  test('a class lesson chosen at the first visit is saved to Home', async ({ pageHelper }) => {
    const welcome = pageHelper.getRegion('Welcome to Procademy');
    await welcome.getByRole('radio', { name: /Find my class lesson/ }).check();
    const lesson = welcome.getByRole('textbox', { name: 'Which lesson is your class on?' });
    await expect(lesson).toBeFocused();
    await lesson.fill('Lesson 3-1-2');
    await welcome.getByRole('button', { name: /Core Connections, Course 2.*3\.1\.2/ }).click();
    await expect(pageHelper.page.getByRole('heading', { name: 'In class now', exact: true })).toBeVisible();
    await expect(
      pageHelper.page.getByRole('link', { name: '3.1.2 Identifying Terms in Expressions', exact: true }),
    ).toBeVisible();
    await pageHelper.reload();
    await expect(pageHelper.page.getByRole('heading', { name: 'In class now', exact: true })).toBeVisible();
  });
});

test.describe('a Spanish browser at the first visit', () => {
  test.use({ locale: 'es-MX' });

  test('choosing Spanish translates the form and its updated goal', async ({ pageHelper }) => {
    await pageHelper.goto('#/');
    await pageHelper.clickButton('Set up Procademy');
    await pageHelper.page.getByRole('button', { name: 'Sí, en español' }).click();
    const welcome = pageHelper.getRegion('Te damos la bienvenida a Procademy');
    const goal = welcome.getByRole('slider', { name: 'Una meta diaria' });
    await goal.press('ArrowRight');
    await expect(goal).toHaveAttribute('aria-valuetext', /Intensa: 30 preguntas/);
    await expect(welcome.getByText(/30 preguntas al día/)).toBeVisible();
    await pageHelper.page.reload();
    await pageHelper.clickButton('Configurar Procademy');
    await expect(pageHelper.page.getByRole('button', { name: 'Sí, en español' })).toHaveCount(0);
    await expect(pageHelper.page.getByRole('slider', { name: 'Una meta diaria' })).toHaveAttribute(
      'aria-valuetext',
      /30 preguntas/,
    );
  });
});
