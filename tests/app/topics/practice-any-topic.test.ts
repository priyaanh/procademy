// Practice any topic: reviewed questions start at once; questions the AI writes (a stand-in here) stream in, the
// first shown while the rest are still coming, and are checked in the background; topics get short names; a used-up
// daily allowance is waited out, and said.
import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, tick, user } from '../helpers/index.ts';
import { type AiRequest, quotaReply, standInAi } from '../helpers/stand-ins/topic-ai.ts';

const S = STORE,
  TU = TUTOR;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
/** the page as the topic player keeps it (its test hook: where the question came from, and whether it was checked) */
const tp = () => (main() as HTMLElement & { __tp?: { source: string | undefined; checked: boolean } }).__tp;
const choices = () => main().querySelector<HTMLElement>('#choices');
const question = () => text(main().querySelector('.question'));
const feedback = () => text(main().querySelector('#feedback'));
const tally = () => text(main().querySelector('.ul-tally'));
const heading = () => text(page().getByRole('heading', { level: 1 }));
const todayQ = () => (S.get().days[S.today()] || { q: 0 }).q;
const last = (list: AiRequest[]) => list[list.length - 1]!;
/** choose the right answer (a stand-in question's right choice says Right) or a wrong one */
const pick = (good: boolean) =>
  user.click(
    within(choices()!)
      .getAllByRole('button')
      .find((b) => good === /Right/.test(b.textContent ?? ''))!,
  );
/** the topic box on the Practice page, where it is drawn (on a tab that may be closed) */
const topicForm = () => main().querySelector<HTMLFormElement>('#ul-topic')!;

const ai = standInAi();
const use0 = TU.cloud.use.slice();
const clearWaits = () => {
  for (const k of Object.keys(TU._nextFree)) delete TU._nextFree[k];
};

beforeAll(() => {
  vi.spyOn(TU, 'fetch').mockImplementation(ai.fetch);
  clearWaits();
  for (const k of ['procademy.topicq.v1', 'procademy.aiwait.v1', 'procademy.topicnames.v1']) localStorage.removeItem(k);
  TU.cloud.use = ['llm7'];
});
afterAll(() => {
  ai.mode = 'ok';
  clearWaits();
  localStorage.removeItem('procademy.aiwait.v1');
  localStorage.removeItem('procademy.topicq.v1');
  vi.mocked(TU.fetch).mockRestore();
  TU.cloud.use = use0;
  S.reset();
});

describe('reading the AI’s reply, and the reviewed questions', () => {
  test('topics: the AI’s reply is read forgivingly, question by question as it streams in, and a question with repeated choices is refused', () => {
    expect(TOPICS.parse('Sure! ```json {"a": "it\\\'s", "b": [1, 2,],} ```')!.a).toBe("it's");
    expect(TOPICS.valid({ question: 'Which is it?', choices: ['a', 'A', 'b', 'c'], answer: 0 })).toBeNull();
    expect(TOPICS.valid({ question: 'Which is it?', choices: ['a', 'b', 'c', 'd'], answer: '2' })!.answer).toBe(2);
    expect(
      TOPICS.finished(
        '{"questions": [{"question": "One?", "choices": ["a", "b", "c", "d"], "answer": 0}, {"question": "Tw',
      ),
    ).toHaveLength(1);
  });

  test('topics: the reviewed questions are complete: four different choices, an answer and a reason, and no emojis', () => {
    expect(Object.keys(TOPIC_BANK).length).toBeGreaterThanOrEqual(12);
    for (const [topic, list] of Object.entries(TOPIC_BANK)) {
      expect(list.length, topic).toBeGreaterThanOrEqual(10);
      for (const [q, c, a, w] of list) {
        expect(q, topic).toBeTruthy();
        expect(c, q).toHaveLength(4);
        expect(new Set(c).size, q).toBe(4);
        expect(a, q).toBe(0);
        expect(w, q).toBeTruthy();
        expect(q + c.join('') + w).not.toMatch(EMOJI);
      }
    }
  });
});

