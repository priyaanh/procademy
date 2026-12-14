// Challenge questions: a set of five harder ones, from the skill's own challenge maker or the hardest-looking of its
// usual questions, started from the skill page's More ways to practice; and practice for every CPM lesson.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Session } from '../../../src/core/engine.ts';
import type { Question } from '../../../src/core/types.ts';
import { drive } from '../helpers/engine.ts';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
const csid = 'math7.add-negatives';
const cdef = A.skills[csid]!;

/** the set on screen (the player keeps it on its root, as the old suite read it) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session;

/** answer the question on screen right, as a learner would: pick the choice or type it, then Check */
async function answerRight() {
  const s = session()!;
  const q = s.items[s.i]!.q;
  if (q.type === 'choice')
    await user.click(main().querySelector<HTMLElement>(`#choices button[data-k="${q.answerIndex}"]`)!);
  else await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(q.answer));
  await user.click(page().getByRole('button', { name: /^Check/ }));
}

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true });
});
afterAll(() => S.reset());

describe('making a set', () => {
  const had = cdef.challenge;
  afterAll(() => {
    if (had) cdef.challenge = had;
    else delete cdef.challenge;
  });

  let cs: Session;
  test('challenge questions: five from the skill’s own challenge maker, different from each other, each passing the skill’s verify', () => {
    // a skill with its own challenge maker: every question comes from it, under a marked seed that rebuilds the same
    cdef.challenge = (rng) => {
      const q: Question = cdef.make(rng);
      q.prompt = '<p class="ch-mark">Harder.</p>' + q.prompt;
      return q;
    };
    cs = E.start('challenge', { skillId: csid, seed: 'ch1' });
    expect(cs.kind).toBe('challenge');
    expect(cs.items).toHaveLength(E.CHALLENGE_SET_N);
    expect(cs.hints).toBeTruthy();
    for (const it of cs.items) {
      expect(A.isChallengeSeed(it.seed)).toBe(true);
      expect(it.q.prompt).toMatch(/ch-mark/);
      expect(cdef.verify!(it.q as Parameters<NonNullable<typeof cdef.verify>>[0])).toBe(true);
    }
    expect(new Set(cs.items.map((it) => it.q.prompt)).size).toBe(cs.items.length);
  });

  test('challenge questions: a challenge question rebuilds the same from its seed (Review, a printed set)', () => {
    const cun = E.unpack(JSON.parse(JSON.stringify(E.pack(cs))));
    cun.items.forEach((it, k) => expect(it.q.prompt).toBe(cs.items[k]!.q.prompt));
    expect(A.question(csid, cs.items[0]!.seed).prompt).toBe(cs.items[0]!.q.prompt);
  });

  test('challenge questions: a skill without a maker gets the hardest-looking of its usual questions', () => {
    if (had) cdef.challenge = had;
    else delete cdef.challenge;
    const fsid = 'g6.long-division',
      fdef = A.skills[fsid]!,
      fhad = fdef.challenge;
    delete fdef.challenge;
    try {
      const fs = E.start('challenge', { skillId: fsid, seed: 'ch2' }),
        ps = E.start('practice', { skillId: fsid, seed: 'ch2', n: 12 });
      const avg = (l: Session['items']) => l.reduce((t, it) => t + E.weight(it.q), 0) / l.length;
      expect(fs.items).toHaveLength(E.CHALLENGE_SET_N);
      for (const it of fs.items) expect(A.isChallengeSeed(it.seed)).toBe(false);
      expect(avg(fs.items)).toBeGreaterThan(avg(ps.items));
    } finally {
      if (fhad) fdef.challenge = fhad;
    }
  });
});

