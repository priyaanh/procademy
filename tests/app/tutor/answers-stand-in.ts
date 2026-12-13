/* A stand-in for the free AI services the tutor asks (the old suite's TU.fetch): every request is recorded with its
   service and body, and answered with the words set for it, streamed a few at a time as the services do. A service
   can be set to fail with a status. Nothing ever reaches the network. */
import { tick } from '../helpers.ts';

/** one request the tutor sent: which service, what it sent, and when */
export interface Asked {
  svc: 'llm7' | 'pollinations';
  body: { model?: string; messages: { role: string; content: string }[]; reasoning_effort?: string };
  t: number;
}

/** the services' answer streamed as server-sent events, a word group at a time */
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

export const who = (url: string): Asked['svc'] => (url.includes('llm7') ? 'llm7' : 'pollinations');

/** every free service ready to answer again (no rest after the last answer) */
export function free(): void {
  for (const k of Object.keys(TUTOR._nextFree)) delete TUTOR._nextFree[k];
}

/** put the stand-in in place of the tutor's network; restore() puts the real one back */
export function standIn(words: string[] = ['Here it is.']) {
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

/** jsdom's Blob has no stream(), which a share link's packing reads through (a browser has it): fill it in */
export function blobStreams(): void {
  Blob.prototype.stream ??= function (this: Blob) {
    const blob = this;
    return new ReadableStream({
      async start(ctrl) {
        ctrl.enqueue(new Uint8Array(await blob.arrayBuffer()));
        ctrl.close();
      },
    });
  } as Blob['stream'];
}
