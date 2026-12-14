// Better than the usual: math as plain text and read aloud, the coach naming the likely slip (never the answer),
// spaced review, today's practice (a mix that says why each question is there), the learner's mistake patterns,
// printable worksheets, and sliders in drawings.
import { fireEvent, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { go, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  C = COACH,
  E = ENGINE,
  S = STORE;
type Session = ReturnType<typeof E.start>;
const sessionOn = () => (main() as HTMLElement & { __session?: Session }).__session!;

afterAll(() => {
  document.getElementById('root')!.innerHTML = '';
  S.reset();
});

describe('the coach', () => {
  const nq = (answer: number, prompt: string, hints?: string[]): Question => ({
    type: 'number',
    answer,
    prompt,
    hints: hints || ['Last step'],
  });
  const kind = (q: Question, said: string) => C.diagnose(q, said)?.kind;

  test('coach: math as plain text keeps 3/4, x^2 and √2', () => {
    expect(C.text(`What is ${M.frac(3, 4)} + ${M.frac(1, 8)}?`)).toBe('What is 3/4 + 1/8?');
    expect(C.text(`${M.sup('<i>x</i>', 2)} + ${M.sqrt(2)}`)).toBe('x^2 + √2');
    expect(C.text(M.mixed(7, 2))).toBe('3 1/2');
  });

  test('read aloud: math is read as words', () => {
    expect(C.text(`${M.frac(3, 4)} − 2 = ${M.sup('<i>x</i>', 2)}`, true)).toBe('3 over 4 minus 2 equals x squared');
  });

  test('coach: sign, flipped fraction, decimal point, percent', () => {
    expect(kind(nq(-12, 'What is −3 × 4?'), '12')).toBe('sign');
    expect(kind(nq(0.25, 'Write 1 ÷ 4 as a decimal.'), '4')).toBe('flip');
    expect(kind(nq(3.5, 'What is 7 ÷ 2?'), '35')).toBe('place');
    expect(kind(nq(0.35, 'Write 35% as a decimal.'), '35')).toBe('percent');
  });

  test('coach: added where it needed multiplying', () => {
    const q = nq(24, 'Each box holds 6 pens. How many pens in 4 boxes?');
    expect(kind(q, '10')).toBe('op');
    expect(C.diagnose(q, '10')!.msg).toMatch(/added/);
    expect(C.diagnose(q, '10')!.msg).toMatch(/multiplying/);
  });

  test('coach: stopping a step early', () => {
    expect(kind(nq(5, 'Solve 2x + 3 = 13.', ['Subtract 3: 2x = 10.', 'Divide by 2: x = 5.']), '10')).toBe('early');
    expect(
      kind(
        nq(9, 'Tom has 9 marbles and gives away some. He has 9 left... how many did he start with if he had 7 + 2?'),
        '7',
      ),
    ).not.toBeUndefined();
  });

  test('coach: digits swapped, rounding, off by one, and nothing when right', () => {
    expect(kind(nq(52, 'What is 4 × 13?'), '25')).toBe('digits');
    expect(kind(nq(3.14, 'Round pi to 2 places.'), '3.15')).toBe('round');
    expect(kind(nq(17, 'Count the dots.'), '16')).toBe('one');
    expect(C.diagnose(nq(17, 'Count'), '17')).toBeNull();
  });

  test('coach: its messages never give the answer away', () => {
    const msgs = [C.diagnose(nq(-12, 'What is −3 × 4?'), '12')!.msg, C.diagnose(nq(3.5, 'What is 7 ÷ 2?'), '35')!.msg];
    for (const t of msgs) expect(t).not.toMatch(/12|3\.5/);
  });
});

describe('spaced review and today’s practice', () => {
  beforeAll(() => {
    S.reset();
    S.setProfile({ welcomed: true, enrolled: ['math-7'], cpm: null });
  });

  test('spaced review: 3, 7, 16 … days while it stays right; tomorrow after a miss', () => {
    expect(E.nextGap(0, 1)).toBe(3);
    expect(E.nextGap(3, 1)).toBe(7);
    expect(E.nextGap(7, 1)).toBe(16);
    expect(E.nextGap(16, 0.5)).toBe(1);
    expect(E.nextGap(80, 1)).toBe(90);
  });

  test('spaced review: a perfect set is due again in 3 days', () => {
    const ses = E.start('practice', { skillId: 'math7.add-negatives' });
    ses.items.forEach((it, k) => {
      E.answer(ses, it.q.type === 'choice' ? it.q.answerIndex! : String(it.q.answer));
      ses.i = k + 1;
    });
    E.finish(ses);
    expect(S.skill('math7.add-negatives').due).toBe(S.dayShift(S.today(), 3));
    expect(S.skill('math7.add-negatives').ivl).toBe(3);
    expect(E.dueSkills()).not.toContain('math7.add-negatives');
  });

  test('spaced review: overdue skills, and old ones without a date, are due', () => {
    S.setSkill('math7.add-negatives', { due: S.dayShift(S.today(), -1) });
    // practised before review dates existed
    S.setSkill('math7.circles', { level: 3, tries: 7, right: 7, sets: 1, last: Date.now() - 5 * 864e5 });
    expect(E.dueSkills()).toContain('math7.add-negatives');
    expect(E.dueSkills()).toContain('math7.circles');
  });

  test("today's practice: due skills plus new ones from the saved course", () => {
    const plan = E.dailyPlan();
    expect(plan.due).toHaveLength(2);
    expect(plan.fresh.length).toBeGreaterThanOrEqual(1);
    expect(plan.total).toBeGreaterThanOrEqual(3);
  });

  test("today's practice: Home shows it, with what is in it", async () => {
    await go('#/settings');
    const m = await go('#/');
    const card = m.querySelector<HTMLElement>('.daily-card')!;
    expect(
      within(card)
        .getAllByRole('link')
        .some((a) => a.getAttribute('href') === '#/daily'),
    ).toBe(true);
    expect(text(card)).toMatch(/2 skills to review/);
  });

  test("today's practice: a mix, each question saying why it is there", async () => {
    await go('#/settings');
    const m = await go('#/daily');
    const ses = sessionOn();
    expect(ses).toBeTruthy();
    expect(ses.kind).toBe('daily');
    expect(ses.items.some((it) => it.why === 'review')).toBe(true);
    expect(ses.items.some((it) => it.why === 'new')).toBe(true);
    expect(m.querySelector('.why-review, .why-new')).toBeInTheDocument();
  });

  // a wrong answer gets the coach's note, and it is counted: through the page on the set's first number question
  // (answering any choice before it right), and the slip count itself
  test('coach: a wrong sign gets a note, and the slip is counted', async () => {
    const isNumber = () => {
      const q = sessionOn().items[sessionOn().i]!.q;
      return q.type === 'number' && q.answer !== 0;
    };
    for (let k = 0; k < sessionOn().items.length && !isNumber(); k++) {
      const q = sessionOn().items[sessionOn().i]!.q;
      if (q.type === 'choice') await user.click(main().querySelector(`#choices button[data-k="${q.answerIndex}"]`)!);
      else {
        await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(q.answer));
        await user.click(page().getByRole('button', { name: 'Check' }));
      }
      await user.click(page().getByRole('button', { name: /^Next/ }));
    }
    expect(isNumber(), 'the set has a number question').toBe(true);
    const q = sessionOn().items[sessionOn().i]!.q;
    await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(-(q.answer as number)));
    await user.click(page().getByRole('button', { name: 'Check' }));
    expect(main().querySelector('.coach-note')).toBeInTheDocument();
    expect(text(main().querySelector('.coach-note'))).toMatch(/sign/);
    expect(S.get().mistakes.sign!.n).toBeGreaterThanOrEqual(1);
  });

  test('coach: (this question was not a number; the slip count is tested directly)', () => {
    const before = S.get().mistakes.sign?.n ?? 0;
    S.noteMistake('sign', sessionOn().items[sessionOn().i]!.skillId);
    expect(S.get().mistakes.sign!.n).toBe(before + 1);
  });

  test('read aloud: questions have a Read aloud button where the browser can speak', () => {
    expect(!!main().querySelector('#read-q')).toBe(C.canSpeak());
  });

  test("today's practice: finishing marks the day done; it never lowers a level", async () => {
    for (let k = 0; k < 12 && !E.isDone(sessionOn()); k++) {
      const it = sessionOn().items[sessionOn().i]!;
      if (!main().querySelector('#next')) {
        if (it.q.type === 'choice')
          await user.click(main().querySelector<HTMLElement>(`#choices button[data-k="${it.q.answerIndex}"]`)!);
        else await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(it.q.answer));
        await user.click(page().getByRole('button', { name: 'Check' }));
      }
      await user.click(main().querySelector<HTMLElement>('#next')!);
      await tick();
    }
    expect(main().querySelector('.summary')).toBeInTheDocument();
    expect(S.get().days[S.today()]?.daily).toBe(1);
    expect(S.skill('math7.circles').level).toBe(3);
  });

  test("today's practice: Home says it is done, and offers another round", async () => {
    const m = await go('#/');
    expect(text(m.querySelector('.daily-card'))).toMatch(/Done/);
    expect(text(m.querySelector('.daily-card'))).toMatch(/Practice again/);
  });

  test("progress: what is due, and the learner's own mistake patterns with a tip", async () => {
    const m = await go('#/progress');
    expect(text(m)).toMatch(/Due this week/);
    expect(text(m)).toMatch(/Your mistake patterns/);
    expect(text(m)).toMatch(/Sign slips/);
  });
});

