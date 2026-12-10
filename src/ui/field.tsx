import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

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
}

type Without<T> = Omit<T, 'id' | 'aria-describedby' | 'aria-invalid'>;
export type FieldProps = FieldBase &
  (
    | ({ kind?: 'input' } & Without<InputHTMLAttributes<HTMLInputElement>>)
    | ({ kind: 'textarea' } & Without<TextareaHTMLAttributes<HTMLTextAreaElement>>)
    | ({ kind: 'select'; children: ReactNode } & Without<SelectHTMLAttributes<HTMLSelectElement>>)
  );

/** A labelled form control (.field): the label, an input, textarea or select, then its help and any error. */
export function Field(props: FieldProps) {
  const { id, label, optional, help, error, ...control } = props;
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
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional ? (
          <>
            {' '}
            <span className="muted">(optional)</span>
          </>
        ) : null}
      </label>
      {box}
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
    </div>
  );
}
