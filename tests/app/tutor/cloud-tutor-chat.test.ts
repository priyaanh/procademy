// The free cloud tutor, with a stand-in network: it opens ready from a skill page and answers at once; replies are
// rendered safely; requests carry the lesson but nothing about the learner; and when a service is busy, asks for a
// key, never answers or goes quiet, the other one answers or the panel counts down.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, page, text, tick, user } from '../helpers/index.ts';
import {
  askAndWait,
  type Call,
  free,
  freeServicesOnly,
  lastSaid,
  net,
  panel,
  record,
  restoreNetwork,
  standIn,
  until,
  useStandIn,
  who,
} from '../helpers/stand-ins/tutor.ts';

const S = STORE,
  TU = TUTOR,
  UI = TUTORUI;

beforeAll(async () => {
  S.reset();
  // a learner with a name and points, so a request can be checked for them
  S.setProfile({ welcomed: true, name: 'Sam', tutor: undefined });
  S.get().points = 1234;
  S.save();
  useStandIn();
  freeServicesOnly();
  await TU.unload();
});
afterAll(async () => {
  restoreNetwork();
  await TU.unload();
});

describe('asking from a skill page', () => {
  test('tutor: a skill page tells the tutor what is on screen', async () => {
    await go('#/skill/math7.circles');
    const ctx = UI.getContext();
    expect(ctx).toBeTruthy();
    expect(ctx!.skill).toBe('Area and circumference of circles');
    expect(String(ctx!.notes).length).toBeGreaterThan(50);
  });

  test('tutor: it opens ready, on the free cloud tutor, with nothing to download', async () => {
    await user.click(page().getByRole('button', { name: 'Ask the tutor to explain', hidden: true }));
    await until(() => UI.history().length === 2 && !TU.busy() && UI.history()[1]!.content, 1200);
    expect(panel()).toBeInTheDocument();
    expect(panel()).toBeVisible();
    expect(TU.state).toBe('ready');
    expect(TU.isCloud()).toBe(true);
  });

  test('tutor: no setup step and no download size in the chat', () => {
    expect(panel().querySelector('#tutor-start')).not.toBeInTheDocument();
    expect(text(panel().querySelector('#tutor-body'))).not.toMatch(/GB|MB/);
  });

  test('tutor: the "Explain it" question is sent straight away', () => {
    const h = UI.history();
    expect(h).toHaveLength(2);
    expect(h[0]!.role).toBe('user');
    expect(h[0]!.content).toMatch(/Area and circumference/);
  });

  test('tutor: replies render a little markdown, escape HTML and tidy LaTeX (a fraction is stacked)', () => {
    const shown = panel().querySelector<HTMLElement>('.tmsg.assistant:last-child');
    expect(shown).toBeInTheDocument();
    expect(shown!.querySelector('b')).toBeInTheDocument();
    expect(shown!.querySelector('script')).not.toBeInTheDocument();
    expect(text(shown)).toContain('<script>');
    expect(shown!.querySelector('.frac .num')).toHaveTextContent(/^1$/);
    expect(shown!.querySelector('.frac .den')).toHaveTextContent(/^2$/);
    expect(within(shown!).getAllByRole('listitem')).toHaveLength(2);
  });

  test('tutor: the first cloud request goes to LLM7, streams, and carries the lesson as context', () => {
    const req = net.calls[0];
    expect(req).toBeTruthy();
    expect(req!.url).toBe(TU.PROVIDERS.find((p) => p.id === 'llm7')!.url);
    expect(req!.body.model).toBe('gpt-oss:20b');
    expect(req!.body.stream).toBe(true);
    expect(req!.body.messages[0]!.role).toBe('system');
    expect(req!.body.messages[0]!.content).toContain('Lesson notes');
  });

  test('tutor: the request carries no name and no progress', () => {
    const sent = JSON.stringify(net.calls[0]!.body);
    const pts = S.get().points;
    expect(sent).not.toContain('Sam');
    // a lesson may say “all the points on a circle”; a points total is what mustn't go
    expect(sent).not.toMatch(new RegExp(`\\b${pts}\\s*(points|pts)\\b|points\\W{1,3}${pts}\\b`, 'i'));
  });

  test('tutor: the panel says where cloud answers come from', () => {
    const note = text(panel().querySelector('#tutor-note'));
    expect(note).toMatch(/LLM7/);
    expect(note).toMatch(/Pollinations/);
  });
});

