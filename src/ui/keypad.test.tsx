import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Keypad } from './keypad.tsx';

const pad = () => screen.getByRole('group', { name: 'Number keypad' });
const key = (name: string) => within(pad()).getByRole('button', { name });

describe('Keypad', () => {
  test('the digits, then the keys named for what they do, then Undo and Clear', () => {
    render(<Keypad />);
    const names = within(pad())
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent);
    expect(names).toEqual([
      '7',
      '8',
      '9',
      'Delete',
      '4',
      '5',
      '6',
      'Fraction: the top, then the bottom',
      '1',
      '2',
      '3',
      'Minus',
      '0',
      'Decimal point',
      'Space, for a mixed number',
      'Percent',
      'Undo the last key',
      'Clear the answer',
    ]);
  });

  test('powers, roots and parentheses only for a question that takes them', () => {
    const { rerender } = render(<Keypad />);
    expect(within(pad()).queryByRole('button', { name: 'Square root' })).not.toBeInTheDocument();
    rerender(<Keypad math />);
    for (const name of ['To the power of', 'Square root', 'Open parenthesis', 'Close parenthesis'])
      expect(key(name)).toBeInTheDocument();
    expect(pad()).toHaveClass('has-math');
  });

  test('closed, it is still in the page, hidden', () => {
    const { container } = render(<Keypad open={false} />);
    // a hidden element has no name to find it by, so by its id (the answer box's aria-controls points at it)
    expect(container.querySelector('#ans-pad')).not.toBeVisible();
    expect(screen.queryByRole('group', { name: 'Number keypad' })).not.toBeInTheDocument();
  });

  test('Undo waits until there is something to undo', () => {
    const { rerender } = render(<Keypad undoEmpty />);
    expect(key('Undo the last key')).toBeDisabled();
    rerender(<Keypad />);
    expect(key('Undo the last key')).toBeEnabled();
  });

  test('a key pressed says what it types (or what it does)', async () => {
    const onKey = vi.fn();
    render(<Keypad math onKey={onKey} />);
    for (const name of ['7', 'Minus', 'Space, for a mixed number', 'Fraction: the top, then the bottom', 'Square root'])
      await userEvent.click(key(name));
    await userEvent.click(key('Delete'));
    await userEvent.click(key('Clear the answer'));
    expect(onKey.mock.calls.map((c) => c[0])).toEqual(['7', '-', ' ', 'frac', '√', 'del', 'clear']);
  });
});
