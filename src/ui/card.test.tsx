import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { Card } from './card.tsx';

describe('Card', () => {
  test('a section named by its heading', () => {
    render(
      <Card as="section" labelledBy="today-h">
        <h2 id="today-h">Today</h2>
      </Card>,
    );
    expect(screen.getByRole('region', { name: 'Today' })).toHaveClass('card');
  });

  test('a form card hands its submit to the page', () => {
    const onSubmit = vi.fn((ev) => ev.preventDefault());
    render(
      <Card as="form" labelledBy="f-h" onSubmit={onSubmit}>
        <h2 id="f-h">Homework</h2>
        <button type="submit">Save</button>
      </Card>,
    );
    fireEvent.submit(screen.getByRole('form', { name: 'Homework' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  test('a whole card can be a link', () => {
    render(<Card href="#/help/start">Getting started</Card>);
    expect(screen.getByRole('link', { name: 'Getting started' })).toHaveClass('card');
  });

  test('a course color sets the course variables', () => {
    render(<Card courseHue={210}>Algebra 1</Card>);
    const card = screen.getByText('Algebra 1');
    expect(card.style.getPropertyValue('--course-h')).toBe('210');
    expect(card.style.getPropertyValue('--course')).toBe('hsl(210 70% 45%)');
  });

  test('a hidden card stays on the page, out of sight', () => {
    render(<Card hidden>Nothing matches</Card>);
    expect(screen.getByText('Nothing matches')).not.toBeVisible();
  });
});