describe('a suggested topic', () => {
  beforeAll(() => {
    S.reset();
    S.setProfile({ grade: 7 });
  });

  test('topics: the Practice page suggests twelve topics, each with reviewed questions, at your grade, with no emojis', async () => {
    await go('#/unlimited');
    const form = topicForm();
    expect(form).toBeInTheDocument();
    const chips = [...form.querySelectorAll<HTMLElement>('.chip-btn')];
    expect(chips.length).toBeGreaterThanOrEqual(12);
    expect(within(form).getByRole('combobox', { name: 'Grade', hidden: true })).toHaveValue('7');
    expect(text(form)).not.toMatch(EMOJI);
    // the suite's SUGGESTED_ALL_BANKED: the last twelve chips each have reviewed questions
    for (const a of chips.slice(-12)) expect(TOPICS.bankFor(text(a)), text(a)).toBeTruthy();
  });

  let g0 = 0;
  test('topics: a suggested topic starts at once, with reviewed questions, no AI request and no “written by AI” label', async () => {
    g0 = ai.gen.length;
    await go('#/unlimited/topic/7/Photosynthesis');
    expect(choices()).toBeInTheDocument();
    expect(tp()!.source).toBe('bank');
    expect(text(main())).not.toMatch(/\bAI\b/);
    expect(ai.gen).toHaveLength(g0);
  });

  test('topics: a right answer says Correct, well done, and why', async () => {
    const bankQ = TOPIC_BANK.photosynthesis!.find((x) => x[0] === text(main().querySelector('.question p')))!;
    await user.click(within(choices()!).getByRole('button', { name: bankQ[1][0] }));
    expect(feedback()).toMatch(/^Correct, well done\./);
    expect(feedback()).toContain(bankQ[3]);
    expect(page().queryByRole('button', { name: 'This looks wrong' })).not.toBeInTheDocument();
    expect(tally()).toMatch(/Answered 1/);
  });
});

describe('any other topic: questions written as they stream in', () => {
  let g0 = 0;
  beforeAll(() => {
    g0 = ai.gen.length;
  });

  test('topics: while the first questions are written it says so plainly, never that the AI is busy; the topic shows as typed, with a capital letter', async () => {
    ai.gap = 120;
    await go('#/unlimited/topic/7/lighthouses');
    expect(main()).toHaveTextContent(/Getting questions ready on Lighthouses/);
    expect(heading()).toBe('Lighthouses');
    expect(text(main())).not.toMatch(/busy/i);
  });

  test('topics: the first question appears as soon as it is written, while the rest are still coming', async () => {
    await waitFor(() => expect(choices()).toBeInTheDocument());
    expect(ai.streaming).toBe(true);
    expect(question()).toMatch(/Question number 1\?/);
    expect(text(main())).not.toMatch(/\bAI\b/);
    const asked = last(ai.gen);
    expect(asked.messages[1]!.content).toMatch(/Write 5 questions/);
    expect(asked.messages[0]!.content).toMatch(/7th grade/);
    expect(asked.messages[0]!.content).toMatch(/friendly tone/);
    expect(asked.messages[0]!.content).toMatch(/No emojis/);
  });

  test('topic names: the AI sums the topic up in a short name in the same reply as its first questions, and the heading shows it', () => {
    expect(heading()).toBe('All about lighthouses');
    expect(last(ai.gen).messages[0]!.content).toMatch(/"title" is a short name/);
    expect(last(ai.gen).messages[0]!.content).toMatch(/Causes of World War II/);
    expect(localStorage.getItem('procademy.topicnames.v1') || '').toContain('All about lighthouses');
  });

  let q0 = 0,
    p0 = 0;
  test('topics: a right answer counts when the learner moves on', async () => {
    ai.gap = 5;
    // the rest written, the background check done, and the next questions written ahead
    await waitFor(
      () => {
        expect(ai.streaming).toBe(false);
        expect(ai.chk).toHaveLength(1);
        expect(ai.gen).toHaveLength(g0 + 2);
      },
      { timeout: 4000 },
    );
    q0 = todayQ();
    p0 = S.get().points;
    await pick(true);
    expect(feedback()).toMatch(/^Correct, well done\. Because of 1\./);
    expect(todayQ()).toBe(q0);
  });

  test('topics: the next question is there at once, and the last one counted toward today', async () => {
    await user.click(page().getByRole('button', { name: 'Next question' }));
    expect(todayQ()).toBe(q0 + 1);
    expect(S.get().points).toBe(p0 + 10);
    expect(question()).toMatch(/Question number 2\?/);
  });

  test('topics: a wrong answer gives the correct one', async () => {
    await pick(false);
    expect(feedback()).toMatch(/Not quite\. The answer is Right 2\./);
  });

  test('topics: “Report a problem” takes the question out of the score and gives the streak back', async () => {
    await user.click(page().getByRole('button', { name: 'This looks wrong' }));
    expect(main()).toHaveTextContent(/won’t count toward your score/);
    expect(tally()).toMatch(/Answered 1/);
    expect(tally()).toMatch(/Streak 1/);
  });

  test('topics: the background check dropped the doubted question 3 before it was shown; the next ten were written ahead, told the earlier ones', async () => {
    await user.click(page().getByRole('button', { name: 'Next question' }));
    expect(question()).toMatch(/Question number 4\?/);
    expect(last(ai.gen).messages[1]!.content).toMatch(/Write 10 questions/);
    expect(last(ai.gen).messages[1]!.content).toMatch(/Question number 1\?/);
  });

  test('topic names: once a topic has its name, the next questions are asked for without one', () => {
    expect(last(ai.gen).messages[0]!.content).not.toMatch(/"title"/);
  });

  test('topics: a question the background check agreed with is marked checked, with no label on the page', () => {
    expect(tp()!.checked).toBe(true);
    expect(text(main())).not.toMatch(/\bAI\b/);
  });

  test('topics: End session shows the score and logs the topic', async () => {
    const logN = S.get().log.length;
    await user.click(page().getByRole('button', { name: 'End session' }));
    expect(main()).toHaveTextContent(/Excellent work/);
    expect(text(main().querySelector('.score'))).toMatch(/1 \/ 1/);
    expect(S.get().log).toHaveLength(logN + 1);
    expect(S.get().log[0]!.kind).toBe('topic');
    expect(text(main())).not.toMatch(EMOJI);
  });
});

