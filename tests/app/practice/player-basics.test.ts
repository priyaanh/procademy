// The practice player: Skip, Pause and carrying on, the keypad, Show me how, sound, the scratch pad, pictures that
// zoom, the summary and printing a set; testing out of a skill; and the Review page's list of mistakes.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { drive } from '../helpers/engine.ts';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { answerBox, answerCurrent, byId, checkButton, next, playerPrefs, session } from '../helpers/player.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
const sid = 'math7.add-negatives';
/** a question made by hand: write one half as a decimal, with three steps */
const fake = (answer: number): Question => ({
  type: 'number',
  answer,
  prompt: '<p>Write it as a decimal.</p>',
  hints: ['First step.', 'Second step.', 'The answer.'],
});
const key = (k: string) => user.click(main().querySelector<HTMLElement>(`.ans-key[data-key="${k}"]`)!);

describe('the engine', () => {
  beforeAll(() => {
    S.reset();
    S.setProfile({ welcomed: true });
  });

  test('player engine: Skip moves a question to the end, once, and never the last one', () => {
    const sk = E.start('practice', { skillId: sid, seed: 'sk1' });
    const first = sk.items[0]!.seed;
    expect(E.skip(sk)).toBe(true);
    const last = sk.items[sk.items.length - 1]!;
    expect(last.seed).toBe(first);
    expect(last.skipped).toBeTruthy();
    expect(sk.i).toBe(0);
    expect(E.skip(Object.assign(sk, { i: sk.items.length - 1 }))).toBe(false);
  });

  test('player engine: a paused set packs small and unpacks to the same questions and answers', () => {
    const sk = E.start('practice', { skillId: sid, seed: 'sk2' });
    E.answer(sk, 'oops?');
    E.answer(sk, '999');
    E.next(sk);
    const un = E.unpack(JSON.parse(JSON.stringify(E.pack(sk))));
    expect(un.i).toBe(1);
    expect(un.items).toHaveLength(7);
    expect(un.items.map((it) => it.q.prompt)).toEqual(sk.items.map((it) => it.q.prompt));
    expect(un.results[0]!.tries).toBe(1);
  });

  test('player engine: mixed sets never ask the same skill twice in a row when another can go between', () => {
    const sp = E.spread(['a', 'a', 'a', 'b', 'b', 'c'].map((skillId) => ({ skillId })));
    sp.forEach((it, k) => {
      if (k) expect(it.skillId).not.toBe(sp[k - 1]!.skillId);
    });
  });

  describe('test out', () => {
    const to = E.start('testout', { skillId: sid });

    test('test out: five questions, no hints', () => {
      expect(to.items).toHaveLength(E.TESTOUT_N);
      expect(to.hints).toBeFalsy();
    });

    test('test out: all right makes the skill Proficient', () => {
      drive(to, () => 'right');
      expect(S.skill(sid).level).toBe(3);
    });
  });

  describe('review', () => {
    beforeAll(() => {
      S.reset();
      drive(E.start('practice', { skillId: sid, seed: 'w1' }), (_, k) => (k === 0 ? 'skip' : 'right'));
    });

    test('review: one right answer marks a mistake “right once”', () => {
      const mw = S.get().missed[0]!;
      drive(E.start('review', { items: [mw] }), () => 'right');
      expect(S.get().missed).toHaveLength(1);
      expect(S.get().missed[0]!.wins).toBe(1);
    });

    test('review: the second right answer clears it', () => {
      drive(E.start('review', { items: [S.get().missed[0]!] }), () => 'right');
      expect(S.get().missed).toHaveLength(0);
    });
  });

  test('coach: an answer exactly double the right one is named', () => {
    const q: Question = { type: 'number', answer: 12.5, prompt: '<p>Find it.</p>', hints: [] };
    expect(COACH.diagnose(q, '25')?.kind).toBe('double');
  });
});

