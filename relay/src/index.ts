/* Procademy's tutor relay: a small Cloudflare Worker between the tutor and an AI model.

   The tutor's free services (LLM7, Pollinations) need no key, but they run out or break. This relay asks
   Cloudflare's own AI (Workers AI, the same GPT-OSS 20B the tutor's prompts are written for) with Procademy's
   allowance, so the tutor keeps a service of its own and a learner still needs no key and no account.

   - It takes the tutor's OpenAI-style chat request ({ messages, stream }) and streams the answer back in the same
     shape, so the tutor talks to it as to the other services.
   - Only Procademy's pages may use it: the published site, and this computer while developing.
   - Each network gets a few questions a minute (the LIMITER binding); the Free plan's daily allowance is the
     last limit, and on the Free plan it can never cost money: it just stops until midnight UTC.
   - Busy or out of allowance, it answers 429 or 503 with a Retry-After, and the tutor asks LLM7 and Pollinations.
   - It keeps nothing: no logs, no storage. Questions pass through to the model and the answer passes back. */

/** what the Worker is given (wrangler.jsonc): Workers AI, and the per-network rate limit */
export interface Env {
  AI: { run(model: string, inputs: Record<string, unknown>): Promise<unknown> };
  LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

export const MODEL = '@cf/openai/gpt-oss-20b';
/** the pages allowed to ask: the published site, and any port on this computer (dev server, tests) */
export const SITE = 'https://priyaanh.github.io';
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
/** the most a request may carry: messages, characters in all, and the longest reply (the model thinks first) */
export const MAX_MESSAGES = 24,
  MAX_CHARS = 60_000,
  MAX_TOKENS = 2048;
const ROLES = new Set(['system', 'user', 'assistant']);

export const allowed = (origin: string | null): origin is string => !!origin && (origin === SITE || LOCAL.test(origin));

function cors(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Expose-Headers': 'Retry-After',
    Vary: 'Origin',
  };
}

/** an error in the OpenAI shape the tutor reads ({ error: { message, code, retry_after } }) */
function fail(
  status: number,
  message: string,
  origin: string | null,
  extra: { code?: string; type?: string; retry?: number } = {},
): Response {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(origin ? cors(origin) : {}) };
  if (extra.retry) headers['Retry-After'] = String(extra.retry);
  const error = { message, type: extra.type, code: extra.code, retry_after: extra.retry };
  return new Response(JSON.stringify({ error }), { status, headers });
}

/** seconds until the daily allowance comes back (midnight UTC) */
export function untilMidnightUtc(now = Date.now()): number {
  const d = new Date(now);
  return Math.max(60, Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now) / 1000));
}

type Message = { role: string; content: string };
/** the messages, if the request is one the tutor would send; otherwise why not */
export function readMessages(body: unknown): Message[] | string {
  const msgs = body && typeof body === 'object' ? (body as { messages?: unknown }).messages : undefined;
  if (!Array.isArray(msgs) || !msgs.length) return 'The request has no messages.';
  if (msgs.length > MAX_MESSAGES) return 'The request has too many messages.';
  let chars = 0;
  for (const m of msgs) {
    if (!m || typeof m !== 'object') return 'A message is not an object.';
    const { role, content } = m as Partial<Message>;
    if (typeof role !== 'string' || !ROLES.has(role)) return 'A message has an unknown role.';
    if (typeof content !== 'string') return 'A message has no text.';
    chars += content.length;
  }
  if (chars > MAX_CHARS) return 'The request is too long.';
  return msgs.map((m: Message) => ({ role: m.role, content: m.content }));
}

/** the words in one streamed piece from Workers AI, in either shape it uses: its own ({ response }) or OpenAI's
    ({ choices: [{ delta: { content } }] }); the model's thinking (reasoning_content) is left out */
export function wordsIn(piece: unknown): string {
  if (!piece || typeof piece !== 'object') return '';
  const p = piece as { response?: unknown; choices?: { delta?: { content?: unknown } }[] };
  if (typeof p.response === 'string') return p.response;
  const c = p.choices && p.choices[0] && p.choices[0].delta && p.choices[0].delta.content;
  return typeof c === 'string' ? c : '';
}

