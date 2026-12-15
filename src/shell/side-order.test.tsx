/* Putting a sidebar list in order (side-order.ts), on its own in jsdom: Alt+Up and Alt+Down move the focused item and
   say its new place, the ends stay put, nothing moves where the list can't be ordered, and Escape puts a drag back.
   (Dragging needs layout: tests/e2e/scenarios/layout/computer-sidebar.e2e.ts.) */
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { bindSideOrder } from './side-order.ts';

const names = () =>
  within(screen.getByRole('navigation', { name: 'Main' }))
    .getAllByRole('link')
    .map((a) => a.textContent);

function setUp(enabled = true) {
  render(
    <>
      <nav aria-label="Main">
        <a href="#/" data-nav="home">
          Home
        </a>
        <a href="#/courses" data-nav="courses">
          Courses
        </a>
        <a href="#/tools" data-nav="tools">
          Tools
        </a>
      </nav>
      <p aria-live="polite" data-testid="said" />
    </>,
  );
  const done = vi.fn();
  const stop = bindSideOrder(screen.getByRole('navigation', { name: 'Main' }), {
    item: 'a[data-nav]',
    keyOf: (el) => el.dataset.nav || '',
    nameOf: (el) => el.textContent || '',
    enabled: () => enabled,
    live: screen.getByTestId('said'),
    done,
  });
  return { done, stop };
}

let stop = () => {};
afterEach(() => stop());

describe('bindSideOrder', () => {
  test('Alt+Down and Alt+Up move the focused item, say its place and hand on the new order', async () => {
    const user = userEvent.setup();
    const s = setUp();
    stop = s.stop;
    screen.getByRole('link', { name: 'Home' }).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(names()).toEqual(['Courses', 'Home', 'Tools']);
    expect(screen.getByTestId('said')).toHaveTextContent('Home: position 2 of 3');
    expect(s.done).toHaveBeenLastCalledWith(['courses', 'home', 'tools'], 'home', 'keys');
    expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus();
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(names()).toEqual(['Home', 'Courses', 'Tools']);
    expect(s.done).toHaveBeenLastCalledWith(['home', 'courses', 'tools'], 'home', 'keys');
  });

  test('the first can’t go up and the last can’t go down; arrows alone don’t move anything', async () => {
    const user = userEvent.setup();
    const s = setUp();
    stop = s.stop;
    screen.getByRole('link', { name: 'Home' }).focus();
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    screen.getByRole('link', { name: 'Tools' }).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await user.keyboard('{ArrowUp}');
    expect(names()).toEqual(['Home', 'Courses', 'Tools']);
    expect(s.done).not.toHaveBeenCalled();
  });

  test('where the list can’t be ordered (the menu across the top), the keys move nothing', async () => {
    const user = userEvent.setup();
    const s = setUp(false);
    stop = s.stop;
    screen.getByRole('link', { name: 'Home' }).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(names()).toEqual(['Home', 'Courses', 'Tools']);
    expect(s.done).not.toHaveBeenCalled();
  });

  test('Escape puts a drag back where it started, and saves nothing', () => {
    const s = setUp();
    stop = s.stop;
    const tools = screen.getByRole('link', { name: 'Tools' });
    fireEvent.pointerDown(tools, { button: 0, pointerType: 'mouse', clientX: 20, clientY: 50 });
    fireEvent.pointerMove(window, { clientX: 20, clientY: 0 });
    expect(tools).toHaveClass('sb-lifted');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(tools).not.toHaveClass('sb-lifted');
    fireEvent.pointerUp(window);
    expect(names()).toEqual(['Home', 'Courses', 'Tools']);
    expect(s.done).not.toHaveBeenCalled();
  });
});
