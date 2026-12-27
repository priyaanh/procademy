import { expect, test } from '../../utils/index.ts';

const ending = 'Then check that the total is still the same.';
const answer = `**Rewrite the fractions first.** ${'Use the same denominator for both fractions. '.repeat(8)}${ending}`;

for (const surface of ['page', 'panel'] as const) {
  test(`the tutor ${surface} writes a reply delivered all at once`, async ({ pageHelper, tutorHelper }) => {
    const { page } = pageHelper;
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await pageHelper.goto(surface === 'page' ? '#/' : '#/courses');
    await page.evaluate((content) => {
      TUTOR.fetch = async (_url, init) => {
        const titleRequest = String(init?.body).includes('history title');
        return Response.json({
          choices: [{ message: { content: titleRequest ? '{"title":"Adding fractions"}' : content } }],
        });
      };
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
    if (surface === 'panel') {
      await expect(reply.locator('[inert] .ai-caret')).toBeVisible();
      await expect(reply).not.toContainText(ending);
      await expect(chat.getByRole('button', { name: 'Stop' })).toBeVisible();
      await composer.fill('A follow-up draft');
      await composer.press('Enter');
    }
    await expect(reply).toContainText(ending);
    await expect(reply.locator('.ai-caret')).toHaveCount(0);
    await expect(reply.locator('b').first()).toHaveText('Rewrite the fractions first.');
    await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible();
    if (surface === 'panel') await expect(composer).toHaveValue('A follow-up draft');
    await expect(composer).toBeFocused();
    if (surface === 'page') {
      const history = page.getByRole('button', { name: 'History', exact: true });
      await expect(page.locator('.ai-toolbar button:visible').first()).toHaveId('ai-new');
      await expect(page.locator('#ai-new + button')).toHaveId('ai-chats-btn');
      await history.click();
      if (
        await page.evaluate(
          () => matchMedia('(min-width: 1000px) and (max-width: 1132px) and (min-height: 560px)').matches,
        )
      ) {
        await expect(page.locator('#side-toggle')).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('header.top .nav a').first()).toBeVisible();
      }
      await expect(page.getByRole('navigation', { name: 'Your chats' })).toContainText('Adding fractions');
      const drawer = page.locator('#ai-side:modal');
      if (await page.evaluate(() => window.innerWidth <= 560)) {
        await expect
          .poll(() => drawer.evaluate((el) => Math.round(el.getBoundingClientRect().right)))
          .toBe(await page.evaluate(() => window.innerWidth));
      }
      const search = page.getByRole('button', { name: 'Search chats', exact: true });
      await search.click();
      const dialog = page.getByRole('dialog', { name: 'Search chats', exact: true });
      const field = dialog.getByRole('searchbox', { name: 'Search your chats' });
      await expect(field).toBeFocused();
      await expect(dialog.getByRole('link', { name: /Adding fractions/ })).toBeVisible();
      await field.fill('same denominator'); // words in the reply, not the title
      await expect(dialog.getByRole('link', { name: /Adding fractions/ })).toBeVisible();
      await field.clear();
      await field.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(search).toBeFocused();
      await search.click();
      await page.mouse.click(2, 2);
      await expect(dialog).toBeHidden();
      const isDrawer = await drawer.isVisible();
      await search.click();
      await dialog.getByRole('link', { name: /Adding fractions/ }).click();
      await expect(dialog).toBeHidden();
      if (isDrawer) {
        await expect(drawer).toBeHidden();
        await history.click();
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
    await page.setViewportSize({ width: 1440, height: 900 });
    await history.click();
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', String(expanded));
    await page.setViewportSize({ width: 1050, height: 900 });
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', 'false');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', String(expanded));
    await page.getByRole('button', { name: 'Close history' }).click();
    await expect(page.locator('#ai-side')).toBeHidden();
    await expect(sidebarToggle).toHaveAttribute('aria-expanded', String(expanded));
    await expect(page.locator('html')).toHaveClass(/\bside-right\b/);
  }
});

test('Tutor settings opens below its toolbar button and closes with the X', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor');
  const { page } = pageHelper;
  const trigger = page.getByRole('button', { name: 'Tutor settings', exact: true });
  await trigger.click();
  const details = page.getByRole('dialog', { name: 'Tutor settings' });
  await expect(details).toBeVisible();
  for (const name of ['Ask about', 'Explain for', 'How to explain', 'Language of explanations']) {
    await expect(details.getByRole('button', { name })).toBeVisible();
  }
  for (const row of await details.locator('.ai-settings-choices .ai-settings-row').all()) {
    const icon = await row.locator('.ai-pick-icon').boundingBox();
    const value = await row.locator('.ai-pick-current').boundingBox();
    expect(icon).not.toBeNull();
    expect(value).not.toBeNull();
    expect(icon!.x + icon!.width).toBeLessThanOrEqual(value!.x);
  }
  await expect(details.getByRole('button', { name: /Text size:/ })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Tutor controls' })).toContainText('Settings');
  const button = (await trigger.boundingBox())!;
  await expect.poll(async () => (await details.boundingBox())!.y).toBeGreaterThanOrEqual(button.y + button.height);
  const popup = (await details.boundingBox())!;
  const screenWidth = page.viewportSize()!.width;
  if (screenWidth > 560) expect(Math.abs(popup.x + popup.width - button.x - button.width)).toBeLessThanOrEqual(1);
  else {
    // a phone: across the screen under the button, 10 px in from each side
    expect(popup.x).toBe(10);
    expect(popup.x + popup.width).toBe(screenWidth - 10);
  }
  await details.getByRole('button', { name: 'Close tutor settings' }).click();
  await expect(details).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Tutor plus button opens usable actions below the composer button', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor');
  const { page } = pageHelper;
  await page.getByRole('textbox', { name: 'Your question' }).fill('fractions for beginners');
  const plus = page.getByRole('button', { name: 'Add to your question' });
  await plus.click();
  const menu = page.locator('#ai-add-menu');
  await expect(menu).toBeVisible();
  for (const name of ['Upload files', 'Take a photo', 'Canvas', 'Guided learning']) {
    await expect(menu.getByRole('button', { name })).toBeVisible();
  }
  await expect(menu.getByRole('button')).toHaveCount(4);
  const menuBox = (await menu.boundingBox())!;
  const plusBox = (await plus.boundingBox())!;
  expect(menuBox.y).toBeGreaterThanOrEqual(plusBox.y + plusBox.height);
  await menu.getByRole('button', { name: 'Guided learning' }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('#ai-style')).toHaveValue('socratic');
});
