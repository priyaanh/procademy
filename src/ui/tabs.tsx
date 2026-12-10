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
}

/** A strip of links between sibling pages (.tabs), the page on screen filled (views.js meTabs). */
export function Tabs({ label, tabs, current, className }: TabsProps) {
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