describe('topics that wait, are declined or are left', () => {
  test('topics: a topic not suitable for children is declined and not kept', async () => {
    ai.mode = 'unsuitable';
    await go('#/unlimited/topic/7/' + encodeURIComponent('something not for kids'));
    await waitFor(() => expect(main()).toHaveTextContent(/can’t be used/));
    expect(main()).toHaveTextContent(/This topic can’t be used for practice questions/);
    expect(TOPICS.recent().some((x) => /not for kids/.test(x.topic))).toBe(false);
  });

  let g1 = 0;
  test('topics: with the tutor kept on this device, it asks before a topic goes to the cloud', async () => {
    ai.mode = 'ok';
    S.setProfile({ tutor: { engine: 'Qwen3-0.6B-q4f16_1-MLC' } });
    g1 = ai.gen.length;
    await go('#/unlimited/topic/any/' + encodeURIComponent('rivers'));
    await tick(40);
    expect(main()).toHaveTextContent(/Use the free cloud AI service\?/);
    expect(ai.gen).toHaveLength(g1);
  });

  test('topics: a suggested topic needs no cloud at all, so it starts at once even then', async () => {
    await go('#/unlimited/topic/7/' + encodeURIComponent('World capitals'));
    await tick(40);
    expect(choices()).toBeInTheDocument();
    expect(tp()!.source).toBe('bank');
    expect(ai.gen).toHaveLength(g1);
    S.setProfile({ tutor: undefined });
  });

  test('topics: leaving while questions are being written leaves the new page alone', async () => {
    ai.gap = 200;
    await go('#/unlimited/topic/7/' + encodeURIComponent('glaciers'));
    await tick(30);
    await go('#/unlimited');
    await tick(900);
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Unlimited practice/);
    expect(main().querySelector('.tp-wait')).not.toBeInTheDocument();
    ai.gap = 5;
  });

  test('topics: once an answer has counted, a report only notes it, and the log never goes below zero', async () => {
    await go('#/unlimited/topic/7/' + encodeURIComponent('earthquakes'));
    await waitFor(() => expect(choices()).toBeInTheDocument());
    const qBefore = todayQ();
    await pick(true);
    fireEvent(window, new Event('pagehide')); // the tab was hidden: the answer counts now
    await tick(10);
    await user.click(page().getByRole('button', { name: 'This looks wrong' }));
    expect(S.get().days[S.today()]!.q).toBe(qBefore + 1);
    expect(main()).toHaveTextContent(/Thanks for letting us know\./);
    expect(main()).not.toHaveTextContent(/won’t count toward your score/);
    for (const e of S.get().log.filter((x) => x.kind === 'topic')) {
      expect(e.right).toBeGreaterThanOrEqual(0);
      expect(e.right).toBeLessThanOrEqual(e.total);
    }
  });

  test('topics: search offers to practice anything it finds no skill for', async () => {
    await go('#/search/photosynthesis');
    const offer = main().querySelector<HTMLElement>('.search-topic')!;
    expect(offer.querySelector('a[href="#/unlimited/topic/7/photosynthesis"]')).toBeInTheDocument();
    expect(text(offer)).not.toMatch(EMOJI);
  });

  test('topics: a long topic is cut by whole characters, and a grade in a link is only ever a number', () => {
    const face = '\u{1F600}';
    const long = TOPICS.clip('a'.repeat(79) + face + face);
    expect(long).toBe('a'.repeat(79) + face);
    expect(TOPICS.href(long, '7"><b>x')).toBe('#/unlimited/topic/any/' + 'a'.repeat(79) + '%F0%9F%98%80');
  });
});

