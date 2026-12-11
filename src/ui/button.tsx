import type { MouseEvent, ReactNode } from 'react';
import { Icon } from './icon.tsx';

/** data-* attributes, passed through as they are (the old screens' listeners read them) */
export type DataAttrs = { [key: `data-${string}`]: string | undefined };

/** what every button-like control takes: its state for screen readers and its handlers */
interface Control extends DataAttrs {
  children: ReactNode;
  id?: string;
  /** aria-pressed: a button that stays on, as a toggle */
  pressed?: boolean;
  /** aria-expanded, for a button that opens a panel (with controls, the panel's id) */
  expanded?: boolean;
  controls?: string;
  /** aria-label: when the words on it don't say enough by themselves */
  label?: string;
  title?: string;
  onClick?: (ev: MouseEvent<HTMLElement>) => void;
}

const ariaOf = ({ pressed, expanded, controls, label }: Control) => ({
  'aria-pressed': pressed === undefined ? undefined : pressed,
  'aria-expanded': expanded === undefined ? undefined : expanded,
  'aria-controls': controls,
  'aria-label': label,
});

const dataOf = (props: object): DataAttrs =>
  Object.fromEntries(Object.entries(props).filter(([k]) => k.startsWith('data-')));

export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');

export interface ButtonProps extends Control {
  /** primary for the one main action, ghost for a quiet one */
  variant?: 'default' | 'primary' | 'ghost';
  size?: 'default' | 'sm';
  /** an icon before the words (18 px) */
  icon?: string;
  /** a link that looks like a button */
  href?: string;
  /** the link opens another site in a new tab (target _blank, rel noopener) */
  external?: boolean;
  type?: 'button' | 'submit' | 'reset';
  /** a button can't be pressed; a link says so with aria-disabled */
  disabled?: boolean;
  /** put away until something brings it back (the old pages' el.hidden) */
  hidden?: boolean;
  /** a page's own class beside btn (home-now, back…) */
  className?: string;
}

/** The pill button (.btn), as a <button> or, with href, an <a>. */
export function Button(props: ButtonProps) {
  const {
    variant = 'default',
    size = 'default',
    icon,
    href,
    external,
    type = 'button',
    disabled,
    className,
    children,
  } = props;
  const cls = cx('btn', size === 'sm' && 'sm', variant !== 'default' && variant, className);
  const inside = icon ? (
    <>
      <Icon name={icon} size={18} /> {children}
    </>
  ) : (
    children
  );
  const common = {
    id: props.id,
    className: cls,
    title: props.title,
    hidden: props.hidden,
    onClick: props.onClick,
    ...ariaOf(props),
  };
  if (href !== undefined)
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener' : undefined}
        {...common}
        aria-disabled={disabled ? true : undefined}
        {...dataOf(props)}
      >
        {inside}
      </a>
    );
  return (
    <button type={type} {...common} disabled={disabled} {...dataOf(props)}>
      {inside}
    </button>
  );
}

/** A row of buttons (.btn-row), wrapping on a narrow screen; center for an empty page's or a dialog's buttons, flush
    for a small form's last row, with no space above it. */
export function ButtonRow({
  children,
  center = false,
  flush = false,
}: {
  children: ReactNode;
  center?: boolean;
  flush?: boolean;
}) {
  const style = { ...(center && { justifyContent: 'center' }), ...(flush && { marginTop: 0 }) };
  return (
    <div className="btn-row" style={center || flush ? style : undefined}>
      {children}
    </div>
  );
}

export interface ButtonLinkProps extends Control {
  /** the smaller text of a note under a heading */
  small?: boolean;
}

/** A button that reads as an underlined link inside a sentence (.btn-link): Undo, Show them, Show every setting. */
export function ButtonLink(props: ButtonLinkProps) {
  return (
    <button
      type="button"
      id={props.id}
      className={cx('btn-link', props.small && 'small')}
      title={props.title}
      onClick={props.onClick}
      {...ariaOf(props)}
      {...dataOf(props)}
    >
      {props.children}
    </button>
  );
}

export { ariaOf, dataOf };
export type { Control };
