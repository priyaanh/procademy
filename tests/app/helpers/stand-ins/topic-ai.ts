/* A stand-in for the free AI services behind practice on any topic, answering TUTOR.fetch as they would: questions
   streamed in one per chunk (with a short name for the topic first when asked), a background check that agrees with
   every question but the third, and names for topics listed before they had one. It keeps what it was asked. */

/** an OpenAI-style request body, as the tutor sends it */
export interface AiRequest {
  messages: { role: string; content: string }[];
}

export interface StandInAi {
  /** 'unsuitable' declines the topic; 'quota' makes llm7 say its daily allowance is used up (the test answers 429 for it with quotaReply) */
  mode: 'ok' | 'unsuitable' | 'quota';
  /** milliseconds between streamed chunks */
  gap: number;
  /** a reply is still streaming */
  streaming: boolean;
  /** questions numbered across every request */
  n: number;
  /** what the AI writes for question i, in place of "Question number i?" (its right choice must say Right) */
  write: ((i: number) => Record<string, unknown>) | null;
  /** requests to write questions, to check them, and to name topics */
  gen: AiRequest[];
  chk: AiRequest[];
  namer: AiRequest[];
  /** the stand-in's TUTOR.fetch */
  fetch: (url: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function standInAi(): StandInAi {
  const enc = new TextEncoder();
  const ai: StandInAi = {
    mode: 'ok',
    gap: 5,
    streaming: false,
    n: 0,
    write: null,
    gen: [],
    chk: [],
    namer: [],
    fetch: async (_url, init) => {
      const b = JSON.parse(String(init?.body)) as AiRequest,
        sys = b.messages[0]!.content,
        ask = b.messages[1]?.content ?? '';
      if (/Give each one a short name/.test(sys)) {
        // naming topics listed before they had a name
        ai.namer.push(b);
        return stream([JSON.stringify({ titles: ask.split('\n').map((l) => 'Named ' + l.replace(/^\d+\.\s*/, '')) })]);
      }
      if (/You write multiple-choice/.test(sys)) {
        ai.gen.push(b);
        if (ai.mode === 'unsuitable') return stream(['{"error": "not suitable"}']);
        const topic = (ask.match(/^Topic: (.*)$/m) || [])[1] || '';
        // asked for a name: it comes first, as the AI writes it (with a full stop to tidy away)
        const n = Number((ask.match(/Write (\d+) questions/) || [])[1] || 5),
          title = /"title" is a short name/.test(sys) ? `"title": ${JSON.stringify('All about ' + topic + '.')}, ` : '',
          parts = ['```json\n{' + title + '"questions": ['];
        for (let k = 0; k < n; k++) {
          const i = ++ai.n;
          parts.push(
            (k ? ',' : '') +
              JSON.stringify(
                ai.write?.(i) ?? {
                  question: `Question number ${i}?`,
                  choices: [`Right ${i}`, `Wrong ${i}a`, `Wrong ${i}b`, `Wrong ${i}c`],
                  work: 'Because.',
                  answer: 0,
                  why: `Because of ${i}.`,
                },
              ),
          );
        }
        parts.push(']}\n```');
        return stream(parts); // one question per chunk, as it would stream
      }
      ai.chk.push(b);
      // answers each question by finding its "Right" choice, except the third, which it doubts
      const answers = ask.split(/\n(?=\d+\. )/).map((blk, k) => {
        const at = blk
          .split('\n')
          .slice(1)
          .findIndex((l) => /: Right/.test(l));
        return k === 2 ? (at + 1) % 4 : at;
      });
      return stream([JSON.stringify({ answers })]);
    },
  };
  /** a streamed reply (server-sent events), one chunk every `gap` milliseconds */
  function stream(parts: string[]): Response {
    const body = new ReadableStream<Uint8Array>({
      async start(c) {
        ai.streaming = true;
        for (const w of parts) {
          await wait(ai.gap);
          c.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: w } }] }) + '\n\n'));
        }
        c.enqueue(enc.encode('data: [DONE]\n\n'));
        c.close();
        ai.streaming = false;
      },
    });
    return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }
  return ai;
}

/** llm7 out of its daily allowance (while ai.mode is 'quota'), as the service says it: 429 with when it resets */
export const quotaReply = () =>
  new Response(
    JSON.stringify({
      error: {
        message: 'Daily token quota exceeded.',
        type: 'insufficient_quota',
        code: 'quota_exceeded',
        retry_after: 16622,
      },
    }),
    { status: 429, headers: { 'Content-Type': 'application/json' } },
  );