/** Workers AI's server-sent events, rewritten as OpenAI chat chunks with only the answer's words */
export function toOpenAiStream(source: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const enc = new TextEncoder(),
    dec = new TextDecoder();
  let buf = '',
    ended = false;
  const send = (ctrl: TransformStreamDefaultController<Uint8Array>, words: string) =>
    ctrl.enqueue(
      enc.encode('data: ' + JSON.stringify({ choices: [{ index: 0, delta: { content: words } }] }) + '\n\n'),
    );
  const end = (ctrl: TransformStreamDefaultController<Uint8Array>) => {
    if (!ended) ctrl.enqueue(enc.encode('data: [DONE]\n\n'));
    ended = true;
  };
  const lines = (ctrl: TransformStreamDefaultController<Uint8Array>, text: string) => {
    for (const raw of text.split('\n')) {
      const l = raw.trim();
      if (!l.startsWith('data:')) continue;
      const data = l.slice(5).trim();
      if (data === '[DONE]') {
        end(ctrl);
        continue;
      }
      try {
        const words = wordsIn(JSON.parse(data));
        if (words && !ended) send(ctrl, words);
      } catch {
        /* not JSON: a keep-alive or a comment */
      }
    }
  };
  return source.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, ctrl) {
        buf += dec.decode(chunk, { stream: true });
        const cut = buf.lastIndexOf('\n');
        if (cut < 0) return;
        lines(ctrl, buf.slice(0, cut));
        buf = buf.slice(cut + 1);
      },
      flush(ctrl) {
        lines(ctrl, buf + dec.decode());
        end(ctrl);
      },
    }),
  );
}

/** Workers AI's answer when the day's free allowance is used up (error 4006), as against a busy spell */
export const outOfAllowance = (e: unknown): boolean =>
  /4006|daily free allocation|neurons|quota/i.test(String((e && (e as Error).message) || e));

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin');
    if (req.method === 'GET' && url.pathname === '/')
      return new Response('Procademy’s tutor relay. It answers only the Procademy tutor.\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    if (url.pathname !== '/v1/chat/completions') return fail(404, 'Not found.', allowed(origin) ? origin : null);
    if (!allowed(origin)) return fail(403, 'This relay answers only the Procademy tutor.', null);
    if (req.method === 'OPTIONS')
      return new Response(null, {
        status: 204,
        headers: {
          ...cors(origin),
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      });
    if (req.method !== 'POST') return fail(405, 'Use POST.', origin);

    // a few questions a minute for each network, so no one uses up the day's allowance
    if (env.LIMITER) {
      const key = req.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.LIMITER.limit({ key });
      if (!success) return fail(429, 'Too many questions at once. Try again in a minute.', origin, { retry: 60 });
    }

    const text = await req.text();
    if (text.length > MAX_CHARS + 8_000) return fail(413, 'The request is too long.', origin);
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return fail(400, 'The request is not JSON.', origin);
    }
    const messages = readMessages(body);
    if (typeof messages === 'string') return fail(400, messages, origin);

    let answer: unknown;
    try {
      answer = await env.AI.run(MODEL, { messages, stream: true, max_tokens: MAX_TOKENS });
    } catch (e) {
      if (outOfAllowance(e))
        return fail(429, 'Procademy’s free allowance is used up for today.', origin, {
          code: 'quota_exceeded',
          type: 'insufficient_quota',
          retry: untilMidnightUtc(),
        });
      return fail(503, 'The tutor service is busy. Try again in a moment.', origin, { retry: 20 });
    }
    if (!(answer instanceof ReadableStream))
      return fail(503, 'The tutor service gave no answer. Try again in a moment.', origin, { retry: 20 });
    return new Response(toOpenAiStream(answer), {
      headers: { ...cors(origin), 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
    });
  },
};
