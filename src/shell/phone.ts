/* Phones and tablets: the on-screen keyboard, swipes, the edge swipe back, choices from Settings › This device,
   the share sheet, pull to refresh on Home, pop-ups as bottom sheets that swipe away, a buzz for each answer,
   number keyboards, the scratch pad with a stylus, an offline marker over the tab bar, and a skill's lesson beside
   its practice on a wide screen. Also the picture reader, started early on a fast connection. */
import { BACK_IC } from './crumbs.tsx';
import { frame } from './frame.ts';
import { closeLearnerMenu } from './learner-menu.ts';
import { lessonBeside } from './lesson-beside.ts';
import { render, visitIndex } from './page-flow.ts';
import { devSet, sessionOnScreen } from './phone-device.ts';
import { sideDown } from './sidebar.tsx';
import { isPhone } from './tabbar.tsx';

/** how close to the left edge a swipe starts to mean Back rather than Previous */
const EDGE = 22;

const closestOf = (target: EventTarget | null, sel: string): Element | null =>
  target && 'closest' in target ? (target as Element).closest(sel) : null;

const onHome = () => (location.hash.replace(/^#\/?/, '') || '') === '';

/** the keyboard on screen, swipes for Next and Previous, and the swipe in from the edge for Back (APP.goBack) */
export function installTouchNav(): void {
  keepFieldInView();
  swipeNextPrev();
  edgeSwipeBack();
}

// while the keyboard is open, keep the field being typed in on screen, with the tab bar out of the way
function keepFieldInView() {
  if (!window.visualViewport) return;
  const vv = window.visualViewport;
  vv.addEventListener('resize', () => {
    const el = document.activeElement,
      typing = !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const open = typing && vv.height < window.innerHeight * 0.78;
    document.body.classList.toggle('kb-open', open);
    if (open && el && frame.main.contains(el)) {
      const r = el.getBoundingClientRect();
      if (r.bottom > vv.offsetTop + vv.height - 16 || r.top < 70) el.scrollIntoView({ block: 'center' });
    }
  });
}

// a swipe to the left presses Next, and to the right Previous, wherever a page has them (practice, review)
function swipeNextPrev() {
  const main = frame.main;
  let sx = 0,
    sy = 0,
    st = 0,
    swipeOk = false;
  main.addEventListener(
    'touchstart',
    (ev) => {
      const t = ev.touches[0]!;
      swipeOk =
        ev.touches.length === 1 &&
        t.clientX > EDGE &&
        !(ev.target as Element).closest(
          'input, textarea, select, svg, canvas, .viz, .mtable, .cx-page, .calc, [data-noswipe]',
        ); // from the very edge it's Back instead
      sx = t.clientX;
      sy = t.clientY;
      st = Date.now();
    },
    { passive: true },
  );
  main.addEventListener(
    'touchend',
    (ev) => {
      if (!swipeOk || frame.side.swiping()) return; // the swipe moved the menu instead (side-swipe.ts)
      const t = ev.changedTouches[0]!,
        dx = t.clientX - sx,
        dy = t.clientY - sy;
      if (Date.now() - st > 600 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5) return;
      const pick = (sel: string) =>
        [...main.querySelectorAll<HTMLButtonElement>(sel)].find((b) => b.offsetParent && !b.disabled);
      const b = dx < 0 ? pick('#next, [data-swipe="next"]') : pick('#prev, [data-swipe="prev"]');
      if (b) b.click();
    },
    { passive: true },
  );
}

// a swipe in from the left edge goes back (to the page before, or else up the breadcrumbs), with an arrow that
// follows the thumb: on a phone, and on a tablet such as an iPad. Safari on an iPhone or iPad has its own edge
// swipe, so this is for the app on the home screen there. Where the menu runs down the left, its edge is the menu's:
// a swipe there opens it (side-swipe.ts).
function edgeSwipeBack() {
  const appleBrowser =
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone =
    navigator.standalone === true ||
    (typeof window.matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
  const edgeCue = document.createElement('div');
  edgeCue.className = 'edge-back';
  edgeCue.setAttribute('aria-hidden', 'true');
  edgeCue.innerHTML = BACK_IC;
  document.body.appendChild(edgeCue);
  let edge: { x: number; y: number; t: number } | null = null;
  const cue = (dx: number) => {
    const p = Math.max(0, Math.min(1, dx / 80));
    edgeCue.style.transform = `translate(${Math.round(p * 64)}px, -50%)`;
    edgeCue.style.opacity = String(p);
    edgeCue.classList.toggle('ready', dx > 70);
  };
  const goBack = () => {
    if (visitIndex() > 1) {
      history.back();
      return;
    }
    const ups = frame.main.querySelectorAll(':scope > nav.crumbs li a');
    location.hash = ups.length ? String(ups[ups.length - 1]!.getAttribute('href')) : '#/';
  };
  APP.goBack = goBack;
  document.addEventListener(
    'touchstart',
    (ev) => {
      edge = null;
      if (ev.touches.length !== 1 || !(isPhone() || coarse()) || (appleBrowser && !standalone)) return;
      const t = ev.touches[0]!;
      if (
        t.clientX > EDGE ||
        location.hash.replace(/^#\/?/, '') === '' ||
        document.body.classList.contains('qs-lock') ||
        frame.tabs.isOpen() ||
        document.querySelector('dialog[open], .wb-wrap, .crop-wrap, .tour')
      )
        return;
      if (closestOf(ev.target, 'canvas, .cx-page, [data-noswipe]')) return;
      if (sideDown() && closestOf(ev.target, 'header.top')) return;
      edge = { x: t.clientX, y: t.clientY, t: Date.now() };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    (ev) => {
      if (edge) cue(ev.touches[0]!.clientX - edge.x);
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (ev) => {
      if (!edge) return;
      const t = ev.changedTouches[0]!,
        dx = t.clientX - edge.x,
        dy = Math.abs(t.clientY - edge.y),
        quick = Date.now() - edge.t < 900;
      edge = null;
      cue(0);
      if (dx > 70 && dy < dx * 0.6 && quick) goBack();
    },
    { passive: true },
  );
  document.addEventListener(
    'touchcancel',
    () => {
      edge = null;
      cue(0);
    },
    { passive: true },
  );
}

/** the picture reader (src/tutor/files.ts) is fetched the first time a picture is read; on a fast connection it
    starts quietly a few seconds into the pages that read pictures, so a screenshot is read at once */
export function installReaderWarmup(): void {
  let warmed = false;
  const warmReader = () => {
    const c = navigator.connection || {},
      here = () => /^#\/(unlimited|tutor)(\/|$)/.test(location.hash);
    if (
      warmed ||
      !here() ||
      !window.FILES ||
      !FILES.warm ||
      !/^https:$/.test(location.protocol) ||
      window.PROCADEMY_OFFLINE
    )
      return;
    const memory = navigator.deviceMemory;
    if (c.saveData || (c.effectiveType && c.effectiveType !== '4g') || (memory && memory < 4)) return;
    setTimeout(() => {
      if (here() && !warmed) {
        warmed = true;
        (window.requestIdleCallback || ((fn: () => void) => fn()))(() => FILES.warm());
      }
    }, 4000);
  };
  window.addEventListener('hashchange', warmReader);
  warmReader();
}

/** phones and tablets: choices from Settings › This device, the share sheet (APP.shareSheet), pull to refresh on
    Home (APP.refreshHome), pop-ups as bottom sheets that swipe away, a buzz for each answer, number keyboards, the
    scratch pad with a stylus, an offline marker over the tab bar, and a skill's lesson beside its practice */
export function installPhones(): void {
  deviceChoices();
  APP.shareSheet = shareSheet;
  pullToRefresh();
  swipeSheetsAway();
  const queuePhoneWork = phoneWorkOnChange();
  stylusPad();
  offlineMarker();
  window.addEventListener('resize', queuePhoneWork);
  window.addEventListener('hashchange', () => setTimeout(lessonBeside, 0));
}

// one-handed mode and data saver, as attributes src/styles/app.css follows
function deviceChoices() {
  const prefsBefore = APP.applyPrefs;
  APP.applyPrefs = function (this: unknown, ...args: []) {
    prefsBefore.apply(this, args);
    const d = devSet(),
      html = document.documentElement;
    if (d.oneHand) html.setAttribute('data-hand', 'one');
    else html.removeAttribute('data-hand');
    if (d.dataSaver) html.setAttribute('data-saver', 'on');
    else html.removeAttribute('data-saver');
  };
  APP.applyPrefs();
  // data saver: every check of the phone's own Save-Data setting (the tutor's quiet download, warming the picture
  // reader) sees this one too
  try {
    const nc = navigator.connection,
      own = nc && Object.getOwnPropertyDescriptor(Object.getPrototypeOf(nc), 'saveData');
    if (nc)
      Object.defineProperty(nc, 'saveData', {
        configurable: true,
        get: () => !!devSet().dataSaver || !!(own && own.get && own.get.call(nc)),
      });
    else
      Object.defineProperty(navigator, 'connection', {
        configurable: true,
        get: () => ({
          get saveData() {
            return !!devSet().dataSaver;
          },
        }),
      });
  } catch {
    /* the browser's own setting still counts */
  }
}

const coarse = () => !!(typeof window.matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);

/** a link through the phone's share sheet (true), or false to copy it as on a computer */
function shareSheet(url: string, title?: string): boolean {
  if (!navigator.share || !coarse()) return false;
  navigator.share({ title: (title ? title + ' · ' : '') + 'Procademy', url }).catch((e: unknown) => {
    if ((e as { name?: unknown } | null)?.name !== 'AbortError')
      VIEWS.toast('The link couldn’t be shared. Copy it from the address bar.');
  });
  return true;
}

// pull to refresh on Home, on a phone or a tablet: drawn afresh, with what other devices saved to the account
function pullToRefresh() {
  const ptr = document.createElement('div');
  ptr.className = 'ptr';
  ptr.setAttribute('aria-hidden', 'true');
  ptr.innerHTML = ICONS.svg('review', 20);
  document.body.appendChild(ptr);
  const homeFlag = () => document.documentElement.classList.toggle('on-home', onHome());
  window.addEventListener('hashchange', homeFlag);
  homeFlag();
  let pulled: { x: number; y: number; d: number } | null = null;
  const ptrAt = (d: number | null, cls?: string) => {
    ptr.style.transform = d == null ? '' : `translate(-50%, ${Math.round(d - 48)}px) rotate(${Math.round(d * 3)}deg)`;
    ptr.style.opacity = d == null ? '' : String(Math.min(1, d / 56));
    ptr.className = 'ptr' + (cls ? ' ' + cls : '');
  };
  async function refreshHome() {
    ptrAt(72, 'spin');
    try {
      if (window.ACCOUNT && ACCOUNT.user() && ACCOUNT.pull) await ACCOUNT.pull(true);
    } catch {
      /* this device's copy, then */
    }
    if (onHome()) render();
    APP.refreshStats();
    setTimeout(() => ptrAt(null), 300);
    VIEWS.toast('Home is up to date');
  }
  APP.refreshHome = refreshHome;
  document.addEventListener(
    'touchstart',
    (ev) => {
      pulled = null;
      if (
        ev.touches.length !== 1 ||
        !(isPhone() || coarse()) ||
        !onHome() ||
        window.scrollY > 2 ||
        frame.tabs.isOpen() ||
        document.querySelector('dialog[open], .tour, #learner-menu')
      )
        return;
      if (closestOf(ev.target, 'input, textarea, select, canvas, [data-noswipe], .drag-handle')) return;
      pulled = { x: ev.touches[0]!.clientX, y: ev.touches[0]!.clientY, d: 0 };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    (ev) => {
      if (!pulled) return;
      const t = ev.touches[0]!,
        dy = t.clientY - pulled.y;
      if (window.scrollY > 2 || dy < 0 || Math.abs(t.clientX - pulled.x) > Math.abs(dy)) {
        pulled = null;
        ptrAt(null);
        return;
      }
      pulled.d = Math.min(110, dy * 0.5);
      ptrAt(pulled.d, pulled.d >= 64 ? 'ready' : '');
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    () => {
      const p = pulled;
      pulled = null;
      if (p && p.d >= 64) refreshHome();
      else if (p) ptrAt(null);
    },
    { passive: true },
  );
  document.addEventListener(
    'touchcancel',
    () => {
      pulled = null;
      ptrAt(null);
    },
    { passive: true },
  );
}

// pop-ups are bottom sheets on phones (src/styles/app.css); a swipe down from the top of one puts it away
const SHEETS = 'dialog.keys-dialog[open], dialog.zoom-dlg[open], #learner-menu, #wn-pop, .opts-panel:not([hidden])';

function swipeSheetsAway() {
  const closeSheet = (el: HTMLElement) => {
    if (el.tagName === 'DIALOG') (el as HTMLDialogElement).close();
    else if (el.id === 'learner-menu') closeLearnerMenu();
    else if (el.id === 'wn-pop') {
      const x = el.querySelector<HTMLElement>('#wn-pop-x');
      if (x) x.click();
    } else {
      const b = frame.main.querySelector<HTMLElement>('#opts-btn');
      if (b && b.getAttribute('aria-expanded') === 'true') b.click();
      else el.hidden = true;
    }
  };
  let sheet: { el: HTMLElement; y: number; d: number } | null = null;
  document.addEventListener(
    'touchstart',
    (ev) => {
      sheet = null;
      const el = isPhone() && ev.touches.length === 1 ? (closestOf(ev.target, SHEETS) as HTMLElement | null) : null;
      if (!el || el.scrollTop > 0 || (ev.target as Element).closest('input, textarea, select, button, a, canvas'))
        return;
      const t = ev.touches[0]!;
      if (t.clientY - el.getBoundingClientRect().top > 64) return; // the grip at the top, so the content still scrolls
      sheet = { el, y: t.clientY, d: 0 };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    (ev) => {
      if (!sheet) return;
      sheet.d = Math.max(0, ev.touches[0]!.clientY - sheet.y);
      sheet.el.style.transform = `translateY(${Math.round(sheet.d)}px)`;
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    () => {
      if (!sheet) return;
      const { el, d } = sheet;
      sheet = null;
      el.style.transform = '';
      if (d > 80) closeSheet(el);
    },
    { passive: true },
  );
}

/** after each change to the page (and each resize): the answer buzz, number keyboards and the lesson beside, at
    most once a frame. Returns what queues that work. */
function phoneWorkOnChange(): () => void {
  const buzzAnswer = answerBuzz();
  let phoneQueued = false;
  const phoneWork = () => {
    phoneQueued = false;
    buzzAnswer();
    numberKeys();
    lessonBeside();
  };
  const queue = () => {
    if (!phoneQueued) {
      phoneQueued = true;
      requestAnimationFrame(phoneWork);
    }
  };
  new MutationObserver(queue).observe(frame.main, { childList: true, subtree: true });
  return queue;
}

// a short buzz for each answer when Vibrate is on in Settings (profile.player.buzz), with or without sound
function answerBuzz() {
  let buzzSet: unknown = null,
    buzzKey = '';
  return () => {
    const pl = STORE.get().profile.player || {},
      s = sessionOnScreen(),
      v = s && frame.main.querySelector('.feedback.verdict');
    if (s !== buzzSet) {
      buzzSet = s;
      buzzKey = '';
    }
    if (!s || !v || pl.buzz !== true || !navigator.vibrate) return;
    const r = s.results && s.results[s.i],
      key = `${s.i}:${r ? r.tries : 0}:${v.classList.contains('good')}`;
    if (key === buzzKey) return;
    buzzKey = key;
    try {
      navigator.vibrate(v.classList.contains('good') ? 25 : [40, 60, 40]);
    } catch {
      /* fine */
    }
  };
}

// number fields bring up the number keyboard (fields that can hold a negative keep the one with a minus key)
function numberKeys() {
  frame.main.querySelectorAll<HTMLInputElement>('input[type="number"]:not([inputmode])').forEach((el) => {
    const min = el.getAttribute('min'),
      step = el.getAttribute('step');
    if (min != null && Number(min) >= 0)
      el.inputMode = !step || (step !== 'any' && Number.isInteger(Number(step))) ? 'numeric' : 'decimal';
  });
  frame.main.querySelectorAll<HTMLInputElement>('input[pattern]:not([inputmode])').forEach((el) => {
    if (/^(\[0-9\]|\\d)/.test(el.getAttribute('pattern') || '')) el.inputMode = 'numeric';
  });
}

// the scratch pad with a stylus: a pen draws finer or bolder with pressure and its eraser end erases; while a pen is
// in use, a palm resting on the screen draws nothing
function stylusPad() {
  let penAt = 0,
    pen: {
      cv: HTMLCanvasElement;
      ctx: CanvasRenderingContext2D;
      last: [number, number, number];
      erase: boolean;
      color: string;
    } | null = null;
  const padOf = (t: EventTarget | null) => closestOf(t, '.scratch canvas') as HTMLCanvasElement | null;
  const penPoint = (cv: HTMLCanvasElement, ev: PointerEvent): [number, number, number] => {
    const r = cv.getBoundingClientRect();
    return [((ev.clientX - r.left) * cv.width) / r.width, ((ev.clientY - r.top) * cv.height) / r.height, ev.pressure];
  };
  document.addEventListener(
    'pointerdown',
    (ev) => {
      const cv = padOf(ev.target);
      if (!cv) return;
      if (ev.pointerType === 'touch' && Date.now() - penAt < 1500) {
        ev.stopImmediatePropagation();
        return;
      }
      if (ev.pointerType !== 'pen') return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      const wrap = cv.closest<HTMLElement>('.scratch') as (HTMLElement & { __size?: () => void }) | null;
      if (!cv.width && wrap && wrap.__size) wrap.__size();
      try {
        cv.setPointerCapture(ev.pointerId);
      } catch {
        /* fine */
      }
      penAt = Date.now();
      pen = {
        cv,
        ctx: cv.getContext('2d') as CanvasRenderingContext2D,
        last: penPoint(cv, ev),
        erase: ev.button === 5 || (ev.buttons & 32) === 32,
        color: getComputedStyle(wrap || cv).color,
      };
    },
    true,
  );
  document.addEventListener(
    'pointermove',
    (ev) => {
      if (pen && ev.pointerType === 'touch' && padOf(ev.target)) {
        ev.stopImmediatePropagation();
        return;
      }
      if (!pen || ev.pointerType !== 'pen') return;
      ev.stopImmediatePropagation();
      const dpr = window.devicePixelRatio || 1,
        stroke = pen,
        { ctx } = stroke;
      (ev.getCoalescedEvents ? ev.getCoalescedEvents() : []).concat(ev).forEach((e) => {
        const p = penPoint(stroke.cv, e),
          w = stroke.erase ? 18 : 1 + 3.2 * (p[2] > 0 ? p[2] : 0.5);
        ctx.save();
        ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = w * dpr;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(stroke.last[0], stroke.last[1]);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
        ctx.restore();
        stroke.last = p;
      });
      penAt = Date.now();
    },
    true,
  );
  (['pointerup', 'pointercancel'] as const).forEach((t) =>
    document.addEventListener(
      t,
      (ev) => {
        if (pen && ev.pointerType === 'pen') {
          ev.stopImmediatePropagation();
          pen.cv.dispatchEvent(new Event('scratch-saved'));
          pen = null;
          penAt = Date.now();
        }
      },
      true,
    ),
  );
}

// offline: a small marker over the tab bar for as long as the connection is gone
function offlineMarker() {
  const offMark = document.createElement('div');
  offMark.className = 'tab-offline';
  offMark.setAttribute('aria-hidden', 'true');
  offMark.innerHTML = '<span class="dot"></span>Offline';
  document.body.appendChild(offMark);
}
