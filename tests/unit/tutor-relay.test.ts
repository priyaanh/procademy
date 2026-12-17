// The tutor relay (relay/src/index.ts), Procademy's own tutor service on Cloudflare Workers, with a stand-in for
// Workers AI and its rate limit: only Procademy's pages may ask, a request is checked before the model is, the
// model's answer comes back as the OpenAI chunks the tutor reads (without its thinking), and busy, rate-limited
// or out-of-allowance answers carry the waits the tutor honors.
import { describe, expect, test } from 'vitest';
import relay, {
  allowed,
  type Env,
  MAX_CHARS,
  MAX_MESSAGES,
  MODEL,
  outOfAllowance,
  readMessages,
  SITE,
  toOpenAiStream,
  untilMidnightUtc,
  wordsIn,
} from '../../relay/src/index.ts';

const URL_ = 'https://procademy-tutor.example.workers.dev/v1/chat/completions';
const enc = new TextEncoder();

/** server-sent events as Workers AI streams them, cut into pieces at the given places */
function events(lines: string[], cuts: number[] = []): ReadableStream<Uint8Array> {
  const all = lines.map((l) => l + '\n\n').join('');
  const at = [0, ...cuts, all.length];
  return new ReadableStream({
    start(ctrl) {
      for (let i = 0; i < at.length - 1; i++) ctrl.enqueue(enc.encode(all.slice(at[i], at[i + 1])));
      ctrl.close();
    },
  });
}

/** the words a client reads from an OpenAI-style stream, and whether it ended with [DONE] */
async function read(stream: ReadableStream<Uint8Array>): Promise<{ words: string; done: boolean; raw: string }> {
  const raw = await new Response(stream).text();
  let words = '';
  for (const l of raw.split('\n')) {
    if (!l.startsWith('data: ') || l === 'data: [DONE]') continue;
    words += JSON.parse(l.slice(6)).choices[0].delta.content;
  }
  return { words, done: raw.trimEnd().endsWith('data: [DONE]'), raw };
}

/** a stand-in Workers AI and rate limit; every model call is kept */
function env(o: { answer?: () => unknown; limited?: boolean; noLimiter?: boolean } = {}) {
  const calls: { model: string; inputs: Record<string, unknown> }[] = [];
  const keys: string[] = [];
  const e: Env = {
    AI: {
      run: async (model, inputs) => {
        calls.push({ model, inputs });
        return o.answer ? o.answer() : events(['data: {"response":"Hi"}', 'data: [DONE]']);
      },
    },
    LIMITER: o.noLimiter
      ? undefined
      : {
          limit: async ({ key }) => {
            keys.push(key);
            return { success: !o.limited };
          },
        },
  };
  return { e, calls, keys };
}