describe('finishing a set', () => {
  test('challenge questions: logged as their own kind; a miss goes to Review and never lowers a level', () => {
    S.setSkill(csid, { level: 4 });
    drive(E.start('challenge', { skillId: csid, seed: 'ch3' }), (_, k) => (k === 0 ? 'wrong' : 'right'));
    expect(S.get().log[0]!.kind).toBe('challenge');
    expect(S.skill(csid).level).toBe(4);
    expect(S.get().missed).toHaveLength(1);
  });

  test('challenge questions: every one right on the first try makes the skill Proficient', () => {
    S.reset();
    S.setProfile({ welcomed: true });
    drive(E.start('challenge', { skillId: csid, seed: 'ch4' }), () => 'right');
    expect(S.skill(csid).level).toBe(3);
  });
});

describe('from the skill page', () => {
  const challengeButton = () =>
    within(main().querySelector<HTMLElement>('details.more-ways')!).getByRole('button', {
      name: 'Challenge questions',
      hidden: true,
    });

  test('challenge questions: offered in the skill page’s More ways to practice fold', async () => {
    await go('#/skill/' + encodeURIComponent(csid));
    expect(challengeButton()).toHaveTextContent(/Challenge questions/);
    expect(page().getAllByRole('button', { name: 'Challenge questions', hidden: true })).toHaveLength(1);
  });

  test('challenge questions: the choice starts a set of five, with hints, that isn’t paused (it has no address of its own)', async () => {
    await user.click(challengeButton());
    expect(session()?.kind).toBe('challenge');
    expect(session()?.items).toHaveLength(E.CHALLENGE_SET_N);
    expect(main().querySelector('#hint')).toBeInTheDocument();
    expect(main().querySelector('#pause')).toBeNull();
  });

  test('challenge questions: the set ends with a summary and a way back to the skill', async () => {
    for (let k = 0; k < 20 && !main().querySelector('.summary'); k++) {
      const next = main().querySelector<HTMLElement>('#next');
      if (next) await user.click(next);
      else await answerRight();
    }
    expect(main().querySelector('.summary')).toBeInTheDocument();
    const back = page()
      .getAllByRole('link')
      .filter((a) => [`#/skill/${encodeURIComponent(csid)}`, `#/skill/${csid}`].includes(a.getAttribute('href') ?? ''));
    expect(back.length).toBeGreaterThan(0);
  });

  test('challenge questions: named “Challenge questions” in Progress', async () => {
    await go('#/progress');
    expect(text(main())).toMatch(/Challenge questions/);
  });
});

describe('CPM lessons that had no practice now have some', () => {
  const c2 = A.cpmLesson('cc2', '1.1.3')!,
    i1 = A.cpmLesson('int1', '1.1.1')!;

  test('CPM: every lesson in every book links to practice, Course 2 1.1.3 and Integrated 1 1.1.1 included', () => {
    expect(c2).toBeTruthy();
    expect(i1).toBeTruthy();
    expect(A.cpmSkills([c2.lesson]).length).toBeGreaterThanOrEqual(2);
    expect(A.cpmSkills([i1.lesson]).length).toBeGreaterThanOrEqual(2);
    for (const b of A.cpm.filter((b) => /^(cc[123]|int[123])$/.test(b.id)))
      for (const ch of b.chapters)
        for (const l of ch.lessons) expect(A.cpmSkills([l]).length, `${b.id} ${l.id}`).toBeGreaterThan(0);
  });

  test('CPM: Course 2 lesson 1.1.3 offers practice', async () => {
    await go('#/cpm/cc2/1.1.3');
    expect(text(main())).not.toMatch(/has no practice for this lesson yet/);
    expect(
      page()
        .getAllByRole('link')
        .some((a) => a.getAttribute('href') === '#/cpm-practice/cc2/1.1.3'),
    ).toBe(true);
  });

  test('CPM: its practice set is drawn from the lesson’s skills', async () => {
    await go('#/cpm-practice/cc2/1.1.3');
    expect(session()?.kind).toBe('mix');
    for (const it of session()!.items) expect(c2.lesson.skills).toContain(it.skillId);
  });
});
