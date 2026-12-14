// The practice screen, answering: a clear right-or-wrong banner, Undo, Clear and a fraction template on the
// keypad, powers and roots when they help, asking before "I don't know", a similar question, partial credit, and
// answering by hand (a number line, a point on a grid, an order, handwriting); the arrow keys through choices.
// Dragging the number line's marker, clicking the grid and writing on the canvas need a real layout: they are in
// tests/e2e/scenarios/practice/practice-screen-by-hand.e2e.ts.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Hands, Session } from '../../../src/core/engine.ts';
import type { Question } from '../../../src/core/types.ts';
import { main, page, text, user } from '../helpers/index.ts';
import {
  answerBox,
  answerCurrent,
  byId,
  checkButton,
  clearDevicePrefs,
  DEVICE_KEY,
  devicePrefs,
  fresh,
  playerPrefs,
  session,
  typeAndCheck,
} from '../helpers/player.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
type Spec<K extends Hands['kind']> = Extract<Hands, { kind: K }>;
const INK = (
  VIEWS._h.exercise as typeof VIEWS._h.exercise & {
    INK: { read(strokes: [number, number][][], size: number): string };
  }
).INK;

/** the first question of a skill (seeds pp0, pp1…) that pred accepts */
function find(sid: string, pred: (q: Question) => unknown, tag = 'pp') {
  for (let k = 0; k < 800; k++) {
    const q = A.question(sid, tag + k);
    if (pred(q)) return { seed: tag + k, q };
  }
  throw new Error(`no ${sid} question found`);
}
/** a practice set whose first question is the one found, drawn by the player in the page */
function put(sid: string, pred: (q: Question) => unknown): Session {
  const f = find(sid, pred);
  const sx = E.start('practice', { skillId: sid, seed: 'pp' });
  sx.items[0] = { skillId: sid, seed: f.seed, q: f.q };
  VIEWS._h.exercise(main(), sx, { back: '#/', backLabel: 'Home', again: () => {} });
  return sx;
}
const key = (k: string) => user.click(main().querySelector<HTMLElement>(`.ans-key[data-key="${k}"]`)!);

// the questions the suite answered by hand: numbers to order, and a point with a choice that is half right
const qo = find('g6.number-line', (q) => (q.params as { kind?: string }).kind === 'order').q;
const ho = E.hands(qo) as Spec<'order'>;
const fg = find('math8.transformations', (q) => {
  const h = E.hands(q);
  return h && q.choices!.some((_c, i) => i !== q.answerIndex && (E.parts(q, i) ?? { right: 0 }).right === 1);
});
const qg = fg.q;
const hg = E.hands(qg) as Spec<'grid'>;
const one = qg.choices!.findIndex((_c, i) => i !== qg.answerIndex && (E.parts(qg, i) ?? { right: 0 }).right === 1);

beforeAll(() => {
  clearDevicePrefs();
  S.reset();
  S.setProfile({ welcomed: true });
});
afterAll(() => {
  clearDevicePrefs();
  S.reset();
});

