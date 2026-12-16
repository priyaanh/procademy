// The computer's sidebar draws itself afresh a moment after each save, with a new element for every row. While a
// pointer is pressed on its lists (a course being dragged to a new place), a save waits until it is let go, so a save
// in the background never drops the drag. (The drag itself needs real layout:
// tests/e2e/scenarios/layout/computer-sidebar.e2e.ts.)
import { fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, tick } from '../helpers/index.ts';
import { seventhGrader } from '../helpers/navigation.ts';

/** the first course in the sidebar's My courses */
const firstCourse = () => document.querySelector<HTMLElement>('#side-extra a.sb-link[data-id]');

beforeAll(async () => {
  seventhGrader();
  STORE.setProfile({ enrolled: ['math-7', 'algebra-1'] });
  await go('#/courses');
  await tick(400); // the redraw that setting up asked for is done
});

test('sidebar: a save waits while a pointer is pressed on the lists, then the sidebar draws afresh', async () => {
  const was = firstCourse();
  expect(was).not.toBeNull();
  fireEvent.pointerDown(was!);
  STORE.save();
  await tick(700);
  expect(firstCourse()).toBe(was);
  fireEvent.pointerUp(window);
  await waitFor(() => expect(firstCourse()).not.toBe(was));
});

test('sidebar: without a pointer pressed, a save draws it afresh a moment later', async () => {
  const was = firstCourse();
  STORE.save();
  await waitFor(() => expect(firstCourse()).not.toBe(was));
});
