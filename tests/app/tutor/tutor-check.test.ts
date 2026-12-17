// Checking the tutor (#/tutor/check): which of its parts work on this network, told apart, and what to do about
// the rest. The network is a stand-in: each address answers as the test says (it works, it's blocked, busy, wants a
// key, a filter's own page, or never answers).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';

const TT = TUTOR,
  CK = TUTORCHECK;

/** how an address answers: it works (the default), blocked, busy, wants a key, a filter's page, or no reply */
type How = 'ok' | 'block' | 'busy' | 'key' | 'page' | 'hang';
let net: Record<string, How> = {};
const sent: { h: string; init: RequestInit }[] = [];

/** a streamed reply of one word, as the AI services send it */
const sse = (t: string) =>
  new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\ndata: [DONE]\n\n`, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });

/** Procademy's own tutor service, where the page checks it */
const RELAY = new URL(TT.PROVIDERS.find((p) => p.id === 'procademy')!.url).host;
/** forget any wait a busy answer asked for, so each check starts afresh */
const clear = () => {
  for (const k of Object.keys(TT._nextFree)) delete TT._nextFree[k];
};

const network = async (url: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
  const h = new URL(String(url)).host,
    how = net[h] || 'ok';
  sent.push({ h, init });
  if (how === 'block') throw new TypeError('Failed to fetch');
  if (how === 'busy') return new Response('{}', { status: 429, headers: { 'Retry-After': '5' } });
  if (how === 'key') return new Response('{}', { status: 401 });
  if (how === 'page')
    return new Response('<html>Blocked by the school</html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  if (how === 'hang')
    return new Promise((_, rej) =>
      init.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))),
    );
  return /llm7|pollinations|workers\.dev/.test(h) ? sse('ready') : new Response('', { status: 200 });
};

const kept = {
  fetch: TT.fetch,
  use: TT.cloud.use.slice(),
  tokens: TT.cloud.tokens,
  device: CK.device,
  loadLib: CK.loadLib,
  isCached: TT.isCached,
  builtinState: TT.builtinState,
};

beforeAll(() => {
  TT.fetch = network;
  CK.device = async () => 'ok';
  CK.loadLib = async () => ({}) as Awaited<ReturnType<typeof CK.loadLib>>;
  TT.isCached = async (id) => /0\.6B/.test(id);
  TT.builtinState = async () => 'unavailable';
  clear();
});

afterAll(async () => {
  TT.fetch = kept.fetch;
  TT.cloud.use = kept.use;
  TT.cloud.tokens = kept.tokens;
  CK.device = kept.device;
  CK.loadLib = kept.loadLib;
  TT.isCached = kept.isCached;
  TT.builtinState = kept.builtinState;
  clear();
  await go('#/');
});

describe('the test question', () => {
  test('tutor check: the test question goes the way the tutor sends one (same model, the saved key), timed to its first word', async () => {
    TT.cloud.use = ['llm7', 'pollinations'];
    TT.cloud.tokens = { llm7: 'k-123' };
    const r = await TT.probe('llm7', 5);
    const first = sent.find((x) => x.h === 'api.llm7.io')!;
    const body = JSON.parse(String(first.init.body)) as { model: string; stream: boolean };
    expect(r.state).toBe('ok');
    expect(r.ms).toBeGreaterThanOrEqual(0);
    expect((first.init.headers as Record<string, string>).Authorization).toBe('Bearer k-123');
    expect(body.model).toBe('gpt-oss:20b');
    expect(body.stream).toBe(true);
  });

  test('tutor check: busy, wants a key, blocked, a filter’s own page and no reply are told apart', async () => {
    const as = (how: How, secs = 5) => {
      net = { 'api.llm7.io': how };
      return TT.probe('llm7', secs);
    };
    const busy = await as('busy'),
      key = await as('key'),
      blocked = await as('block'),
      filtered = await as('page'),
      late = await as('hang', 0.05);
    expect(busy.state).toBe('busy');
    expect(key.state).toBe('key');
    expect(blocked.state).toBe('blocked');
    expect(blocked.page).toBeFalsy();
    expect(filtered.state).toBe('blocked');
    expect(filtered.page).toBe(true);
    expect(late.state).toBe('timeout');
  });

  test('tutor check: a service switched off in the tutor’s settings is never contacted', async () => {
    TT.cloud.use = ['pollinations'];
    sent.length = 0;
    const r = await TT.probe('llm7', 5);
    expect(r.state).toBe('off');
    expect(sent).toHaveLength(0);
  });
});

describe('the page', () => {
  /** press Run the check (or Run the check again) and wait for the verdict; what its heading says */
  const runIt = async () => {
    clear();
    await user.click(page().getByRole('button', { name: /^Run the check/ }));
    await page().findByRole('button', { name: 'Copy the results' }, { timeout: 5000 });
    return text(main().querySelector('.tc-verdict h2'));
  };
  /** the rows of the check, by how each one came out */
  const rowsWith = (tone: string) => main().querySelectorAll(`.tc-row[data-tone="${tone}"]`);
  const blockedHosts = () => [...main().querySelectorAll('.tc-hosts code')].map((c) => text(c));

  beforeAll(() => {
    TT.cloud.use = ['procademy', 'llm7', 'pollinations'];
    net = {};
    sent.length = 0;
    clear();
  });

  test('tutor check: the page lists what it will check, and sends nothing until Run the check is pressed', async () => {
    await go('#/tutor/check');
    expect(document.title).toMatch(/^Check the tutor/);
    expect(page().getByRole('button', { name: 'Run the check' })).toBeInTheDocument();
    expect(rowsWith('idle')).toHaveLength(8);
    expect(sent).toHaveLength(0);
  });

  test('tutor check: when everything works it says so, row by row', async () => {
    const said = await runIt();
    expect(said).toMatch(/The free cloud tutor works here/);
    expect(rowsWith('ok')).toHaveLength(7);
    expect(main()).toHaveTextContent(/Light is on this device/);
    expect(main().querySelector('.tc-hosts')).not.toBeInTheDocument();
  });

  describe('a school network that blocks the AI services and the downloads, on a device that could run the tutor', () => {
    test('tutor check: when a network blocks it all, it says to set up the on-device tutor at home, and lists the blocked addresses for IT (Procademy’s own copy of the model, not Hugging Face)', async () => {
      net = {
        [RELAY]: 'block',
        'api.llm7.io': 'block',
        'text.pollinations.ai': 'block',
        'priyaanh.github.io': 'block',
      };
      CK.loadLib = () => Promise.reject(new TypeError('blocked'));
      sent.length = 0;
      const said = await runIt();
      const hosts = blockedHosts();
      expect(said).toMatch(/Set it up at home/);
      for (const h of [RELAY, 'api.llm7.io', 'text.pollinations.ai', 'priyaanh.github.io', 'cdn.jsdelivr.net'])
        expect(hosts).toContain(h);
      expect(hosts.filter((h) => /huggingface|raw\.githubusercontent/.test(h))).toEqual([]);
      expect(page().getByRole('button', { name: 'Open the tutor’s settings' })).toBeInTheDocument();
    });

    test('tutor check: the download row tries the same addresses the tutor downloads from', () => {
      expect(sent.filter((x) => x.h === 'priyaanh.github.io')).toHaveLength(3);
      expect(sent.filter((x) => /huggingface|raw\.githubusercontent/.test(x.h))).toEqual([]);
    });
  });

  test('tutor check: a filter that stops only the model’s large files is reported as blocking the download', async () => {
    net = { 'api.llm7.io': 'ok' };
    TT.fetch = (url, init) =>
      /\.(bin|wasm)$/.test(String(url)) ? Promise.reject(new TypeError('Failed to fetch')) : network(url, init);
    try {
      await runIt();
    } finally {
      TT.fetch = network;
    }
    const dl = main().querySelector('.tc-row[data-k="dl"]');
    expect(dl).toHaveAttribute('data-tone', 'bad');
    expect(dl).toHaveTextContent(/large files are blocked/);
  });

  test('tutor check: when this device can’t run the tutor either, it says to ask the school’s IT team', async () => {
    net = { [RELAY]: 'block', 'api.llm7.io': 'block', 'text.pollinations.ai': 'block', 'priyaanh.github.io': 'block' };
    CK.device = async () => 'none';
    const said = await runIt();
    expect(said).toMatch(/can’t run on this network/);
    expect(main()).toHaveTextContent(/ask the school’s IT team/);
    expect(page().queryByRole('button', { name: 'Open the tutor’s settings' })).not.toBeInTheDocument();
  });

  test('tutor check: Copy the results gives the same report as text', () => {
    const report = CK.text();
    expect(report).toMatch(/^Procademy tutor check/);
    expect(report).toMatch(/Result: The tutor can’t run on this network/);
    expect(report).toContain(`Procademy (${RELAY}): Blocked`);
    expect(report).toMatch(/LLM7 \(api\.llm7\.io\): Blocked/);
    expect(report).toContain(`Blocked here: ${RELAY}, api.llm7.io`);
  });

  test('tutor check: services that answer “busy” can be reached, so nothing is listed as blocked', async () => {
    CK.device = async () => 'ok';
    CK.loadLib = async () => ({}) as Awaited<ReturnType<typeof CK.loadLib>>;
    net = { [RELAY]: 'busy', 'api.llm7.io': 'busy', 'text.pollinations.ai': 'busy' };
    const said = await runIt();
    expect(said).toMatch(/busy right now/);
    expect(main().querySelector('.tc-hosts')).not.toBeInTheDocument();
  });
});

test('tutor check: a tutor that couldn’t answer offers Check what works here (not when simply offline)', () => {
  /** a tutor message that failed: only what the failed note reads */
  type Failed = Parameters<typeof TUTORUI.failedHtml>[0];
  const failed = TUTORUI.failedHtml(
      { content: 'The free tutor couldn’t be reached.', failed: { q: 'x' } } as Failed,
      null,
      0,
    ),
    offline = TUTORUI.failedHtml({ failed: { offline: true, q: 'x' } } as Failed, null, 0);
  expect(failed).toMatch(/href="#\/tutor\/check"/);
  expect(offline).not.toMatch(/tutor\/check/);
});