describe('the engine: ways to answer by hand, partial credit, typed powers and roots, a similar question, a set’s length', () => {
  test('by hand: numbers to put in order; only the right order checks, and the places right are counted', () => {
    expect(ho.kind).toBe('order');
    expect(ho.items).toHaveLength(4);
    expect(A.check(qo, ho.value(ho.answer)).correct).toBe(true);
    expect(A.check(qo, ho.value(ho.items)).correct).toBe(false);
    expect(E.parts(qo, ho.value(ho.items))!.of).toBe(4);
  });

  test('by hand: a point question is answered on a grid; a point that isn’t one of the choices is simply wrong', () => {
    expect(hg.kind).toBe('grid');
    expect(A.check(qg, hg.value(hg.answer)).correct).toBe(true);
    expect(A.check(qg, hg.value([hg.answer[0] + 1, hg.answer[1]])).correct).toBe(false);
  });

  test('by hand: no grid where many points would be right, or where the question has its own picture', () => {
    for (const id of ['math8.point-on-line', 'alg1.linear-inequalities', 'g5.coordinate-plane', 'math7.percent-of'])
      for (let k = 0; k < 6; k++) expect(E.hands(A.question(id, 'h' + k))?.kind, `${id} h${k}`).not.toBe('grid');
  });

  test('by hand: adding integers on a number line that starts at the first number', () => {
    const q = A.question('math7.add-negatives', 'l1');
    const hl = E.hands(q) as Spec<'line'>;
    expect(hl.kind).toBe('line');
    expect(q.answer).toBeGreaterThanOrEqual(hl.min);
    expect(q.answer).toBeLessThanOrEqual(hl.max);
    expect(hl.start).toBe((q.params as { a: number }).a);
  });

  test('partial credit: one coordinate of a point right is half right', () => {
    const p = E.parts(qg, one)!;
    expect(p.of).toBe(2);
    expect(p.which!.filter(Boolean)).toHaveLength(1);
    expect(E.parts(qg, qg.answerIndex)).toBeNull();
  });

  test('partial credit: a partly right answer earns a few points, never a level', () => {
    S.reset();
    const sx = E.start('review', { items: [{ skill: 'math8.transformations', seed: fg.seed }] });
    E.answer(sx, one);
    E.reveal(sx);
    E.next(sx);
    const fx = E.finish(sx);
    expect(fx.right).toBe(0);
    expect(fx.pts).toBe(Math.floor(E.POINTS.hinted / 2));
    expect(sx.results[0]!.part!.right).toBe(1);
  });

  test('powers and roots: typed expressions are worked out by a small reader (no eval)', () => {
    expect(E.typedValue('√85')).toBeCloseTo(Math.sqrt(85), 9);
    expect(E.typedValue('4000 × 0.95^5')).toBeCloseTo(4000 * 0.95 ** 5, 9);
    expect(E.typedValue('3√2(2)')).toBe(6 * Math.SQRT2);
    expect(E.typedValue('-2^2')).toBe(-4);
    expect(E.typedValue('2 + x')).toBeNaN();
    expect(E.typedValue('(2')).toBeNaN();
  });

  test('powers and roots: offered for rounded answers with a power or a root in them, not where typing the question back would answer it', () => {
    const qmk = find('geo.pythagorean-special', (q) => q.type === 'number' && q.tolerance != null, 'mk').q;
    expect(E.mathKeys(qmk)).toBe(true);
    expect(E.mathKeys(A.question('math7.add-negatives', 'x'))).toBe(false);
    expect(E.mathKeys(A.question('math8.roots', 'x'))).toBe(false);
  });

  describe('a similar one', () => {
    const sx = E.start('practice', { skillId: 'math7.add-negatives', seed: 'sim1' });
    beforeAll(() => S.reset());

    test('a similar one: the same skill, next, as an extra', () => {
      E.reveal(sx);
      const sim = E.similar(sx)!;
      expect(sim.why).toBe('similar');
      expect(sim.extra).toBe(true);
      expect(sx.items[1]).toBe(sim);
      expect(sx.items).toHaveLength(8);
      expect(sim.q.prompt).not.toBe(sx.items[0]!.q.prompt);
    });

    test('a similar one: it stays out of the score and the level (6 of 7 is Familiar)', () => {
      E.next(sx);
      for (const it of sx.items.slice(1)) {
        E.answer(sx, it.q.answer);
        E.next(sx);
      }
      const fx = E.finish(sx);
      expect(fx.total).toBe(7);
      expect(fx.right).toBe(6);
      expect(fx.extras).toBe(1);
      expect(fx.extraRight).toBe(1);
      expect(S.skill('math7.add-negatives').level).toBe(2);
    });
  });

  test('set length: five questions, all right, is Proficient, with a set bonus in step', () => {
    S.reset();
    const sx = E.start('practice', { skillId: 'math7.add-negatives', n: 5, seed: 'len5' });
    for (const it of sx.items) {
      E.answer(sx, it.q.answer);
      E.next(sx);
    }
    const fx = E.finish(sx);
    expect(sx.items).toHaveLength(5);
    expect(fx.pts).toBe(5 * E.POINTS.correct + Math.round((E.POINTS.set * 5) / 7) + E.POINTS.levelUp[3]!);
    expect(S.skill('math7.add-negatives').level).toBe(3);
  });
});