describe('questions kept on this device', () => {
  let kept: ReturnType<typeof TOPICS.savedFor> = [];
  test('topics: questions written for a topic are kept on this device, without the reported one or the one the check doubted', () => {
    kept = TOPICS.savedFor('lighthouses', 7);
    expect(kept.length).toBeGreaterThanOrEqual(4);
    expect(kept.some((q) => q.question === 'Question number 2?' || q.question === 'Question number 3?')).toBe(false);
  });

  test('topics: going back to a topic starts at once with the questions kept for it', async () => {
    ai.gap = 400;
    await go('#/unlimited/topic/7/lighthouses');
    expect(choices()).toBeInTheDocument();
    expect(kept.some((q) => q.question === text(main().querySelector('.question p')))).toBe(true);
    expect(tp()!.source).toBe('saved');
    await go('#/unlimited');
    ai.gap = 5;
  });
});

describe('Your topics, and their names', () => {
  test('topic names: what was typed shows with a capital letter, a suggested topic by its own name, and a name from the AI only when it is short and plain', () => {
    expect(TOPICS.nameOf('factoring quadratics')).toBe('Factoring quadratics');
    expect(TOPICS.nameOf('the water cycle for kids')).toBe('The water cycle');
    expect(TOPICS.nameOf('The planets')).toBe('The solar system');
    expect(TOPICS.cleanName('“Causes of World War II.”')).toBe('Causes of World War II');
    expect(TOPICS.cleanName('see {this}')).toBe('');
    expect(TOPICS.cleanName('a'.repeat(61))).toBe('');
    expect(TOPICS.cleanName('one two three four five six seven eight nine')).toBe('');
    expect(
      TOPICS.finished(
        '{"title": "Lists [1]", "questions": [{"question": "One?", "choices": ["a", "b", "c", "d"], "answer": 0}',
      ),
    ).toHaveLength(1);
  });

  let nm0 = 0;
  test('topic names: Your topics shows the AI’s names; ones listed before they had a name are named together in one background request; links still go to what was typed', async () => {
    const rec = JSON.parse(localStorage.getItem('procademy.topics.v1') || '[]') as unknown[];
    rec.push({ topic: 'factoring quadratics', grade: 7, t: Date.now() - 864e5 });
    localStorage.setItem('procademy.topics.v1', JSON.stringify(rec));
    clearWaits();
    nm0 = ai.namer.length;
    await go('#/unlimited/topics');
    const mine = () => page().getByRole('region', { name: 'Your topics' });
    await waitFor(() => expect(within(mine()).getByText('Named factoring quadratics')).toBeInTheDocument(), {
      timeout: 3000,
    });
    const rows = within(mine()).getAllByRole('listitem');
    const lhRow = rows.find((r) => /All about lighthouses/.test(text(r)));
    const fqRow = rows.find((r) => /Named factoring quadratics/.test(text(r)));
    expect(ai.namer).toHaveLength(nm0 + 1);
    expect(ai.namer[nm0]!.messages[1]!.content).toMatch(/factoring quadratics/);
    expect(ai.namer[nm0]!.messages[1]!.content).not.toMatch(/lighthouses/);
    expect(lhRow).toBeDefined();
    expect(within(lhRow!).getByRole('link', { name: 'Practice' })).toHaveAttribute(
      'href',
      '#/unlimited/topic/7/lighthouses',
    );
    expect(fqRow).toBeDefined();
    expect(within(fqRow!).getByRole('link', { name: 'Practice' })).toHaveAttribute(
      'href',
      '#/unlimited/topic/7/factoring%20quadratics',
    );
  });

  test('topic names: a topic is asked about once a visit, not each time the list is drawn', async () => {
    await go('#/settings');
    await go('#/unlimited/topics');
    await tick(30);
    expect(ai.namer).toHaveLength(nm0 + 1);
  });

  test('topics: another name for a suggested topic, or one with words like “for kids” around it, starts at once with reviewed questions; a different topic that only shares a word doesn’t', () => {
    expect(TOPICS.bankFor('The planets')).toBe(TOPIC_BANK['solar system']);
    expect(TOPICS.bankFor('the water cycle for kids')).toBe(TOPIC_BANK['water cycle']);
    expect(TOPICS.bankFor('Spanish')).toBe(TOPIC_BANK['spanish greetings']);
    expect(TOPICS.bankFor('lighthouses')).toBeFalsy();
    expect(TOPICS.bankFor('solar cells')).toBeFalsy();
    expect(TOPICS.bankFor('weather in Spanish')).toBeFalsy();
  });

  test('topics: thirty-two more topics have reviewed questions, found by their other names too (WW2, phases of the Moon, Newton’s laws)', () => {
    for (const [, list] of TOPICS.MORE) for (const t of list) expect(TOPICS.bankFor(t), t).toBeTruthy();
    expect(TOPICS.MORE.reduce((n, [, list]) => n + list.length, 0)).toBe(32);
    expect(TOPICS.bankFor('WW2')).toBe(TOPIC_BANK['world war ii']);
    expect(TOPICS.bankFor('5th grade volcanoes')).toBe(TOPIC_BANK.volcanoes);
    expect(TOPICS.bankFor('Phases of the Moon')).toBe(TOPIC_BANK.moon);
    expect(TOPICS.bankFor('Newton’s laws')).toBe(TOPIC_BANK['forces and motion']);
  });

  test('topics: the Practice page lists them under More topics, ready right away', async () => {
    await go('#/settings');
    await go('#/unlimited');
    const more = main().querySelector<HTMLElement>('.ul-more-topics')!;
    expect(within(more).getAllByRole('link', { hidden: true })).toHaveLength(32);
  });
});

