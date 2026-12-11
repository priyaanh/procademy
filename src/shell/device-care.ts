/*
 * Looking after this device: a problem log to send to whoever helps with Procademy, how quickly the site starts,
 * progress that couldn't be read, storage that's full, what is kept here, and the two cards on Settings that show
 * them (Reading and access, This device).
 */
import type { Profile } from '../core/store.ts';
import { esc } from './app-notice.ts';
import { frame } from './frame.ts';

/** what the test suite reads */
type FileHook = { _lastFile?: { name: string; text: string } | null };
type Toggle = (id: string, label: string, help: string, on: boolean, keys?: string) => string;
type InstalledNavigator = Navigator & { standalone?: boolean };
type LoadFailure = EventTarget & { tagName?: string; src?: string; href?: string };

const PROBLEMS = 'procademy.problems.v1';
const SPEED = 'procademy.speed.v1';

interface Problem {
  t: number;
  kind: string;
  msg: string;
  where: string;
  page: string;
  n?: number;
}
interface Speeds {
  starts: number[];
  pages: number[];
}

export const kb = (n: number): string =>
  n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n >= 1000 ? Math.round(n / 1000) + ' KB' : n + ' bytes';

export const median = (l: number[]): number => {
  const s = l.slice().sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};

/** a file to keep (the problem log, a copy of progress) */
function saveFile(name: string, text: string, type?: string): void {
  (APP as typeof APP & FileHook)._lastFile = { name, text };
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch {
    window.VIEWS.toast('The file couldn’t be saved on this device.');
  }
}
const copyText = (text: string): Promise<boolean> =>
  navigator.clipboard && navigator.clipboard.writeText
    ? navigator.clipboard.writeText(text).then(
        () => true,
        () => false,
      )
    : Promise.resolve(false);

const problems = (): Problem[] => {
  try {
    const v = JSON.parse(localStorage.getItem(PROBLEMS) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && x.t) : [];
  } catch {
    return [];
  }
};
/** the page, without what was typed into it (a search, a shared link's data) */
const pageOf = () =>
  (location.hash || '#/')
    .replace(/^#\/(search|vs|move|family\/add|tutor\/shared|calc|graph|steps|tiles\/(?:eq|cmp))\/.+$/, '#/$1/…')
    .slice(0, 100);
function logProblem(kind: string, raw: unknown, where?: unknown): void {
  const msg = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
  if (!msg) return;
  const list = problems(),
    top = list[0];
  if (top && top.msg === msg && Date.now() - top.t < 10 * 60000) {
    top.n = (top.n || 1) + 1;
    top.t = Date.now();
  } else list.unshift({ t: Date.now(), kind, msg, where: String(where || '').slice(0, 120), page: pageOf() });
  try {
    localStorage.setItem(PROBLEMS, JSON.stringify(list.slice(0, 40)));
  } catch {
    /* no room: it isn't kept */
  }
}
function problemText(): string {
  const list = problems(),
    when = (t: number) => new Date(t).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const standalone =
    (navigator as InstalledNavigator).standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  return (
    [
      'Procademy problem log',
      `Saved: ${when(Date.now())}`,
      `Browser: ${navigator.userAgent}`,
      `Screen: ${innerWidth} × ${innerHeight}${standalone ? ', installed app' : ''}${window.PROCADEMY_OFFLINE ? ', offline file' : ''}; online: ${navigator.onLine !== false ? 'yes' : 'no'}`,
      '',
    ]
      .concat(
        list.length
          ? list.map(
              (p, k) =>
                `${k + 1}. ${when(p.t)} · ${p.kind}${(p.n || 0) > 1 ? ` (${p.n} times)` : ''} · ${p.page}\n   ${p.msg}${p.where ? ` (${p.where})` : ''}`,
            )
          : ['No problems noticed.'],
      )
      .join('\n') + '\n'
  );
}

/** a problem log kept on this device, to send to whoever helps with Procademy */
function installProblemLog(): void {
  APP.logProblem = logProblem;
  window.addEventListener(
    'error',
    (ev) => {
      if (ev.message) {
        logProblem(
          'error',
          ev.message,
          `${String(ev.filename || '')
            .split('/')
            .slice(-2)
            .join('/')}:${ev.lineno || 0}`,
        );
        return;
      }
      const el = ev.target as LoadFailure | null;
      if (el && el !== window && /^(SCRIPT|LINK)$/.test(String(el.tagName)))
        logProblem(
          'load',
          'A file didn’t load: ' +
            String(el.src || el.href || '')
              .split('/')
              .slice(-2)
              .join('/'),
        );
    },
    true,
  );
  window.addEventListener('unhandledrejection', (ev) => {
    const r: unknown = ev.reason;
    if (r != null) {
      const m = (r as { message?: unknown }).message;
      logProblem('error', m ? m : String(r));
    }
  });
  const ce = console.error;
  console.error = function (...args: unknown[]) {
    try {
      logProblem(
        'error',
        args.map((x) => (x && (x as { message?: unknown }).message) || (typeof x === 'string' ? x : '')).join(' '),
      );
    } catch {
      /* fine */
    }
    return ce.apply(console, args);
  };
  APP.problemText = problemText;
}

/** how quickly Procademy starts, and opens a page, on this device */
function installSpeed(): () => string {
  const speedGet = (): Speeds => {
    try {
      const v = JSON.parse(localStorage.getItem(SPEED) || '{}');
      return { starts: Array.isArray(v.starts) ? v.starts : [], pages: Array.isArray(v.pages) ? v.pages : [] };
    } catch {
      return { starts: [], pages: [] };
    }
  };
  const speedPut = (k: keyof Speeds, ms: number) => {
    const v = speedGet();
    v[k] = [Math.round(ms)].concat(v[k]).slice(0, k === 'starts' ? 10 : 20);
    try {
      localStorage.setItem(SPEED, JSON.stringify(v));
    } catch {
      /* fine */
    }
  };
  let startMs = 0;
  const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));
  afterPaint(() => {
    startMs = performance.now();
    if (!document.hidden && startMs < 30000) speedPut('starts', startMs);
  }); // a tab opened out of sight isn't a start time
  window.addEventListener('hashchange', (ev) => {
    const t0 = ev.timeStamp || performance.now();
    afterPaint(() => {
      const ms = performance.now() - t0;
      if (ms > 0 && ms < 20000) speedPut('pages', ms);
    });
  });
  function speedText(): string {
    const v = speedGet(),
      secs = (ms: number) =>
        (ms / 1000).toFixed(1).replace(/\.0$/, '') + (Math.round(ms / 100) === 10 ? ' second' : ' seconds');
    const now = startMs || v.starts[0]!,
      usual = median(v.starts.slice(1)),
      page = median(v.pages);
    return `Ready ${secs(now)} after opening this time${v.starts.length > 2 ? `; usually ${secs(usual)}` : ''}.${page ? ` A page opens in about ${Math.max(10, Math.round(page / 10) * 10)} ms.` : ''}`;
  }
  APP.speedText = speedText;
  return speedText;
}

