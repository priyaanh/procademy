// Family and class for a parent: a second learner on this device, everyone side by side, a note and practice left for
// a learner who isn't on screen, a link for any mix of skills, several progress links pasted at once; then, back as
// that learner, the note and the practice on Home, and the practice link that practices just those skills.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers.ts';
import { samAnsweredToday, samWithAWeekOfWork } from '../progress/parent-progress-helpers.ts';

const S = STORE;
let samId: string, riaId: string;

/** a learner's card on Family and class, by their name */
const cardOf = (name: string) =>
  within(page().getByRole('heading', { level: 3, name }).closest<HTMLElement>('.fam-card')!);
/** the skill boxes of a picker (not the whole-unit boxes), first ones first */
const skillBoxes = (picker: HTMLElement) => [...picker.querySelectorAll<HTMLInputElement>('.fp-unit input[value]')];

beforeAll(async () => {
  samAnsweredToday();
  samWithAWeekOfWork();
  samId = LEARNERS.active();
  riaId = await LEARNERS.add('Ria', { hue: 140 }, null);
});
afterAll(() => localStorage.removeItem('procademy.family.v1'));

describe('a second learner on this device', () => {
  test('family: everyone side by side', async () => {
    await go('#/family');
    const table = page().getByRole('table', { name: 'Everyone this week' });
    expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(table).toHaveTextContent('Sam');
  });

  test('family: a parent leaves a note for a learner who isn’t on screen', async () => {
    await user.click(cardOf('Sam').getByRole('button', { name: 'Leave a note' }));
    await typeInto(cardOf('Sam').getByRole('textbox', { name: 'A note for their Home page' }), 'Great work this week.');
    await typeInto(cardOf('Sam').getByRole('textbox', { name: 'From' }), 'Mom');
    await user.click(cardOf('Sam').getByRole('button', { name: 'Save the note' }));
    const note = LEARNERS.stateOf(samId)!.profile.parentNote;
    expect(note?.text).toBe('Great work this week.');
    expect(note?.by).toBe('Mom');
  });

  test('family: practice is assigned to them', async () => {
    await user.click(cardOf('Sam').getByRole('button', { name: 'Assign practice' }));
    const panel = main().querySelector<HTMLElement>(`[data-fam-panel="${samId}"]`)!;
    await typeInto(within(panel).getByRole('textbox', { name: 'A name for it' }), 'Before Friday');
    for (const box of skillBoxes(panel).slice(0, 2)) await user.click(box);
    await user.click(within(panel).getByRole('button', { name: 'Assign it' }));
    const assigned = LEARNERS.stateOf(samId)!.profile.assigned;
    expect(assigned?.[0]?.title).toBe('Before Friday');
    expect(assigned?.[0]?.ids).toHaveLength(2);
  });

  test('class: a link for any mix of skills', async () => {
    const pick = main().querySelector<HTMLDetailsElement>('.fam-pickset')!;
    await user.click(within(pick).getByText('Or pick the skills yourself'));
    expect(pick.open).toBe(true);
    await typeInto(within(pick).getByRole('textbox', { name: 'A name for the set' }), 'Review');
    for (const box of skillBoxes(pick).slice(0, 3)) await user.click(box);
    await user.click(within(pick).getByRole('button', { name: 'Copy the link for these skills' }));
    await waitFor(() => expect(FAMILY._assign).toMatch(/#\/unlimited\/set\/[^/]+,[^/]+,[^/]+\/Review$/));
  });

  test('class: progress links pasted together are added', async () => {
    const box = page().getByRole('textbox', { name: 'Progress links' });
    await user.click(box);
    await user.paste('Here: ' + FAMILY.link() + '\nand a broken one: #/family/add/zzzz');
    await user.click(page().getByRole('button', { name: 'Add them' }));
    await waitFor(() => expect(FAMILY.shared().length).toBeGreaterThanOrEqual(1));
  });
});

describe('back to Sam', () => {
  /** the parent's strip on Home */
  const strip = () => page().getByRole('region', { name: 'From a parent' });
  let practiceHref: string;

  beforeAll(async () => {
    localStorage.removeItem('procademy.family.v1');
    await LEARNERS.switchTo(samId);
  });

  test('home: the parent’s note and the assigned practice', async () => {
    await go('#/');
    expect(strip()).toHaveTextContent('From Mom: Great work this week.');
    expect(strip()).toHaveTextContent('Before Friday');
    expect(strip()).toHaveTextContent('0 of 2 skills practiced');
    practiceHref = within(strip()).getByRole('link', { name: 'Start' }).getAttribute('href')!;
  });

  test('home: Got it puts the note away', async () => {
    await user.click(within(strip()).getByRole('button', { name: 'Got it, thanks' }));
    expect(S.get().profile.parentNote?.seen).toBeTruthy();
    expect(main()).not.toHaveTextContent('Great work');
  });

  test('set link: it practices exactly the chosen skills', async () => {
    const m = await go(practiceHref);
    const session = (m as HTMLElement & { __session?: { skills?: string[] } }).__session;
    expect(session?.skills).toHaveLength(2);
  });

  test('family: the extra learner is removed again', () => {
    expect(LEARNERS.remove(riaId)).toBeTruthy();
    expect(LEARNERS.count()).toBe(1);
  });
});
