import type { ReactNode } from 'react';

/** how long a toast stays (as VIEWS.toast) */
export const TOAST_MS = 2600;

/**
 * A short message at the bottom of the screen that goes by itself (the same element VIEWS.toast adds). It has no
 * live region of its own: src/shell/page-frame-aids.ts says every .toast to screen readers through its status region.
 */
export function toast(msg: string): void {
  for (const t of document.querySelectorAll('.toast')) t.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), TOAST_MS);
}

/** The toast's look, drawn in place (for a gallery or a preview); a screen calls toast() instead. */
export function Toast({ children }: { children: ReactNode }) {
  return <div className="toast">{children}</div>;
}
