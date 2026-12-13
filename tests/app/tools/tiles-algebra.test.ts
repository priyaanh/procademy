// Algebra tiles: a typed equation becomes tiles, the legal moves (matching tiles off both sides, zero pairs, flipping,
// splitting into groups), a solver that plays every kind of equation, comparisons; and the mat itself, tapped as a
// learner would.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { hook } from './hands-on-hooks.ts';

const S = STORE,
  T = TILES;
type Mat = NonNullable<ReturnType<typeof T.build>['mat']>;
type Side = Mat[number];
type Kind = keyof Side;
type Move = Parameters<typeof T.apply>[1];
const OPP: Record<Kind, Kind> = { xp: 'xn', xn: 'xp', up: 'un', un: 'up' };

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('the rules', () => {
  const b1 = T.build('2x + 3 = x - 4');

  test('tiles: a typed equation becomes tiles', () => {
    expect(b1.mat).toEqual([
      { xp: 2, xn: 0, up: 3, un: 0 },
      { xp: 1, xn: 0, up: 0, un: 4 },
    ]);
    expect(T.line(b1.mat!)).toBe('2x + 3 = x − 4');
  });

  test('tiles: x², no = sign, too many tiles, fractions and no x are turned away', () => {
    for (const e of ['x^2 = 4', '2x + 3', '20x = 4', 'x/2 = 3', '5 = 5']) expect(T.build(e).error, e).toBeTruthy();
  });

  test('tiles: matching tiles come off both sides; a tile one side lacks can’t', () => {
    expect(T.apply(b1.mat!, { t: 'both', k: 'up' }).error).toBeTruthy();
    expect(T.line(T.apply(b1.mat!, { t: 'both', k: 'xp' }).mat!)).toBe('x + 3 = −4');
  });

  test('tiles: a tile and its opposite on one side are a zero pair', () => {
    const zp = T.apply(
      [
        { xp: 1, xn: 0, up: 2, un: 1 },
        { xp: 0, xn: 0, up: 5, un: 0 },
      ],
      { t: 'zero', s: 0, k: 'un' },
    );
    expect(zp.mat).toBeTruthy();
    expect(T.line(zp.mat!)).toBe('x + 1 = 5');
    expect(zp.says).toMatch(/zero pair/);
  });

  test('tiles: flipping every tile, and splitting into equal groups', () => {
    const flipped = T.apply(
      [
        { xp: 0, xn: 2, up: 0, un: 0 },
        { xp: 0, xn: 0, up: 0, un: 6 },
      ],
      { t: 'flip' },
    );
    expect(T.line(flipped.mat!)).toBe('2x = 6');
    expect(T.line(T.apply([T.fromLinear(3, 0), T.fromLinear(0, -12)], { t: 'split' }).mat!)).toBe('x = −4');
  });

  test('tiles: 200 made-up equations of every kind solve with legal moves to a whole number, every line checked right', () => {
    // an automatic solver plays every kind of equation with legal moves; each line must be checked right
    /** the solver's next move: a zero pair, matching tiles off both sides, x tiles to one side, then x alone */
    const pick = (m: Mat): Move => {
      for (let s = 0; s < 2; s++)
        for (const t of ['xp', 'up'] as const) if (m[s]![t] && m[s]![OPP[t]]) return { t: 'zero', s, k: t };
      for (const t of ['xp', 'xn', 'up', 'un'] as const) if (m[0]![t] && m[1]![t]) return { t: 'both', k: t };
      const xs = [0, 1].filter((s) => m[s]!.xp || m[s]!.xn);
      if (xs.length === 2) return { t: 'add', k: m[0]!.xn || m[1]!.xn ? 'xp' : 'xn' };
      const s = xs[0]!;
      if (m[s]!.up) return { t: 'add', k: 'un' };
      if (m[s]!.un) return { t: 'add', k: 'up' };
      if (m[s]!.xn) return { t: 'flip' };
      return { t: 'split' };
    };
    const solve = (m: Mat) => {
      const hist = [m];
      for (let k = 0; k < 80; k++) {
        const o = T.outcome(m);
        if (o) return { o, hist };
        const mv = pick(m);
        if (typeof T.hint(m, 'solve') !== 'string') return null;
        const r = T.apply(m, mv);
        if (r.error) return { error: r.error + ' at ' + T.line(m) };
        m = r.mat!;
        hist.push(m);
      }
      return null;
    };
    for (const kind of ['one', 'two', 'both', 'neg', 'mixed'] as const)
      for (let n = 0; n < 40; n++) {
        const m0 = T.make('solve', kind, kind + n),
          want = STEPS.zeros((STEPS.parse(T.line(m0, true)) as { F: (x: number) => number }).F),
          r = solve(m0);
        const where = `${kind}: ${T.line(m0)} ${(r && 'error' in r && r.error) || ''}`;
        expect(r && 'o' in r && r.o?.kind, where).toBe('solved');
        const { o, hist } = r as { o: { kind: string; value: number }; hist: Mat[] };
        expect(Array.isArray(want), where).toBe(true);
        expect(Math.abs((want as number[])[0]! - o.value), where).toBeLessThan(1e-9);
        expect(Number.isInteger(o.value), where).toBe(true);
        const lines = STEPS.check(hist.map((h) => T.line(h, true)));
        for (const x of lines.slice(1)) expect(['ok', 'solved'], where).toContain(x.status);
        for (const v of Object.values(m0[0]!).concat(Object.values(m0[1]!))) expect(v, where).toBeLessThanOrEqual(13);
      }
  });

  test('tiles: comparisons — which is greater, or it depends on x (equal at x = 2)', () => {
    const c1 = T.build('2x + 3 and 2x + 1', 'compare'),
      c2 = T.build('x + 5 ? 3x + 1', 'compare');
    expect(T.compareTruth(c1.mat!).ans).toBe('left');
    expect(T.compareTruth(c2.mat!).ans).toBe('depends');
    expect(T.compareTruth(c2.mat!).at).toBe(2);
    expect(T.compareTruth(T.build('x - 1 and x + 1', 'compare').mat!).ans).toBe('right');
  });

  test('tiles: made-up comparisons are the kind asked for, and “depends” ones are equal at a whole number', () => {
    for (let n = 0; n < 60; n++) {
      const m = T.make('compare', n % 2 ? 'depends' : 'same', 'c' + n),
        ct = T.compareTruth(m);
      if (n % 2) {
        expect(ct.ans, `c${n}`).toBe('depends');
        expect(Number.isInteger(ct.at), `c${n}`).toBe(true);
      } else expect(ct.ans, `c${n}`).not.toBe('depends');
    }
  });
});

