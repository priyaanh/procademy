import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Tabs } from './tabs.tsx';

const TABS = [
  { href: '#/progress', label: 'Progress' },
  { href: '#/review', label: 'Review' },
  { href: '#/badges', label: 'Badges' },
];

describe('Tabs', () => {
  test('a navigation strip, the page on screen marked current', () => {
    render(<Tabs label="Your progress" tabs={TABS} current="#/review" />);
    const nav = screen.getByRole('navigation', { name: 'Your progress' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['#/progress', '#/review', '#/badges']);
    expect(within(nav).getByRole('link', { name: 'Review' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Badges' })).not.toHaveAttribute('aria-current');
  });

  test('as a tablist, the chosen tab is selected', () => {
    render(<Tabs role="tablist" label="School level" tabs={TABS} current="#/progress" />);
    const list = screen.getByRole('tablist', { name: 'School level' });
    expect(within(list).getByRole('tab', { name: 'Progress', selected: true })).toBeInTheDocument();
    expect(within(list).getAllByRole('tab', { selected: false })).toHaveLength(2);
  });
});
