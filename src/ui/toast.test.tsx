import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { TOAST_MS, Toast, toast } from './toast.tsx';

describe('toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('shows a message, then goes by itself', () => {
    toast('Saved to your home page');
    expect(screen.getByText('Saved to your home page')).toHaveClass('toast');
    vi.advanceTimersByTime(TOAST_MS - 1);
    expect(screen.getByText('Saved to your home page')).toBeInTheDocument();
    vi.advanceTimersByTime(1);
    expect(screen.queryByText('Saved to your home page')).not.toBeInTheDocument();
  });

  test('a new message replaces the one on screen', () => {
    toast('First');
    toast('Second');
    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.toast')).toHaveLength(1);
  });
});

describe('Toast', () => {
  test('draws the look in place', () => {
    render(<Toast>Copied</Toast>);
    expect(screen.getByText('Copied')).toHaveClass('toast');
  });
});