describe('when a service is busy', () => {
  let calls: Call[] = [];

  test('tutor: when LLM7 is busy, Pollinations answers straight away', async () => {
    // LLM7 busy for a moment while Pollinations is free
    free();
    net.plan.llm7.push({ status: 429, retry: 1, header: false });
    calls = await askAndWait('Show me another example');
    expect(calls).toHaveLength(2);
    expect(calls[0]!.svc).toBe('llm7');
    expect(calls[1]!.svc).toBe('pollinations');
    expect(calls[1]!.t - calls[0]!.t).toBeLessThan(500);
    expect(TU.lastProvider).toBe('pollinations');
  });

  test('tutor: each service gets only the settings it accepts (LLM7 rejects reasoning_effort)', () => {
    expect(calls[0]!.body).not.toHaveProperty('reasoning_effort');
    expect(calls[1]!.body.reasoning_effort).toBe('low');
  });

  test('tutor: the next question goes to LLM7 while Pollinations rests', async () => {
    // straight after, Pollinations is on its 30-second rest, so LLM7 is asked, not a 30-second wait
    calls = await askAndWait('And another');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.svc).toBe('llm7');
  });

  test('tutor: it waits for whichever service is free sooner (2 s, not 30 s)', async () => {
    // LLM7 busy for two seconds while Pollinations rests: wait the two seconds for LLM7
    net.plan.llm7.push({ status: 429, retry: 2 });
    calls = await askAndWait('Two-second wait');
    expect(calls).toHaveLength(2);
    expect(calls.every((c) => c.svc === 'llm7')).toBe(true);
    expect(calls[1]!.t - calls[0]!.t).toBeGreaterThanOrEqual(1800);
    expect(calls[1]!.t - calls[0]!.t).toBeLessThan(10000);
  });

  test('tutor: if LLM7 starts asking for a key, Pollinations answers', async () => {
    free();
    net.plan.llm7.push({ status: 401 });
    calls = await askAndWait('Once more');
    expect(calls).toHaveLength(2);
    expect(calls[1]!.svc).toBe('pollinations');
    expect(lastSaid().content).toContain('Step 1');
  });

  describe('every service busy', () => {
    let pending: Promise<Call[]>;

    test('tutor: when every service is busy, the panel counts down', async () => {
      // it shows Procademy's own step if there is one, then the reply comes
      free();
      TU._nextFree.pollinations = Date.now() + 4000;
      net.plan.llm7.push({ status: 429, retry: 3 });
      pending = askAndWait('Both busy');
      await tick(700);
      const counting =
        /next reply in/.test(text(panel().querySelector('#tutor-status'))) || /coming in/.test(text(panel()));
      expect(counting, `the panel said: ${text(panel())}`).toBe(true);
    });

    test('tutor: after the countdown it sends again and the answer arrives', async () => {
      calls = await pending;
      expect(calls).toHaveLength(2);
      expect(lastSaid().content).toContain('Step 1');
    });
  });
});

describe('a service that never answers, or goes quiet', () => {
  beforeAll(() => {
    free();
    TU.limits = { firstByte: 0.4, idle: 0.4 };
  });
  afterAll(() => {
    TU.fetch = standIn;
    TU.limits = { firstByte: 25, idle: 30 };
    free();
  });

  test('tutor: a service that never answers is given up on, and the other answers', async () => {
    // after the first-reply limit the other service answers
    TU.fetch = (input, init) =>
      who(String(input)) === 'llm7'
        ? new Promise<Response>((_res, rej) => {
            record(input, init);
            init!.signal!.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')));
          })
        : standIn(input, init);
    const calls = await askAndWait('Hanging service');
    expect(calls).toHaveLength(2);
    expect(calls[0]!.svc).toBe('llm7');
    expect(calls[1]!.svc).toBe('pollinations');
    expect(calls[1]!.t - calls[0]!.t).toBeLessThan(1500);
    expect(lastSaid().content).toContain('Step 1');
  });

  test('tutor: a stream that goes quiet ends with what arrived', async () => {
    // a stream that starts and then goes quiet: what arrived is kept, and the tutor is not stuck
    free();
    TU.fetch = async (input, init) => {
      record(input, init);
      const enc = new TextEncoder();
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          c.enqueue(
            enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: 'Partial answer.' } }] }) + '\n\n'),
          );
          init!.signal!.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError')));
        },
      });
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
    await askAndWait('Quiet stream');
    expect(TU.busy()).toBe(false);
    expect(lastSaid().content).toBe('Partial answer.');
  });
});

test('tutor: the panel closes', async () => {
  await user.click(within(panel()).getByRole('button', { name: 'Close the tutor' }));
  expect(panel()).not.toBeVisible();
});
