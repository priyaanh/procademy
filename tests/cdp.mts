#!/usr/bin/env node
/* Runs a page in headless Chrome over the DevTools protocol and prints its console output in REAL time.
   (--virtual-time-budget fast-forwards timers, so suites that wait on real work end early under it.)
   Usage: node tests/cdp.mts <url> [maxMs] [stopWhenLineContains] [--dark]
   WINDOW=390,844 emulates a phone of that size. */
import { type ChildProcess, spawn } from 'node:child_process';
import net, { type AddressInfo } from 'node:net';
import { chromeProfile } from './chrome-profile.mts';

interface CdpResult {
  targetId?: string;
  sessionId?: string;
}
interface CdpMessage {
  id?: number;
  method?: string;
  result?: CdpResult;
  error?: CdpResult;
  params: {
    type: string;
    args: { value?: unknown; description?: string; type: string }[];
    exceptionDetails: { exception?: { description?: string }; text: string };
  };
}

const url = process.argv[2];
const maxMs = Number(process.argv[3] || 30000);
const stopOn = process.argv[4] || null;
const dark = process.argv.includes('--dark'); // emulate prefers-color-scheme: dark
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const gpu = /webgpu/i.test(process.env.EXTRA_FLAGS || ''); // the live tutor test needs the real GPU
// a suite that runs past 5 minutes (a busy computer) would otherwise have its timers slowed to once a minute,
// because headless Chrome treats the page as a background tab; and the suite changes the address hundreds of times
// in seconds, which Chrome would start quietly ignoring (flooding protection)
const NO_THROTTLE = [
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--disable-features=IntensiveWakeUpThrottling',
  '--disable-ipc-flooding-protection',
];
const profile = chromeProfile();
let chrome: ChildProcess | null = null,
  sawError = false;
/** a port nothing is using: two test browsers that picked the same one made a run wait forever on the other's */
const freePort = () =>
  new Promise<number>((res, rej) => {
    const srv = net.createServer();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const p = (srv.address() as AddressInfo).port;
      srv.close(() => res(p));
    });
  });

(async () => {
  const port = await freePort();
  chrome = spawn(
    CHROME,
    ['--headless=new']
      .concat(gpu ? [] : ['--disable-gpu'], ['--no-first-run'], NO_THROTTLE)
      .concat(
        [
          profile.flag,
          '--allow-file-access-from-files',
          '--remote-debugging-port=' + port,
          '--window-size=1280,1000',
        ].concat(process.env.CI ? ['--no-sandbox'] : [], (process.env.EXTRA_FLAGS || '').split(' ').filter(Boolean), [
          'about:blank',
        ]),
      ),
    { stdio: 'ignore' },
  );
  let version: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 120 && !version; i++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  if (!version) throw new Error('Chrome did not start a debugging port');
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error('devtools socket failed'));
  });
  let id = 0;
  const pending = new Map<number, (r: CdpResult) => void>();
  const send = (method: string, params: Record<string, unknown>, sessionId?: string) =>
    new Promise<CdpResult>((res) => {
      const m = ++id;
      pending.set(m, res);
      ws.send(JSON.stringify({ id: m, method, params, sessionId }));
    });
  let done!: () => void;
  const finished = new Promise<void>((r) => {
    done = r;
  });
  ws.onclose = () => {
    sawError = true;
    console.log('EXCEPTION the browser went away before the page finished');
    done();
  };
  ws.onmessage = (ev) => {
    const msg: CdpMessage = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)!(msg.result || msg.error!);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args
        .map((a) => (a.value !== undefined ? String(a.value) : a.description || a.type))
        .join(' ');
      console.log(text);
      if (msg.params.type === 'error') sawError = true;
      if (stopOn && text.includes(stopOn)) done();
    }
    if (msg.method === 'Inspector.targetCrashed') {
      sawError = true;
      console.log('EXCEPTION the page crashed (out of memory?)');
      done();
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      sawError = true;
      const d = msg.params.exceptionDetails;
      const what = (d.exception && d.exception.description) || d.text;
      console.log('EXCEPTION ' + what);
      if (/^SyntaxError/.test(what)) done(); // the page's script never ran: waiting for it would only time out
    }
  };
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Inspector.enable', {}, sessionId);
  if (process.env.WINDOW) {
    const [w, h] = process.env.WINDOW.split(',').map(Number);
    await send(
      'Emulation.setDeviceMetricsOverride',
      { width: w, height: h, deviceScaleFactor: 2, mobile: true },
      sessionId,
    );
  }
  // light unless asked for dark: the checks must not follow this computer's own appearance (a Mac turns dark in the evening)
  await send(
    'Emulation.setEmulatedMedia',
    { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] },
    sessionId,
  );
  await send('Page.navigate', { url }, sessionId);
  const timer = setTimeout(done, maxMs);
  await finished;
  clearTimeout(timer);
  ws.onclose = null;
  ws.close();
  await profile.stop(chrome);
  process.exit(sawError ? 1 : 0);
})().catch(async (e: Error) => {
  console.error('harness error:', e.message);
  await profile.stop(chrome);
  process.exit(2);
});
