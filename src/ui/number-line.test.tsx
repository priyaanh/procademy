import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { NumberLine } from './number-line.tsx';

const SPEC = { min: -30, max: 20, step: 1, label: 10, start: -5 };
const line = () => screen.getByRole('slider', { name: 'Number line: drag the marker to your answer' });

describe('NumberLine', () => {
  test('a slider from min to max, with no answer yet', () => {
    render(<NumberLine spec={SPEC} value={null} />);
    expect(line()).toHaveAttribute('aria-valuemin', '-30');
    expect(line()).toHaveAttribute('aria-valuemax', '20');
    expect(line()).toHaveAttribute('aria-valuetext', 'no answer yet');
    expect(line()).toHaveAttribute('tabindex', '0');
    // the numbers along it, every label steps, with a real minus sign
    expect([...line().querySelectorAll('.nl-num')].map((t) => t.textContent)).toEqual([
      '−30',
      '−20',
      '−10',
      '0',
      '10',
      '20',
    ]);
    expect(line().querySelector('.nl-mark')).not.toBeInTheDocument();
  });

  test('the marker where the answer is, and the jump to it from the start', () => {
    render(<NumberLine spec={SPEC} value={-12} />);
    expect(line()).toHaveAttribute('aria-valuenow', '-12');
    expect(line()).toHaveAttribute('aria-valuetext', '−12');
    expect(line().querySelector('.nl-mark text')).toHaveTextContent('−12');
    expect(line().querySelector('.nl-jump')!.getAttribute('d')).not.toBe('');
  });

  test('the arrow keys move it a step, Page Up and Down a labelled step, Home and End to the ends', async () => {
    const onChange = vi.fn();
    render(<NumberLine spec={SPEC} value={3} onChange={onChange} />);
    line().focus();
    for (const k of [
      '{ArrowRight}',
      '{ArrowLeft}',
      '{ArrowUp}',
      '{ArrowDown}',
      '{PageUp}',
      '{PageDown}',
      '{Home}',
      '{End}',
    ])
      await userEvent.keyboard(k);
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([4, 2, 4, 2, 13, -7, -30, 20]);
  });

  test('it stays on the line: a step past an end stops at the end', async () => {
    const onChange = vi.fn();
    render(<NumberLine spec={SPEC} value={20} onChange={onChange} />);
    line().focus();
    await userEvent.keyboard('{ArrowRight}{PageUp}');
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([20, 20]);
  });

  test('a click puts the marker on the nearest step', () => {
    const onChange = vi.fn();
    render(<NumberLine spec={SPEC} value={null} onChange={onChange} />);
    // drawn 640 wide at its own size: 18 to spare at each end, 50 steps between
    line().getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 100 }) as DOMRect;
    fireEvent.pointerDown(line(), { clientX: 18 + (604 / 50) * 37, button: 0, pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith(7);
  });

  test('answered: it no longer moves, and the marker says whether it was right', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<NumberLine spec={SPEC} value={11} done ok onChange={onChange} />);
    expect(line()).toHaveAttribute('aria-disabled', 'true');
    expect(line()).not.toHaveAttribute('tabindex');
    expect(line().querySelector('.nl-mark')).toHaveClass('ok');
    fireEvent.keyDown(line(), { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    rerender(<NumberLine spec={SPEC} value={9} done onChange={onChange} />);
    expect(line().querySelector('.nl-mark')).toHaveClass('no');
  });
});
