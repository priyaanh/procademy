/* The free AI services the tutor asks, stood in for (the old suite's TU.fetch); nothing reaches the network.
   - answerWith(words): every service answers with these words, streamed as the services do, or fails with a status;
     each request is kept in its asked list.
   - useStandIn(): for the cloud-tutor files: every request kept with its service, body, key and time (net.calls),
     and each service can be set to answer busy (or ask for a key) for its next calls; otherwise a short reply.
   Also: asking in the panel as a learner does and waiting for the answer, and a stand-in on-device model. */
import { within } from '@testing-library/react';
import { tick, typeInto, user } from '../index.ts';

export type Service = 'procademy' | 'llm7' | 'pollinations';

/** what the tutor sent to a service */
export interface Sent {
  model?: string;
  stream?: boolean;
  reasoning_effort?: string;
  messages: { role: string; content: string }[];
}

/** one request the tutor made */
export interface Call {
  url: string;
  svc: Service;
  body: Sent;
  /** the Authorization header ('' when none) */
  auth: string;
  t: number;
}

/** how a service answers its next call instead of a reply: a status, and the wait it asks for */
export interface Busy {
  status: number;
  retry?: number;
  /** false: no Retry-After header, only the wait in the body */
  header?: boolean;
  /** the error code in the body ('busy' unless given; 'quota_exceeded' for a day's allowance used up) */
  code?: string;
}

export const who = (url: string): Service =>
  url.includes('workers.dev') ? 'procademy' : url.includes('llm7') ? 'llm7' : 'pollinations';

/** the services' streamed answer (server-sent events), a few words at a time */
export function sse(words: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    async start(ctrl) {
      for (const w of words) {
        await tick(2);
        ctrl.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: w } }] }) + '\n\n'));
      }
      ctrl.enqueue(enc.encode('data: [DONE]\n\n'));
      ctrl.close();
    },
  });
}

/** the reply every service gives: a little markdown, some HTML to escape, LaTeX to tidy, and a list */
export const REPLY = ['**Step 1:** ', 'add <script>x</script> ', 'the \\frac{1}{2} ', 'numbers.\n- one\n- two'];

/** every request so far, and how each service answers its next ones (empty: a normal reply) */
export const net = {
  calls: [] as Call[],
  plan: { procademy: [] as Busy[], llm7: [] as Busy[], pollinations: [] as Busy[] },
};

/** keep a request in net.calls */
export function record(input: RequestInfo | URL, init?: RequestInit): Call {
  const url = String(input);
  const headers = (init?.headers ?? {}) as Record<string, string>;
  const call: Call = {
    url,
    svc: who(url),
    body: JSON.parse(String(init?.body)) as Sent,
    auth: headers.Authorization ?? '',
    t: performance.now(),
  };
  net.calls.push(call);
  return call;
}

/** the stand-in for TUTOR.fetch */
export const standIn: typeof TUTOR.fetch = async (input, init) => {
  const { svc } = record(input, init);
  const next = net.plan[svc].shift();
  if (next)
    return new Response(JSON.stringify({ error: { code: next.code || 'busy', retry_after: next.retry } }), {
      status: next.status,
      headers: {
        'Content-Type': 'application/json',
        ...(next.header === false ? {} : { 'Retry-After': String(next.retry || 1) }),
      },
    });
  return new Response(sse(REPLY), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
};

const realFetch = TUTOR.fetch;
/** put the stand-in in place of the tutor's network */
export function useStandIn(): void {
  net.calls.length = 0;
  net.plan.procademy.length = 0;
  net.plan.llm7.length = 0;
  net.plan.pollinations.length = 0;
  TUTOR.fetch = standIn;
}
/** LLM7 and Pollinations only, as for a learner who unticks Procademy's own service in the tutor's settings: for the
    files about how the two free services share the work (Procademy's own service has its own file) */
export function freeServicesOnly(): void {
  const tutor = STORE.get().profile.tutor || {};
  STORE.setProfile({ tutor: { ...tutor, cloudOff: [...new Set([...(tutor.cloudOff || []), 'procademy'])] } });
  TUTOR.cloud.use = TUTOR.cloud.use.filter((id) => id !== 'procademy');
}
/** the tutor's own network back, and its time limits as they were */
export function restoreNetwork(): void {
  TUTOR.fetch = realFetch;
  TUTOR.limits = { firstByte: 25, idle: 30 };
  free();
}

/** every service ready to answer again (no rest after its last answer) */
export function free(): void {
  for (const k of Object.keys(TUTOR._nextFree)) delete TUTOR._nextFree[k];
}

/** wait until fn() is true, or ms have passed; says whether it came true */
export async function until(fn: () => unknown, ms = 3000): Promise<boolean> {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (fn()) return true;
    await tick(20);
  }
  return false;
}

