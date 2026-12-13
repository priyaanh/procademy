import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { ICON_NAMES, Icon } from './icon.tsx';

describe('Icon', () => {
  test('every named icon draws, hidden from screen readers and out of the tab order', () => {
    for (const name of ICON_NAMES) {
      const { container, unmount } = render(<Icon name={name} />);
      const svg = container.querySelector('svg');
      expect(svg, name).toHaveAttribute('aria-hidden', 'true');
      expect(svg, name).toHaveAttribute('focusable', 'false');
      expect(svg!.innerHTML, name).not.toBe('');
      unmount();
    }
  });

  test('an unknown name draws nothing', () => {
    const { container } = render(<Icon name="no-such-icon" />);
    expect(container).toBeEmptyDOMElement();
  });

  test('size, fill and a class of its own', () => {
    const { container } = render(<Icon name="search" size={16} filled className="star" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveClass('ic', 'star');
  });
});