/** progress that couldn't be read, and storage that's full */
function installStorageNotes(): void {
  const S = window.STORE,
    V = window.VIEWS;
  function exportCopy() {
    saveFile(`procademy-backup-${S.today()}.json`, S.exportJSON(), 'application/json');
  }
  const rec = S.recovered && S.recovered();
  if (rec) {
    const when = rec.from
      ? new Date(rec.from).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
      : '';
    logProblem(
      'storage',
      rec.from
        ? `Progress couldn’t be read; went back to the copy from ${when}`
        : 'Progress couldn’t be read and there was no copy',
    );
    APP.notice(
      rec.from
        ? `Your progress on this device couldn’t be read, so Procademy went back to the copy kept on ${when}. Anything after that may be missing.`
        : 'Your progress on this device couldn’t be read, so Procademy started fresh. If you saved a copy, you can load it in Settings.',
      {
        id: 'recover-note',
        actions: [
          [
            'Open Settings',
            (bar) => {
              bar.remove();
              location.hash = '#/settings';
            },
          ],
        ],
      },
    );
  }
  function fullNote(on: boolean) {
    const old = document.getElementById('full-note');
    if (!on) {
      if (old) {
        old.remove();
        V.toast('Your progress is being saved again.');
      }
      return;
    }
    logProblem('storage', 'Storage full: progress couldn’t be saved');
    APP.notice(
      'This device’s storage is full, so new progress isn’t being saved yet (it’s kept while this page is open). Free up space, or save a copy to keep it safe.',
      {
        id: 'full-note',
        ok: 'Later',
        actions: [
          [
            'Free up space',
            (bar) => {
              S.freeUp();
              if (S.isFull()) {
                bar.remove();
                location.hash = '#/settings';
                setTimeout(() => {
                  const d = document.getElementById('device-card');
                  if (d) d.scrollIntoView({ block: 'start' });
                }, 120);
              }
            },
          ],
          ['Save a copy', () => exportCopy()],
        ],
      },
    );
  }
  if (S.onFull) {
    S.onFull(fullNote);
    if (S.isFull()) fullNote(true);
  }
}

