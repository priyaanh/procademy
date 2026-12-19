import { expect, test } from '../../utils/index.ts';

const ending = 'Then check that the total is still the same.';
const answer = `**Rewrite the fractions first.** ${'Use the same denominator for both fractions. '.repeat(8)}${ending}`;

for (const surface of ['page', 'panel'] as const) {
  test(`the tutor ${surface} writes a reply delivered all at once`, async ({ pageHelper, tutorHelper }) => {
    const { page } = pageHelper;
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await pageHelper.goto(surface === 'page' ? '#/tutor/new' : '#/courses');
    const chat = surface === 'page' ? page.locator('.ai-main') : await tutorHelper.open();
    await page.evaluate((content) => {
      TUTOR.fetch = async () => Response.json({ choices: [{ message: { content } }] });
    }, answer);
    await chat.getByRole('textbox', { name: 'Your question' }).fill('How do I add two fractions?');
    await chat.getByRole('button', { name: 'Send' }).click();

    const reply = chat.locator(surface === 'page' ? '.ai-msg.bot .bubble' : '.tmsg.assistant').last();
    await expect(reply.locator('[inert] .ai-caret')).toBeVisible();
    await expect(reply).not.toContainText(ending);
    await expect(chat.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(reply).toContainText(ending);
    await expect(reply.locator('.ai-caret')).toHaveCount(0);
    await expect(reply.locator('b').first()).toHaveText('Rewrite the fractions first.');
    await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible();
  });
}