describe('worksheets', () => {
  type Sheet = { seed: string; items: { q: Question; sid: string }[] };
  const sheet = () => (main() as HTMLElement & { __worksheet?: Sheet }).__worksheet!;
  const questions = () => main().querySelectorAll('.ws-q');
  let seed1 = '';

  test('worksheet: 12 questions, a name line and an answer key', async () => {
    const m = await go('#/worksheet/skill/math7.add-negatives');
    expect(questions()).toHaveLength(12);
    expect(m.querySelectorAll('.ws-key .ws-answers li')).toHaveLength(12);
    expect(text(m.querySelector('.ws-head'))).toMatch(/Name/);
    seed1 = sheet().seed;
  });

  test('worksheet: the number of questions can be chosen', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'Questions' }), '20');
    expect(questions()).toHaveLength(20);
  });

  test('worksheet: the key can show the worked steps', async () => {
    await user.click(page().getByRole('checkbox', { name: /steps/ }));
    expect(main().querySelectorAll('.ws-steps')).toHaveLength(20);
  });

  test("worksheet: New questions makes a new set, and a set's code always rebuilds it", async () => {
    await user.click(page().getByRole('button', { name: 'New questions' }));
    expect(sheet().seed).not.toBe(seed1);
    expect(
      WORKSHEET.build(WORKSHEET.sourceOf('skill', 'math7.add-negatives')!, 20, sheet().seed)
        .map((x) => x.q.prompt)
        .join(),
    ).toBe(
      sheet()
        .items.map((x) => x.q.prompt)
        .join(),
    );
  });

  test("worksheet: a unit's sheet takes every skill in turn", async () => {
    await go('#/worksheet/unit/math-7/negatives-add');
    expect(questions()).toHaveLength(16);
    expect(new Set(sheet().items.map((x) => x.sid)).size).toBe(A.unitById('math-7', 'negatives-add')!.skills.length);
  });

  test('worksheet: CPM lessons have them too', async () => {
    const m = await go('#/worksheet/lesson/cc2/1.1.1');
    expect(questions().length >= 6 || /Not here/.test(text(m))).toBe(true);
  });
});

describe('sliders in drawings', () => {
  const root = document.getElementById('root')!;
  type Drawn = { spec: { items: { f(x: number): number }[] } };
  let fig: HTMLElement, st: Drawn;

  test('sliders: a letter set to a number becomes a slider in a drawing', () => {
    root.innerHTML = TUTOR.render('```graph\ny = a x^2\na = 2\n```');
    fig = root.querySelector<HTMLElement>('.viz')!;
    st = DRAW._reg.get(fig.dataset.viz!) as unknown as Drawn;
    expect(fig.querySelector('[data-vz-param="a"]')).toBeInTheDocument();
    expect(st.spec.items[0]!.f(3)).toBe(18);
  });

  test('sliders: moving it changes the graph', () => {
    const range = fig.querySelector<HTMLInputElement>('[data-vz-param="a"]')!;
    fireEvent.input(range, { target: { value: '-1' } });
    expect(st.spec.items[0]!.f(3)).toBe(-9);
    expect(fig.querySelector('output')!.textContent).toMatch(/−1|-1/);
  });
});
