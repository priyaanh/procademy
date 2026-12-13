import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Field, SearchBox } from './field.tsx';

describe('Field', () => {
  test('a text box named by its label takes what is typed', async () => {
    const onChange = vi.fn();
    render(<Field id="name" label="Your name" optional onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: 'Your name (optional)' });
    await userEvent.type(box, 'Ana');
    expect(box).toHaveValue('Ana');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  test('its help describes it', () => {
    render(<Field id="due" label="What’s due" help="For example, 3.1.2" />);
    expect(screen.getByRole('textbox', { name: 'What’s due' })).toHaveAccessibleDescription('For example, 3.1.2');
  });

  test('an error is said at once and marks the box as wrong', () => {
    render(<Field id="date" label="Test date" help="Pick a school day" error="That day has passed" />);
    const box = screen.getByRole('textbox', { name: 'Test date' });
    expect(box).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent('That day has passed');
    expect(box).toHaveAccessibleDescription('Pick a school day That day has passed');
  });

  test('a select picks an option', async () => {
    render(
      <Field id="book" kind="select" label="Book" defaultValue="cc1">
        <option value="cc1">Course 1</option>
        <option value="cc3">Course 3</option>
      </Field>,
    );
    const select = screen.getByRole('combobox', { name: 'Book' });
    await userEvent.selectOptions(select, 'Course 3');
    expect(select).toHaveValue('cc3');
  });

  test('a textarea, and a label that holds its control', () => {
    render(
      <>
        <Field id="notes" kind="textarea" label="My notes" />
        <Field id="lesson" label="Lesson" wrapped />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'My notes' }).tagName).toBe('TEXTAREA');
    expect(screen.getByRole('textbox', { name: 'Lesson' })).toBeInTheDocument();
  });
});

describe('SearchBox', () => {
  test('a search box named by its hidden label, with it as the placeholder', async () => {
    render(<SearchBox id="find" label="Find a course" />);
    const box = screen.getByRole('searchbox', { name: 'Find a course' });
    expect(box).toHaveAttribute('placeholder', 'Find a course');
    await userEvent.type(box, 'algebra');
    expect(box).toHaveValue('algebra');
  });

  test('a landmark when it searches the page', () => {
    render(<SearchBox id="set-find" label="Find a setting" landmark />);
    expect(screen.getByRole('search')).toContainElement(screen.getByRole('searchbox', { name: 'Find a setting' }));
  });

  test('a page that shows its own label leaves the hidden one out', () => {
    render(
      <>
        <label htmlFor="q">Filter lessons</label>
        <SearchBox id="q" label="lesson name" labelled={false} />
      </>,
    );
    expect(screen.getByRole('searchbox', { name: 'Filter lessons' })).toBeInTheDocument();
  });
});