describe('the equation mat', () => {
  type Tiles = { mat: Mat; done: { value: number } | null; hist: number; answered: { right?: boolean } };
  const tiles = () => hook<Tiles>('tiles');
  const NAME: Record<Kind, string> = { xp: 'x', xn: '−x', up: '1', un: '−1' };
  /** tap a tile: the first of its kind on a side (0 left, 1 right) */
  const tap = (s: number, k: Kind) =>
    user.click(page().getAllByRole('button', { name: `${NAME[k]} tile, ${s ? 'right' : 'left'} side` })[0]!);
  const log = () => main().querySelector<HTMLElement>('#tl-log')!;
  const logLines = () => within(log()).queryAllByRole('listitem');
  const say = () => text(main().querySelector('#tl-msg'));
  const addBoth = (k: Kind) => user.click(page().getByRole('button', { name: `+ ${NAME[k]}` }));

  test('tiles: a link opens an equation on the mat (13 tiles)', async () => {
    await go('#/tiles/eq/' + DRAW.encode('2x + 3 = x + 7'));
    expect(T.line(tiles().mat)).toBe('2x + 3 = x + 7');
    expect(page().getAllByRole('button', { name: / tile, (left|right) side$/ })).toHaveLength(13);
    expect(location.hash).toBe('#/tiles');
  });

  test('tiles: tapping a tile picks it up', async () => {
    await tap(0, 'xp');
    const picked = page().getAllByRole('button', { name: / tile, (left|right) side$/, pressed: true });
    expect(picked).toHaveLength(1);
    expect(picked[0]).toHaveClass('sel');
  });

  test('tiles: then its match on the other side takes both away, written as algebra and checked (ticked)', async () => {
    await tap(1, 'xp');
    expect(T.line(tiles().mat)).toBe('x + 3 = 7');
    expect(logLines()).toHaveLength(2);
    expect(log().querySelector('.tl-ok:not(.bad)')).toBeInTheDocument();
  });

  test('tiles: Undo', async () => {
    await user.click(page().getByRole('button', { name: 'Undo' }));
    expect(T.line(tiles().mat)).toBe('2x + 3 = x + 7');
    expect(logLines()).toHaveLength(1);
  });

  test('tiles: “What next?” suggests a legal move', async () => {
    await user.click(page().getByRole('button', { name: 'Suggest a next move' }));
    expect(say()).toMatch(/Tap one on each side/);
  });

  test('tiles: x alone solves it, checked in the first equation (a hint was used, so it isn’t first-try)', async () => {
    await tap(0, 'xp');
    await tap(1, 'xp');
    for (let k = 0; k < 3; k++) {
      await tap(0, 'up');
      await tap(1, 'up');
    }
    expect(tiles().done?.value).toBe(4);
    expect(text(main().querySelector('.tl-mat + .tl-line ~ .feedback, .feedback.good'))).toMatch(/x = 4/);
    expect(text(main())).toMatch(/2\(4\) \+ 3 = \(4\) \+ 7/);
    expect(S.get().log[0]!.kind).toBe('tiles');
    expect(S.get().log[0]!.right).toBe(0);
  });

  test('tiles: solving one earns Tile mover', () => {
    expect(S.get().badges.tiles).toBeTruthy();
  });

  test('tiles: an x and a −x on different sides aren’t a legal pair', async () => {
    await go('#/tiles/eq/' + DRAW.encode('x - 2 = -x + 4'));
    await tap(0, 'xp');
    await tap(1, 'xn');
    expect(say()).toMatch(/aren’t a legal pair/);
    expect(T.line(tiles().mat)).toBe('x − 2 = −x + 4');
  });

  test('tiles: adding to both sides and removing zero pairs gets x alone', async () => {
    await addBoth('xp');
    await tap(1, 'xp');
    await tap(1, 'xn');
    await addBoth('up');
    await addBoth('up');
    await tap(0, 'up');
    await tap(0, 'un');
    await tap(0, 'up');
    await tap(0, 'un');
    expect(T.line(tiles().mat)).toBe('2x = 6');
    expect(page().getByRole('button', { name: /^Split into \d+ equal groups$/ })).toBeInTheDocument();
  });

  test('tiles: splitting into 2 equal groups gives x = 3, first try, every line ticked', async () => {
    await user.click(page().getByRole('button', { name: 'Split into 2 equal groups' }));
    expect(tiles().done?.value).toBe(3);
    expect(S.get().log[0]!.right).toBe(1);
    for (const ok of log().querySelectorAll('.tl-ok')) expect(ok).not.toHaveClass('bad');
  });

  test('tiles: Next equation', async () => {
    await user.click(page().getByRole('button', { name: /^Next equation/ }));
    expect(tiles()).toBeTruthy();
    expect(tiles().done).toBeFalsy();
    expect(tiles().hist).toBe(1);
  });

  test('tiles: pick a kind of equation', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'Type' }), 'neg');
    expect(page().getAllByRole('button', { name: / tile, (left|right) side$/ }).length).toBeGreaterThan(0);
  });

  test('tiles: typing your own equation says why one can’t be built', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Your own equation' }), 'x^2 = 9');
    await user.click(page().getByRole('button', { name: 'Build' }));
    expect(say()).toMatch(/no x²/);
  });
});