const ask = (body: unknown, headers: Record<string, string> = {}, method = 'POST') =>
  new Request(URL_, {
    method,
    headers: { Origin: SITE, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', ...headers },
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
const question = { model: 'gpt-oss-20b', stream: true, messages: [{ role: 'user', content: 'Why is 3/4 > 2/3?' }] };

describe('who may ask', () => {
  test('relay: the published site and this computer may ask, other pages may not', () => {
    expect(allowed(SITE)).toBe(true);
    expect(allowed('http://localhost:43127')).toBe(true);
    expect(allowed('http://127.0.0.1:4173')).toBe(true);
    expect(allowed('http://localhost')).toBe(true);
    expect(allowed('https://priyaanh.github.io.evil.example')).toBe(false);
    expect(allowed('https://evil.example')).toBe(false);
    expect(allowed('http://localhost.evil.example')).toBe(false);
    expect(allowed('null')).toBe(false);
    expect(allowed(null)).toBe(false);
  });

  test('relay: another page is refused before the model is asked', async () => {
    const { e, calls } = env();
    const res = await relay.fetch(ask(question, { Origin: 'https://evil.example' }), e);
    expect(res.status).toBe(403);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test('relay: a request with no page behind it is refused', async () => {
    const { e, calls } = env();
    const req = new Request(URL_, { method: 'POST', body: JSON.stringify(question) });
    expect((await relay.fetch(req, e)).status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  test('relay: the browser’s check before a request gets the site’s own address back', async () => {
    const { e } = env();
    const res = await relay.fetch(ask(null, {}, 'OPTIONS'), e);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('Content-Type');
  });

  test('relay: only the chat address answers, and its front page says what it is', async () => {
    const { e } = env();
    expect((await relay.fetch(new Request('https://x.example/other', { headers: { Origin: SITE } }), e)).status).toBe(
      404,
    );
    const home = await relay.fetch(new Request('https://x.example/'), e);
    expect(home.status).toBe(200);
    expect(await home.text()).toMatch(/Procademy/);
    expect((await relay.fetch(ask(null, {}, 'GET'), e)).status).toBe(405);
  });
});

describe('what it sends the model', () => {
  test('relay: the messages go to GPT-OSS 20B, streamed, with a cap on the reply and nothing else from the page', async () => {
    const { e, calls } = env();
    const res = await relay.fetch(
      ask({ ...question, model: 'something-dearer', temperature: 2, max_tokens: 99999 }),
      e,
    );
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.model).toBe(MODEL);
    expect(calls[0]!.inputs).toEqual({ messages: question.messages, stream: true, max_tokens: 2048 });
  });

  test('relay: a request the tutor would never send is refused before the model is asked', async () => {
    const { e, calls } = env();
    const bad = [
      'not json',
      {},
      { messages: [] },
      { messages: [{ role: 'tool', content: 'x' }] },
      { messages: [{ role: 'user', content: { text: 'x' } }] },
      { messages: Array.from({ length: MAX_MESSAGES + 1 }, () => ({ role: 'user', content: 'x' })) },
      { messages: [{ role: 'user', content: 'x'.repeat(MAX_CHARS + 1) }] },
    ];
    for (const b of bad) {
      const res = await relay.fetch(ask(b), e);
      expect(res.status === 400 || res.status === 413).toBe(true);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE); // the tutor can read why
      expect((await res.json()).error.message).toBeTruthy();
    }
    expect(calls).toHaveLength(0);
  });

  test('relay: only role and text are passed on', () => {
    expect(readMessages({ messages: [{ role: 'system', content: 'Be kind.', name: 'x', extra: 1 }] })).toEqual([
      { role: 'system', content: 'Be kind.' },
    ]);
  });
});

describe('what comes back', () => {
  test('relay: Workers AI’s own stream comes back as OpenAI chunks, ending with [DONE]', async () => {
    const lines = ['data: {"response":"Three "}', 'data: {"response":"quarters."}', 'data: [DONE]'];
    const { e } = env({ answer: () => events(lines) });
    const res = await relay.fetch(ask(question), e);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(res.headers.get('Access-Control-Expose-Headers')).toContain('Retry-After');
    expect(await read(res.body!)).toMatchObject({ words: 'Three quarters.', done: true });
  });

  test('relay: an OpenAI-shaped stream keeps its words and drops the model’s thinking', async () => {
    const lines = [
      'data: {"choices":[{"delta":{"reasoning_content":"The user asks..."}}]}',
      'data: {"choices":[{"delta":{"content":"Compare "}}]}',
      'data: {"choices":[{"delta":{"content":"9/12 and 8/12."}}]}',
      'data: {"choices":[{"delta":{}}],"usage":{"total_tokens":40}}',
      'data: [DONE]',
    ];
    const { words, done, raw } = await read(toOpenAiStream(events(lines)));
    expect(words).toBe('Compare 9/12 and 8/12.');
    expect(done).toBe(true);
    expect(raw).not.toMatch(/user asks|usage/);
  });

  test('relay: a line cut across pieces, comments and a missing [DONE] are all handled', async () => {
    const lines = [': keep-alive', 'data: {"response":"Half "}', 'data: {"response":"is 1/2."}'];
    const { words, done, raw } = await read(toOpenAiStream(events(lines, [5, 20, 31])));
    expect(words).toBe('Half is 1/2.');
    expect(done).toBe(true);
    expect(raw.match(/\[DONE\]/g)).toHaveLength(1);
  });

  test('relay: the words of each shape, and nothing from anything else', () => {
    expect(wordsIn({ response: 'a' })).toBe('a');
    expect(wordsIn({ choices: [{ delta: { content: 'b' } }] })).toBe('b');
    expect(wordsIn({ choices: [{ delta: { reasoning_content: 'c' } }] })).toBe('');
    expect(wordsIn(null)).toBe('');
    expect(wordsIn({ response: 5 })).toBe('');
  });
});

describe('when it cannot answer', () => {
  test('relay: each network gets a few questions a minute, then a one-minute wait', async () => {
    const { e, calls, keys } = env({ limited: true });
    const res = await relay.fetch(ask(question), e);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('60');
    expect(keys).toEqual(['203.0.113.7']);
    expect(calls).toHaveLength(0);
  });

  test('relay: without the rate limit it still answers', async () => {
    const { e } = env({ noLimiter: true });
    expect((await relay.fetch(ask(question), e)).status).toBe(200);
  });

  test('relay: a used-up day says quota and waits until midnight UTC, as the tutor reads LLM7’s', async () => {
    const { e } = env({
      answer: () => {
        throw new Error('4006: you have used up your daily free allocation of 10,000 neurons');
      },
    });
    const res = await relay.fetch(ask(question), e);
    expect(res.status).toBe(429);
    const j = await res.json();
    expect(j.error.code).toBe('quota_exceeded');
    expect(Number(res.headers.get('Retry-After'))).toBe(j.error.retry_after);
    expect(j.error.retry_after).toBeGreaterThanOrEqual(60);
    expect(j.error.retry_after).toBeLessThanOrEqual(86400);
  });

  test('relay: any other trouble is a short busy spell, so the tutor asks another service', async () => {
    for (const answer of [
      () => {
        throw new Error('InferenceUpstreamError: upstream connect error');
      },
      () => ({ response: 'not a stream' }),
    ]) {
      const { e } = env({ answer });
      const res = await relay.fetch(ask(question), e);
      expect(res.status).toBe(503);
      expect(res.headers.get('Retry-After')).toBe('20');
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    }
  });

  test('relay: what counts as a used-up day', () => {
    expect(outOfAllowance(new Error('AiError: 4006: daily free allocation'))).toBe(true);
    expect(outOfAllowance(new Error('Capacity temporarily exceeded'))).toBe(false);
  });

  test('relay: the wait until midnight UTC', () => {
    expect(untilMidnightUtc(Date.UTC(2026, 11, 16, 23, 0, 0))).toBe(3600);
    expect(untilMidnightUtc(Date.UTC(2026, 11, 16, 0, 0, 0))).toBe(86400);
    expect(untilMidnightUtc(Date.UTC(2026, 11, 16, 23, 59, 59))).toBe(60);
  });
});