describe('the player: the banner, the keypad’s Undo, Clear and fraction template, powers and roots', () => {
  // found by id: a hidden element has no accessible name for a role query to match
  const pad = () => byId('ans-pad')!;
  const preview = () => byId('ans-preview')!;
  beforeAll(async () => {
    S.reset();
    S.setProfile({ welcomed: true, player: playerPrefs({ pad: true }) });
    await fresh('#/practice/math7.percent-of');
  });

  test('keypad: a choice made before this change (with the learner) still opens it', () => {
    expect(page().getByRole('group', { name: 'Number keypad' })).toBe(pad());
    expect(pad()).toBeVisible();
  });

  test('keypad: open or closed is now kept on this device, not with the learner', async () => {
    await user.click(page().getByRole('button', { name: 'Hide keypad' }));
    expect(pad()).not.toBeVisible();
    expect(devicePrefs().pad).toBe(false);
    expect((S.get().profile.player as { pad?: boolean }).pad).toBe(true);
  });

  test('keypad: Undo takes back the last key', async () => {
    await user.click(page().getByRole('button', { name: 'Keypad' }));
    await key('1');
    await key('2');
    await user.click(page().getByRole('button', { name: 'Undo the last key' }));
    expect(answerBox()).toHaveValue('1');
  });

  test('keypad: Clear empties the box, and Undo brings it back; no power key where it isn’t needed', async () => {
    await user.click(page().getByRole('button', { name: 'Clear the answer' }));
    await user.click(page().getByRole('button', { name: 'Undo the last key' }));
    expect(answerBox()).toHaveValue('1');
    expect(main().querySelector('.ans-key[data-key="^"]')).not.toBeInTheDocument();
  });

  test('keypad: the fraction key is a template: the top, then the bottom, drawn stacked', async () => {
    for (const k of ['clear', 'frac', '3', 'frac', '4']) await key(k);
    expect(answerBox()).toHaveValue('3/4');
    expect(preview().querySelector('.frac .num')).toHaveTextContent(/^3$/);
    expect(preview()).not.toHaveAttribute('hidden');
  });

  test('keypad: after a number the fraction key starts the bottom, shown as a box to fill', async () => {
    for (const k of ['clear', '2', 'frac']) await key(k);
    expect(answerBox()).toHaveValue('2/');
    expect(preview().querySelector('.den .slot')).toBeInTheDocument();
  });

  test('banner: a right answer gets a large check and “Correct”', async () => {
    const q = session().items[0]!.q;
    session().items[0]!.q = {
      ...q,
      type: 'number',
      answer: 0.5,
      prompt: '<p>Half as a decimal?</p>',
      hints: ['a', 'b'],
    };
    await typeAndCheck('0.5');
    expect(main().querySelector('.feedback.good.verdict .vd-ic .ic')).toBeInTheDocument();
    expect(text(main().querySelector('.vd-title'))).toBe('Correct');
  });

  test('banner: a wrong answer gets a large cross and “Not quite”, and another try', async () => {
    await fresh('#/practice/math7.unit-rate');
    await answerCurrent(false);
    expect(main().querySelector('.feedback.bad.verdict')).toBeInTheDocument();
    expect(text(main().querySelector('.vd-title'))).toBe('Not quite');
    expect(checkButton()).toBeInTheDocument();
  });

  describe('powers and roots', () => {
    let sx: Session;

    test('keypad: power and root keys when the question can use them', () => {
      sx = put('geo.pythagorean-special', (q) => q.type === 'number' && q.tolerance != null && /legs/.test(q.prompt));
      expect(main().querySelector('.ans-key[data-key="^"]')).toBeInTheDocument();
      expect(main().querySelector('.ans-key[data-key="√"]')).toBeInTheDocument();
    });

    test('powers and roots: an exact form is worked out and checked', async () => {
      await typeAndCheck(`√(${sx.items[0]!.q.answer}^2)`);
      expect(main().querySelector('.feedback.good')).toBeInTheDocument();
      expect(main().querySelector('.vd-detail')).toHaveTextContent(/is/);
      expect(E.counts(sx.results[0]!)).toBe(true);
    });

    test('powers and roots: elsewhere a typed power asks for the number itself, and isn’t counted as a try', async () => {
      sx = put('math7.add-negatives', () => true);
      await typeAndCheck('2^3');
      expect(byId('feedback')).toHaveTextContent(/one number/);
      expect(sx.results[0]?.tries).toBeFalsy();
    });
  });

  describe('asking before “I don’t know”; a similar one', () => {
    const giveUp = () => page().getByRole('button', { name: 'I don’t know' });

    test('“I don’t know”: before anything is tried, it asks first', async () => {
      await user.click(giveUp());
      expect(main().querySelector('.giveup-ask')).toBeInTheDocument();
      expect(session().results[0]?.revealed).toBeFalsy();
      expect(byId('giveup-no')).toHaveFocus();
    });

    test('“I don’t know”: Keep trying goes back to the question', async () => {
      await user.click(byId('giveup-no')!);
      expect(main().querySelector('.giveup-ask')).not.toBeInTheDocument();
      expect(checkButton()).toBeInTheDocument();
      expect(session().results[0]?.revealed).toBeFalsy();
    });

    test('“I don’t know”: Show the answer shows it, and a similar question is offered', async () => {
      await user.click(giveUp());
      await user.click(byId('giveup-yes')!);
      expect(session().results[0]!.revealed).toBe(true);
      expect(byId('next')).toBeInTheDocument();
      expect(byId('similar')).toBeInTheDocument();
    });

    test('a similar one: it comes next, marked as such', async () => {
      await user.click(byId('similar')!);
      const sx = session();
      expect(sx.i).toBe(1);
      expect(sx.items[1]!.why).toBe('similar');
      expect(main().querySelector('.q-tools')).toHaveTextContent(/A similar one/);
      expect(sx.items).toHaveLength(8);
    });

    test('“I don’t know”: after a try it shows the answer at once', async () => {
      await answerCurrent(false);
      await user.click(giveUp());
      expect(main().querySelector('.giveup-ask')).not.toBeInTheDocument();
      expect(session().results[1]!.revealed).toBe(true);
    });
  });
});

