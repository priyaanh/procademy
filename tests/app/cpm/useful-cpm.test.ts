// CPM, easier to use: the class lesson chosen from lists, with Today's homework; a lesson's key ideas; and the class
// lesson moving ahead by itself, one lesson every school day.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { samWithAWeek } from '../courses/useful-helpers.ts';
import { go, main, page, user } from '../helpers.ts';

const A = ACADEMY,
  S = STORE;

beforeAll(() => {
  samWithAWeek();
  S.setProfile({ cpm: null });
});

test('cpm: the class lesson is picked from lists; Home shows Today’s homework and what is left in the chapter', async () => {
  await go('#/cpm');
  await user.selectOptions(page().getByRole('combobox', { name: 'Book' }), 'cc2');
  await user.selectOptions(page().getByRole('combobox', { name: 'Lesson' }), '3.1.1');
  await user.click(page().getByRole('button', { name: 'Save my class lesson' }));
  expect(S.get().profile.cpm?.lesson).toBe('3.1.1');
  await waitFor(() => expect(main().querySelector('.cpm-now')).toBeInTheDocument());
  const now = main().querySelector('.cpm-now');
  expect(now).toHaveTextContent('Today’s homework');
  expect(now).toHaveTextContent(/left in chapter 3/);
});

test('cpm: a lesson shows its key ideas', async () => {
  await go('#/cpm/cc2/3.1.1');
  const ideas = page().getByRole('heading', { name: 'Key ideas' }).closest('.key-ideas') as HTMLElement;
  expect(within(ideas).getAllByRole('listitem').length).toBeGreaterThanOrEqual(1);
});

test('cpm: the lesson can move ahead by itself, every school day', async () => {
  const pace = page().getByRole('radiogroup', { name: 'Move the class lesson ahead by itself' });
  await user.click(within(pace).getByRole('radio', { name: 'Every school day' }));
  const cp = S.get().profile.cpm!;
  expect(cp.pace).toBe(1);
  expect(cp.from).toBe('3.1.1');
  expect(cp.since).toBe(S.today());
});

test('cpm: a week later it has moved one lesson ahead for each school day', () => {
  const today = S.today();
  S.setProfile({ cpm: { ...S.get().profile.cpm!, since: S.dayShift(today, -7) } });
  let school = 0;
  for (let d = S.dayShift(today, -6); d <= today; d = S.dayShift(d, 1)) {
    const w = new Date(d + 'T12:00').getDay();
    if (w > 0 && w < 6) school++;
  }
  (CPMVIEWS as typeof CPMVIEWS & { advance(): void }).advance();
  const all = A.cpmById('cc2')!
    .chapters.flatMap((ch) => ch.lessons)
    .map((l) => l.id);
  expect(all.indexOf(S.get().profile.cpm!.lesson)).toBe(all.indexOf('3.1.1') + school);
  S.setProfile({ cpm: null });
});
