// A drawing kept with a lesson's note, then My notes: the drawings and the skills to study later, searching the
// notes, and taking a skill off Study later.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { courseLearner, forgetDrawings } from '../helpers/courses.ts';
import { go, page, typeInto, user } from '../helpers/index.ts';

const S = STORE;
const sid = 'math7.add-negatives';
/** the board under the note, with its test hook: drawing needs a real pointer on a laid-out canvas */
type Board = HTMLElement & { __board: { add(stroke: number[]): void } };

beforeAll(() => {
  courseLearner();
  S.setProfile({ later: [sid] }); // saved to study later from the skill page (lessons-skill-page.test.ts)
});
afterAll(() => forgetDrawings());

test('notes: a drawing is saved with the lesson', async () => {
  await go(`#/skill/${sid}`);
  await user.click(page().getByRole('button', { name: 'Add a drawing' }));
  (document.getElementById('note-board') as Board).__board.add([100, 100, 200, 150, 300, 120]);
  const key = Object.keys(localStorage).find((k) => k.startsWith('procademy.drawings.v1'));
  expect(key).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key!)!)[sid].strokes).toHaveLength(1);
});

test('notes: drawings and the skills to study later are on My notes', async () => {
  S.setNote(sid, 'Different signs: subtract the sizes.');
  S.setNote('math7.circles', 'Use the radius for area.');
  await go('#/notes');
  expect(document.querySelector(`#main .note-item[data-id="${sid}"] .note-drawing polyline`)).toBeInTheDocument();
  const later = page().getByRole('heading', { name: 'Study later' }).closest<HTMLElement>('.study-later')!;
  expect(within(later).getByRole('link', { name: /Adding negative numbers/ })).toHaveAttribute(
    'href',
    `#/skill/${sid}`,
  );
});

test('notes: search finds words in notes and marks them', async () => {
  await typeInto(page().getByRole('searchbox', { name: 'Search your notes' }), 'radius');
  const shown = [...document.querySelectorAll<HTMLElement>('#main .note-item')].filter((x) => !x.hidden);
  expect(shown).toHaveLength(1);
  expect(shown[0]!.querySelector('mark')).toBeInTheDocument();
});

test('notes: a skill comes off Study later', async () => {
  await user.click(page().getByRole('button', { name: 'Remove Adding negative numbers from Study later' }));
  expect(S.get().profile.later).toHaveLength(0);
});
