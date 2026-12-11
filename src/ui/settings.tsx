import type { KeyboardEvent, ReactNode } from 'react';
import { cx } from './button.tsx';

export interface SwitchProps {
  /** the checkbox's id (the whole row is its label) */
  id: string;
  label: ReactNode;
  help?: ReactNode;
  /** words the settings search also finds it by (data-k) */
  keys?: string;
  checked: boolean;
  /** without it the switch keeps its own state, as the old screens' switches did */
  onChange?: (checked: boolean) => void;
}

/** A settings row that is on or off: its name and help, then the switch (views.js setToggle). */
export function Switch({ id, label, help, keys, checked, onChange }: SwitchProps) {
  return (
    <label className="set-row" htmlFor={id} data-k={keys}>
      <span className="set-text">
        <span className="set-label">{label}</span>
        {help ? <span className="set-help">{help}</span> : null}
      </span>
      <input
        type="checkbox"
        className="switch"
        id={id}
        {...(onChange
          ? { checked, onChange: (ev) => onChange(ev.currentTarget.checked) }
          : { defaultChecked: checked })}
      />
    </label>
  );
}

export interface SegOption {
  value: string;
  label: ReactNode;
  /** the language of a label in another language (Español) */
  lang?: string;
  /** what a screen reader says when the label is short (A, A+) */
  ariaLabel?: string;
}

export interface SegmentedProps {
  id?: string;
  /** the group's name, read out; or labelledBy, the id of the words on screen that name it */
  label?: string;
  labelledBy?: string;
  options: readonly SegOption[];
  value: string;
  onChange?: (value: string) => void;
  /** a page's own class beside seg */
  className?: string;
}

const STEP: Record<string, number | 'first' | 'last'> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  Home: 'first',
  End: 'last',
};

/** One choice from a few, as pills in a track (.seg): a radio group, the chosen one filled (views.js choice). */
export function Segmented({ id, label, labelledBy, options, value, onChange, className }: SegmentedProps) {
  // arrow keys move to the next choice and pick it, as in any radio group (every pill stays reachable with Tab,
  // as on the old pages)
  const onKeyDown = (ev: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[ev.key];
    if (step === undefined || !onChange) return;
    const pills = [...ev.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > button')];
    const at = pills.indexOf(ev.target as HTMLButtonElement);
    if (at < 0) return;
    ev.preventDefault();
    const n = pills.length;
    const next = step === 'first' ? 0 : step === 'last' ? n - 1 : (at + step + n) % n;
    pills[next]!.focus();
    onChange(options[next]!.value);
  };
  return (
    <div
      className={cx('seg', className)}
      id={id}
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onKeyDown={onKeyDown}
    >
      {options.map((o) => (
        // biome-ignore lint/a11y/useSemanticElements: the pill buttons app.css styles (.seg button), as every page has them
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          data-v={o.value}
          lang={o.lang}
          aria-label={o.ariaLabel}
          onClick={onChange ? () => onChange(o.value) : undefined}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export interface SegmentedRowProps extends Omit<SegmentedProps, 'id' | 'label' | 'labelledBy' | 'className'> {
  /** the group's id; its name and help take it with -l and -h */
  id: string;
  label: ReactNode;
  help?: ReactNode;
  /** words the settings search also finds it by (data-k) */
  keys?: string;
}

/** A settings row with a choice: its name and help, then the pills (views.js setSeg). */
export function SegmentedRow({ id, label, help, keys, ...seg }: SegmentedRowProps) {
  return (
    <div className="set-row" data-k={keys}>
      <div className="set-text">
        <span className="set-label" id={`${id}-l`}>
          {label}
        </span>
        {help ? (
          <span className="set-help" id={`${id}-h`}>
            {help}
          </span>
        ) : null}
      </div>
      <Segmented id={id} labelledBy={`${id}-l`} {...seg} />
    </div>
  );
}
