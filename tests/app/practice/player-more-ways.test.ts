// More ways to practice: questions that follow the learner, a nudge first, the step a slip stopped at, a timed quiz,
// beat your best, boss levels, the weekly challenge, drills, a warm-up, the summer plan, ready for high school,
// formula cards and reading along.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { main, page, user } from '../helpers/index.ts';
import { answerCurrent, byId, fresh, hasSession, next, session } from '../helpers/player.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
/** views.js members the typed globals leave out */
const V = VIEWS as typeof VIEWS & { warmSkills(): string[]; readyIds(): string[] };
const sid = 'math7.add-negatives';
const u7 = A.whereIs(sid)!.unit.id;

/** answer every question right until the summary (the suite's finishAll) */
async function finishAll(): Promise<void> {
  for (let k = 0; k < 40 && hasSession() && !main().querySelector('.summary'); k++) {
    if (byId('check')) await answerCurrent(true);
    if (byId('next')) await next();
  }
}

beforeAll(() => {
  S.reset();
  S.setProfile({ grade: 7, welcomed: true });
});

describe('questions that follow the learner', () => {
  test('adaptive: a question with more steps, fractions and powers weighs more', () => {
    // only the prompt and the steps count
    const weigh = (prompt: string, hints: string[]) => E.weight({ prompt, hints } as Question);
    expect(weigh('−3/4 × 128 + 2<sup>5</sup>', ['a', 'b', 'c'])).toBeGreaterThan(weigh('2 + 3', ['a']));
  });

  test('adaptive: unlimited practice starts steady', async () => {
    await fresh(`#/unlimited/skill/${sid}`);
    expect(main().querySelector('.adapt')).toHaveTextContent(/Steady/);
  });

  test('adaptive: two right in a row bring harder questions', async () => {
    for (let k = 0; k < 2; k++) {
      await answerCurrent(true);
      await next();
    }
    expect(E.levelOf(session())).toBe(2);
    expect(main().querySelector('.adapt')).toHaveTextContent(/Harder/);
  });

  test('adaptive: a miss eases them off again', async () => {
    await answerCurrent(false);
    await user.click(page().getByRole('button', { name: 'I don’t know' }));
    await next();
    expect(E.levelOf(session())).toBe(1);
  });
});

describe('a nudge first', () => {
  test('hints: the first rung is a free nudge (the big idea), then come the steps', async () => {
    await user.click(byId('hint')!);
    const r0 = session().results[session().i];
    expect(main().querySelector('.hint.nudge')).toBeInTheDocument();
    expect(r0?.hinted).toBeFalsy();
    expect(byId('hint')).toHaveTextContent(/Hint/);
  });

  test('hints: the next rung is the first step, and it counts as a hint', async () => {
    await user.click(byId('hint')!);
    expect(session().results[session().i]!.hinted).toBe(true);
    expect(main().querySelectorAll('.hints .hint')).toHaveLength(2);
  });

  test('coach: an answer that stops early says which step it stopped at', () => {
    const dg = COACH.diagnose(
      {
        type: 'number',
        answer: 5,
        prompt: 'Solve 2x + 3 = 13.',
        hints: ['Subtract 3 from both sides: 2x = 10.', 'Divide by 2: x = 5.'],
      },
      '10',
    );
    expect(dg?.kind).toBe('early');
    expect(dg?.step).toBe(0);
    expect(dg?.msg).toMatch(/step 1/);
  });
});