describe('the player', () => {
  const key0 = `#/practice/${sid}`;
  let skipped: string | number;

  beforeAll(async () => {
    S.reset();
    S.setProfile({ welcomed: true, player: playerPrefs({ pad: true }) });
    await go(key0);
  });

  test('player: an on-screen keypad for number answers, and how many are left', () => {
    expect(page().getByRole('group', { name: 'Number keypad' })).toBeVisible();
    expect(answerBox()).toHaveAttribute('inputmode', 'none');
    expect(main().querySelector('.ex-left')).toHaveTextContent(/6 left/);
  });

  test('player: the keypad types at the cursor, and deletes', async () => {
    for (const k of ['1', '-', '2']) await key(k);
    await user.click(page().getByRole('button', { name: 'Delete' }));
    expect(answerBox()).toHaveValue('1-');
    expect(checkButton()).toBeEnabled();
  });

  test('player: after a wrong answer what was typed stays, Show me how is offered, and the drawing stays under the question', async () => {
    session().items[0]!.q = fake(0.5);
    session().items[0]!.drawing = [{ c: 'blue', p: [10, 10, 30, 60, 40, 30] }];
    await typeInto(answerBox(), '0.25');
    await user.click(checkButton());
    expect(answerBox()).toHaveValue('0.25');
    expect(session().results[0]!.said).toBe('0.25');
    expect(byId('show-how')).toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Open your drawing' })).toBeInTheDocument();
  });

  test('player: Show me how gives every step but the last, as a hint', async () => {
    await user.click(byId('show-how')!);
    expect(main().querySelectorAll('.hints .hint')).toHaveLength(2);
    expect(checkButton()).toBeInTheDocument();
    expect(session().results[0]!.hinted).toBe(true);
  });

  test('player: a percent is accepted for a decimal, and says it is the same', async () => {
    await typeInto(answerBox(), '50%');
    await user.click(checkButton());
    expect(main().querySelector('.feedback.good')).toBeInTheDocument();
    expect(byId('feedback')).toHaveTextContent(/50% is the same as 0\.5/);
  });

  test('player: Skip for now moves the question to the end', async () => {
    await next();
    skipped = session().items[1]!.seed;
    await user.click(page().getByRole('button', { name: 'Skip for now' }));
    const s = session();
    expect(s.items[s.items.length - 1]!.seed).toBe(skipped);
    expect(s.i).toBe(1);
  });

  test('player: sound is off unless turned on', () => {
    expect(S.get().profile.player!.sound).toBeFalsy();
    expect(page().getByRole('checkbox', { name: /^Sound/, hidden: true })).not.toBeChecked();
  });

  test('player: the sound choice is remembered', async () => {
    const sound = page().getByRole('checkbox', { name: /^Sound/, hidden: true });
    await user.click(sound);
    expect(S.get().profile.player!.sound).toBe(true);
    expect(sound).toBeChecked();
  });

  test('player: Pause saves the set and leaves', async () => {
    await user.click(page().getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(location.hash).not.toBe(key0));
    expect(S.get().profile.paused![key0]).toBeTruthy();
  });

  test('player: the set offers to carry on where it was paused', async () => {
    await go(key0);
    expect(page().getByRole('button', { name: 'Continue the set' })).toBeInTheDocument();
    expect(main()).toHaveTextContent(/question 2 of 7/);
  });

  test('player: it carries on at the same question, with the skipped one still at the end', async () => {
    await user.click(page().getByRole('button', { name: 'Continue the set' }));
    const s = session();
    expect(s.i).toBe(1);
    expect(s.items[s.items.length - 1]!.seed).toBe(skipped);
    expect(S.get().profile.paused![key0]).toBeFalsy();
  });

  describe('the summary', () => {
    beforeAll(async () => {
      // the third question wrong, then "I don't know"; every other one right
      for (let k = 0; k < 30 && !main().querySelector('.summary'); k++) {
        if (byId('next')) await next();
        else await answerCurrent(session().i !== 2);
        if (byId('giveup') && main().querySelector('.feedback.bad')) await user.click(byId('giveup')!);
      }
    });

    test('summary: the questions to look at again, with Practice these again and Print this set', () => {
      expect(main().querySelector('.summary')).toBeInTheDocument();
      expect(main().querySelectorAll('.sum-missed li')).toHaveLength(2);
      expect(byId('redo-missed')).toBeInTheDocument();
      expect(page().getByRole('button', { name: 'Print this set' })).toBeInTheDocument();
    });

    test('summary: Print this set makes a worksheet of the same questions, with an answer key', async () => {
      await user.click(page().getByRole('button', { name: 'Print this set' }));
      expect(main().querySelectorAll('.ws-q')).toHaveLength(7);
      expect(main().querySelectorAll('.ws-answers li')).toHaveLength(7);
    });
  });
});

