/* Check the tutor (#/tutor/check). When the tutor is slow or doesn't answer, often on a school or office
   network, this finds out which of its parts can be reached from here and says what to do about the rest.

   Nothing runs until Run the check is pressed. It then sends one tiny test question to each free AI service that
   is switched on (TUTOR.probe, the way the tutor itself sends questions), asks the model download sites whether
   they answer, and looks at this device: its graphics chip (WebGPU), the models already downloaded, and the
   browser's own model. Nothing about the learner is sent. Copy the results gives the same report as text, to send
   to a parent or a school's IT team.

   Tests replace CHECK.device (the graphics chip) and CHECK.loadLib (the model library), and TUTOR.fetch. */

type Tone = 'ok' | 'warn' | 'bad' | 'none';
/** one check's answer */
interface Status {
  tone: Tone;
  text: string;
  /** addresses blocked here */
  hosts?: string[];
  ms?: number;
  busy?: boolean;
  off?: boolean;
  have?: boolean;
  later?: boolean;
}
type Results = Record<'gpu' | 'lib' | 'dl' | 'have' | 'builtin', Status> & Record<string, Status>;
interface Verdict {
  tone: Tone;
  title: string;
  text: string;
  settings?: boolean;
}
interface Row {
  k: string;
  group: 'cloud' | 'device';
  name: string;
  what: string;
  addr?: boolean;
}
interface Late {
  late: true;
}

const T = window.TUTOR,
  V = window.VIEWS,
  M = window.M;
const esc = M.esc;
const icon = (n: string, s?: number) => (window.ICONS ? ICONS.svg(n, s || 20) : '');
const WAIT = 20; // seconds a service has to send its first word
const SLOW = 8000; // a first word later than this (ms) is slow
const LIGHT = T.MODELS.find((m) => /0\.6B/.test(m.id)) || T.MODELS[0]!;
/** Procademy's own copy of the small model (TUTOR.home), which the tutor downloads at school */
const OWN = () => T.home + LIGHT.id + '/resolve/main/';
const host = (u: string) => new URL(u).host;

/** what is checked, in the order shown */
const rows = (): Row[] => [
  ...T.PROVIDERS.map((p): Row => ({ k: p.id, group: 'cloud', name: p.name, what: host(p.url), addr: true })),
  { k: 'gpu', group: 'device', name: 'Graphics chip', what: 'WebGPU, which runs the tutor on this device' },
  { k: 'lib', group: 'device', name: 'Model library', what: 'Procademy’s copy, ' + host(T.LIB), addr: true },
  { k: 'dl', group: 'device', name: 'Model download', what: 'Procademy’s copy, ' + host(T.home), addr: true },
  { k: 'have', group: 'device', name: 'Downloaded models', what: 'Kept on this device after the first download' },
  { k: 'builtin', group: 'device', name: 'The browser’s own model', what: 'Built into some versions of Chrome' },
];
const TONE_ICON: Record<Tone, string> = { ok: 'check', warn: 'timer', bad: 'cross', none: 'info' };

/** a promise, or { late: true } after so many seconds */
const timed = <R>(p: Promise<R>, seconds: number) =>
  Promise.race([p, new Promise<Late>((r) => setTimeout(() => r({ late: true }), seconds * 1000))]);
/** can this address be reached? { ok, status, late, ms } */
async function reach(
  url: string,
  method?: string,
): Promise<{ ok: boolean; status?: number; late?: boolean; ms: number }> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    if (ctrl) ctrl.abort();
  }, 15000);
  const t0 = Date.now();
  try {
    const res = await T.fetch(url, {
      method: method || 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    });
    return { ok: res.ok, status: res.status, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, late, ms: Date.now() - t0 };
  } finally {
    clearTimeout(timer);
    if (ctrl) ctrl.abort(); // only the answer matters, not the file
  }
}
const secs = (ms: number) => (ms / 1000).toFixed(1) + ' s';

