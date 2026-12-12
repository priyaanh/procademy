import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from './button.tsx';
import { Icon } from './icon.tsx';

interface FieldBase {
  /** the control's id: the label points at it, and the help and error take it with -help and -error */
  id: string;
  label: ReactNode;
  /** adds a muted (optional) after the label */
  optional?: boolean;
  /** a line under the control that says what to type */
  help?: ReactNode;
  /** what is wrong with the answer: said at once (role alert) and tied to the control (aria-invalid) */
  error?: string;
  /** the label holds the control (label.field > span.label), as the old forms in a row (CPM's class lesson) */
  wrapped?: boolean;
}

type Without<T> = Omit<T, 'id' | 'aria-describedby' | 'aria-invalid'>;
export type FieldProps = FieldBase &
  (
    | ({ kind?: 'input'; ref?: Ref<HTMLInputElement> } & Without<InputHTMLAttributes<HTMLInputElement>>)
    | ({ kind: 'textarea'; ref?: Ref<HTMLTextAreaElement> } & Without<TextareaHTMLAttributes<HTMLTextAreaElement>>)
    | ({ kind: 'select'; children: ReactNode; ref?: Ref<HTMLSelectElement> } & Without<
        SelectHTMLAttributes<HTMLSelectElement>
      >)
  );

/** A labelled form control (.field): the label, an input, textarea or select, then its help and any error. */
export function Field(props: FieldProps) {
  const { id, label, optional, help, error, wrapped, ...control } = props;
  const helpId = help ? `${id}-help` : undefined,
    errId = error ? `${id}-error` : undefined;
  const tied = {
    id,
    'aria-describedby': [helpId, errId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': error ? true : undefined,
  };
  let box: ReactNode;
  if (control.kind === 'textarea') {
    const { kind: _, ...rest } = control;
    box = <textarea {...rest} {...tied} />;
  } else if (control.kind === 'select') {
    const { kind: _, ...rest } = control;
    box = <select {...rest} {...tied} />;
  } else {
    const { kind: _, ...rest } = control;
    box = <input {...rest} {...tied} />;
  }
  const name = (
    <>
      {label}
      {optional ? (
        <>
          {' '}
          <span className="muted">(optional)</span>
        </>
      ) : null}
    </>
  );
  const after = (
    <>
      {help ? (
        <div className="help" id={helpId}>
          {help}
        </div>
      ) : null}
      {error ? (
        <p className="ac-msg" id={errId} role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
  if (wrapped)
    return (
      // biome-ignore lint/a11y/noLabelWithoutControl: the control (box) is inside the label
      <label className="field">
        <span className="label">{name}</span>
        {box}
        {after}
      </label>
    );
  return (
    <div className="field">
      <label htmlFor={id}>{name}</label>
      {box}
      {after}
    </div>
  );
}

export interface SearchBoxProps extends Without<InputHTMLAttributes<HTMLInputElement>> {
  id: string;
  /** what the box finds, read out (a visually hidden label), and the placeholder unless one is given */
  label: string;
  /** false when the page shows its own label for the box */
  labelled?: boolean;
  /** the page's search landmark (Settings) */
  landmark?: boolean;
  /** a page's own class beside search-box (set-find…) */
  className?: string;
  ref?: Ref<HTMLInputElement>;
}

/** The pill search box with its magnifier (.search-box, views.js searchBox), filtering a page as you type. */
export function SearchBox({ id, label, labelled = true, landmark, className, placeholder, ...input }: SearchBoxProps) {
  return (
    <div className={cx('search-box', className)} role={landmark ? 'search' : undefined}>
      <span className="icon" aria-hidden="true">
        <Icon name="search" size={16} />
      </span>
      {labelled ? (
        <label className="visually-hidden" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <input
        id={id}
        type="search"
        placeholder={placeholder ?? label}
        defaultValue=""
        autoComplete="off"
        spellCheck={false}
        {...input}
      />
    </div>
  );
}
