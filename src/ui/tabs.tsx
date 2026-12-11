import type { ReactNode } from 'react';
import { cx } from './button.tsx';

export interface TabLink {
  href: string;
  label: ReactNode;
}

export interface TabsProps {
  /** what the strip is for, read out with the navigation landmark */
  label: string;
  tabs: readonly TabLink[];
  /** the href of the page on screen: filled, with aria-current */
  current: string;
  /** a page's own class beside tabs (me-tabs…) */
  className?: string;
  /** tablist: the links narrow one page's list (Courses' school levels), so they are tabs, the chosen one
      aria-selected, in a tablist named by label */
  role?: 'navigation' | 'tablist';
}

/** A strip of links between sibling pages (.tabs), the page on screen filled (views.js meTabs). */
export function Tabs({ label, tabs, current, className, role = 'navigation' }: TabsProps) {
  if (role === 'tablist')
    return (
      <div className={cx('tabs', className)} role="tablist" aria-label={label}>
        {tabs.map((t) => (
          <a
            key={t.href}
            role="tab"
            className={cx('tab', t.href === current && 'on')}
            aria-selected={t.href === current}
            href={t.href}
          >
            {t.label}
          </a>
        ))}
      </div>
    );
  return (
    <nav className={cx('tabs', className)} aria-label={label}>
      {tabs.map((t) => (
        <a
          key={t.href}
          className={cx('tab', t.href === current && 'on')}
          href={t.href}
          aria-current={t.href === current ? 'page' : undefined}
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}
