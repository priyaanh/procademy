// My sets on the Practice page: made, named, edited, kept from a link, and deleted.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, page, text, typeInto, user } from '../helpers/index.ts';
import { seventhGrader } from '../helpers/practice-page.ts';

const U = UNLIMITED,
  S = STORE;

/** the My sets part of the page, the set maker's chosen skills, and the row of a set */
const mySets = () => within(page().getByRole('region', { name: 'My sets' }));
const takeAways = () => mySets().queryAllByRole('button', { name: /^Take away / });
const rowOf = (name: string) =>
  mySets()
    .getAllByRole('listitem')
    .find((li) => text(li).startsWith(name))!;

let chosen = 0;

beforeAll(() => seventhGrader());
afterAll(() => vi.restoreAllMocks());

describe('My sets', () => {
  test('my sets: skills are added one at a time or all shown, and taken away', async () => {
    await go('#/unlimited');
    await user.click(mySets().getByRole('button', { name: 'Make a set' }));
    await typeInto(mySets().getByRole('textbox', { name: 'Name' }), 'Friday quiz');
    await typeInto(mySets().getByRole('searchbox', { name: 'Add skills' }), 'negative numbers');
    // each skill found has an Add toggle (pressed once added)
    const adds = await mySets().findAllByRole('button', { name: /^Add/, pressed: false });
    await user.click(adds[0]!);
    await user.click(mySets().getByRole('button', { name: /^Add all \d+ shown$/ }));
    chosen = takeAways().length;
    await user.click(takeAways()[0]!);
    expect(chosen).toBeGreaterThanOrEqual(3);
    expect(takeAways()).toHaveLength(chosen - 1);
    expect(page().getByText(/skills? chosen/)).toBeInTheDocument();
  });

  test('my sets: a named set is kept in the profile, with Practice', async () => {
    await user.click(mySets().getByRole('button', { name: 'Save the set' }));
    const set = U.mySets()[0]!;
    expect(set.name).toBe('Friday quiz');
    expect(set.ids).toHaveLength(chosen - 1);
    expect(S.get().profile.sets).toHaveLength(1);
    expect(within(rowOf('Friday quiz')).getByRole('link', { name: 'Practice' })).toHaveAttribute(
      'href',
      `#/unlimited/set/${set.ids.map(encodeURIComponent).join(',')}/Friday%20quiz`,
    );
  });

  test('my sets: Edit renames a set and keeps it', async () => {
    const id = U.mySets()[0]!.id;
    await user.click(within(rowOf('Friday quiz')).getByRole('button', { name: 'Edit' }));
    await typeInto(mySets().getByRole('textbox', { name: 'Name' }), 'Negatives');
    await user.click(mySets().getByRole('button', { name: 'Save the set' }));
    expect(U.mySets()).toHaveLength(1);
    expect(U.mySets()[0]!.name).toBe('Negatives');
    expect(U.mySets()[0]!.id).toBe(id);
  });

  test('my sets: a set from a link is kept with one tap, under its name', async () => {
    await go(`#/unlimited/set/math7.circles,math7.add-negatives/${encodeURIComponent('From Ms. Lee')}`);
    await user.click(page().getByRole('button', { name: 'Save it to My sets' }));
    expect(U.mySets()).toHaveLength(2);
    expect(U.mySets()[0]!.name).toBe('From Ms. Lee');
    expect(page().getByText(/Saved to My sets/)).toBeInTheDocument();
  });

  test('my sets: a set already kept says so', async () => {
    await go('#/unlimited/set/math7.add-negatives,math7.circles/x');
    expect(page().getByText(/^From My sets:/)).toHaveTextContent(/From My sets: From Ms\. Lee/);
  });

  test('my sets: a set can be deleted', async () => {
    await go('#/unlimited');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(within(rowOf('From Ms. Lee')).getByRole('button', { name: 'Edit' }));
    await user.click(mySets().getByRole('button', { name: 'Delete this set' }));
    expect(U.mySets()).toHaveLength(1);
    expect(U.mySets()[0]!.name).toBe('Negatives');
    expect(mySets().getAllByRole('listitem')).toHaveLength(1);
  });
});
