/* Get the app: Procademy installs like an app, with its own icon, full screen, and working offline (sw.js).
   Chrome, Edge and Android offer an install prompt (beforeinstallprompt), opened from our own Install button.
   Safari on an iPhone or iPad has no prompt, so it shows the taps instead (Share, then Add to Home Screen). Home
   offers it from the third visit after practice on two different days, until it is installed or put away.
   Settings always has it and uses a slot that fills in when the browser says it can install.
   It also opens the site on the page chosen in Settings (startPage). */

/** the browser's install prompt (beforeinstallprompt; Chrome, Edge and Android only, so not in the DOM types) */
interface InstallPrompt extends Event {
  prompt(): Promise<void> | void;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
interface InstallState {
  done?: number;
  later?: number;
}

const S = window.STORE,
  KEY = 'procademy.install.v1',
  VISIT_KEY = 'procademy.visits.v1';
let prompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();

/** Count a new visit after half an hour away. */
const initialVisits = (() => {
  try {
    const visits = JSON.parse(localStorage.getItem(VISIT_KEY) || '{}') || {};
    if (!visits.at || Date.now() - visits.at > 30 * 60000) visits.n = (Number(visits.n) || 0) + 1;
    visits.at = Date.now();
    localStorage.setItem(VISIT_KEY, JSON.stringify(visits));
    return Number(visits.n) || 0;
  } catch {
    return 0;
  }
})();

function visits() {
  try {
    return Number(JSON.parse(localStorage.getItem(VISIT_KEY) || '{}')?.n) || initialVisits;
  } catch {
    return initialVisits;
  }
}

const state = (): InstallState => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
};
const put = (patch: InstallState) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.assign(state(), patch)));
  } catch {
    /* this visit only */
  }
};
const standalone = () =>
  !!(
    ((window as Partial<Window>).matchMedia && matchMedia('(display-mode: standalone)').matches) ||
    navigator.standalone === true
  );
const ios = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => standalone() || !!state().done;
/** can this device install Procademy right now? */
const can = () => !window.PROCADEMY_OFFLINE && !installed() && (!!prompt || ios());
function homeOffer() {
  if (visits() < 3 || state().later) return null;
  if (!can() || Object.values(S.get().days).filter((day) => day.q).length < 2) return 'waiting';
  return prompt ? 'prompt' : 'instructions';
}

const description =
  'Open practice straight from your home screen, full screen, and keep going without the internet. It’s free and takes a few seconds.';
const steps = [
  ['Tap the ', 'Share', ' button (the square with an arrow) in Safari’s toolbar.'],
  ['Scroll down and choose ', 'Add to Home Screen', '.'],
  ['Tap ', 'Add', '. Procademy then opens from its own icon.'],
] as const;
function settingsOffer() {
  if (window.PROCADEMY_OFFLINE) return '';
  if (installed())
    return `<div class="set-sub"><h3>Get the app</h3><p class="muted small">Procademy is installed on this device. Open it from your home screen or app list. Press and hold its icon for shortcuts to today’s practice, the tutor and the calculator.</p></div>`;
  if (!can())
    return `<div class="set-sub"><h3>Get the app</h3><p class="muted small">Procademy can be installed like an app, with its own icon, and it works without the internet. In Chrome or Edge, choose <b>Install</b> in the address bar or menu. On an iPhone or iPad, open this site in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.</p></div>`;
  return `<div class="set-sub install-sub" id="install-settings"><h3>Get the app</h3><p class="muted small">${description}</p>
        <div class="btn-row" style="margin-top:0">${prompt ? `<button class="btn primary sm" type="button" data-install-act="go">Install</button>` : `<button class="btn primary sm" type="button" data-install-act="how" aria-expanded="false">Show me how</button>`}</div>
        <div class="install-how" hidden><ol class="install-steps">${steps.map(([start, label, end]) => `<li>${start}<b>${label}</b>${end}</li>`).join('')}</ol></div></div>`;
}
const settingsSlot = () => `<div class="install-slot" data-install="settings">${settingsOffer()}</div>`;
function refresh() {
  document.querySelectorAll<HTMLElement>('[data-install="settings"]').forEach((el) => {
    el.innerHTML = settingsOffer();
  });
  listeners.forEach((listener) => listener());
}

function onChange(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function dismissHome() {
  put({ later: Date.now() });
  refresh();
}

async function install() {
  const p = prompt;
  if (!p) return;
  prompt = null;
  try {
    p.prompt();
    const r = await p.userChoice;
    if (r && r.outcome === 'accepted') put({ done: Date.now() });
  } catch {
    /* the browser said no */
  }
  refresh();
}
document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest?.<HTMLElement>('[data-install="settings"] [data-install-act]');
  if (!b) return;
  const what = b.dataset.installAct;
  if (what === 'go') install();
  else if (what === 'how') {
    const how = b.closest('.install-sub')!.querySelector<HTMLElement>('.install-how')!;
    how.hidden = !how.hidden;
    b.setAttribute('aria-expanded', String(!how.hidden));
  }
});
window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  prompt = ev as InstallPrompt;
  refresh();
});
window.addEventListener('appinstalled', () => {
  prompt = null;
  put({ done: Date.now() });
  refresh();
  if (window.VIEWS) VIEWS.toast('Procademy is installed. Open it from your home screen or app list.');
});

/* the page Procademy opens on (Settings › You › Open Procademy on, profile.startPage): opening the site or the app
   with no page in its address goes there; "Where I left off" is the page visited last */
function startPage(hash: string): string | null {
  if (hash && hash !== '#') return null;
  let want: unknown = null;
  try {
    want = S.get().profile.startPage;
  } catch {
    return null;
  }
  if (want === 'last') {
    const key = 'procademy.recentpages.v1' + (window.LEARNERS && LEARNERS.active ? '.' + LEARNERS.active() : '');
    try {
      const r = JSON.parse(localStorage.getItem(key) || '[]');
      want = Array.isArray(r) && r[0] && typeof r[0].h === 'string' ? r[0].h : null;
    } catch {
      want = null;
    }
  }
  return typeof want === 'string' && /^#\/[^\s<>"]+$/.test(want) && want !== '#/' ? want : null;
}
if (!/\/tests\//.test(location.pathname)) {
  const go = startPage(location.hash);
  if (go)
    try {
      history.replaceState(history.state, '', location.pathname + location.search + go);
    } catch {
      /* Home, then */
    }
}

export const INSTALL = {
  settingsSlot,
  homeOffer,
  description,
  steps,
  onChange,
  install,
  dismissHome,
  refresh,
  can,
  installed,
  startPage,
  _setPrompt: (p: InstallPrompt | null) => {
    prompt = p;
    refresh();
  },
};
window.INSTALL = INSTALL;
