import { type ReactNode, useEffect, useEffectEvent, useId, useRef } from 'react';
import { Icon } from './icon.tsx';

export interface SheetProps {
  open: boolean;
  /** asked to close: Esc, a click on the backdrop, or a link in it followed */
  onClose: () => void;
  id: string;
  /** what the panel holds, read out with the navigation landmark */
  label: string;
  children: ReactNode;
}

/**
 * The panel of links that opens over the page (the More sheet: under its button on a computer, above the tab bar
 * on a phone). Opening moves focus to its first link; Esc closes it and puts focus back where it was.
 */
export function Sheet({ open, onClose, id, label, children }: SheetProps) {
  const sheet = useRef<HTMLElement>(null),
    backdrop = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const el = sheet.current,
      bg = backdrop.current;
    if (!open || !el || !bg) return;
    const from = document.activeElement;
    document.body.classList.add('more-open');
    el.scrollTop = 0;
    el.querySelector<HTMLElement>('a, button, input, select, textarea')?.focus({ preventScroll: true });
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      close();
      if (from instanceof HTMLElement) from.focus();
    };
    // also when the link is the page already open
    const onLink = (ev: Event) => {
      if (ev.target instanceof Element && ev.target.closest('a')) close();
    };
    const onBackdrop = () => close();
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', onLink);
    bg.addEventListener('click', onBackdrop);
    return () => {
      document.removeEventListener('keydown', onKey);
      el.removeEventListener('click', onLink);
      bg.removeEventListener('click', onBackdrop);
      document.body.classList.remove('more-open');
    };
  }, [open]);
  return (
    <>
      <div className="more-backdrop" ref={backdrop} hidden={!open} />
      <nav className="more-sheet" id={id} ref={sheet} hidden={!open} aria-label={label}>
        {children}
      </nav>
    </>
  );
}

export interface DialogProps {
  open: boolean;
  /** it closed: Esc, the close button, or a click outside the panel */
  onClose: () => void;
  /** the heading at the top, beside a close button; without one, label names the dialog */
  title?: ReactNode;
  label?: string;
  /** wide: the large picture dialog (zoom-dlg); otherwise the panel (keys-dialog) */
  wide?: boolean;
  id?: string;
  children: ReactNode;
}

/**
 * A modal dialog over the page (the browser's <dialog>, as the keyboard shortcuts and the large picture use): focus
 * moves in when it opens and back when it closes, Esc closes it, and so does a click on the dimmed page around it.
 * On a phone it rises from the bottom as a sheet (src/styles/app.css).
 */
export function Dialog({ open, onClose, title, label, wide = false, id, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const auto = useId(),
    titleId = id ? `${id}-h` : auto;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      if (d.showModal) d.showModal();
      else d.setAttribute('open', '');
    } else if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    // a click on the dialog itself, not inside its panel, is on the dimmed page around it (Esc is the keyboard's way)
    const outside = (ev: MouseEvent) => {
      if (ev.target === d) d?.close();
    };
    d?.addEventListener('click', outside);
    return () => d?.removeEventListener('click', outside);
  }, []);
  const shut = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      id={id}
      className={wide ? 'zoom-dlg' : 'keys-dialog'}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      onClose={onClose}
    >
      {title ? (
        <div className="row between">
          <h2 id={titleId} style={{ margin: 0 }}>
            {title}
          </h2>
          <button type="button" className="iconbtn sm" aria-label="Close" onClick={shut}>
            <Icon name="close" size={18} />
          </button>
        </div>
      ) : null}
      {children}
    </dialog>
  );
}
