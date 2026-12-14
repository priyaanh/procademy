import type { ReactNode } from 'react';
import { cx } from './button.tsx';
import { ENDKEYS, MATHKEYS, PADKEYS } from './keypad-keys.ts';

export interface KeypadProps {
  /** powers, roots and parentheses too, for a question that takes them */
  math?: boolean;
  /** shown; a closed keypad is still in the page, hidden */
  open?: boolean;
  /** nothing to undo yet: Undo is disabled */
  undoEmpty?: boolean;
  /** a key pressed: what it types, or del, frac, undo or clear */
  onKey?: (key: string) => void;
}

/** The on-screen number keypad under an answer box (.ans-pad, views.js padHtml): digits, a fraction, minus, a decimal
    point, a space for a mixed number and percent, then Undo and Clear. */
export function Keypad({ math = false, open = true, undoEmpty = false, onKey }: KeypadProps): ReactNode {
  const keys = [...PADKEYS, ...(math ? MATHKEYS : []), ...ENDKEYS];
  return (
    // biome-ignore lint/a11y/useSemanticElements: the keypad's group, as on the old page (a fieldset would add a border and a legend)
    <div
      className={cx('ans-pad', math && 'has-math')}
      id="ans-pad"
      role="group"
      aria-label="Number keypad"
      hidden={!open}
    >
      {keys.map(([label, insert, aria]) => {
        const key = insert || label;
        return (
          <button
            key={key}
            type="button"
            className={cx('ans-key', insert === 'del' && 'del', (insert === 'undo' || insert === 'clear') && 'wide')}
            data-key={key}
            aria-label={aria}
            disabled={insert === 'undo' && undoEmpty}
            onClick={onKey ? () => onKey(key) : undefined}
            // the label is the app's own markup (a fraction's picture, x to the power of y), never a learner's
            dangerouslySetInnerHTML={{ __html: label }}
          />
        );
      })}
    </div>
  );
}
