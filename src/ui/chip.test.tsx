import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Chip, ChipButton, Level } from './chip.tsx';

describe('Chip', () => {
  test('a label to read, colored by tone or level', () => {
    render(
      <>
        <Chip tone="up">Up two levels</Chip>
        <Chip level={4}>Mastered</Chip>
      </>,
    );
    expect(screen.getByText('Up two levels')).toHaveClass('chip', 'up');
    expect(screen.getByText('Mastered')).toHaveClass('chip', 'lv-4');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Level', () => {
  test('a picture named by the level', () => {
    render(<Level level={3} />);
    expect(screen.getByRole('img', { name: 'Proficient' })).toHaveClass('lvl-3');
  });
});

describe('ChipButton', () => {
  test('a toggle that says it is pressed', async () => {
    const onClick = vi.fn();
    render(
      <ChipButton pressed onClick={onClick}>
        Fractions
      </ChipButton>,
    );
    const chip = screen.getByRole('button', { name: 'Fractions', pressed: true });
    expect(chip).toHaveClass('on');
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('a link with href, its icon hidden from screen readers', () => {
    render(
      <ChipButton href="#/skill/math7.add-negatives" icon="graph">
        Adding negatives
      </ChipButton>,
    );
    const link = screen.getByRole('link', { name: 'Adding negatives' });
    expect(link).toHaveAttribute('href', '#/skill/math7.add-negatives');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('a disabled chip is not pressed', async () => {
    const onClick = vi.fn();
    render(
      <ChipButton disabled onClick={onClick}>
        Geometry
      </ChipButton>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Geometry' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