describe('a timed quiz that runs out of time: what wasn’t reached isn’t a mistake', () => {
  let missed0 = 0;
  beforeAll(() => {
    missed0 = S.get().missed.length;
    VIEWS._h.exercise(main(), E.start('quiz', { courseId: 'math-7', unitId: u7, minutes: 0.01 }), { back: '#/' });
  });

  test('quiz: a clock, no hints and no pause', () => {
    expect(page().getByRole('timer', { name: 'Time left' })).toBeInTheDocument();
    expect(byId('hint')).not.toBeInTheDocument();
    expect(page().queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
  });

  test('quiz: time running out ends it, and questions not reached aren’t mistakes', async () => {
    await waitFor(() => expect(main().querySelector('.summary')).toBeInTheDocument(), { timeout: 4000 });
    expect(main().querySelector('.summary')).toHaveTextContent(/Time’s up/);
    expect(S.get().missed).toHaveLength(missed0);
  });

  test('unit page: a timed quiz and a boss level', async () => {
    await fresh(`#/unit/math-7/${u7}`);
    expect(main().querySelector(`a[href="#/quiz/math-7/${u7}"]`)).toBeInTheDocument();
    expect(page().getByRole('link', { name: 'Face the boss' })).toHaveAttribute('href', `#/boss/math-7/${u7}`);
  });
});

describe('boss levels: three misses end it; beating one is saved, with a badge and a celebration', () => {
  const bossKey = `math-7/${u7}`;

  test('boss: eight hard questions and three lives', async () => {
    await fresh(`#/boss/math-7/${u7}`);
    expect(session().kind).toBe('boss');
    expect(page().getByRole('img', { name: '3 of 3 lives left' }).querySelectorAll('i.on')).toHaveLength(3);
    expect(session().items).toHaveLength(E.BOSS_N);
  });

  test('boss: the third miss ends it', async () => {
    for (let k = 0; k < 3; k++) {
      await answerCurrent(false);
      if (k < 2) await next();
    }
    expect(byId('next')).toHaveTextContent(/See how you did/);
  });

  test('boss: lost, and not saved as beaten', async () => {
    await next();
    expect(main().querySelector('.summary')).toHaveTextContent(/The boss won/);
    expect((S.get().profile.bosses ?? {})[bossKey]).toBeFalsy();
  });

  test('boss: beaten, saved, a badge and a celebration', async () => {
    await fresh(`#/boss/math-7/${u7}`);
    await finishAll();
    expect(main().querySelector('.summary')).toHaveTextContent(/Boss beaten/);
    expect(S.get().profile.bosses![bossKey]).toBeTruthy();
    expect(S.get().badges.boss).toBeTruthy();
    expect(main().querySelector('.confetti')).toBeInTheDocument();
  });

  test('boss: the unit page says it was beaten', async () => {
    await fresh(`#/unit/math-7/${u7}`);
    expect(main().querySelector('.boss-row')).toHaveTextContent(/Beaten/);
  });
});

describe('beat your best', () => {
  test('speed: ten questions against a stopwatch', async () => {
    await fresh(`#/speed/${sid}`);
    expect(session().kind).toBe('speed');
    expect(page().getByRole('timer', { name: 'Time so far' })).toBeInTheDocument();
    expect(session().items).toHaveLength(E.SPEED_N);
  });

  test('speed: the time is kept as a best, with a badge', async () => {
    await finishAll();
    const best = S.get().profile.best![sid]!;
    expect(best.right).toBe(10);
    expect(best.ms).toBeGreaterThan(0);
    expect(main().querySelector('.summary')).toHaveTextContent(/A new best/);
    expect(S.get().badges.best).toBeTruthy();
  });

  test('speed: the skill page links it and shows the best', async () => {
    await fresh(`#/skill/${sid}`);
    expect(page().getByRole('link', { name: 'Beat your best' })).toHaveAttribute('href', `#/speed/${sid}`);
    expect(main().querySelector('.skill-pace')).toHaveTextContent(/best \d+:\d\d, 10 of 10 right/);
  });
});

describe('the weekly challenge', () => {
  test('weekly: a harder problem from the learner’s course, the same all week', async () => {
    await fresh('#/weekly');
    expect(main()).toHaveTextContent(/This week’s challenge/);
    expect(E.weeklyItem(A.courseById('math-7')!, E.weekOf())!.q.hints.length).toBeGreaterThanOrEqual(2);
  });

  test('weekly: solving it is kept for the week, with the Weekly challenger badge', async () => {
    await user.click(page().getByRole('button', { name: /^(Start the challenge|Try it again)$/ }));
    await answerCurrent(true);
    await next();
    expect(main().querySelector('.summary')).toHaveTextContent(/Challenge solved/);
    expect(S.get().profile.weekly![E.weekOf()]).toBeTruthy();
    expect(S.get().badges.weekly).toBeTruthy();
  });
});

describe('drills for a kind of slip', () => {
  beforeAll(async () => {
    S.noteMistake('sign', sid);
    S.noteMistake('sign', 'math7.sub-negatives');
    await fresh('#/review');
  });

  test('drills: a kind of slip seen twice gets a drill', () => {
    expect(main().querySelector('[data-drill="sign"]')).toBeInTheDocument();
  });

  test('drills: fresh questions from those skills, with the tip to watch for', async () => {
    await user.click(main().querySelector<HTMLElement>('[data-drill="sign"]')!);
    expect(main().querySelector('.ex-head')).toHaveTextContent(/Drill: Sign slips/);
    expect(main().querySelector('.ex-banner')).toHaveTextContent(/Watch for it/);
    for (const it of session().items) expect([sid, 'math7.sub-negatives']).toContain(it.skillId);
  });
});

describe('a warm-up, the summer plan and ready for high school', () => {
  test('warm-up: five minutes of mental math near the learner’s grade', async () => {
    await fresh('#/warmup');
    expect(session().kind).toBe('endless');
    expect(page().getByRole('timer')).toBeInTheDocument();
    for (const id of V.warmSkills()) expect(A.skills[id], id).toBeTruthy();
  });

  test('summer: an eight-week plan', async () => {
    await fresh('#/summer');
    expect(main().querySelectorAll('.summer-week')).toHaveLength(8);
  });

  test('summer: finishing a week ticks it off', async () => {
    await user.click(main().querySelector<HTMLElement>('[data-week="1"]')!);
    await finishAll();
    expect(S.get().profile.summer).toBeTruthy();
    expect((S.get().profile.summer as { done: Record<number, unknown> }).done[1]).toBeTruthy();
  });

  test('ready: the skills high school builds on, each with Practice', async () => {
    await fresh('#/ready');
    expect(main().querySelectorAll('.ready-list li')).toHaveLength(V.readyIds().length);
    expect(V.readyIds().length).toBeGreaterThanOrEqual(20);
    expect(main()).toHaveTextContent(/Ready for high school/);
  });
});

describe('formula flashcards', () => {
  test('formulas: the formula sheet as a deck of cards', () => {
    const deck = VOCAB.deckOf('formulas');
    expect(deck.length).toBeGreaterThanOrEqual(5);
    for (const c of deck) {
      expect(c.formula).toBeTruthy();
      expect(c.id).toMatch(/^f-/);
    }
  });

  test('formulas: Study them as flashcards opens on the formula deck', async () => {
    await fresh('#/words/formulas');
    await user.click(page().getByRole('link', { name: 'Study them as flashcards' }));
    await waitFor(() => expect(main().querySelector('input[name="deck"][value="formulas"]')).toBeChecked());
  });
});

describe('read along, a worked example that plays, and the new skills', () => {
  // jsdom has no voice: a device with one (speechSynthesis) offers Read aloud
  beforeAll(() => {
    vi.stubGlobal('speechSynthesis', {
      speaking: false,
      pending: false,
      speak: () => {},
      cancel: () => {},
      getVoices: () => [],
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
  });
  afterAll(() => vi.unstubAllGlobals());

  test('read aloud: the question is split into sentences to highlight as it is read', async () => {
    await fresh('#/practice/math7.two-step-equations');
    expect(COACH.sentencesOf(main().querySelector('.question')!).length).toBeGreaterThanOrEqual(1);
    expect(page().getByRole('button', { name: 'Read aloud' })).toHaveAttribute('id', 'read-q');
  });

  test('worked example: Play shows the steps one at a time', async () => {
    await fresh(`#/skill/${sid}`);
    const worked = byId<HTMLElement & { __worked: { shown: number } }>('worked')!;
    await user.click(within(worked).getByRole('button', { name: /^Play it/ }));
    expect(byId<HTMLElement & { __worked: { shown: number } }>('worked')!.__worked.shown).toBe(1);
    expect(byId('we-play')).toHaveTextContent(/Pause/);
    await user.click(byId('we-play')!);
  });

  test('new skills: estimation, mental math, everyday problems and graph reading, each in a unit', () => {
    const ids = [
      'g4.estimate-sum-diff',
      'g4.mental-math',
      'g5.times-11',
      'g5.estimate-products',
      'g5.line-graphs',
      'g6.percent-in-head',
      'g6.recipe-scaling',
      'g6.money-plans',
      'g6.double-bar-graphs',
      'math7.sports-stats',
    ];
    for (const id of ids) {
      expect(A.skills[id], id).toBeTruthy();
      expect(A.whereIs(id), id).toBeTruthy();
    }
  });

  test('test prep: a practice test gives a second chance on a miss, like a unit test', () => {
    expect(E.start('chapter-test', { book: 'cc2', chapter: 3 }).secondChance).toBeTruthy();
  });
});
