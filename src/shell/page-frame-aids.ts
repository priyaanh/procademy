/*
 * Small helps around every page: wide tables that scroll in their own box, Back to top, the offline note, the note
 * that offers to go back to a practice set left halfway, a live region for toasts, and focus after a menu choice.
 * Each install runs once, as the shell starts, in the order the shell calls them.
 */
import type { PackedSession } from '../core/engine.ts';
import { CLOSE_IC, frame } from './frame.ts';

const TYPING_TAGS = /^(INPUT|TEXTAREA|SELECT)$/;

/** a table too wide for a phone scrolls in its own box (src/styles/app.css); keyboard users can scroll it once it can take focus */
export function installWideTables(): void {
  const main = frame.main;
  let queued = false;
  const markWideTables = () => {
    queued = false;
    main.querySelectorAll('.mtable').forEach((t) => {
      if (t.scrollWidth > t.clientWidth + 1) t.setAttribute('tabindex', '0');
      else t.removeAttribute('tabindex');
    });
  };
  const queueTables = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(markWideTables);
    }
  };
  new MutationObserver(queueTables).observe(main, { childList: true, subtree: true });
  window.addEventListener('resize', queueTables);
}

/** back to top, once a page is more than a screen and a half long */
function installToTop(): void {
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.title = 'Back to top';
  toTop.innerHTML = ICONS.svg('send', 20);
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: frame.calm() ? 'auto' : 'smooth' });
    frame.main.focus({ preventScroll: true });
  });
  document.body.appendChild(toTop);
  let queued = false;
  const placeTop = () => {
    queued = false;
    toTop.classList.toggle('show', window.scrollY > window.innerHeight * 1.5);
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(placeTop);
      }
    },
    { passive: true },
  );
  window.addEventListener('hashchange', () => setTimeout(placeTop, 50));
}

/** offline: say so for a few seconds (practice and tools still work), and say so again when the internet is back */
function installOfflineNote(): void {
  if (window.PROCADEMY_OFFLINE) return;
  const note = document.createElement('div');
  note.className = 'net-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  note.textContent = 'You’re offline. Practice still works.';
  document.body.appendChild(note);
  let noteTimer = 0;
  const offline = () => {
    note.hidden = false;
    document.body.classList.add('is-offline');
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => {
      note.hidden = true;
    }, 8000);
  };
  window.addEventListener('offline', offline);
  window.addEventListener('online', () => {
    note.hidden = true;
    document.body.classList.remove('is-offline');
    VIEWS.toast('You’re back online.');
  });
  if (navigator.onLine === false) offline();
}

export function installToTopAndOffline(): void {
  installToTop();
  installOfflineNote();
}

/* A practice set left halfway (the menu, a link, the logo): leaving is never stopped, and a gentle note on the next
   page offers to go straight back to the same question. Pause, or Home's Continue, still keep it for later. */
function leftNote(): void {
  const L = frame.leftSet;
  frame.leftSet = null;
  const old = document.getElementById('left-note');
  if (old) old.remove();
  if (!L || location.hash === L.key) return;
  const esc = VIEWS._h.esc,
    bar = document.createElement('div');
  bar.id = 'left-note';
  bar.className = 'left-note';
  bar.setAttribute('role', 'status');
  bar.innerHTML = `<span>You left ${L.title ? `“${esc(L.title)}”` : 'your set'} at question ${Math.min(L.i + 1, L.n)} of ${L.n}.</span><button type="button" class="btn sm primary" id="left-back">Back to it</button><button type="button" class="iconbtn sm" id="left-x" aria-label="Close">${CLOSE_IC}</button>`;
  document.body.appendChild(bar);
  const bye = () => {
    bar.remove();
    clearTimeout(timer);
  };
  const timer = setTimeout(bye, 12000);
  bar.querySelector('#left-x')?.addEventListener('click', bye);
  bar.querySelector('#left-back')?.addEventListener('click', () => {
    bye();
    // its page then offers it at that question
    STORE.setProfile({
      paused: Object.assign({}, STORE.get().profile.paused || {}, { [L.key]: L.packed as PackedSession }),
    });
    window.addEventListener(
      'hashchange',
      () =>
        setTimeout(() => {
          const b = document.querySelector<HTMLElement>('#main #resume');
          if (b) b.click();
        }, 0),
      { once: true },
    );
    location.hash = L.key;
  });
  window.addEventListener('hashchange', bye, { once: true });
}

/** screen readers hear every toast (they appear and go without a live region of their own) */
function installToastVoice(): void {
  const live = document.createElement('div');
  live.className = 'visually-hidden';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  document.body.appendChild(live);
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (n instanceof Element && n.classList.contains('toast')) {
          live.textContent = '';
          setTimeout(() => {
            live.textContent = n.textContent;
          }, 60);
        }
      }),
    ),
  ).observe(document.body, { childList: true });
}

export function installLeftNoteAndFocus(): void {
  window.addEventListener('hashchange', () => setTimeout(leftNote, 0));
  installToastVoice();
  // after a page is chosen from the menu, the tab bar or More, focus moves to the new page (a screen reader reads it next)
  window.addEventListener('hashchange', () => {
    const a = document.activeElement;
    if (!a || a === document.body || (a.closest('.nav, .tabbar, .more-sheet') && !TYPING_TAGS.test(a.tagName)))
      frame.main.focus({ preventScroll: true });
  });
}
