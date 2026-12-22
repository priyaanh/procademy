// How the tutor looks in a real browser: an answer copied as a picture (drawn on a canvas), larger text in the
// panel, and the tutor's own page, where the floating button steps aside.
import { COMPUTER, expect, PHONE, test } from '../../utils/index.ts';

test('tutor (191): an answer copies as clean text, or as a picture with its drawing', async ({ pageHelper }) => {
  await pageHelper.goto('#/courses');
  // nothing on screen shows the copies themselves (they go to the clipboard): read what the Copy buttons make
  const copied = await pageHelper.page.evaluate(async () => {
    const text = TUTORUI.plainAnswer({
      role: 'assistant',
      content: '### Steps\n**Bold** 3/4\n```graph\ny = 2x + 1\n```',
      viz: null,
    } as Parameters<typeof TUTORUI.plainAnswer>[0]);
    const png = await TUTORUI.answerPicture(
      { role: 'assistant', content: 'So 3/4 + 1/6 = 11/12.\n```barmodel\nA: 2\nB: 3\n```' },
      'How?',
    );
    return { text, type: png?.type, size: png?.size ?? 0 };
  });
  expect(copied.text).not.toMatch(/\*\*|###/);
  expect(copied.text).toMatch(/\[A drawing/);
  expect(copied.text).toMatch(/3\/4/);
  expect(copied.type).toBe('image/png');
  expect(copied.size).toBeGreaterThan(2000);
});

test('tutor (207): larger text in the tutor', { tag: COMPUTER }, async ({ pageHelper, tutorHelper }) => {
  const { page } = pageHelper;
  await tutorHelper.standInAnswers(['To add fractions, ', 'find a common denominator first.']);
  await pageHelper.goto('#/courses');
  const tutor = await tutorHelper.open();
  await tutor.getByRole('textbox', { name: 'Your question' }).fill('How do I add fractions?');
  await tutor.getByRole('button', { name: 'Send' }).click();
  const answer = tutor.locator('.tmsg.assistant').last();
  await expect(answer).toContainText('common denominator');
  // the size the panel's settings choose (Larger), as the tutor keeps it
  await page.evaluate(() => {
    TUTORUI.setPref({ textSize: 2 });
    TUTORUI.applyTextSize();
  });
  await expect(tutor).toHaveClass(/tutor-fs-2/);
  const size = await answer.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThan(18);
});

test('tutor page: it has its own page, and the floating button hides there', async ({ pageHelper }) => {
  await pageHelper.goto('#/tutor');
  await expect(pageHelper.page.locator('[data-nav="tutor"]').first()).toHaveClass(/\bactive\b/);
  await expect(pageHelper.page.locator('#tutor-fab')).toBeHidden();
});

test('the phone Tutor tab opens a floating panel over Courses', { tag: PHONE }, async ({ pageHelper }) => {
  await pageHelper.goto('#/courses');
  const page = pageHelper.page;
  await page.locator('.tabbar a[href="#/tutor"]').click();
  await expect(page.locator('#tutor')).toBeVisible();
  await expect(page.locator('#tutor')).toHaveCSS('position', 'fixed');
  await expect(page).toHaveURL(/#\/courses$/);
});