/* ---------- each check: { tone: ok | warn | bad | none, text, hosts (blocked here), ms } ---------- */
async function cloud(p: { id: string; url: string }): Promise<Status> {
  const r = await T.probe(p.id, WAIT);
  const h = [host(p.url)];
  if (r.state === 'ok')
    return r.ms! > SLOW
      ? { tone: 'warn', text: `Works, but slowly: first word in ${secs(r.ms!)}`, ms: r.ms }
      : { tone: 'ok', text: `Works: first word in ${secs(r.ms!)}`, ms: r.ms };
  if (r.state === 'busy') return { tone: 'warn', text: 'Reachable, but busy right now', busy: true };
  if (r.state === 'key') return { tone: 'warn', text: 'Reachable, but it now asks for a key', busy: true };
  if (r.state === 'error')
    return {
      tone: 'warn',
      text: r.empty ? 'Reachable, but its reply was empty' : `Reachable, but it had a problem (error ${r.status})`,
      busy: true,
    };
  if (r.state === 'off') return { tone: 'none', text: 'Switched off in the tutor’s settings', off: true };
  if (r.state === 'timeout')
    return { tone: 'bad', text: `No reply within ${WAIT} seconds: busy, or quietly blocked`, hosts: h };
  return {
    tone: 'bad',
    text: r.page ? 'Blocked: the network showed its own page instead' : 'Blocked or unreachable from here',
    hosts: h,
  };
}
async function gpu(): Promise<Status> {
  let s: string;
  if (CHECK.device) s = await CHECK.device();
  else if (typeof navigator === 'undefined' || !navigator.gpu) s = 'none';
  else {
    try {
      const a = await timed(navigator.gpu.requestAdapter(), 10);
      s = a && !(a as Partial<Late>).late ? 'ok' : 'off';
    } catch (e) {
      s = 'off';
    }
  }
  if (s === 'ok') return { tone: 'ok', text: 'Ready' };
  return { tone: 'bad', text: s === 'none' ? 'This browser can’t use it' : 'Turned off, or too old for the tutor' };
}
let lib: Awaited<ReturnType<typeof T.loadLib>> | null = null;
async function library(): Promise<Status> {
  const t0 = Date.now();
  let r: (NonNullable<typeof lib> & Partial<Late>) | Late | null;
  try {
    r = await timed(CHECK.loadLib(), WAIT);
  } catch (e) {
    r = null;
  }
  lib = r && !r.late ? r : null;
  if (lib) return { tone: 'ok', text: 'Ready', ms: Date.now() - t0 };
  // the tutor tries Procademy's copy, then jsDelivr's: both failed
  const hosts = [host(T.LIB), host(T.LIB_CDN)];
  return r && r.late
    ? { tone: 'bad', text: `No reply within ${WAIT} seconds`, hosts }
    : { tone: 'bad', text: 'Blocked or unreachable from here', hosts };
}
async function download(): Promise<Status> {
  const [config, files, program] = await Promise.all([
    reach(OWN() + 'mlc-chat-config.json'),
    reach(OWN() + 'params_shard_0.bin', 'HEAD'),
    reach(T.home + 'libs/Qwen3-0.6B-q4f16_1_cs1k-webgpu.wasm', 'HEAD'),
  ]);
  if (![config, files, program].some((r) => r.status))
    return { tone: 'bad', text: 'Blocked or unreachable from here', hosts: [host(T.home)] };
  // a filter that lets the small settings file through but stops the model's large files
  if ([config, files, program].some((r) => !r.status))
    return { tone: 'bad', text: 'Its large files are blocked here', hosts: [host(T.home)] };
  const bad = [config, files, program].find((r) => !r.ok);
  if (bad) return { tone: 'warn', text: `Reachable, but a file didn’t come (error ${bad.status})` };
  return { tone: 'ok', text: 'Reachable' };
}
async function have(): Promise<Status> {
  if (!lib) return { tone: 'none', text: 'Can’t tell without the model library' };
  const got: string[] = [];
  for (const m of T.MODELS) if (await T.isCached(m.id)) got.push(m.name);
  if (!got.length) return { tone: 'none', text: 'None yet' };
  return {
    tone: 'ok',
    text:
      (got.length > 1 ? got.slice(0, -1).join(', ') + ' and ' + got[got.length - 1] + ' are' : got[0] + ' is') +
      ' on this device',
    have: true,
  };
}
async function builtin(): Promise<Status> {
  const s = await T.builtinState();
  if (s === 'available') return { tone: 'ok', text: 'Ready' };
  if (s === 'downloadable' || s === 'downloading')
    return { tone: 'none', text: 'Can download in the tutor’s settings', later: true };
  return { tone: 'none', text: 'Not in this browser' };
}