describe('answering by hand', () => {
  describe('the number line', () => {
    let sx: Session;
    const line = () => page().getByRole('slider', { name: 'Number line: drag the marker to your answer' });
    const at = () => Number(line().getAttribute('aria-valuenow'));
    beforeAll(() => {
      sx = put('math7.add-negatives', () => true);
    });

    test('number line: a marker to drag, starting at the first number', () => {
      expect(line()).toBeInTheDocument();
      expect(at()).toBe((E.hands(sx.items[0]!.q) as Spec<'line'>).start);
    });

    test('number line: the arrow keys move it one step', async () => {
      const before = at();
      line().focus();
      await user.keyboard('{ArrowRight}');
      expect(A.parseNumber(answerBox().value)).toBe(before + 1);
      expect(at()).toBe(before + 1);
    });

    test('number line: checked like a typed answer', async () => {
      const answer = sx.items[0]!.q.answer as number;
      line().focus();
      for (let k = 0; k < 100 && at() !== answer; k++)
        await user.keyboard(at() < answer ? '{ArrowRight}' : '{ArrowLeft}');
      await user.click(checkButton());
      expect(main().querySelector('.feedback.good')).toBeInTheDocument();
      expect(main().querySelector('.nl-mark.ok')).toBeInTheDocument();
    });
  });

  test('grid: the point is clicked on a grid (the choices wait behind “Choose from a list instead”)', () => {
    put('math8.transformations', (q) => q === qg || q.prompt === qg.prompt);
    expect(main().querySelector('.grid-pick')).toBeInTheDocument();
    expect(byId('choices')).toHaveAttribute('hidden');
    expect(checkButton()).toBeDisabled();
    expect(page().getByRole('button', { name: 'Choose from a list instead' })).toBeInTheDocument();
  });

  describe('putting things in order, with the keyboard; the list instead, kept per device', () => {
    const tiles = () => [...main().querySelectorAll<HTMLElement>('.order-item')];
    const order = () => [...main().querySelectorAll('.order-item .oi-text')].map((x) => x.innerHTML);
    async function moveTo(val: string, to: number) {
      for (let g = 0; g < 10; g++) {
        const from = order().indexOf(val);
        if (from === to) return;
        tiles()[from]!.focus();
        await user.keyboard(from > to ? '{ArrowUp}' : '{ArrowDown}');
      }
    }
    beforeAll(() => {
      put('g6.number-line', (q) => q.prompt === qo.prompt);
    });

    test('order: tiles to put in order; Check waits for a move', () => {
      expect(tiles()).toHaveLength(4);
      expect(checkButton()).toBeDisabled();
    });

    test('order: the arrow keys move a tile, and it keeps the focus', async () => {
      for (const [k, v] of ho.answer.entries()) await moveTo(v, k);
      expect(order()).toEqual(ho.answer);
      expect(checkButton()).toBeEnabled();
      expect(document.activeElement).toHaveClass('order-item');
    });

    test('order: the right order checks as right', async () => {
      await user.click(checkButton());
      expect(main().querySelector('.feedback.good')).toBeInTheDocument();
      expect(main().querySelectorAll('.order-item.ok')).toHaveLength(4);
    });

    test('order: “Choose from a list instead” shows the choices, and is remembered on this device', async () => {
      put('g6.number-line', (q) => q.prompt === qo.prompt);
      await user.click(page().getByRole('button', { name: 'Choose from a list instead' }));
      expect(byId('choices')).not.toHaveAttribute('hidden');
      expect(main().querySelector('.order-list')).not.toBeInTheDocument();
      expect(devicePrefs().hands).toBe(false);
      await user.click(byId('hands-switch')!);
    });
  });

  describe('the arrow keys move through choices', () => {
    const choices = () => within(byId('choices')!).getAllByRole('button');
    beforeAll(() => {
      put('math7.proportional-table', (q) => q.type === 'choice' && !E.hands(q));
    });

    test('arrow keys: down moves to the next choice and chooses it', async () => {
      choices()[0]!.focus();
      await user.keyboard('{ArrowDown}');
      expect(choices()[1]).toHaveFocus();
      expect(choices()[1]).toHaveAttribute('aria-pressed', 'true');
    });

    test('arrow keys: up from the first goes round to the last', async () => {
      await user.keyboard('{ArrowUp}');
      await user.keyboard('{ArrowUp}');
      expect(choices().at(-1)).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('handwriting: a digit drawn is read and typed in', () => {
    const stroke = (pts: [number, number][]) => pts.map(([x, y]): [number, number] => [x * 1.6 + 30, y * 1.6 + 20]);

    test('handwriting: a 7, a 4, a minus sign and a 0 are read', () => {
      const ring: [number, number][] = [
        [50, 0],
        [22, 12],
        [12, 50],
        [22, 88],
        [50, 100],
        [78, 88],
        [88, 50],
        [78, 12],
        [50, 2],
      ];
      expect(
        INK.read(
          [
            stroke([
              [12, 0],
              [88, 0],
              [38, 100],
            ]),
          ],
          200,
        ),
      ).toBe('7');
      expect(
        INK.read(
          [
            stroke([
              [62, 0],
              [10, 68],
              [88, 68],
            ]),
            stroke([
              [66, 30],
              [66, 100],
            ]),
          ],
          200,
        ),
      ).toBe('4');
      expect(
        INK.read(
          [
            stroke([
              [10, 50],
              [90, 52],
            ]),
          ],
          200,
        ),
      ).toBe('−');
      expect(INK.read([stroke(ring)], 200)).toBe('0');
    });

    test('handwriting: a box to write in, kept open on this device', () => {
      localStorage.setItem(DEVICE_KEY, JSON.stringify({ ink: true }));
      put('math7.add-negatives', () => true);
      expect(page().getByLabelText('Write a digit here')).toBeInTheDocument();
      expect(page().getByRole('button', { name: 'Stop writing' })).toBeInTheDocument();
      expect(answerBox()).toHaveAttribute('inputmode', 'none');
    });

    test('handwriting: Stop writing closes it', async () => {
      await user.click(page().getByRole('button', { name: 'Stop writing' }));
      expect(main().querySelector('.ink')).not.toBeInTheDocument();
      expect(devicePrefs().ink).toBe(false);
      clearDevicePrefs();
    });
  });
});
