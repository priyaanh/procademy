// The step solver shows typed text as text (a shared #/steps link carries what was typed), a tool can use the whole
// screen, and a practice set left halfway gets a gentle note with one tap back to the same question.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { answerRight, crumbs, type Session, seventhGrader } from '../helpers/navigation.ts';

const session = () => (main() as HTMLElement & { __session?: Session }).__session;

beforeAll(seventhGrader);

describe('the step solver', () => {
  /** the solver's own card: its tabs, its box and its answer */
  const solver = () => within(main().querySelector<HTMLElement>('#steps-solve')!);
  const solve = async (box: string, typed: string) => {
    await typeInto(solver().getByRole('textbox', { name: box }), typed);
    await user.click(solver().getByRole('button', { name: 'Show the steps' }));
  };
  const answer = () => main().querySelector('#sv-out .sv-answer');

  test('step solver: an inequality keeps its < sign as text, and markup typed into the problem never runs', async () => {
    await go('#/steps');
    await user.click(solver().getByRole('tab', { name: 'Solve' }));
    await solve('An equation or inequality', '2x + 3 < 11');
    const said = text(answer());
    await solve('An equation or inequality', '<img src=x onerror="window.__svXss=1">x = 2');
    expect(said).toMatch(/x < 4/);
    expect(said).not.toMatch(/&(lt|gt|amp);/);
    expect(main().querySelector('#sv-out img, #sv-out [onerror]')).not.toBeInTheDocument();
    expect((window as { __svXss?: number }).__svXss).toBeUndefined();
  });

  test('step solver: powers and letters still show as superscripts and italics', async () => {
    await user.click(solver().getByRole('tab', { name: 'Factor' }));
    await solve('An expression', 'x^2 + 5x + 6');
    expect(main().querySelector('#sv-out .sv-math sup')).toBeInTheDocument();
    expect(main().querySelector('#sv-out .sv-math i')).toBeInTheDocument();
    expect(text(answer())).toMatch(/\(x \+ 2\)\(x \+ 3\)|\(x \+ 3\)\(x \+ 2\)/);
  });
});

describe('a tool on the whole screen', () => {
  test('full screen: a tool can use the whole screen, and Close brings the menus back', async () => {
    await go('#/calc');
    await user.click(within(crumbs()!).getByRole('button', { name: 'Full screen' }));
    expect(document.documentElement).toHaveClass('tool-full');
    const close = screen.getByRole('button', { name: 'Close full screen' });
    expect(close).toBeVisible();
    await user.click(close);
    expect(document.documentElement).not.toHaveClass('tool-full');
    expect(close).not.toBeVisible();
  });
});

describe('a set left halfway', () => {
  test('leaving a set halfway: a gentle note on the next page, never a Leave site? dialog', async () => {
    await go('#/practice/math7.add-negatives');
    await answerRight(main());
    await user.click(page().getByRole('button', { name: /^Next/ }));
    await go('#/tools');
    const note = await screen.findByText(/You left .* at question/);
    expect(note.closest('#left-note')).toHaveTextContent(/question 2 of/);
    expect(window.onbeforeunload).toBeNull();
  });

  test('leaving a set halfway: Back to it opens the same question', async () => {
    await user.click(screen.getByRole('button', { name: 'Back to it' }));
    await waitFor(() => {
      expect(location.hash).toMatch(/^#\/practice\//);
      expect(session()).toBeTruthy();
      expect(main().querySelector('.ex')).toBeInTheDocument();
    });
    expect(location.hash).toMatch(/^#\/practice\/math7\.add-negatives$/);
    expect(session()?.i).toBe(1);
    expect(main().querySelector('.ex')).toBeInTheDocument();
    STORE.setProfile({ paused: {} });
  });
});
