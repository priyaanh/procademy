// A long lesson: In short lists each part's point and opens that part; Show it all puts each part under a heading
// that folds; and the glossary links a lesson's own topic word.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { courseLearner, forget, longLessonSkill } from '../helpers/courses.ts';
import { go, text, user } from '../helpers/index.ts';

/** In short, its buttons (one per part), and the lesson's own step bar */
const inShort = () => within(document.getElementById('learn-sum')!);
const points = () => [...document.querySelectorAll<HTMLElement>('#learn-sum .ls-go')];
const stepBar = () => document.querySelector('#main .learn-nav');
const partHeads = () => [...document.querySelectorAll<HTMLElement>('#main .lpart-head')];

beforeAll(() => courseLearner());
afterAll(() => forget('procademy.read.v1'));

describe('a long lesson', () => {
  test('lesson: In short lists each part’s point', async () => {
    await go(`#/skill/${encodeURIComponent(longLessonSkill())}`);
    const goes = points();
    expect(goes).toHaveLength(document.querySelectorAll('#main .learn-step').length);
    expect(goes.length).toBeGreaterThanOrEqual(2);
    for (const b of goes) expect(b.textContent!.trim().length).toBeGreaterThan(8);
    expect(goes[0]).toHaveAttribute('aria-current', 'step');
  });

  test('lesson: selecting a point opens that part', async () => {
    await user.click(points()[1]!);
    expect(text(stepBar())).toMatch(/Step 2 of/);
  });

  test('lesson: Show it all puts each part under its own heading', async () => {
    const parts = points().length;
    await user.click(inShort().getByRole('button', { name: 'Show it all' }));
    expect(partHeads()).toHaveLength(parts);
    expect(stepBar()).toBeNull();
  });

  test('lesson: a part folds away', async () => {
    const head = partHeads()[0]!;
    await user.click(head);
    expect(head).toHaveAttribute('aria-expanded', 'false');
    expect(head.nextElementSibling).toHaveAttribute('hidden');
  });

  test('lesson: and back to one part at a time', async () => {
    await user.click(inShort().getByRole('button', { name: 'One part at a time' }));
    expect(stepBar()).toBeInTheDocument();
    expect(partHeads()).toHaveLength(0);
  });
});

test('glossary: a lesson about area links “area”; others leave it alone', () => {
  const lesson = document.createElement('div');
  lesson.innerHTML = '<p>The area of a rectangle is its length times its width.</p>';
  const other = lesson.cloneNode(true) as HTMLElement;
  expect(VOCAB.linkify(lesson, { topic: 'Area of rectangles' })).toBeGreaterThanOrEqual(1);
  expect(lesson.querySelector('.term[data-word="area"]')).not.toBeNull();
  expect(VOCAB.linkify(other)).toBeFalsy();
  expect(other.querySelector('.term')).toBeNull();
});