/** everything this site keeps on the device, the offline copy of its files included (an estimate), or 0 */
async function allStorage(): Promise<number> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      return (e && e.usage) || 0;
    }
  } catch {
    /* not told */
  }
  return 0;
}
/** old copies of the site's files left by an update: removed by Free up space (the service worker keeps the newest) */
async function oldOffline(): Promise<number> {
  if (!window.caches || !caches.keys) return 0;
  try {
    const v = (await caches.keys()).map((k) => /^procademy-v(\d+)$/.exec(k)).filter((m): m is RegExpExecArray => !!m),
      top = Math.max(0, ...v.map((m) => Number(m[1])));
    const old = v.filter((m) => Number(m[1]) < top).map((m) => m[0]);
    await Promise.all(old.map((k) => caches.delete(k)));
    return old.length;
  } catch {
    return 0;
  }
}

/** the two cards on Settings, Reading and access and This device: returns what puts them on Settings after it
    draws */
function installSettingsCards(speedText: () => string): () => void {
  const S = window.STORE,
    V = window.VIEWS;
  const seg = V._h.setSeg,
    toggle = (V._h as typeof V._h & { setToggle: Toggle }).setToggle;
  function storeText() {
    const u = S.usage ? S.usage() : [],
      total = u.reduce((a, x) => a + x.size, 0);
    return {
      total,
      line: `Procademy keeps ${kb(total)} here.`,
      list: u.map((x) => `<li><span>${esc(x.label)}</span><b>${kb(x.size)}</b></li>`).join(''),
    };
  }
  function accessHtml() {
    const p = S.get().profile;
    return `<section class="card set-card" id="access-card"><h2>Reading and access</h2>
        ${seg(
          'ac-lines',
          'Line spacing',
          'More room between the lines of text',
          [
            ['normal', 'Normal'],
            ['more', 'More'],
            ['most', 'Most'],
          ],
          p.lineSpace || 'normal',
        )}
        ${seg(
          'ac-words',
          'Word spacing',
          'More room between words',
          [
            ['normal', 'Normal'],
            ['more', 'More'],
            ['most', 'Most'],
          ],
          p.wordSpace || 'normal',
        )}
        ${toggle('ac-ruler', 'Reading ruler', 'A band that follows the pointer, or the keyboard, to keep your place', !!p.ruler)}
        ${toggle('ac-simple', 'Lessons in simpler words', 'Hard words get a short meaning, and long sentences are split in two', !!p.simpleWords)}
        ${toggle('ac-calm', 'Fewer extras on screen', 'Hides the streak, points and badges, tips, pop-ups and the week in review', !!p.calm)}
        ${toggle('ac-focus', 'Bigger focus outline', 'A thick outline shows where the keyboard is', !!p.focusRing)}
        ${seg(
          'ac-time',
          'Time limits',
          'For timed quizzes and the warm-up',
          [
            ['normal', 'As set'],
            ['more', 'More time'],
            ['double', 'Twice as long'],
            ['off', 'Off'],
          ],
          p.timeLimits || 'normal',
        )}
        <div class="set-foot ac-links"><a class="btn sm ghost" href="#/help/keyboard">Using the keyboard</a><a class="btn sm ghost" href="#/help/access">Accessibility</a></div></section>`;
  }
  function deviceHtml() {
    const st = storeText(),
      n = problems().length,
      dmg = S.damaged && S.damaged();
    return `<div class="set-sub" id="device-card" data-find data-k="speed storage space full problem log error slow"><h3>Speed and storage</h3>
        <div class="set-row"><div class="set-text"><span class="set-label">Speed</span><span class="set-help" id="dv-speed">${esc(speedText())}</span></div></div>
        <div class="set-row"><div class="set-text"><span class="set-label">Storage</span><span class="set-help" id="dv-store">${esc(st.line)}</span>
          <details class="dv-what"><summary>What’s kept</summary><ul class="dv-list" id="dv-list">${st.list}</ul></details></div>
          <button type="button" class="btn sm" id="dv-free">Free up space</button></div>
        <div class="set-row"><div class="set-text"><span class="set-label">Problem log</span><span class="set-help" id="dv-log">${n ? `${n === 1 ? 'One problem' : `${n} problems`} noticed. Save or copy the log to send it to whoever helps you with Procademy.` : 'No problems noticed on this device.'}</span></div>
          <span class="btn-row dv-acts">${n ? '<button type="button" class="btn sm" id="dv-log-save">Save as a file</button><button type="button" class="btn sm" id="dv-log-copy">Copy</button><button type="button" class="btn sm ghost" id="dv-log-clear">Clear</button>' : ''}${dmg ? '<button type="button" class="btn sm" id="dv-damaged">Save the progress that couldn’t be read</button>' : ''}</span></div>
      </div>`;
  }
  function wireAccess(card: Element) {
    const onSeg = (id: string, fn: (v: string | undefined) => void) => {
      const g = card.querySelector('#' + id)!;
      g.addEventListener('click', (ev) => {
        const b = (ev.target as Element).closest<HTMLElement>('[data-v]');
        if (!b) return;
        g.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        fn(b.dataset.v);
      });
    };
    const set = (patch: Partial<Profile>) => {
      S.setProfile(patch);
      APP.applyPrefs();
    };
    onSeg('ac-lines', (v) => set({ lineSpace: v === 'normal' ? null : v }));
    onSeg('ac-words', (v) => set({ wordSpace: v === 'normal' ? null : v }));
    onSeg('ac-time', (v) => {
      set({ timeLimits: v === 'normal' ? null : v } as Partial<Profile>);
      V.toast(
        v === 'off'
          ? 'Timed quizzes and the warm-up have no time limit now.'
          : v === 'normal'
            ? 'Time limits are as set.'
            : `Timed quizzes and the warm-up give ${v === 'more' ? 'half as much time again' : 'twice as long'} now.`,
      );
    });
    [
      ['ac-ruler', 'ruler'],
      ['ac-simple', 'simpleWords'],
      ['ac-calm', 'calm'],
      ['ac-focus', 'focusRing'],
    ].forEach(([id, k]) =>
      card
        .querySelector('#' + id)!
        .addEventListener('change', (ev) =>
          set({ [k!]: (ev.target as HTMLInputElement).checked || null } as Partial<Profile>),
        ),
    );
  }
  function wireDevice(card: Element) {
    const redraw = () => {
      const fresh = document.createElement('div');
      fresh.innerHTML = deviceHtml();
      const c2 = fresh.firstElementChild!;
      card.replaceWith(c2);
      wireDevice(c2);
      return c2;
    };
    card.querySelector('#dv-free')!.addEventListener('click', async () => {
      const n = S.freeUp(),
        old = await oldOffline();
      const c2 = redraw();
      V.toast(
        n || old
          ? `Freed ${kb(n)}${old ? ' and an old copy of the site' : ''}. Your progress, copies, chats and drawings are kept.`
          : 'Nothing to clear: only your own things are kept here.',
      );
      const b = c2.querySelector<HTMLElement>('#dv-free');
      if (b) b.focus();
    });
    const lc = card.querySelector('#dv-log-copy'),
      ls = card.querySelector('#dv-log-save'),
      lx = card.querySelector('#dv-log-clear'),
      dm = card.querySelector('#dv-damaged');
    if (ls) ls.addEventListener('click', () => saveFile(`procademy-problems-${S.today()}.txt`, problemText()));
    if (lc)
      lc.addEventListener('click', () =>
        copyText(problemText()).then((ok) =>
          V.toast(
            ok
              ? 'The problem log is copied. Paste it into a message.'
              : 'It couldn’t be copied here. Use Save as a file instead.',
          ),
        ),
      );
    if (lx)
      lx.addEventListener('click', () => {
        try {
          localStorage.removeItem(PROBLEMS);
        } catch {
          /* fine */
        }
        const b = redraw().querySelector<HTMLElement>('#dv-free');
        if (b) b.focus();
        V.toast('The problem log is cleared.');
      });
    if (dm)
      dm.addEventListener('click', () => {
        const d = S.damaged();
        if (d) saveFile(`procademy-unreadable-${S.today()}.txt`, d.text);
      });
    allStorage().then((n) => {
      const st = storeText(),
        el = card.querySelector('#dv-store');
      if (el && el.isConnected && n > st.total * 1.5 && n > 1e6)
        el.textContent = `${st.line} With the offline copy of the site, about ${kb(n)} in all.`;
    });
  }
  /** Settings draws itself again now and then (a reading font, a copy loaded): the cards come back each time */
  return function settingsCards() {
    const main = frame.main;
    if (frame.here.path !== '/settings' || main.querySelector('#access-card')) return;
    const grid = main.querySelector('.settings-grid'),
      look = main.querySelector('#theme');
    if (!grid) return;
    const after = (look && (look.closest('.set-col > .card') || look.closest('.settings-grid > .card'))) || null; // under Look, in its column
    const box = document.createElement('div');
    box.innerHTML = accessHtml() + deviceHtml();
    const [acc, dev] = [...box.children] as [Element, Element];
    if (after) after.after(acc);
    else (grid.querySelector('.set-col') || grid).prepend(acc);
    const own = main.querySelector('#set-device'),
      off = main.querySelector('#offline-card'); // a part of Settings' own This device card
    if (off && own && own.contains(off)) off.after(dev);
    else if (own) own.appendChild(dev);
    else {
      const c = document.createElement('section');
      c.className = 'card set-card';
      c.innerHTML = '<h2>This device</h2>';
      c.appendChild(dev);
      grid.appendChild(c);
    }
    wireAccess(acc);
    wireDevice(dev);
  };
}

/** returns what puts the two cards on Settings after it draws */
export function installDeviceCare(): { settingsCards: () => void } {
  installProblemLog();
  const speedText = installSpeed();
  installStorageNotes();
  return { settingsCards: installSettingsCards(speedText) };
}
