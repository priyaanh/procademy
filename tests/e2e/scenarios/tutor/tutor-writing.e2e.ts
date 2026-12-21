import { expect, test } from '../../utils/index.ts';

const ending = 'Then check that the total is still the same.';
const answer = `**Rewrite the fractions first.** ${'Use the same denominator for both fractions. '.repeat(8)}${ending}`;

for (const surface of ['page', 'panel'] as const) {
  test(`the tutor ${surface} writes a reply delivered all at once`, async ({ pageHelper, tutorHelper }) => {
    const { page } = pageHelper;
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await pageHelper.goto(surface === 'page' ? '#/' : '#/courses');
    await page.evaluate((content) => {
      TUTOR.fetch = async () => Response.json({ choices: [{ message: { content } }] });
    }, answer);
    if (surface === 'page') {
      const homeQuestion = page.getByRole('textbox', { name: 'Ask the tutor' });
      await homeQuestion.fill('How do I add two fractions?');
      await homeQuestion.press('Enter');
      await expect(page).toHaveURL(/#\/tutor\//);
      await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      await expect(page.getByRole('navigation', { name: 'Your chats' })).toBeHidden();
    }
    const chat = surface === 'page' ? page.locator('.ai-main') : await tutorHelper.open();
    const composer = chat.getByRole('textbox', { name: 'Your question' });
    if (surface === 'panel') {
      await composer.fill('How do I add two fractions?');
      await chat.getByRole('button', { name: 'Send' }).click();
    }

    const reply = chat.locator(surface === 'page' ? '.ai-msg.bot .bubble' : '.tmsg.assistant').last();
    await expect(reply.locator('[inert] .ai-caret')).toBeVisible();
    await expect(reply).not.toContainText(ending);
    await expect(chat.getByRole('button', { name: 'Stop' })).toBeVisible();
    await composer.fill('A follow-up draft');
    await composer.press('Enter');
    await expect(reply).toContainText(ending);
    await expect(reply.locator('.ai-caret')).toHaveCount(0);
    await expect(reply.locator('b').first()).toHaveText('Rewrite the fractions first.');
    await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible();
    await expect(composer).toHaveValue('A follow-up draft');
    await expect(composer).toBeFocused();
    if (surface === 'page') {
      const history = page.getByRole('button', { name: 'History', exact: true });
      await expect(page.locator('.ai-toolbar button:visible').first()).toHaveId('ai-new');
      await expect(page.locator('#ai-new + button')).toHaveId('ai-chats-btn');
      await history.click();
      if (await page.evaluate(() => matchMedia('(min-width: 1000px) and (min-height: 560px)').matches)) {
        await expect(page.locator('#side-toggle')).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('header.top .nav a').first()).toBeVisible();
      }
      await expect(page.getByRole('navigation', { name: 'Your chats' })).toContainText('How do I add two fractions?');
      const drawer = page.locator('#ai-side:modal');
      if (await page.evaluate(() => window.innerWidth <= 560)) {
        await expect
          .poll(() => drawer.evaluate((el) => Math.round(el.getBoundingClientRect().right)))
          .toBe(await page.evaluate(() => window.innerWidth));
      }
      await page.getByRole('button', { name: 'Close history' }).click();
      await expect(page.locator('#ai-side')).toBeHidden();
      await expect(history).toBeFocused();
      await page.getByRole('button', { name: 'New chat' }).click();
      await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    }
  });
}

test('the optional setup form sends its question to the tutor page', async ({ pageHelper }) => {
  await pageHelper.goto('#/');
  const { page } = pageHelper;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    TUTOR.fetch = async () => Response.json({ choices: [{ message: { content: 'Find a common denominator.' } }] });
  });
  await pageHelper.clickButton('Set up Procademy');
  await page.getByRole('radio', { name: /Get homework help/ }).click();
  await page.locator('#wl-ask').fill('How do I compare two fractions?');
  await page.getByRole('button', { name: 'Ask the tutor', exact: true }).click();
  await expect(page).toHaveURL(/#\/tutor\/[^/]+$/);
  const thread = page.locator('#ai-thread');
  await expect(thread.getByText('How do I compare two fractions?')).toBeVisible();
  await expect(thread.getByText('Find a common denominator.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('closing History restores the right sidebar to its previous width @computer', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor');
  const { page } = pageHelper;
  await page.evaluate(() => APP.placeSide!('right'));
  const sidebarToggle = page.locator('#side-toggle');
  const history = page.getByRole('button', { name: 'History', exact: true });
  for (const expanded of [true, false]) {
    await page.evaluate((folded) => APP.railSide!(folded), !expanded);
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', String(expanded));
    await history.click();
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'Close history' }).click();
    await expect(page.locator('#ai-side')).toBeHidden();
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', String(expanded));
    await expect(page.locator('html')).toHaveClass(/\bside-right\b/);
  }
});

test('Tutor details opens on the right and closes with the X', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor');
  const { page } = pageHelper;
  const trigger = page.getByRole('button', { name: 'Tutor details', exact: true });
  await trigger.click();
  const details = page.getByRole('dialog', { name: 'Tutor details' });
  await expect(details).toBeVisible();
  await expect
    .poll(() => details.evaluate((el) => Math.round(el.getBoundingClientRect().right)))
    .toBe(await page.evaluate(() => document.documentElement.clientWidth));
  await details.getByRole('button', { name: 'Close tutor details' }).click();
  await expect(details).toBeHidden();
  await expect(trigger).toBeFocused();
});
