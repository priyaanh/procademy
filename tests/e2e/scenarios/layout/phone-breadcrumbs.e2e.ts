// A unit page on a phone: the line at the top keeps Home and the Course button, and doesn't repeat the course's name,
// cut short, beside the button that already goes there.
import { expect, PHONE, test } from '../../utils/index.ts';

test(
  'breadcrumbs: a unit page on a phone has Home and the Course button, with no name cut short',
  { tag: PHONE },
  async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/unit/statistics/one-variable');
    const line = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(line.getByRole('link', { name: 'Home' })).toBeVisible();
    await expect(line.getByRole('link', { name: /Course/ })).toHaveAttribute('href', '#/course/statistics');
    await expect(line.getByRole('link', { name: 'Statistics and probability' })).toBeHidden();
    // every link left on the line shows all of its words
    const cut = await line
      .getByRole('link')
      .evaluateAll((links) =>
        links.filter((a) => a.getClientRects().length && a.scrollWidth > a.clientWidth + 1).map((a) => a.textContent),
      );
    expect(cut).toEqual([]);
  },
);
