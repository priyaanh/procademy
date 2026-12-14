// A unit's page: a mini skill map beside each unit in the list, the CPM chapters that match it, a cheat sheet to
// read or print, and Done for now.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { courseLearner, stubPrint } from '../helpers/courses.ts';
import { go, page, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const u1 = A.courseById('math-7')!.units[0]!.id;
const print = stubPrint();
const doneUnits7 = () => (S.get().profile.doneUnits as Record<string, string[]> | undefined)?.['math-7'] ?? [];

beforeAll(() => courseLearner());
afterAll(() => {
  print.mockRestore();
  document.querySelectorAll('#skill-print').forEach((x) => x.remove());
  document.body.classList.remove('print-skill');
  S.setProfile({ doneUnits: {} });
});

test('unit: each unit in the list has a mini skill map', async () => {
  await go(`#/unit/math-7/${u1}`);
  expect(document.querySelectorAll('#main .unit-nav .mini-map')).toHaveLength(A.courseById('math-7')!.units.length);
  expect(document.querySelector('#main .unit-nav .mini-map i.l3')).toBeInTheDocument();
});

test('unit: the matching CPM chapters are linked', () => {
  const cpm = document.querySelector<HTMLElement>('#main .unit-cpm')!;
  expect(
    within(cpm)
      .getAllByRole('link')
      .some((a) => a.getAttribute('href')!.startsWith('#/cpm/')),
  ).toBe(true);
});

test('unit: a cheat sheet with every skill’s idea and an example', async () => {
  const show = page().getByRole('button', { name: 'Show it' });
  await user.click(show);
  const cheat = document.getElementById('cheat')!;
  expect(cheat).toBeVisible();
  expect(cheat.querySelectorAll('.cheat-item')).toHaveLength(A.unitById('math-7', u1)!.skills.length);
  expect(cheat.querySelector('.cheat-ex')).toBeInTheDocument();
});

test('unit: the cheat sheet prints on its own', async () => {
  await user.click(document.getElementById('cheat-print')!);
  expect(print).toHaveBeenCalledTimes(1);
  expect(document.querySelector('#skill-print.cheat-print .cheat-item')).toBeInTheDocument();
});

test('unit: Done for now from the unit page', async () => {
  await user.click(page().getByRole('button', { name: 'Done for now' }));
  expect(doneUnits7()).toHaveLength(1);
});
