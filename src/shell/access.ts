/*
 * What screen readers hear, the skip links, reading comfort (line and word spacing, fewer extras, a bigger focus
 * outline, a reading ruler) and a caption for everything read aloud. The settings for them are on Settings, in
 * Reading and access.
 */
import { frame } from './frame.ts';
import { pageRoot, svg } from './app-notice.ts';

/** what the test suite reads */
type CaptionHook = { _caption?: () => string };
type Disableable = HTMLElement & { disabled?: boolean };
type Highlights = { highlights?: { has?(name: string): boolean } };

const LIVE = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]';

/** what a screen reader should hear for some feedback: the verdict, then the rest, with math in words */
function spoken(el: Element): string {
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('svg, button, .vd-ic, [aria-hidden="true"]').forEach((x) => x.remove());
  const t = c.querySelector('.vd-title');
  if (t) t.textContent = (t.textContent || '').trim().replace(/[.!]?$/, '. ');
  const words = window.COACH && COACH.text ? COACH.text(c.innerHTML, true) : c.textContent || '';
  return words.replace(/\s+([.,!?])/g, '$1').replace(/\.\s*\./g, '.');
}

/** right and wrong, and error messages, said to screen readers, and each new page's name.
    A practice page draws its answer anew after each check, live region and all, and a region that arrives with its
    words already in it is often not read. So each new verdict is said here, once (its own region is quietened, so
    it isn't heard twice). A region that was already on the page speaks for itself. Error messages in the tools
    (.cx-err) are said once they stop changing, so typing isn't interrupted. */
function installScreenReaders(): void {
  let routeAt = Date.now();
  window.addEventListener('hashchange', () => {
    routeAt = Date.now();
  });
  const say = document.createElement('div');
  say.className = 'visually-hidden';
  say.id = 'sr-say';
  say.setAttribute('aria-live', 'polite');
  say.setAttribute('aria-atomic', 'true');
  document.body.appendChild(say);
  let sayTimer: ReturnType<typeof setTimeout> | undefined;
  function announce(raw: unknown, urgent?: boolean): void {
    const text = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 500);
    if (!text) return;
    say.setAttribute('aria-live', urgent ? 'assertive' : 'polite');
    say.textContent = '';
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => {
      say.textContent = text;
    }, 60);
  }
  APP.announce = announce;
  let errTimer: ReturnType<typeof setTimeout> | undefined,
    lastErr = '',
    lastSaid = '';
  let timeUpSaid = false;
  new MutationObserver((ms) => {
    const added: Element[] = [];
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (n.nodeType === 1) added.push(n as Element);
      }),
    );
    // a timed quiz running out mid-question says so on its clock: heard at once too
    const clock = ms.find((m) => m.target && (m.target as Element).id === 'ex-clock');
    if (clock) {
      const said = clock.target.textContent || '';
      if (!/^Time’s up/.test(said)) timeUpSaid = false;
      else if (!timeUpSaid) {
        timeUpSaid = true;
        announce(said, true);
      }
    }
    if (!added.length) return;
    const fresh = (el: Element) => added.some((a) => a === el || a.contains(el));
    const all = (sel: string): Element[] => [
      ...new Set(added.flatMap((a) => (a.matches(sel) ? [a] : []).concat([...a.querySelectorAll(sel)]))),
    ];
    const upEnd = !timeUpSaid && all('.sum-extra').find((e) => /^Time’s up/.test((e.textContent || '').trim()));
    if (upEnd) {
      timeUpSaid = true;
      announce(upEnd.textContent, true);
    }
    if (Date.now() - routeAt > 400) {
      const said: string[] = [];
      all('.feedback').forEach((f) => {
        if (!(f.textContent || '').trim() || f.closest('aside, #we-body, .sample-ans, .worked, [hidden]')) return;
        const region = f.parentElement && f.parentElement.closest(LIVE);
        if (region && !fresh(region) && !region.hasAttribute('data-said-here')) return;
        if (region) {
          region.setAttribute('aria-live', 'off');
          region.setAttribute('data-said-here', '');
        }
        said.push(spoken(f));
      });
      // a page drawn again without a new answer (the scratch pad opened, say) shows the same words: said once.
      // A second try counts as new, even with the same words.
      const sess = pageRoot().__session,
        r = sess && sess.results ? sess.results[sess.i] : null;
      const key = [location.hash, sess ? sess.i : '', r ? r.tries || 0 : '', said.join(' ')].join('|');
      if (said.length && key !== lastSaid) {
        lastSaid = key;
        announce(said.join(' '));
      }
    }
    const errs = all('.cx-err').filter((e) => !e.closest(LIVE));
    if (errs.length) {
      clearTimeout(errTimer);
      errTimer = setTimeout(() => {
        const e = errs.filter((x) => x.isConnected).pop(),
          t = e ? (e.textContent || '').trim() : '';
        if (t && t !== lastErr) {
          lastErr = t;
          announce(t);
        }
      }, 900);
    }
  }).observe(frame.main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => {
    lastErr = '';
    timeUpSaid = false;
  });
  // a new page's name is said too: the page changes without loading, so a screen reader wouldn't hear it otherwise
  window.addEventListener('hashchange', () => setTimeout(() => announce(frame.here.title || document.title), 120));
}

