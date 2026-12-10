/* Headless Chrome for the parity checks, over the DevTools protocol, with the page made repeatable before any of
   its own code runs: a clock that stands still (moved only on purpose), seeded randomness, UTC, en-US, reduced
   motion, no network beyond the local server, and saved data put in place on first load. The same addresses then give the same pages every run. */
'use strict';
const { spawn } = require('child_process');
const { chromeProfile } = require('../chrome-profile');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Wednesday 14 October 2026, 15:30 UTC: an afternoon in term time */
const NOW = Date.UTC(2026, 9, 14, 15, 30);

/** runs in the page before anything else; `data` is { key: string } for localStorage, put there once per tab */
function freezeScript(now, data) {
  return `(() => {
    const Real = Date;
    let now = ${now};
    class Frozen extends Real {
      constructor(...a) { if (a.length) super(...a); else super(now); }
      static now() { return now; }
    }
    Frozen.parse = Real.parse; Frozen.UTC = Real.UTC;
    globalThis.Date = Frozen;
    try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (e) { /* not there */ }
    // how long things take on this computer (the start time Settings shows) reads the same every run
    const startedAt = 480;
    performance.now = () => startedAt;
    let seed = 0x5eed;
    Math.random = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    globalThis.__parity = { setNow(t) { now = t; }, advance(ms) { now += ms; }, now: () => now,
      // a page's random numbers start from its own address, so a timer elsewhere drawing one can't shift them
      reseed(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } seed = h; } };
    try {
      if (!sessionStorage.getItem('parity-seeded')) {
        localStorage.clear();
        const data = ${JSON.stringify(data || {})};
        for (const k of Object.keys(data)) localStorage.setItem(k, data[k]);
        sessionStorage.setItem('parity-seeded', '1');
      }
    } catch (e) { /* storage off: the page runs with nothing saved */ }
  })();`;
}

// a port nothing is listening on, so this Chrome can't be mistaken for one left over from a check before it
const freePort = () =>
  new Promise((res, rej) => {
    const srv = require('net').createServer();
    srv.unref();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => res(port));
    });
  });

async function launch({ width = 1280, height = 900, data, now = NOW, dark = false } = {}) {
  const port = await freePort();
  const profile = chromeProfile();
  const flags = [
    profile.flag,
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--font-render-hinting=none',
    '--remote-debugging-port=' + port,
    `--window-size=${width},${height}`,
    // nothing outside this computer: no CDN libraries, AI services or sign-in, so a page never depends on the network
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    // a mouse that hovers, on every computer (headless Chrome on Linux reports none, so the practice player showed
    // its touch keypad there). Set at start-up: DevTools' media emulation accepts pointer and hover but ignores them.
    '--blink-settings=primaryPointerType=4,availablePointerTypes=4,primaryHoverType=2,availableHoverTypes=2',
  ];
  if (process.env.CI) flags.push('--no-sandbox');
  const chrome = spawn(CHROME, flags.concat(['about:blank']), {
    stdio: 'ignore',
    env: Object.assign({}, process.env, { TZ: 'UTC' }),
  });
  let version;
  for (let i = 0; i < 150 && !version; i++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    } catch (e) {
      await wait(100);
    }
  }
  if (!version) {
    await profile.stop(chrome);
    throw new Error('Chrome did not start (set CHROME=/path/to/chrome)');
  }
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('devtools socket failed'));
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result || { error: msg.error });
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown')
      errors.push((msg.params.exceptionDetails.exception || {}).description || msg.params.exceptionDetails.text);
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      const { text, url = '' } = msg.params.entry;
      const outside = /ERR_NAME_NOT_RESOLVED/.test(text) && !url.startsWith('http://127.0.0.1'); // cut off on purpose
      if (!outside && !/favicon/.test(url)) errors.push(text + (url ? ' ' + url : ''));
    }
  };
  const send = (method, params, sessionId) =>
    new Promise((res) => {
      const m = ++id;
      pending.set(m, res);
      ws.send(JSON.stringify({ id: m, method, params, sessionId }));
    });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Runtime.enable', {});
  await page('Page.enable', {});
  await page('Log.enable', {});
  await page('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });
  await page('Emulation.setLocaleOverride', { locale: 'en-US' });
  // the same computer everywhere (the pointer is set at start-up above; Web Share is taken away in freezeScript)
  const media = await page('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-reduced-motion', value: 'reduce' },
      { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
    ],
  });
  if (media.error) throw new Error('Chrome refused the media emulation: ' + JSON.stringify(media.error));
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await page('Page.addScriptToEvaluateOnNewDocument', { source: freezeScript(now, data) });

  const js = async (expr, timeout = 30000) => {
    const r = await Promise.race([
      page('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }),
      wait(timeout).then(() => ({ timedOut: true })),
    ]);
    if (r.timedOut) throw new Error('page script timed out: ' + expr.slice(0, 80));
    if (r.exceptionDetails)
      throw new Error(
        'page script failed: ' + ((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text),
      );
    return r.result ? r.result.value : undefined;
  };
  const go = async (url) => {
    await page('Page.navigate', { url });
    await js(
      'await new Promise(r => document.readyState === "complete" ? r() : addEventListener("load", r, { once: true })); return true;',
    );
  };
  const shot = async () => {
    const { contentSize } = await page('Page.getLayoutMetrics', {});
    const h = Math.min(Math.ceil(contentSize.height), 12000);
    const r = await page('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: h, scale: 1 },
    });
    return Buffer.from(r.data, 'base64');
  };
  return {
    js,
    go,
    shot,
    errors,
    close: () => {
      try {
        ws.close();
      } catch (e) {
        /* gone */
      }
      return profile.stop(chrome);
    },
  };
}

module.exports = { launch, NOW, CHROME, wait };