describe('which service writes, and a used-up daily allowance', () => {
  const urls: string[] = [];
  beforeAll(() => {
    vi.mocked(TU.fetch).mockImplementation(async (url, init) => {
      urls.push(String(url));
      if (/llm7/.test(String(url)) && ai.mode === 'quota') return quotaReply();
      return ai.fetch(url, init);
    });
    clearWaits();
    TU.cloud.use = ['llm7', 'pollinations'];
  });
  const ask = () =>
    TU.complete(
      [
        { role: 'system', content: 'Answer briefly.' },
        { role: 'user', content: '1. Which?\n   0: Right 1' },
      ],
      { local: false },
    );

  test('topics: practice questions ask Pollinations first, which starts writing sooner', async () => {
    await TOPICS._write('rivers', 7, 2, [], { stopped: false }, () => {});
    expect(urls[0]).toMatch(/pollinations/);
  });

  test('tutor: a used-up daily allowance is remembered until it resets, and the other service answers meanwhile', async () => {
    ai.mode = 'quota';
    urls.length = 0;
    delete TU._nextFree.pollinations;
    const answer = await ask();
    const kept = JSON.parse(localStorage.getItem('procademy.aiwait.v1') || '{}') as Record<string, number>;
    expect(urls[0]).toMatch(/llm7/);
    expect(urls[1]).toMatch(/pollinations/);
    expect(answer).toBeTruthy();
    expect(TU._nextFree.llm7).toBeGreaterThan(Date.now() + 4 * 3600e3);
    expect(kept.llm7).toBe(TU._nextFree.llm7);
  });

  test('tutor: when the only service has used up its allowance, it says when it resets', async () => {
    TU.cloud.use = ['llm7'];
    await expect(ask()).rejects.toThrow(/used up today’s free allowance\. It resets in about 5 hours/);
  });
});