describe('the comparison mat', () => {
  type Tiles = { answered: { right?: boolean } };
  const tiles = () => hook<Tiles>('tiles');

  test('tiles: the comparison mat (no flipping there)', async () => {
    await go('#/tiles/cmp/' + DRAW.encode('x + 5 and 3x + 1'));
    const tab = page().getByRole('tab', { name: 'Comparison mat' });
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(tab).toHaveAttribute('href', '#/tiles/compare');
    expect(text(main())).toMatch(/Mat A/);
    expect(page().queryByRole('button', { name: 'Flip every tile' })).not.toBeInTheDocument();
  });

  test('tiles: a wrong comparison gets a nudge', async () => {
    await user.click(page().getByRole('button', { name: 'Mat A' }));
    expect(main().querySelector('.coach-note')).toBeInTheDocument();
    expect(tiles().answered.right).toBeFalsy();
  });

  test('tiles: “It depends on x” is right here; then: where are they equal?', async () => {
    await user.click(page().getByRole('button', { name: 'It depends on x' }));
    expect(tiles().answered.right).toBe(true);
    expect(page().getByRole('textbox', { name: 'Which value of x makes them equal?' })).toBeInTheDocument();
  });

  test('tiles: equal at x = 2, and which is greater on each side of it', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Which value of x makes them equal?' }), '2');
    await user.click(page().getByRole('button', { name: 'Check' }));
    expect(text(main())).toMatch(/equal when x = 2/);
    expect(text(main())).toMatch(/larger values of x, Mat A is less/);
  });
});
