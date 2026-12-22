import { expect, test } from '../../utils/index.ts';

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
