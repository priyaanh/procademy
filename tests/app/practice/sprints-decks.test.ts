// Speed sprints: a page of decks, every deck making sound facts, a right answer counted as it is typed, Enter to
// skip, and the summary with the facts to work on.
import { waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;

beforeAll(() => {
  S.reset();
  localStorage.removeItem('procademy.sprints.v1');
});
afterAll(() => localStorage.removeItem('procademy.sprints.v1'));

test('sprints: a page of decks', async () => {
  await go('#/sprint');
  expect(main().querySelectorAll('.sprint-deck')).toHaveLength(SPRINT.DECKS.length);
  expect(SPRINT.DECKS.length).toBeGreaterThanOrEqual(8);
});

describe('every deck', () => {
  /** how many sound facts each deck made out of 200 */
  const sound: Record<string, number> = {};

  test.each(SPRINT.DECKS.map((d) => [d.id, d] as const))('sprints: deck %s makes only sound facts', (_id, d) => {
    let n = 0;
    for (let k = 0; k < 200; k++) {
      const it = d.make();
      expect(it.q, JSON.stringify(it)).toBeTruthy();
      expect(Number.isFinite(it.a), JSON.stringify(it)).toBe(true);
      expect(it.key, JSON.stringify(it)).toBeTruthy();
      expect(A.parseNumber(String(it.a)), JSON.stringify(it)).toBe(it.a);
      n++;
    }
    sound[d.id] = n;
  });

  test('sprints: every deck makes 200 sound facts', () => {
    expect(SPRINT.DECKS.map((d) => sound[d.id])).toEqual(SPRINT.DECKS.map(() => 200));
  });
});

describe('a round', () => {
  interface Round {
    score: number;
    log: { right: boolean }[];
    cur: { q: string; a: number };
    finish(): void;
  }
  const round = () => (main() as HTMLElement & { __sprint: Round }).__sprint;
  const answerBox = () => page().getByRole('textbox', { name: 'Your answer' });
  let missedQ = '';

  test('sprints: a right answer counts the moment it is typed', async () => {
    await go('#/sprint/times');
    await user.click(page().getByRole('button', { name: 'Start round' }));
    await typeInto(answerBox(), String(round().cur.a));
    expect(round().score).toBe(1);
    expect(document.getElementById('sp-score')).toHaveTextContent(/^1$/);
  });

  test('sprints: Enter skips, showing the answer', async () => {
    // the next fact comes up a moment after a right answer, with the box empty
    await waitFor(() => expect(answerBox()).toHaveValue(''));
    missedQ = round().cur.q;
    await user.type(answerBox(), '{Enter}');
    expect(round().score).toBe(1);
    expect(round().log).toHaveLength(2);
    expect(round().log[1]!.right).toBe(false);
    expect(text(document.getElementById('sp-q'))).toMatch(/=/);
  });

  test('sprints: the summary lists facts to work on, keeps the best score, and remembers the missed fact', () => {
    round().finish();
    expect(text(main())).toMatch(/Facts to work on/);
    expect(text(main())).toContain(missedQ);
    expect(SPRINT.deckState('times').best).toBe(1);
    expect(SPRINT.deckState('times').weak.some((w) => w.q === missedQ)).toBe(true);
  });
});
