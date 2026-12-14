// The skill map on a course page, a note on a lesson (and My notes, kept across computers), and Review grouping
// mistakes by kind of slip, so one kind can be practiced on its own.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, returningLearner, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
type Session = ReturnType<typeof ENGINE.start>;
/** the practice set the page has under way (the player keeps it on the page's element) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session;

const ids7 = A.courseById('math-7')!.units.flatMap((u) => u.skills.filter((id) => A.skills[id]));
const [first, second, third] = ids7 as [string, string, string];
const note = 'Same signs: add and keep the sign.';

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ grade: 7 });
  S.setSkill(first, { level: 4 });
  S.setSkill(second, { level: 2 });
});

test('skill map: a square per skill in its level’s color, the next one ringed, each one labeled', async () => {
  await go('#/course/math-7');
  const cells = [...main().querySelectorAll<HTMLElement>('.skill-map .sm-cell')];
  expect(cells).toHaveLength(ids7.length);
  expect(cells[0]).toHaveClass('l4');
  expect(cells[1]).toHaveClass('l2');
  expect(main().querySelector('.sm-cell.next')).toBe(cells[1]);
  expect(cells[0]).toHaveAccessibleName(/Mastered/);
  expect(cells[1]).toHaveAccessibleName(/next to learn/);
});

describe('notes', () => {
  test('notes: a note on a lesson is saved as you type', async () => {
    await go('#/skill/' + encodeURIComponent(second));
    await typeInto(page().getByRole('textbox', { name: 'My notes' }), note);
    await expect.poll(() => S.note(second)).toBe(note);
    expect(main().querySelector('#note-saved')).toHaveTextContent('Saved');
  });

  test('notes: My notes lists each note with its skill', async () => {
    await go('#/notes');
    const items = main().querySelectorAll<HTMLElement>('.note-item');
    expect(items).toHaveLength(1);
    expect(main()).toHaveTextContent(/Same signs/);
    expect(within(items[0]!).getByRole('link')).toHaveAttribute('href', `#/skill/${encodeURIComponent(second)}`);
  });

  test('notes: across computers the newer note wins, and none is lost', () => {
    const merged = ACCOUNT.merge(
      { notes: { a: { text: 'new', t: 2 } } },
      { notes: { a: { text: 'old', t: 1 }, b: { text: 'only there', t: 1 } } },
    );
    expect(merged.notes.a!.text).toBe('new');
    expect(merged.notes.b!.text).toBe('only there');
  });
});

describe('review by kind of mistake', () => {
  beforeAll(() => {
    S.addMissed(first, 's1', 'sign');
    S.addMissed(first, 's2', 'sign');
    S.addMissed(third, 's3');
  });

  /** the Practice these button of the Sign slips group */
  const signSlips = () =>
    within(page().getByText('Sign slips').closest('li')!).getByRole('button', { name: 'Practice these' });

  test('review: mistakes are grouped by kind of slip and by skill', async () => {
    await go('#/review');
    expect(main()).toHaveTextContent(/Sign slips/);
    expect(signSlips()).toHaveAttribute('data-rv', 'slip:sign');
    expect(main().querySelectorAll('[data-rv^="skill:"]')).toHaveLength(2);
  });

  test('review: practicing one kind of slip asks just those questions', async () => {
    await user.click(signSlips());
    const s = session();
    expect(s?.kind).toBe('review');
    expect(s?.items).toHaveLength(2);
    for (const it of s!.items) expect(it.skillId).toBe(first);
  });
});