describe('a picture can be zoomed', () => {
  beforeAll(() => go('#/practice/math8.trend-lines'));
  const zoomed = () => document.querySelector<HTMLDialogElement>('dialog.zoom-dlg');

  test('player: pictures are drawn larger, with Zoom in', () => {
    const fig = main().querySelector<SVGElement>('.question svg.figure')!;
    expect(fig).toBeInTheDocument();
    expect(main().querySelector('.fig-zoom')).toBeInTheDocument();
    // its width is set larger than the size it was drawn at (the last size in the style's width)
    expect(Number.parseFloat(fig.style.width.replace(/.*,\s*/, ''))).toBeGreaterThan(Number(fig.getAttribute('width')));
  });

  test('player: Zoom in shows the picture large', async () => {
    await user.click(main().querySelector<HTMLElement>('.fig-zoom')!);
    expect(zoomed()).toBeInTheDocument();
    expect(zoomed()!.open).toBe(true);
    expect(zoomed()!.querySelector('svg')).toBeInTheDocument();
  });

  test('player: the zoomed picture closes', async () => {
    await user.click(within(zoomed()!).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(zoomed()).not.toBeInTheDocument());
  });
});

describe('test out and go back from the skill page', () => {
  beforeAll(() => go('#/skill/math7.sub-negatives'));

  test('skill: Too easy? Test out, and Too hard? Go back to the skill before', () => {
    const order = A.courseSkills(A.courseById('math-7')!);
    const before = order[order.indexOf('math7.sub-negatives') - 1]!;
    expect(page().getByRole('button', { name: /^Test out/ })).toBeInTheDocument();
    expect(main().querySelector(`.skill-pace a[href="#/skill/${encodeURIComponent(before)}"]`)).toBeInTheDocument();
  });

  test('skill: Test out starts five questions with no hints', async () => {
    await user.click(page().getByRole('button', { name: /^Test out/ }));
    expect(session().kind).toBe('testout');
    expect(byId('hint')).not.toBeInTheDocument();
  });
});

describe('the Review page', () => {
  beforeAll(async () => {
    S.reset();
    S.setProfile({ welcomed: true });
    for (let k = 0; k < 11; k++) S.addMissed(k % 2 ? sid : 'math7.circles', 'rv' + k);
    await go('#/review');
  });

  test('review: every mistake is listed by skill, with a review day suggested when there are many', () => {
    expect(main().querySelector('.rv-day')).toBeInTheDocument();
    expect(main().querySelector('[data-rv="all"]')).toHaveTextContent(/Fix my mistakes/);
    expect(main().querySelectorAll('.rv-item')).toHaveLength(11);
  });

  test('review: a mistake opens to the right answer and how to get it', async () => {
    const item = main().querySelector<HTMLElement>('.rv-item')!;
    await user.click(item.querySelector('summary')!);
    expect(item.querySelector('details')).toHaveAttribute('open');
    expect(text(item)).toMatch(/The answer is/);
    expect(item.querySelector('.hint')).toBeInTheDocument();
  });

  test('review: I understand now takes it off the list', async () => {
    await user.click(main().querySelector<HTMLElement>('[data-ok]')!);
    expect(S.get().missed).toHaveLength(10);
  });
});
