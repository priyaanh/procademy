import type { ReactNode } from 'react';
import { ariaOf, type Control, cx, dataOf } from './button.tsx';
import { Icon } from './icon.tsx';

export interface ChipProps {
  children: ReactNode;
  /** up: green, for something that went well; down: red */
  tone?: 'default' | 'up' | 'down';
  /** a skill's mastery level (1 Familiar … 4 Mastered), colored as its level */
  level?: 1 | 2 | 3 | 4;
  title?: string;
}

/** A small rounded label that is read, not pressed (.chip): a level, a count, Up two levels. */
export function Chip({ children, tone = 'default', level, title }: ChipProps) {
  return (
    <span className={cx('chip', tone !== 'default' && tone, level !== undefined && `lv-${level}`)} title={title}>
      {children}
    </span>
  );
}

export interface ChipButtonProps extends Control {
  /** a link (a skill, a lesson) instead of a button */
  href?: string;
  /** an icon before the words (16 px) */
  icon?: string;
  disabled?: boolean;
}

/** A small pill to press or follow (.chip-btn): a skill link, a filter; pressed fills it (.on) and sets aria-pressed. */
export function ChipButton(props: ChipButtonProps) {
  const { href, icon, disabled, pressed, children } = props;
  const common = {
    id: props.id,
    className: cx('chip-btn', pressed && 'on'),
    title: props.title,
    onClick: props.onClick,
    ...ariaOf(props),
    ...dataOf(props),
  };
  const inside = icon ? (
    <>
      <Icon name={icon} size={16} />
      <span>{children}</span>
    </>
  ) : (
    children
  );
  return href !== undefined ? (
    <a href={href} {...common}>
      {inside}
    </a>
  ) : (
    <button type="button" {...common} disabled={disabled}>
      {inside}
    </button>
  );
}
