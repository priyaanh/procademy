import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { QuestionDots } from './dots.tsx';

describe('QuestionDots', () => {
  test('a new set: which question this is, and the first dot marked as the one on screen', () => {
    render(<QuestionDots marks={['', '', '', '', '']} current={0} />);
    const dots = screen.getByRole('img', { name: 'Question 1 of 5' });
    const spans = [...dots.querySelectorAll('span')];
    expect(spans).toHaveLength(5);
    expect(spans[0]).toHaveClass('current');
    expect(spans.slice(1).every((s) => s.className === '')).toBe(true);
  });

  test('part way: each answered question colored by how it went, and the same in words', () => {
    render(<QuestionDots marks={['right', 'right', 'hinted', 'wrong', '', '', '']} current={4} />);
    const dots = screen.getByRole('img', {
      name: 'Question 5 of 7: 2 right the first time, 1 right after a hint or another try, 1 missed',
    });
    expect([...dots.querySelectorAll('span')].map((s) => s.className)).toEqual([
      'right',
      'right',
      'hinted',
      'wrong',
      'current',
      '',
      '',
    ]);
  });

  test('only the kinds there are are named', () => {
    render(<QuestionDots marks={['right', 'right', '']} current={2} />);
    expect(screen.getByRole('img', { name: 'Question 3 of 3: 2 right the first time' })).toBeInTheDocument();
  });
});