/** skip links, to the page and (in practice) straight to the answer box: returns what shows or hides the second
    one for the page drawn */
function installSkipLinks(): () => void {
  const skip =
    document.querySelector<HTMLAnchorElement>('a.skip') ||
    (() => {
      const a = document.createElement('a');
      a.className = 'skip';
      a.href = '#main';
      a.textContent = 'Skip to content';
      document.body.prepend(a);
      return a;
    })();
  const skipAns = document.createElement('a');
  skipAns.className = 'skip skip-ans';
  skipAns.href = '#ans';
  skipAns.textContent = 'Skip to the answer';
  skipAns.hidden = true;
  /** where an answer is typed or chosen on the page, if there is one */
  const answerBox = () =>
    [
      ...frame.main.querySelectorAll<Disableable>(
        '#ans, #sp-in, .ans-input, #choices:not([hidden]) button, #hands button, #hands [tabindex="0"], input[aria-label="Your answer"]',
      ),
    ].find((el) => !el.disabled && !el.closest('[hidden]'));
  const placeSkip = () => {
    skipAns.hidden = !answerBox();
  };
  if (skip) {
    skip.after(skipAns);
    // the routes live in the address after #, so "#main" would open a page called main: the link moves focus instead
    skip.addEventListener('click', (ev) => {
      ev.preventDefault();
      frame.main.focus();
    });
    skip.addEventListener('focus', placeSkip);
  }
  skipAns.addEventListener('click', (ev) => {
    ev.preventDefault();
    const t = answerBox();
    if (t) {
      t.focus();
      t.scrollIntoView({ block: 'center' });
    }
  });
  return placeSkip;
}

/** line and word spacing, fewer extras, a bigger focus outline and a reading ruler, put on the page with the
    learner's other settings (APP.applyPrefs) */
