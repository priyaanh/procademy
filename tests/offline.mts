#!/usr/bin/env node
/* Checks Procademy with no internet, two ways, in headless Chrome over the DevTools protocol:
   1. the one-file build (procademy-offline.html), opened from disk with every network lookup blocked:
      pages render, practice works, drawings draw, progress is kept across a reload, and it never
      tries to reach the network or trips its own security policy;
   2. the website as a phone keeps it: the published build (dist/, from vite build) served once over http so the offline helper (sw.js) saves it,
      then the server is stopped and the site is opened again.
   Usage: node tests/offline.mts            (run by tests/run.sh after tools/build-offline.mts) */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromeProfile } from './lib/chrome-profile.mts';

interface CdpResult {
  targetId?: string;
  sessionId?: string;
  result?: { value?: unknown };
}
interface CdpMessage {
  id?: number;
  method?: string;
  result?: CdpResult;
  error?: CdpResult;
  params: {
    entry: { level: string; text: string; url?: string };
    exceptionDetails: { exception?: { description?: string }; text: string };
  };
}

const ROOT = path.join(import.meta.dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let pass = 0,
  fail = 0;
const ok = (c: unknown, m: string) => {
  if (c) {
    pass++;
    console.log('PASS ' + m);
  } else {
    fail++;
    console.log('FAIL ' + m);
  }
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function browser(extraFlags?: string[]) {
  const profile = chromeProfile();
  const chrome = spawn(
    CHROME,
    [
      profile.flag,
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--allow-file-access-from-files',
      '--remote-debugging-port=0',
      '--window-size=1280,1000',
    ]
      .concat(process.env.CI ? ['--no-sandbox'] : [])
      .concat(extraFlags || [], ['about:blank']),
    { stdio: 'ignore' },
  );
  const version = await profile.devTools(chrome);
  if (!version) throw new Error('Chrome did not start');
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('devtools socket failed'));
  });
  let id = 0;
  const pending = new Map<number, (r: CdpResult) => void>();
  const logs: string[] = [];
  ws.onmessage = (ev) => {
    const msg: CdpMessage = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)!(msg.result || msg.error!);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Log.entryAdded')
      logs.push(
        msg.params.entry.level +
          ': ' +
          msg.params.entry.text +
          (msg.params.entry.url ? ' ' + msg.params.entry.url : ''),
      );
    if (msg.method === 'Runtime.exceptionThrown')
      logs.push(
        'error: ' + ((msg.params.exceptionDetails.exception || {}).description || msg.params.exceptionDetails.text),
      );
  };
  const send = (method: string, params: Record<string, unknown>, sessionId?: string) =>
    new Promise<CdpResult>((res) => {
      const m = ++id;
      pending.set(m, res);
      ws.send(JSON.stringify({ id: m, method, params, sessionId }));
    });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Log.enable', {}, sessionId);
  const go = async (url: string) => {
    await send('Page.navigate', { url }, sessionId);
    await wait(900);
  };
  const js = async <T = unknown,>(expr: string) => {
    const r = await send(
      'Runtime.evaluate',
      { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    return (r && r.result ? r.result.value : undefined) as T;
  };
  return {
    go,
    js,
    logs,
    close: () => {
      ws.close();
      return profile.stop(chrome);
    },
  };
}

(async () => {
  /* 1. the one-file build, from disk, with the network cut off */
  const file = 'file://' + path.join(ROOT, 'public', 'procademy-offline.html');
  const b = await browser(['--host-resolver-rules=MAP * ~NOTFOUND']);
  await b.go(file + '#/');
  ok(
    // a busy computer can take a moment past the navigation to draw Home: wait up to 10 s for its greeting
    await b.js(
      `for (let i = 0; i < 100; i++) { if (window.PROCADEMY_OFFLINE && /Good|Hello|Welcome/.test(document.querySelector('main h1')?.textContent || '')) return true; await new Promise((r) => setTimeout(r, 100)); } return false`,
    ),
    'offline file: it opens from disk and shows Home',
  );
  await b.go(file + '#/courses');
  ok(
    await b.js(`return document.querySelectorAll('main .course-card').length >= 16`),
    'offline file: every course is there',
  );
  await b.go(file + '#/course/math-7');
  ok(
    await b.js(`return document.querySelectorAll('main .sm-unit').length >= 10`),
    'offline file: a course page with its units',
  );
  await b.go(file + '#/cpm/cc2');
  ok(
    await b.js(`return /Core Connections, Course 2/.test(document.querySelector('main').textContent)`),
    'offline file: the CPM books',
  );
  await b.go(file + '#/practice/math7.add-negatives');
  ok(
    await b.js(`
    const m = document.getElementById('main'), s = m.__session; if (!s || s.items.length !== 7) return false;
    const q = s.items[s.i].q;
    if (q.type === 'choice') m.querySelector('#choices button[data-k="' + q.answerIndex + '"]').click();
    else { const inp = m.querySelector('#ans'); inp.value = String(q.answer); inp.dispatchEvent(new Event('input', { bubbles: true })); }
    m.querySelector('#check').click();
    await new Promise(r => setTimeout(r, 50));
    return !!m.querySelector('.feedback.good')`),
    'offline file: practice works, and a right answer is marked right',
  );
  ok(
    await b.js(
      `const d = document.createElement('div'); d.innerHTML = TUTOR.render('\`\`\`graph\\ny = 2x + 1\\ny = -x + 4\\n\`\`\`'); document.body.appendChild(d); return d.querySelectorAll('svg path').length > 3`,
    ),
    'offline file: graphs are drawn with no internet',
  );
  await b.js(`STORE.setProfile({ name: 'Offline tester' }); return true`);
  await b.go(file + '#/settings');
  ok(
    await b.js(
      `return document.getElementById('name').value === 'Offline tester' && /offline file/.test(document.getElementById('offline-card').textContent)`,
    ),
    'offline file: progress is kept after it is opened again, and Settings says what it is',
  );
  await b.js(`STORE.setProfile({ name: '' }); return true`);
  await b.go(file + '#/tutor');
  ok(
    await b.js(
      `for (let i = 0; i < 100; i++) { if (document.querySelector('.ai-empty .ai-prompt') && document.querySelector('#ai-text')) return true; await new Promise((r) => setTimeout(r, 100)); } return false`,
    ),
    'offline file: the tutor page opens (it answers when there is internet)',
  );
  const net = b.logs.filter((l) => /ERR_NAME_NOT_RESOLVED|ERR_INTERNET|Failed to load/.test(l));
  const csp = b.logs.filter((l) => /Content Security Policy|Refused/.test(l));
  const errs = b.logs.filter((l) => /^error/.test(l) && !net.includes(l) && !csp.includes(l));
  ok(
    !net.length,
    'offline file: it never reaches for the network on its own' +
      (net.length ? ': ' + net.slice(0, 3).join(' | ') : ''),
  );
  ok(
    !csp.length,
    'offline file: its security policy allows exactly its own scripts' +
      (csp.length ? ': ' + csp.slice(0, 3).join(' | ') : ''),
  );
  ok(!errs.length, 'offline file: no errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();

  /* 2. the website, kept by the offline helper, then opened with the server gone. Laid out as GitHub Pages has it:
     the site in /procademy/, and the tutor's model beside it in /procademy-models/ on the same address */
  // Python's plain server queues only 5 connections, so on a busy computer a page with 75 scripts sometimes lost one;
  // a longer queue and kept-alive connections make the test about the site, not the test server
  const serve = `import http.server as h; h.ThreadingHTTPServer.request_queue_size = 256; h.test(HandlerClass=h.SimpleHTTPRequestHandler, ServerClass=h.ThreadingHTTPServer, protocol='HTTP/1.1', port=0, bind='127.0.0.1')`;
  const DIST = path.join(ROOT, 'dist');
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ is missing: run bun run build first');
  const SITE = fs.mkdtempSync(path.join(os.tmpdir(), 'procademy-pages-'));
  fs.symlinkSync(DIST, path.join(SITE, 'procademy'), 'dir');
  fs.mkdirSync(path.join(SITE, 'procademy-models'));
  fs.writeFileSync(path.join(SITE, 'procademy-models', 'probe.json'), '{}');
  // port 0: the server takes a port nobody holds and prints it (a random one could be another run's)
  const server = spawn('python3', ['-u', '-c', serve], { cwd: SITE, stdio: ['ignore', 'pipe', 'ignore'] });
  let said = '',
    port = 0;
  server.stdout.on('data', (d) => {
    said += d;
  });
  for (let i = 0; i < 50; i++) {
    try {
      port = Number(/port (\d+)/.exec(said)?.[1]) || 0;
      if (!port) throw new Error('not yet');
      await fetch(`http://127.0.0.1:${port}/procademy/index.html`);
      break;
    } catch {
      await wait(100);
    }
  }
  if (!port) throw new Error('the file server did not start');
  const w = await browser();
  // every file the build told the service worker to keep (sw.js SHELL)
  const shell: string[] = JSON.parse(
    /const SHELL = (\[[^\]]*\]);/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'))![1]!,
  );
  await w.go(`http://127.0.0.1:${port}/procademy/index.html#/`);
  const saved = await w.js<number>(`
    for (let i = 0; i < 80; i++) { const keys = (await caches.keys()).filter(k => /^procademy-b[0-9a-f]+$/.test(k)); if (keys.length) { const n = (await (await caches.open(keys[0])).keys()).length; if (n >= ${shell.length} && navigator.serviceWorker.controller) return n; } await new Promise(r => setTimeout(r, 150)); if (i === 20) location.reload(); }
    return 0`);
  ok(saved >= shell.length, `website: the offline helper keeps a copy of the site (${saved} of ${shell.length} files)`);
  const modelKept = await w.js<boolean>(`
    await (await fetch('/procademy-models/probe.json')).text();
    await new Promise(r => setTimeout(r, 400));
    for (const n of (await caches.keys()).filter(k => /^procademy-/.test(k)))
      if ((await (await caches.open(n)).keys()).some(k => /procademy-models/.test(k.url))) return true;
    return false`);
  ok(
    modelKept === false,
    'website: the offline helper keeps only the site’s own files, not the tutor’s model beside it (no second copy)',
  );
  server.kill();
  await wait(400);
  await w.go(`http://127.0.0.1:${port}/procademy/?again#/course/math-7`);
  ok(
    await w.js(
      `return document.querySelectorAll('main .sm-unit').length >= 10 && /7th grade math/.test(document.querySelector('main h1').textContent)`,
    ),
    'website: with the server gone it still opens and works',
  );
  await w.close();
  fs.rmSync(SITE, { recursive: true, force: true }); // the link to dist/, not dist/ itself

  console.log(`RESULTS ${fail} failed of ${pass + fail}`);
  process.exit(fail ? 1 : 0);
})().catch((e: Error) => {
  console.log('FAIL offline check threw: ' + (e.stack || e.message));
  console.log('RESULTS 1 failed of 1');
  process.exit(1);
});