/* ---------- what it all means ---------- */
const SETTINGS = 'the tutor’s settings';
function verdict(R: Results, offline: boolean): Verdict {
  const cl = T.PROVIDERS.map((p) => R[p.id]!);
  const works = cl.filter((r) => r.tone === 'ok' || (r.ms && r.tone === 'warn'));
  const fastest = works.length ? Math.min(...works.map((r) => r.ms!)) : 0;
  const allOff = cl.every((r) => r.off);
  const busy = cl.some((r) => r.busy);
  const gpuOk = R.gpu.tone === 'ok',
    libOk = R.lib.tone === 'ok',
    dlOk = R.dl.tone === 'ok',
    haveAny = !!R.have.have,
    own = R.builtin.tone === 'ok';
  const deviceNow = (gpuOk && libOk && (haveAny || dlOk)) || own,
    deviceLater = !deviceNow && gpuOk,
    ready = haveAny || own;
  // Unlimited mode (on by default) is what lets this device answer when the cloud can't: say whether it's on
  const on = !!(window.TUTORUI && TUTORUI.unlimitedOn && TUTORUI.unlimitedOn());
  const size = `${esc(LIGHT.size)} on a phone or most Chromebooks, about 1 GB on other computers`;
  const deviceTip = deviceNow
    ? ready
      ? on
        ? ' This device can also run the tutor itself, and it’s ready: Unlimited mode is on, so this device answers whenever the cloud is slow or busy.'
        : ` This device can also run the tutor itself, and it’s ready: turn on Unlimited mode in ${SETTINGS}, and this device answers whenever the cloud is slow or busy.`
      : on
        ? ` This device can also run the tutor itself, which never waits: Unlimited mode is on, so it sets itself up while you use the tutor (${size}, once).`
        : ` This device can also run the tutor itself, which never waits: turn on Unlimited mode in ${SETTINGS} (${size}, once).`
    : deviceLater
      ? ` This device can run the tutor itself, but its download is blocked on this network. At home, ${on ? 'use the tutor once with Unlimited mode on' : `turn on Unlimited mode in ${SETTINGS}`} and let it download; after that it answers here too.`
      : '';
  if (offline)
    return {
      tone: 'bad',
      title: 'This device is offline',
      text: `The tutor needs the internet, unless it’s already on this device.${haveAny ? ' A model is downloaded here, so keep Unlimited mode on in ' + SETTINGS + '.' : ''} Connect, then run the check again.`,
    };
  if (works.length && fastest <= SLOW)
    return {
      tone: 'ok',
      title: 'The free cloud tutor works here',
      text: `It started answering in ${secs(fastest)}. If it was slow before, the free services were busy for a moment: many people share them, so busy times are slower.${deviceTip}`,
      settings: deviceNow || deviceLater,
    };
  if (works.length)
    return {
      tone: 'warn',
      title: 'The free cloud tutor works here, but slowly',
      text: `Its first word took ${secs(fastest)}. The free services are shared, so they slow down at busy times.${deviceTip}`,
      settings: deviceNow || deviceLater,
    };
  if (allOff)
    return {
      tone: 'warn',
      title: 'The free cloud services are switched off',
      text: `Turn one on in ${SETTINGS}.${deviceTip}`,
      settings: true,
    };
  if (busy)
    return {
      tone: 'warn',
      title: 'The free cloud services are busy right now',
      text: `They can be reached from here, but had no free slot. Try again in a minute.${deviceTip}`,
      settings: deviceNow || deviceLater,
    };
  if (deviceNow)
    return {
      tone: 'warn',
      title: 'The cloud tutor is blocked here, but this device can run it',
      text: ready
        ? on
          ? 'It’s already downloaded and Unlimited mode is on, so this device answers when the cloud can’t.'
          : `It’s already downloaded: turn on Unlimited mode in ${SETTINGS}, and this device answers when the cloud can’t.`
        : on
          ? `Unlimited mode is on, so it sets itself up while you use the tutor (${size}, once), then works here without these services.`
          : `Turn on Unlimited mode in ${SETTINGS}. It downloads once (${size}), then works here without these services.`,
      settings: true,
    };
  if (deviceLater)
    return {
      tone: 'warn',
      title: 'The cloud tutor is blocked here. Set it up at home',
      text: `This device can run the tutor itself, but the download is blocked on this network too. At home, ${on ? 'use the tutor once with Unlimited mode on' : `turn on Unlimited mode in ${SETTINGS}`} and let it download; after that it works here without these services.`,
      settings: true,
    };
  return {
    tone: 'bad',
    title: 'The tutor can’t run on this network',
    text: 'The free AI services are blocked here, and this browser can’t run the tutor on the device. Lessons, practice and math words all still work. To use the tutor here, ask the school’s IT team to allow the addresses below.',
  };
}

