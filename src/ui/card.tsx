import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { cx } from './button.tsx';

export interface CardProps {
  children: ReactNode;
  /** tight: less padding, for a card in a grid or a small form; empty: a page with nothing to show, centered */
  variant?: 'default' | 'tight' | 'empty';
  /** section when the card has its own heading (name it with labelledBy); form for a small form (with onSubmit) */
  as?: 'div' | 'section' | 'article' | 'form';
  onSubmit?: (ev: FormEvent<HTMLFormElement>) => void;
  labelledBy?: string;
  /** the whole card is a link (Help's articles): an <a> with the card's look */
  href?: string;
  id?: string;
  /** a course's or book's color (its hue), for the course classes of app.css that read --course */
  courseHue?: number;
  /** a page's own class beside card (set-card, study-later…) */
  className?: string;
  /** kept on the page but not shown (a filter's "nothing matches" card until nothing does) */
  hidden?: boolean;
}

/** --course-h, --course and --course-deep, as views.js courseVar writes them */
export const courseStyle = (hue: number) =>
  ({
    '--course-h': hue,
    '--course': `hsl(${hue} 70% 45%)`,
    '--course-deep': `hsl(${hue} 65% 27%)`,
  }) as CSSProperties;

/** The white panel (.card) that holds one part of a page. */
export function Card(props: CardProps) {
  const { children, variant = 'default', as: Tag = 'div', labelledBy, href, id, courseHue, className, hidden } = props;
  const cls = cx('card', variant !== 'default' && variant, className),
    style = courseHue === undefined ? undefined : courseStyle(courseHue);
  if (href !== undefined)
    return (
      <a className={cls} href={href} id={id} style={style} hidden={hidden}>
        {children}
      </a>
    );
  if (Tag === 'form')
    return (
      <form
        className={cls}
        id={id}
        style={style}
        aria-labelledby={labelledBy}
        onSubmit={props.onSubmit}
        hidden={hidden}
      >
        {children}
      </form>
    );
  return (
    <Tag className={cls} id={id} style={style} aria-labelledby={labelledBy} hidden={hidden}>
      {children}
    </Tag>
  );
}
