/*
 * The keyboard: / searches, ? lists every shortcut, and G then H, P, C or T goes to Home, Practice, Courses or the
 * tutor. None of them while typing, and none on the calculators' pages, whose keys are all their own.
 */
import { Fragment, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Dialog } from '../ui/overlay.tsx';
import { focusSearch } from './header.tsx';

/** typing: a text box, or a calculator's keys (/ there is divide, ? a letter) */
export const typingIn = (el: EventTarget | Element | null): boolean =>
  el instanceof Element &&
  (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
    (el instanceof HTMLElement && el.isContentEditable) ||
    !!el.closest('[contenteditable], .cx-calc, .calc, .calc-kp, [role="application"]'));

const onCalculator = () => /^#\/(calc|graph)(\/|$)/.test(location.hash);

export const GO: Readonly<Record<string, string>> = { h: '#/', p: '#/unlimited', c: '#/courses', t: '#/tutor' };

type Row = readonly [keys: string, what: string];
/** the list ? opens, in groups; T for the tutor is the tutor's own key (src/tutor/tutor-ui.ts) */
export const KEY_GROUPS: readonly (readonly [group: string, rows: readonly Row[]])[] = [
  [
    'Anywhere',
    [
      ['/', 'Search'],
      ['?', 'This list of shortcuts'],
      ['Esc', 'Close a menu or panel'],
      ['Alt + Up', 'Move a page or course up the sidebar'],
      ['Alt + Down', 'Move a page or course down the sidebar'],
    ],
  ],
  [
    'Go to',
    [
      ['G then H', 'Home'],
      ['G then P', 'Practice'],
      ['G then C', 'Courses'],
      ['G then T', 'Tutor'],
    ],
  ],
  [
    'Practice',
    [
      ['Enter', 'Check, then go to the next question'],
      ['1 to 4', 'Choose an answer'],
      ['H', 'Take a hint'],
      ['S', 'Skip for now'],
    ],
  ],
  [
    'Tutor',
    [
      ['T', 'Open or close the tutor'],
      ['Enter', 'Send'],
      ['Shift + Enter', 'A new line'],
    ],
  ],
  [
    'Calculators',
    [
      ['Enter', 'Work it out'],
      ['Esc', 'Clear the line'],
      ['Ctrl + Z', 'Undo on the graphing calculator'],
    ],
  ],
];

/** "G then H" and "Shift + Enter", each key in its own <kbd> */
export function Keys({ keys }: { keys: string }) {
  const join = <T,>(parts: T[], by: string, draw: (p: T) => React.ReactNode) =>
    parts.map((p, i) => (
      <Fragment key={i}>
        {i ? by : null}
        {draw(p)}
      </Fragment>
    ));
  return join(keys.split(' then '), ' then ', (step) => join(step.split(' + '), ' + ', (k) => <kbd>{k}</kbd>));
}

export function KeysList() {
  return (
    <>
      <div className="keys-groups">
        {KEY_GROUPS.map(([group, rows]) => (
          <section key={group}>
            <h3>{group}</h3>
            <dl>
              {rows.map(([keys, what]) => (
                <Fragment key={keys}>
                  <dt data-key-tutor={keys === 'T' ? '' : undefined}>
                    <Keys keys={keys} />
                  </dt>
                  <dd>{what}</dd>
                </Fragment>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="small keys-more">
        <a href="#/help/keyboard">Using the keyboard</a>: practice and every page without a mouse.
      </p>
    </>
  );
}

let show: (() => void) | null = null;

function KeysDialog() {
  const [open, setOpen] = useState(false);
  show = () => setOpen(true);
  const close = () => setOpen(false);
  // following the guide's link (or any other way of leaving the page) puts it away
  useEffect(() => {
    addEventListener('hashchange', close);
    return () => removeEventListener('hashchange', close);
  }, []);
  return (
    <Dialog open={open} onClose={close} id="keys-dialog" title="Keyboard shortcuts">
      <KeysList />
    </Dialog>
  );
}

/** every keyboard shortcut, in one panel, open before this returns (made the first time it is asked for) */
export function showKeys(): void {
  if (!show) {
    const holder = document.createElement('div');
    document.body.appendChild(holder);
    flushSync(() => createRoot(holder).render(<KeysDialog />));
  }
  flushSync(() => show?.());
}

/** / and ? (after anything else that took the key), and G then a letter (before anything else: the letter after G
    never also takes a hint or opens the tutor) */
export function keyboardShortcuts(): void {
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (
      typingIn(ev.target) ||
      typingIn(document.activeElement) ||
      onCalculator() ||
      document.querySelector('dialog[open]')
    )
      return;
    if (ev.key === '/') {
      ev.preventDefault();
      focusSearch();
    }
    if (ev.key === '?') {
      ev.preventDefault();
      showKeys();
    }
  });
  let gAt = 0;
  window.addEventListener(
    'keydown',
    (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || !ev.key) return;
      if (
        typingIn(ev.target) ||
        typingIn(document.activeElement) ||
        document.querySelector('dialog[open], .wb-wrap, .crop-wrap')
      ) {
        gAt = 0;
        return;
      }
      const k = ev.key.toLowerCase(),
        to = Object.hasOwn(GO, k) ? GO[k] : undefined;
      if (gAt && Date.now() - gAt < 1500 && to) {
        ev.preventDefault();
        ev.stopPropagation();
        gAt = 0;
        if (location.hash !== to) location.hash = to;
        else window.scrollTo(0, 0);
        return;
      }
      gAt = k === 'g' && !ev.shiftKey ? Date.now() : 0;
    },
    true,
  );
}
