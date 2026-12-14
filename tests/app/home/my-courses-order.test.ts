// My courses on Home, in any order: the saved courses and books show in the saved order, each with a handle, and the
// arrow keys move one. (Dragging a card needs real layout: tests/e2e/scenarios/home/my-courses-order.e2e.ts.)
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, main, page, returningLearner, user } from '../helpers/index.ts';

const S = STORE;
const grid = () => main().querySelector<HTMLElement>('#my-courses')!;
const order = () => [...grid().querySelectorAll<HTMLElement>(':scope > [data-id]')].map((c) => c.dataset.id).join(',');

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ enrolled: ['math-7', 'algebra-1', 'cpm:cc2'] });
});

test('my courses: courses and books show in the saved order, each with a ⠿ handle', async () => {
  await go('#/');
  expect(order()).toBe('math-7,algebra-1,cpm:cc2');
  expect(within(grid()).getAllByRole('button', { name: /^Move .*: drag, or use the arrow keys$/ })).toHaveLength(3);
});

test('my courses: the arrow keys move a course, and the order is saved', async () => {
  const handle = page().getByRole('button', { name: 'Move 7th grade math: drag, or use the arrow keys' });
  handle.focus();
  await user.keyboard('{ArrowRight}');
  expect(order()).toBe('algebra-1,math-7,cpm:cc2');
  expect(S.get().profile.enrolled.join(',')).toBe('algebra-1,math-7,cpm:cc2');
  expect(handle).toHaveFocus();
});
