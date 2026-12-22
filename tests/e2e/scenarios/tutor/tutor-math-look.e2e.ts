// How the tutor's math looks in a real browser (src/styles/app.css): a square root on the top or the bottom of a
// stacked fraction keeps its own bar, clear of the fraction's bar and of the line above.
import { COMPUTER, expect, test } from '../../utils/index.ts';

test(
  'tutor answer: a root in a stacked fraction keeps its own bar',
  { tag: COMPUTER },
  async ({ pageHelper, tutorHelper }) => {
    await tutorHelper.standInAnswers(['So 1/√2 = √2/2, and 1/sqrt(x+1) is not ', '1/(√x + 1).']);
    await pageHelper.goto('#/courses');
    const tutor = await tutorHelper.open();
    await tutor.getByRole('textbox', { name: 'Your question' }).fill('How do I simplify 1/√2?');
    await tutor.getByRole('button', { name: 'Send' }).click();
    const answer = tutor.locator('.tmsg.assistant').last();
    // the reply is written out in short beats into a copy, then swapped for the finished answer: read it once it is done
    await expect(tutor.locator('.ai-writing, .ai-caret')).toHaveCount(0);
    await expect(tutor.getByRole('button', { name: 'Send' })).toBeVisible();
    await expect(answer.locator('.frac .sqrt').filter({ visible: true })).toHaveCount(4);
    // how far each root's bar sits inside its part of the fraction, in pixels: below the top of the fraction (a root on
    // top), or below the fraction's own bar (a root on the bottom)
    const roots = () =>
      answer.evaluate((el) =>
        [...el.querySelectorAll('.frac .sqrt .rad')]
          .filter((rad) => rad.checkVisibility())
          .map((rad) => {
            const part = rad.closest('.num, .den')!;
            return { part: part.className, inside: rad.getBoundingClientRect().top - part.getBoundingClientRect().top };
          }),
      );
    await expect.poll(async () => (await roots()).map((r) => r.part)).toEqual(['den', 'num', 'den', 'den']);
    for (const r of await roots()) expect(r.inside).toBeGreaterThanOrEqual(1);
  },
);
