/* What the Practice page's tests share: a learner set up as the old suite's block did, the set on screen (the
   player keeps it on its element for tests), answering the question shown as a learner would, playing a set of a
   fixed length to its summary, and a stand-in for the AI service that writes topic questions. */
import { within } from '@testing-library/react';
import type { Session } from '../../../src/core/engine.ts';
import type { Question } from '../../../src/core/types.ts';
import { main, page, tick, typeInto, user } from '../helpers.ts';

/** what the Practice page keeps on this device: the tab and sections, the time, topics, sets with a friend */
export const UI_KEYS = [
  'procademy.ui.unlimited',
  'procademy.ullen.v1',
  'procademy.topiclevel.v1',
  'procademy.topicq.v1',
  'procademy.topics.v1',
  'procademy.topicnames.v1',
  'procademy.vs.v1',
];

/** a 7th grader who has been here before, with 7th grade math saved, and nothing kept on this device */
export function seventhGrader(): void {
  for (const k of UI_KEYS) localStorage.removeItem(k);
  STORE.reset();
  STORE.setProfile({ grade: 7, welcomed: true, seenNews: 'n12', enrolled: ['math-7'] });
}

/** the element a set is drawn in, with the player's hook on it */
type PlayerRoot = HTMLElement & { __session?: Session };

/** the set on screen (the player keeps it on its element) */
export function session(root: HTMLElement = main()): Session {
  const s = (root as PlayerRoot).__session;
  if (!s) throw new Error('no set on screen');
  return s;
}

const wrongFor = (q: Question) =>
  q.type === 'number'
    ? (q.answer as number) + 1
    : q.type === 'choice'
      ? (q.answerIndex! + 1) % q.choices!.length
      : 'zzz';

/** answer the question on screen right (or wrong), as a learner would: pick the choice or type it, then Check */
export async function answerCurrent(correct = true, root: HTMLElement = main()): Promise<void> {
  const s = session(root),
    q = s.items[s.i]!.q;
  if (q.type === 'choice') {
    const k = correct ? q.answerIndex! : (wrongFor(q) as number);
    // the choices are named by their words (often math markup), so the one to press is found by its place
    await user.click(root.querySelector<HTMLElement>(`#choices button[data-k="${k}"]`)!);
  } else
    await typeInto(
      within(root).getByRole('textbox', { name: 'Your answer' }),
      String(correct ? q.answer : wrongFor(q)),
    );
  await user.click(within(root).getByRole('button', { name: 'Check' }));
}

/** the button after an answer (Next question, Finish, See how you did): its words change, so it is found by id */
export const nextButton = (root: HTMLElement = main()) => root.querySelector<HTMLElement>('#next');

/** End session, under the running score of unlimited practice */
export const endSession = () => user.click(page().getByRole('button', { name: 'End session' }));

/** answer every question right until the summary shows (a set of a fixed length) */
export async function finishSet(): Promise<HTMLElement> {
  for (let k = 0; k < 40 && !main().querySelector('.summary'); k++) {
    const m = main();
    if (m.querySelector('#check') && !m.querySelector('.feedback')) await answerCurrent(true, m);
    await tick();
    const nx = nextButton(m);
    if (nx) await user.click(nx);
    await tick();
  }
  return main();
}

/** a reply from an AI service, streamed as the services send it */
export const sse = (t: string) =>
  new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\ndata: [DONE]\n\n`, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });

/**
 * A stand-in for the free AI service that writes topic questions: every request is answered at once, with numbered
 * questions ("Tide question 1?", the right answer "Right 1"), each with a reason except the second. The system
 * prompts it was sent are kept, to see what was asked for. restore() puts the tutor's own fetch back.
 */
export function standInWriter() {
  const T = TUTOR,
    realFetch = T.fetch,
    use0 = T.cloud.use.slice(),
    systems: string[] = [];
  let n = 0;
  const clearWaits = () => {
    for (const k of Object.keys(T._nextFree)) delete T._nextFree[k];
  };
  clearWaits();
  T.cloud.use = ['llm7'];
  T.fetch = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { messages: { content: string }[] },
      sys = body.messages[0]!.content;
    if (!/You write multiple-choice/.test(sys)) return sse('{"answers": []}');
    systems.push(sys);
    const want = Number((/Write (\d+) questions/.exec(body.messages[1]!.content) || [])[1] || 5),
      questions = [];
    for (let k = 0; k < want; k++) {
      n++;
      questions.push({
        question: `Tide question ${n}?`,
        choices: [`Right ${n}`, `Wrong ${n}a`, `Wrong ${n}b`, `Wrong ${n}c`],
        answer: 0,
        why: n === 2 ? '' : `Because of ${n}.`,
      });
    }
    return sse(JSON.stringify({ questions }));
  }) as typeof T.fetch;
  return {
    systems,
    restore() {
      T.fetch = realFetch;
      T.cloud.use = use0;
      clearWaits();
    },
  };
}
