// Family and class, more useful: each learner's week at a glance, today's goal (a parent can change it), highlights
// and a question to ask; a practice link for a class; and the progress link that carries the week and the goal.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { samWithAWeek } from '../courses/useful-helpers.ts';
import { go, main, page, user } from '../helpers.ts';

const S = STORE;
/** the learner's card on Family and class */
const famCard = () => main().querySelector<HTMLElement>('.fam-card')!;

beforeAll(() => samWithAWeek());

test('family: each learner’s week, today’s goal, highlights and something to ask about', async () => {
  await go('#/family');
  const card = within(famCard());
  const week = card.getByRole('list', { name: 'This week, Monday to Sunday' });
  expect(within(week).getAllByRole('listitem')).toHaveLength(7);
  expect(within(week).getAllByTitle(/: practiced$/).length).toBeGreaterThanOrEqual(1);
  expect(card.getByText(/^Today: \d+ of 20$/)).toBeInTheDocument();
  expect(card.getByText('This week:')).toBeInTheDocument();
  expect(card.getByText(/^Ask about it/)).toBeInTheDocument();
});

test('family: a parent can set the daily goal', async () => {
  await user.selectOptions(within(famCard()).getByRole('combobox', { name: 'Daily goal' }), '30');
  expect(S.get().profile.goal).toBe(30);
  await waitFor(() => expect(document.querySelector('.fam-goal')).toHaveTextContent(/of 30/));
});

test('family: a teacher copies a practice link for a unit', async () => {
  const course = main().querySelector<HTMLSelectElement>('#fa-course')!;
  await user.selectOptions(course, 'math-7');
  const unitList = main().querySelector<HTMLSelectElement>('#fa-unit')!;
  const unit = unitList.options[1]!.value;
  await user.selectOptions(unitList, unit);
  const copy = page().getByRole('button', { name: 'Copy the practice link' });
  await user.click(copy);
  await waitFor(() => expect(FAMILY._assign).toMatch(new RegExp(`#/unlimited/unit/math-7/${unit}$`)));
  // the Try it beside it
  expect(within(copy.parentElement!).getByRole('link', { name: 'Try it' })).toHaveAttribute(
    'href',
    '#/unlimited/unit/math-7/' + unit,
  );
});

test('family: a progress link carries the week, the goal and what leveled up; a bad week is left out', () => {
  const code = FAMILY.link().split('#/family/add/')[1]!;
  const summary = FAMILY.read(code);
  expect(summary).toBeTruthy();
  expect(summary!.w7).toHaveLength(7);
  expect(summary!.goal).toBe(30);
  expect(summary!.ups).toContain('math7.add-negatives');
  const badWeek = DRAW.encode(JSON.stringify({ ...JSON.parse(DRAW.decode(code)!), w7: [1, 2, 0, 0, 0, 0, 0] }));
  expect(FAMILY.read(badWeek)!.w7).toBeNull();
});
