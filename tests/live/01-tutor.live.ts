// The tutor against the real free services, in the built site with its security policy on: the cloud tutor explains
// a checked answer step by step and gives a hint without the answer, four questions in a row each come back within
// 40 seconds, and unlimited mode answers on this device while the cloud is busy (it downloads its model, about
// 350 MB). TUTOR_MODEL starts that on-device model instead of the cloud. By hand only: bun run test:live-tutor.
import { expect, type Page, test } from '@playwright/test';
import { openSite, type Site } from './site.ts';

const MODEL = process.env.TUTOR_MODEL || 'cloud';
/** a checked two-step equation, as the practice player hands it to the tutor */
const CTX = {
  course: '7th grade math',
  skill: 'Two-step equations',
  question: 'Solve for x. 3x + 5 = 20',
  steps: [
    'Subtract 5 from both sides: 3x = 15.',
    'Divide both sides by 3: x = 15 ÷ 3.',
    'x = 5. Check: 3(5) + 5 = 20.',
  ],
  answer: '5',
  answerShown: true,
};

// one page for the whole file, in order, as a learner's tutor is: the tutor is started once and every question uses
// it. A check that fails doesn't stop the rest: Playwright opens a new page for them, and the tutor starts again.
let site: Site, page: Page, started: { secs: number; error: string };
test.beforeAll(async ({ playwright }) => {
  site = await openSite(playwright, '#/');
  page = site.page;
  await page.waitForFunction(() => 'TUTOR' in window);
  started = await page.evaluate(async (model) => {
    (TUTOR as typeof TUTOR & { debug: boolean }).debug = true;
    let last = -1;
    TUTOR.on((t) => {
      const p = Math.round((t.progress.fraction || 0) * 10);
      if (t.state === 'loading' && p !== last) {
        last = p;
        console.log(`progress ${p * 10}% ${(t.progress.text || '').slice(0, 80)}`);
      }
    });
    const t0 = performance.now(),
      secs = () => Math.round((performance.now() - t0) / 1000);
    try {
      await TUTOR.start(model);
      return { secs: secs(), error: '' };
    } catch (e) {
      return { secs: secs(), error: String(e) };
    }
  }, MODEL);
  console.log(`model ${MODEL} loaded in ${started.secs} s`);
});
test.afterAll(async () => {
  await site.close();
});

test(`the tutor starts: ${MODEL}`, async () => {
  if (MODEL !== 'cloud') {
    expect(await page.evaluate(() => TUTOR.supported()), 'WebGPU is there (navigator.gpu)').toBe(true);
    const adapter = await page.evaluate(async () => {
      const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
      return !!(await gpu?.requestAdapter());
    });
    expect(adapter, 'a WebGPU adapter was found').toBe(true);
  }
  expect(started.error).toBe('');
  expect(await page.evaluate(() => TUTOR.state)).toBe('ready');
});

test('it streams an explanation that uses the checked answer, with no thinking block', async () => {
  const r = await page.evaluate(async (ctx) => {
    const t0 = performance.now();
    let pieces = 0;
    const text = await TUTOR.ask(
      [{ role: 'user', content: 'Explain how to get this answer, step by step.' }],
      ctx,
      () => {
        pieces++;
      },
    );
    return { text, pieces, secs: Math.round((performance.now() - t0) / 1000) };
  }, CTX);
  console.log(`--- answer 1 (${r.secs} s) ---\n${r.text}\n---`);
  expect(r.text.length, 'an explanation').toBeGreaterThan(40);
  expect(r.pieces, 'streamed, in pieces as it is written').toBeGreaterThan(3);
  expect(r.text, 'it uses the checked answer').toMatch(/5/);
  expect(r.text, 'and shows no thinking block').not.toMatch(/<think>/);
});

test('a hint does not give the answer away', async () => {
  const hint = await page.evaluate(
    (ctx) =>
      TUTOR.ask([{ role: 'user', content: 'Give me a hint, without telling me the answer.' }], ctx, null, (w) => {
        if (w && w.seconds % 10 === 0) console.log(`waiting for the free slot: ${w.seconds} s`);
      }),
    { ...CTX, steps: CTX.steps.slice(0, 2), answerShown: false },
  );
  console.log(`--- answer 2 ---\n${hint}\n---`);
  expect(hint.length, 'a hint').toBeGreaterThan(20);
  expect(hint, 'that does not state x = 5').not.toMatch(/x\s*=\s*5\b/);
});

test('four questions in a row are each answered within 40 seconds', async () => {
  test.skip(MODEL !== 'cloud', 'the cloud tutor only');
  const times = await page.evaluate(async () => {
    const times: number[] = [];
    for (let k = 1; k <= 4; k++) {
      const t0 = performance.now();
      const n = Math.floor(Math.random() * 900) + 100; // a fresh question each run, so no answer is cached
      const a = await TUTOR.ask(
        [{ role: 'user', content: `In one sentence, what is ${n} + ${k}?` }],
        null,
        null,
        (w) => {
          if (w) console.log(`waiting ${w.seconds} s`);
        },
      );
      times.push(Math.round((performance.now() - t0) / 100) / 10);
      console.log(`question ${k}: ${times[k - 1]} s via ${TUTOR.lastProvider}: ${a.slice(0, 60)}`);
    }
    return times;
  });
  // the free services slow down after heavy use (LLM7 asks for longer waits, Pollinations keeps 30 s), so the honest
  // bar is "never stuck": every answer arrives, and none waits past one Pollinations slot
  expect(
    times.filter((t) => t >= 40),
    `each answered within 40 s (${times.join(', ')} s)`,
  ).toEqual([]);
});

test('unlimited mode: with the cloud busy, five questions in a row are answered on this device', async () => {
  const r = await page.evaluate(async () => {
    const t0 = performance.now();
    let last = -1;
    TUTOR.on((t) => {
      const p = Math.round((t.local.progress.fraction || 0) * 10);
      if (t.local.state === 'loading' && p !== last) {
        last = p;
        console.log(`local ${p * 10}% ${(t.local.progress.text || '').slice(0, 80)}`);
      }
    });
    await TUTOR.prepareLocal('Qwen3-0.6B-q4f16_1-MLC');
    const ready = TUTOR.localReady(),
      secs = Math.round((performance.now() - t0) / 1000),
      times: number[] = [],
      via: (string | null)[] = [];
    for (let k = 1; ready && k <= 5; k++) {
      TUTOR._nextFree.procademy = Date.now() + 60000; // the cloud is busy
      TUTOR._nextFree.llm7 = Date.now() + 60000;
      TUTOR._nextFree.pollinations = Date.now() + 30000;
      const t1 = performance.now();
      const n = Math.floor(Math.random() * 90) + 10;
      const a = await TUTOR.ask([{ role: 'user', content: `In one sentence, what is ${n} + ${k}?` }], null);
      times.push(Math.round((performance.now() - t1) / 100) / 10);
      via.push(TUTOR.lastProvider);
      console.log(`question ${k}: ${times[k - 1]} s via ${TUTOR.lastProvider}: ${a.slice(0, 60)}`);
    }
    return { ready, secs, error: TUTOR.local.error, times, via };
  });
  expect(r.ready, `unlimited mode ready (${r.secs} s)${r.error ? `: ${r.error}` : ''}`).toBe(true);
  expect(r.via, 'each answered on this device').toEqual(['device', 'device', 'device', 'device', 'device']);
  expect(
    r.times.filter((t) => t >= 15),
    `with no waiting (${r.times.join(', ')} s)`,
  ).toEqual([]);
});
