import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Button, ButtonLink, ButtonRow } from './button.tsx';

describe('Button', () => {
  test('is a button named by its words, and a click calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Check my answer</Button>);
    const button = screen.getByRole('button', { name: 'Check my answer' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('can be pressed with the keyboard', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Next</Button>);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('a disabled button is not pressed', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Start practicing now
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Start practicing now' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('a label names it when its words are not enough', () => {
    render(
      <Button label="Close the tutor" icon="close">
        {''}
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Close the tutor' })).toBeInTheDocument();
  });

  test('says whether it is pressed or open', () => {
    render(
      <>
        <Button pressed>Saved</Button>
        <Button expanded={false} controls="panel">
          More
        </Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Saved', pressed: true })).toBeInTheDocument();
    const more = screen.getByRole('button', { name: 'More', expanded: false });
    expect(more).toHaveAttribute('aria-controls', 'panel');
  });

  test('with href it is a link, and an outside link opens a new tab safely', () => {
    render(
      <>
        <Button href="#/courses">Courses</Button>
        <Button href="https://example.org/" external>
          Help site
        </Button>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Courses' })).toHaveAttribute('href', '#/courses');
    const outside = screen.getByRole('link', { name: 'Help site' });
    expect(outside).toHaveAttribute('target', '_blank');
    expect(outside).toHaveAttribute('rel', 'noopener');
  });

  test('a disabled link says so to screen readers', () => {
    render(
      <Button href="#/review" disabled>
        Review
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('its icon is hidden from screen readers', () => {
    render(<Button icon="search">Search</Button>);
    expect(screen.getByRole('button', { name: 'Search' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('a hidden button is out of reach', () => {
    render(<Button hidden>Undo</Button>);
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  test('passes data attributes through for the old pages’ listeners', () => {
    render(<Button data-act="hint">Hint</Button>);
    expect(screen.getByRole('button', { name: 'Hint' })).toHaveAttribute('data-act', 'hint');
  });
});

describe('ButtonLink', () => {
  test('is a button that reads as a link, and a click calls onClick', async () => {
    const onClick = vi.fn();
    render(<ButtonLink onClick={onClick}>Undo</ButtonLink>);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('ButtonRow', () => {
  test('holds its buttons in order', () => {
    render(
      <ButtonRow center>
        <Button>Cancel</Button>
        <Button variant="primary">Save</Button>
      </ButtonRow>,
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Cancel', 'Save']);
  });
});
