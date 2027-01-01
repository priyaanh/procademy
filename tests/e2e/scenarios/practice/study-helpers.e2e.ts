import { expect, test } from '../../utils/index.ts';

const skill = '#/practice/math7.add-negatives';

test('a draft and its scratch drawing survive refresh, and its bookmark opens the exact question', async ({
  pageHelper,
}) => {
  const { page } = pageHelper;
  await pageHelper.goto(skill);
  const question = (await page.locator('.ex .question').first().textContent())!;
  await page.locator('#ans').fill('1/(2x)');
  await expect(page.locator('#ans-preview .den')).toHaveText('2x');
  await page.locator('#bookmark-question').click();
  await page.getByLabel('My note', { exact: true }).fill('Ask about the sign');
  await page.locator('#scratch-btn').click();
  const canvas = page.getByLabel('Scratch pad for working');
  await canvas.click({ position: { x: 20, y: 20 } });
  await page.getByRole('dialog', { name: 'Scratch pad' }).getByRole('button', { name: 'Done' }).click();
  const drawing = page.getByRole('button', { name: 'Open your drawing' });
  await expect(drawing).toBeVisible();
  await page.reload();
  await page.locator('#resume').click();
  await expect(page.locator('#ans')).toHaveValue('1/(2x)');
  await drawing.click();
  const inked = (c: HTMLCanvasElement) =>
    c
      .getContext('2d')!
      .getImageData(0, 0, c.width, c.height)
      .data.some((v, k) => k % 4 === 3 && v > 0);
  await expect.poll(() => canvas.evaluate(inked)).toBe(true);
  await page.getByRole('dialog', { name: 'Scratch pad' }).getByRole('button', { name: 'Done' }).click();
  await pageHelper.goto('#/notes');
  const saved = page.locator('details').filter({ has: page.locator('[data-saved-note]') });
  await saved.locator('summary').click();
  await expect(saved.locator('.question')).toHaveText(question);
  await expect(saved.locator('textarea')).toHaveValue('Ask about the sign');
});

test('mobile lesson returns focus to the unfinished answer', { tag: '@phone' }, async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto(skill);
  await page.locator('#ans').fill('12');
  await page.locator('#mobile-lesson').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close lesson' }).click();
  await expect(page.locator('#ans')).toBeFocused();
  await expect(page.locator('#ans')).toHaveValue('12');
});

test('Home resumes an unsubmitted first answer', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto(skill);
  await page.locator('#ans').fill('-12');
  await page.getByRole('link', { name: 'Procademy home' }).click();
  await expect(page.locator('#home-go')).toContainText('question 1 of 7');
  await page.locator('#home-go').click();
  await expect(page.locator('#ans')).toHaveValue('-12');
});

test('homework search opens the lesson in the named book', async ({ pageHelper }) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/search/IM2%2C%20lesson%203.2.1');
  const lesson = page.locator('#main a[href="#/cpm/int2/3.2.1"]').first();
  await lesson.click();
  await expect(page.locator('.cpm-study-head')).toContainText('Lesson 3.2.1');
});

test('Courses keeps its grade and search after a visit to a course, whose page previews its questions', async ({
  pageHelper,
}) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/courses');
  const grade = page.getByRole('combobox', { name: 'Grade' });
  const search = page.getByRole('searchbox', { name: 'Find a course' });
  await grade.selectOption('10');
  await search.fill('Algebra 2');
  await page.getByRole('link', { name: 'Algebra 2', exact: true }).filter({ visible: true }).first().click();
  const preview = page.locator('.course-sample');
  await preview.getByText('Preview questions').click();
  await expect(preview.locator('ol > li')).toHaveCount(3);
  await page.goBack();
  await expect(grade).toHaveValue('10');
  await expect(search).toHaveValue('Algebra 2');
});

test('a timed practice estimate, prerequisite refresher and worked-step tutor preserve the question', async ({
  pageHelper,
}) => {
  const { page } = pageHelper;
  await pageHelper.goto('#/practice/alg2.factor-cubes');
  await page.locator('.ex').getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#practice-budget').selectOption('5');
  await page.getByRole('button', { name: 'Close the settings' }).click();
  await expect(page.locator('.ex-count')).toHaveText('1 of 4');
  const question = (await page.locator('.ex .question').first().textContent())!;
  await page.locator('#hint').click();
  await page.locator('.practice-refresher summary').click();
  await expect(page.locator('#refresher .question')).toBeVisible();
  await page.locator('[data-return]').click();
  await expect(page.locator('.ex .question').first()).toHaveText(question);
  await page.locator('#side-btn:visible, #side-btn2:visible').first().click();
  await page.locator('.ex-side').getByText('Why this step?').first().click();
  await expect(page.locator('#tutor')).toBeVisible();
});
