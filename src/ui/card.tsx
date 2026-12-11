import type { ReactNode } from 'react';
import { cx } from './button.tsx';

export interface CardProps {
  children: ReactNode;
  /** tight: less padding, for a card in a grid or a small form; empty: a page with nothing to show, centered */
  variant?: 'default' | 'tight' | 'empty';
  /** section when the card has its own heading (name it with labelledBy) */
  as?: 'div' | 'section' | 'article';
  labelledBy?: string;
  /** the whole card is a link (Help's articles): an <a> with the card's look */
  href?: string;
  id?: string;
  /** a page's own class beside card (set-card, study-later…) */
  className?: string;
  /** kept on the page but not shown (a filter's "nothing matches" card until nothing does) */
  hidden?: boolean;
}

/** The white panel (.card) that holds one part of a page. */
export function Card({
  children,
  variant = 'default',
  as: Tag = 'div',
  labelledBy,
  href,
  id,
  className,
  hidden,
}: CardProps) {
  if (href !== undefined)
    return (
      <a className={cx('card', variant !== 'default' && variant, className)} href={href} id={id} hidden={hidden}>
        {children}
      </a>
    );
  return (
    <Tag
      className={cx('card', variant !== 'default' && variant, className)}
      id={id}
      aria-labelledby={labelledBy}
      hidden={hidden}
    >
      {children}
    </Tag>
  );
}