function installReadingComfort(): void {
  const S = window.STORE,
    html = document.documentElement;
  let rulerEl: HTMLDivElement | null = null;
  const placeRuler = (y: number) => {
    if (rulerEl)
      rulerEl.style.transform = `translateY(${Math.round(Math.max(0, Math.min(innerHeight, y)) - rulerEl.offsetHeight / 2)}px)`;
  };
  function ruler(on: boolean): void {
    if (!on) {
      if (rulerEl) rulerEl.remove();
      rulerEl = null;
      return;
    }
    if (rulerEl) return;
    rulerEl = document.createElement('div');
    rulerEl.className = 'reading-ruler';
    rulerEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rulerEl);
    placeRuler(innerHeight * 0.4);
  }
  document.addEventListener(
    'pointermove',
    (ev) => {
      if (rulerEl && ev.pointerType !== 'touch') placeRuler(ev.clientY);
    },
    { passive: true },
  );
  document.addEventListener('focusin', (ev) => {
    // with the keyboard, it follows what has focus
    const t = ev.target as Element;
    if (!rulerEl || !t.getBoundingClientRect || t === frame.main) return;
    const r = t.getBoundingClientRect();
    if (r.height && r.height < innerHeight / 2) placeRuler(r.top + r.height / 2);
  });
  const prefsBefore = APP.applyPrefs;
  APP.applyPrefs = function (this: unknown, ...args: Parameters<typeof prefsBefore>) {
    prefsBefore.apply(this, args);
    const p = S.get().profile,
      put = (a: string, v: unknown) => {
        if (v) html.setAttribute(a, String(v));
        else html.removeAttribute(a);
      };
    put('data-lines', /^(more|most)$/.test(String(p.lineSpace)) ? p.lineSpace : null);
    put('data-words', /^(more|most)$/.test(String(p.wordSpace)) ? p.wordSpace : null);
    put('data-focus', p.focusRing ? 'strong' : null);
    put('data-clutter', p.calm ? 'less' : null);
    ruler(!!p.ruler);
  };
  APP.applyPrefs();
}

/** everything read aloud is shown as text too: each thing the device's voice says appears in a caption at the
    bottom, with Stop; a sentence already highlighted on the page as it's read (reading along) needs no caption */
function installSpeechCaption(): void {
  const synth = window.speechSynthesis;
  if (!synth || typeof synth.speak !== 'function') return;
  let cap: HTMLDivElement | null = null,
    capTimer: ReturnType<typeof setTimeout> | undefined;
  const hideCap = () => {
    clearTimeout(capTimer);
    capTimer = setTimeout(() => {
      if (cap && !synth.speaking && !synth.pending) cap.hidden = true;
    }, 350);
  };
  const showCap = (text: string) => {
    if (!cap) {
      const box = document.createElement('div');
      cap = box;
      box.className = 'speak-cap';
      box.id = 'speak-cap';
      box.setAttribute('role', 'region');
      box.setAttribute('aria-label', 'Being read aloud');
      box.innerHTML = `<span class="sc-ic" aria-hidden="true">${svg('info', 18)}</span><p class="sc-text"></p><button type="button" class="btn sm" id="speak-stop">Stop</button>`;
      box.querySelector('#speak-stop')!.addEventListener('click', () => {
        try {
          synth.cancel();
        } catch {
          /* fine */
        }
        if (window.COACH && COACH.stopAlong) COACH.stopAlong();
        box.hidden = true;
      });
      document.body.appendChild(box);
    }
    clearTimeout(capTimer);
    cap.querySelector('.sc-text')!.textContent = text;
    cap.hidden = false;
  };
  const speak0 = synth.speak;
  try {
    synth.speak = function (u: SpeechSynthesisUtterance) {
      try {
        if (u && u.addEventListener) {
          u.addEventListener('start', () => {
            const css = typeof CSS !== 'undefined' ? (CSS as unknown as Highlights) : null;
            const marked = css && css.highlights && css.highlights.has && css.highlights.has('pc-read');
            if (marked) {
              if (cap) cap.hidden = true;
            } else showCap(u.text);
          });
          u.addEventListener('end', hideCap);
          u.addEventListener('error', hideCap);
        }
      } catch {
        /* the voice still speaks */
      }
      return speak0.call(synth, u);
    };
  } catch {
    /* a browser that won't let speech be watched */
  }
  window.addEventListener('hashchange', () => {
    if (cap) cap.hidden = true;
  });
  (APP as typeof APP & CaptionHook)._caption = () =>
    cap && !cap.hidden ? cap.querySelector('.sc-text')!.textContent || '' : '';
}

/** returns what places the skip-to-the-answer link after each page draws */
export function installAccess(): { placeSkip: () => void } {
  installScreenReaders();
  const placeSkip = installSkipLinks();
  installReadingComfort();
  installSpeechCaption();
  return { placeSkip };
}