/* ---------- the page ---------- */
let root: HTMLElement | null = null,
  last: { at: number; results: Results; verdict: Verdict; hosts: string[] } | null = null,
  running = false;
const rowHtml = (r: Row, s: Status | 'wait' | null | undefined) =>
  `<li class="tc-row" data-k="${r.k}" data-tone="${s === 'wait' ? 'wait' : s ? s.tone : 'idle'}">
      <span class="tc-ic" aria-hidden="true">${s === 'wait' ? '<span class="tc-spin"></span>' : s ? icon(TONE_ICON[s.tone], 22) : '<span class="tc-dot"></span>'}</span>
      <span class="tc-name"><b>${esc(r.name)}</b><span class="tiny muted">${esc(r.what)}</span></span>
      <span class="tc-status small">${s === 'wait' ? 'Checking…' : s ? esc(s.text) : 'Not checked yet'}</span></li>`;
function groupsHtml(state: Results | null | undefined) {
  const all = rows(),
    list = (g: Row['group']) =>
      all
        .filter((r) => r.group === g)
        .map((r) => rowHtml(r, state && (state[r.k] || 'wait')))
        .join('');
  return `<section class="card tc-group" aria-labelledby="tc-cloud"><h2 id="tc-cloud">Free cloud tutor</h2><p class="small muted">The tutor’s usual way: free AI services on the internet. Nothing to download.</p><ul class="tc-list">${list('cloud')}</ul></section>
      <section class="card tc-group" aria-labelledby="tc-device"><h2 id="tc-device">Tutor on this device</h2><p class="small muted">Unlimited mode: the tutor runs on this device after a one-time download, with no waiting, offline too.</p><ul class="tc-list">${list('device')}</ul></section>`;
}
const INTRO =
  'It takes up to half a minute. It sends one short test message (“Reply with one word: ready”) to each free AI service that’s switched on, and asks the download sites whether they answer. Nothing about you is sent.';
function verdictHtml() {
  if (running)
    return `<div class="tc-v-ic" aria-hidden="true"><span class="tc-spin big"></span></div><div class="tc-v-body"><h2 id="tc-v-title">Checking what works here…</h2><p>${INTRO}</p></div>`;
  if (!last)
    return `<div class="tc-v-ic" aria-hidden="true">${icon('search', 26)}</div><div class="tc-v-body"><h2 id="tc-v-title">Find out what works here</h2><p>${INTRO}</p>
        <div class="btn-row"><button type="button" class="btn primary" id="tc-run">Run the check</button></div></div>`;
  const v = last.verdict,
    hosts = last.hosts;
  return `<div class="tc-v-ic" data-tone="${v.tone}" aria-hidden="true">${icon(TONE_ICON[v.tone], 26)}</div><div class="tc-v-body"><h2 id="tc-v-title">${esc(v.title)}</h2><p>${v.text}</p>
      ${
        hosts.length
          ? `<div class="tc-hosts"><p class="small"><b>Blocked on this network</b>, for the school’s IT team: the tutor needs ${hosts.length === 1 ? 'this address' : 'these addresses'}. It sends the learner’s question and the problem on screen, never a name or an account.</p><ul>${hosts.map((h) => `<li><code>${esc(h)}</code></li>`).join('')}</ul></div>`
          : ''
      }
      <div class="btn-row"><button type="button" class="btn primary" id="tc-run">Run the check again</button><button type="button" class="btn" id="tc-copy">Copy the results</button>${v.settings ? '<button type="button" class="btn" id="tc-settings">Open the tutor’s settings</button>' : ''}
        <span class="tiny muted tc-when">Checked ${esc(new Date(last.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</span></div></div>`;
}
const say = (t: string) => {
  const s = root && root.querySelector('#tc-say');
  if (s) s.textContent = t;
};
function draw(state?: Results) {
  if (!root || !root.isConnected) return;
  const v = root.querySelector<HTMLElement>('.tc-verdict')!;
  v.innerHTML = verdictHtml();
  v.dataset.tone = running ? 'wait' : last ? last.verdict.tone : 'idle';
  root.querySelector('.tc-groups')!.innerHTML = groupsHtml(state || (last && last.results));
  wire();
}
function wire() {
  const on = (id: string, fn: () => void) => {
    const b = root!.querySelector(id);
    if (b) b.addEventListener('click', fn);
  };
  on('#tc-run', () => run());
  on('#tc-copy', async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text());
      ok = true;
    } catch (e) {
      ok = false;
    }
    V.toast(ok ? 'Copied the results' : 'This browser didn’t allow copying. The results are on this page.');
  });
  on('#tc-settings', () => {
    if (window.TUTORUI && TUTORUI.showSettings) TUTORUI.showSettings();
  });
}

