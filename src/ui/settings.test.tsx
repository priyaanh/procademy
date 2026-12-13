import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { type SegOption, Segmented, SegmentedRow, Switch } from './settings.tsx';

const THEMES: SegOption[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'Match this device' },
];

/** a Segmented whose choice is kept, as a screen keeps it */
function Themes({ onChange }: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState('light');
  return (
    <Segmented
      label="Theme"
      options={THEMES}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
    />
  );
}

describe('Switch', () => {
  test('is a checkbox named by its row, and turns on and off', async () => {
    const onChange = vi.fn();
    render(<Switch id="sound" label="Sounds" help="A chime for a right answer" checked={false} onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: /Sounds/ });
    expect(box).not.toBeChecked();
    await userEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  test('a click anywhere on the row toggles it', async () => {
    render(<Switch id="motion" label="Less motion" checked={false} />);
    await userEvent.click(screen.getByText('Less motion'));
    expect(screen.getByRole('checkbox', { name: 'Less motion' })).toBeChecked();
  });

  test('without onChange it keeps its own state', async () => {
    render(<Switch id="big" label="Bigger text" checked />);
    const box = screen.getByRole('checkbox', { name: 'Bigger text' });
    expect(box).toBeChecked();
    await userEvent.click(box);
    expect(box).not.toBeChecked();
  });
});

describe('Segmented', () => {
  test('is a radio group, named, with the chosen one checked', () => {
    render(<Themes />);
    const group = screen.getByRole('radiogroup', { name: 'Theme' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'false');
  });

  test('a click picks a choice', async () => {
    const onChange = vi.fn();
    render(<Themes onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(onChange).toHaveBeenCalledWith('dark');
    expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
  });

  test('arrow keys, Home and End move and pick, wrapping around', async () => {
    render(<Themes />);
    screen.getByRole('radio', { name: 'Light' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Dark' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Match this device' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Match this device' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
  });

  test('a short label is read out in full, and another language is marked', () => {
    render(
      <Segmented
        label="Text size"
        value="a"
        options={[
          { value: 'a', label: 'A', ariaLabel: 'Normal text' },
          { value: 'es', label: 'Español', lang: 'es' },
        ]}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Normal text' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Español' })).toHaveAttribute('lang', 'es');
  });
});

describe('SegmentedRow', () => {
  test('the group is named by the words on screen', () => {
    render(<SegmentedRow id="theme" label="Theme" help="Light or dark" options={THEMES} value="auto" />);
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByText('Light or dark')).toBeInTheDocument();
  });
});
