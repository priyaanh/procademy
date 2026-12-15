// Pick up where you left off on Home: the skills practiced lately, but a skill already Proficient or Mastered gives
// its place to the next skill in its course, which says which skill it comes after. (Which skill is chosen, in every
// case: tests/unit/home-pick-up.test.ts.)
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, page, returningLearner } from '../helpers/index.ts';

const S = STORE;
const section = () => {
  const heading = page().getByRole('heading', { name: 'Pick up where you left off', level: 2 });
  return heading.closest('.section-title')!.nextElementSibling as HTMLElement;
};
const titles = () =>
  within(section())
    .getAllByRole('link', { name: /./ })
    .filter((a) => !a.classList.contains('btn'));
const level = (id: string, n: number) => {
  S.get().skills[id] = { level: n, tries: 7, right: 7, sets: 1, last: Date.now() };
};

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ enrolled: ['int-2'] });
});

test('pick up: a skill still being learned is offered as it is', async () => {
  level('int2.gcf-factoring', 2);
  S.get().recent = ['int2.gcf-factoring'];
  S.save();
  await go('#/settings');
  await go('#/');
  expect(titles().map((a) => a.textContent)).toEqual(['Factoring with the greatest common factor']);
  expect(within(section()).queryByText(/^Next after/)).not.toBeInTheDocument();
});

test('pick up: a Proficient skill gives its place to the next skill in its course', async () => {
  level('int2.gcf-factoring', 3);
  S.save();
  await go('#/settings');
  await go('#/');
  expect(titles().map((a) => a.textContent)).toEqual(['Factoring quadratics: leading coefficient 1']);
  expect(within(section()).getByText('Next after Factoring with the greatest common factor')).toBeInTheDocument();
  expect(within(section()).getByRole('link', { name: 'Practice' })).toHaveAttribute(
    'href',
    VIEWS._h.practiceHref('int2.factor-trinomials-a1'),
  );
});