/** run every check at once; each row fills in as its answer comes */
async function run(): Promise<typeof last | undefined> {
  if (running) return;
  running = true;
  lib = null;
  const state = {} as Results;
  draw(state);
  say('Checking what works here. This takes up to half a minute.');
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const put = (k: string, r: Status) => {
    state[k] = r;
    if (!root || !root.isConnected) return;
    const li = root.querySelector(`.tc-row[data-k="${k}"]`),
      def = rows().find((x) => x.k === k);
    if (li && def) li.outerHTML = rowHtml(def, r);
  };
  const job = (k: string, fn: () => Promise<Status>) =>
    fn().then(
      (r) => put(k, r),
      () => put(k, { tone: 'bad', text: 'The check itself failed. Run it again.' }),
    );
  await Promise.all([
    ...T.PROVIDERS.map((p) => job(p.id, () => cloud(p))),
    job('gpu', gpu),
    job('lib', library).then(() => job('have', have)),
    job('dl', download),
    job('builtin', builtin),
  ]);
  const hosts = [...new Set(([] as string[]).concat(...Object.values(state).map((r) => r.hosts || [])))];
  last = { at: Date.now(), results: state, verdict: verdict(state, offline), hosts };
  running = false;
  draw();
  say('Check finished. ' + last.verdict.title + '.');
  // the Run button was redrawn while checking: give keyboard users their place back
  const b = root && root.isConnected && root.querySelector<HTMLElement>('#tc-run');
  if (b && (!document.activeElement || document.activeElement === document.body)) b.focus();
  return last;
}

/** the results as plain text, to paste into a message */
function text(): string {
  if (!last) return '';
  const r = last.results;
  return [
    'Procademy tutor check, ' + new Date(last.at).toLocaleString(),
    'Result: ' + last.verdict.title,
    '',
    ...rows().map((x) => `${x.name}${x.addr ? ` (${x.what})` : ''}: ${r[x.k] ? r[x.k]!.text : 'not checked'}`),
    ...(last.hosts.length ? ['', 'Blocked here: ' + last.hosts.join(', ')] : []),
    '',
    'Browser: ' + (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
  ].join('\n');
}

function page(el: HTMLElement) {
  root = el;
  el.innerHTML = `<div class="tcheck"><div class="crumbs"><a href="#/tutor">Tutor</a> › <span>Check the tutor</span></div>
      <h1>Check the tutor</h1>
      <p class="muted tc-lead">Is the tutor slow, or not answering, on a school or office network? This check finds out which parts of the tutor work here, and what to do about the rest.</p>
      <section class="card tc-verdict" aria-labelledby="tc-v-title"></section>
      <p class="visually-hidden" role="status" id="tc-say"></p>
      <div class="tc-groups"></div></div>`;
  draw();
  if (V._h && V._h.tutorCtx) V._h.tutorCtx(null);
}

const CHECK = {
  page,
  run,
  text,
  verdict,
  last: () => last,
  /** tests: async () => 'ok' | 'none' | 'off' for the graphics chip */
  device: null as (() => Promise<'ok' | 'none' | 'off'>) | null,
  /** the model library (WebLLM), as the tutor loads it */
  loadLib: () => T.loadLib(),
};
export const TUTORCHECK = CHECK;
window.TUTORCHECK = TUTORCHECK;
