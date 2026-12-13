// Leap's other number lines, its keys and the explanation after a win; Balance described in words, its hints in
// steps, the keyboard, and why a level beam balances.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers.ts';
import { hook } from '../tools/labs-hooks.ts';
import { puzzler, puzzlesPutAway } from './puzzler.ts';

beforeAll(puzzler);
afterAll(puzzlesPutAway);

describe('Leap', () => {
  interface Leap {
    level: number;
    pack: string;
    used: number;
    won: boolean;
    solution: number[];
    cards: unknown[];
  }
  const leap = () => hook<Leap>('__leap');
  const card = (i: number) =>
    within(page().getByRole('group', { name: 'Cards' })).getByRole('button', {
      name: new RegExp(`^card ${i + 1}:`, 'i'),
    });

  test('leap: the negatives, fractions and decimals lines have a way through every level', () => {
    const bad: string[] = [];
    for (const pk of Object.keys(LEAP.PACKS))
      for (let l = 1; l <= LEAP.PACK_LEVELS; l++) {
        const pz = LEAP.make(l, null, pk);
        if (
          !pz ||
          !LEAP.finish(
            pz,
            pz.start,
            pz.cards.map((_, i) => i),
          )
        )
          bad.push(`${pk} level ${l}`);
      }
    expect(bad).toEqual([]);
    expect(LEAP.make(5, null, 'fractions')!.cards.some((c) => c.v[1]! > 1)).toBe(true);
    expect(LEAP.make(5, null, 'negatives')!.cards.some((c) => c.v[0]! < 0)).toBe(true);
    expect(LEAP.show([7, 10], true)).toBe('0.7');
  });

  let safe = -1;
  test('leap: the decimals line, with each card read out in words', async () => {
    await go('#/leap/decimals');
    const lz = LEAP.make(leap().level, null, 'decimals')!;
    safe = lz.cards.findIndex((c) => !lz.holes.some((h) => LEAP.apply(lz.start, c).join() === h.join()));
    expect(leap().pack).toBe('decimals');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Leap: Decimals/);
    expect(main().querySelector('.lp-card')!.getAttribute('aria-label')).toMatch(
      /card 1: (plus|minus|times|divided by)/i,
    );
  });

  test('leap: a number key plays that card', async () => {
    await user.keyboard(String(safe + 1));
    expect(leap().used).toBe(1);
  });

  test('leap: U undoes it', async () => {
    await user.keyboard('u');
    expect(leap().used).toBe(0);
  });

  test('leap: a win explains every jump, and opens the next level of that line', async () => {
    for (const i of leap().solution) await user.click(card(i));
    expect(leap().won).toBe(true);
    expect(main().querySelectorAll('.lp-explain li')).toHaveLength(leap().cards.length);
    expect(JSON.parse(localStorage.getItem(LEAP.KEY)!).packs.decimals.level).toBe(2);
  });
});

describe('Balance', () => {
  interface Balance {
    hintStep: number;
    slips: number;
    won: boolean;
    solution: { p: number }[];
  }
  const balance = () => hook<Balance>('__balance');

  test('balance: the beam is described in words for screen readers', async () => {
    await go('#/balance/1');
    const said = document.getElementById('bl-said')!.textContent;
    expect(said).toMatch(/The beam tips down on the (left|right)/);
    expect(said).toMatch(/Left side/);
  });

  test('balance: the first hint says how far off the beam is, for free', async () => {
    await user.click(page().getByRole('button', { name: 'Show a hint' }));
    expect(balance().hintStep).toBe(1);
    expect(balance().slips).toBe(0);
    expect(text(document.getElementById('bl-status'))).toMatch(/heavier by/);
  });

  test('balance: a number key chooses a card, and the keyboard moves on to the pegs', async () => {
    await user.keyboard('1');
    expect(
      within(page().getByRole('group', { name: 'Weight cards' })).getAllByRole('button', { pressed: true }),
    ).not.toHaveLength(0);
    expect(document.activeElement).toHaveClass('bl-peg');
  });

  test('balance: a level beam explains why it balances', async () => {
    const p = balance().solution[0]!.p;
    await user.click(
      page().getByRole('button', { name: new RegExp(`^Peg ${Math.abs(p)} on the ${p < 0 ? 'left' : 'right'}:`) }),
    );
    expect(balance().won).toBe(true);
    expect(text(main().querySelector('.lp-explain'))).toMatch(/Both sides turn the beam/);
  });
});