/** the tutor's panel (the aside "Procademy tutor") */
export const panel = (): HTMLElement => document.getElementById('tutor')!;

/** ask in the panel as a learner does (type, then Send), wait for the answer, and give the requests it made */
export async function askAndWait(question: string, limit = 200): Promise<Call[]> {
  const n = net.calls.length,
    said = TUTORUI.history().length;
  const p = within(panel());
  await typeInto(p.getByRole('textbox', { name: 'Your question' }), question);
  await user.click(p.getByRole('button', { name: 'Send' }));
  // sent: the tutor is answering, a service was asked, or (an answer from this device comes at once) it is in the chat
  await until(() => TUTOR.busy() || net.calls.length > n || TUTORUI.history().length > said, 2000);
  await until(() => !TUTOR.busy(), limit * 25);
  return net.calls.slice(n);
}

/** the last message in the chat */
export const lastSaid = () => TUTORUI.history().slice(-1)[0]!;

type Factory = NonNullable<typeof TUTOR.engineFactory>;
type Made = Awaited<ReturnType<Factory>>;
/** what the tutor asks a model on this device */
export type DeviceAsk = Parameters<NonNullable<Made['chat']>['completions']['create']>[0];

/** a stand-in for a model on this device (TUTOR.engineFactory): it reports its download, takes `wait` ms to be
    ready, keeps every request in `asked`, and always answers `answer` */
export function deviceModel(answer: string, asked: DeviceAsk[], wait: number, reportsDone = false): Factory {
  return async (_id, onProgress) => {
    onProgress({ text: 'Fetching', progress: 0.5 });
    await tick(wait);
    if (reportsDone) onProgress({ text: 'Done', progress: 1 });
    return {
      chat: {
        completions: {
          create: async (r) => {
            asked.push(r);
            return (async function* () {
              yield { choices: [{ delta: { content: answer } }] };
            })();
          },
        },
      },
    };
  };
}

/** unlimited mode's on-device helper back to not started */
export function localOff(): void {
  TUTOR.local = { state: 'off', progress: { text: '', fraction: 0 }, modelId: null, error: '' };
}

/** one request the tutor sent: which service, what it sent, and when */
export interface Asked {
  svc: Service;
  body: { model?: string; messages: { role: string; content: string }[]; reasoning_effort?: string };
  t: number;
}

/** the simple stand-in: every service answers with these words (or fails with a status); restore() puts the
    real network back */
export function answerWith(words: string[] = ['Here it is.']) {
  const real = TUTOR.fetch;
  const net = {
    asked: [] as Asked[],
    /** the words of every answer from now on */
    words,
    /** a service that fails, with the status it answers */
    fail: null as Partial<Record<Asked['svc'], number>> | null,
    restore() {
      TUTOR.fetch = real;
    },
  };
  TUTOR.fetch = async (url, init) => {
    const svc = who(String(url));
    net.asked.push({ svc, body: JSON.parse(String(init?.body)), t: performance.now() });
    const status = net.fail?.[svc];
    if (status)
      return new Response(JSON.stringify({ error: { message: 'down' } }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    return new Response(sse(net.words), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };
  return net;
}

/** wait until the tutor has finished answering */
export async function settled(rounds = 200): Promise<void> {
  for (let k = 0; k < rounds && TUTOR.busy(); k++) await tick(20);
  await tick(20);
}
