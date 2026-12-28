// The React practice player (src/practice/player), switched on as it is finished (procademy.preview.v1 "player"), so
// CI runs it while the old player is still the default: its own element and React root, the first frame drawn when
// the router draws the page, small changes in place and the rest afresh, a page's own line under the head, the
// summary and Practice again, Pick up where you left off?, and letting go of its element when the page moves on.
// The rest of the app tests run against it with PREVIEW=player bun run test:app.
import { waitFor } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { PREVIEW_KEY } from '../../../src/shell/preview.ts';
import { go, main, page, tick, typeInto, user } from '../helpers/index.ts';
import { answerBox, answerCurrent, byId, checkButton, fresh, next, session } from '../helpers/player.ts';

const S = STORE;
const sid = 'math7.add-negatives';
/** the player's element, with the React root it draws in */
const host = () => main().querySelector<HTMLElement>(':scope > .ex')!;
const drawnByReact = (el: Element) => Object.keys(el).some((k) => k.startsWith('__reactContainer'));

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true });
  localStorage.setItem(PREVIEW_KEY, JSON.stringify(['player']));
});
afterAll(() => localStorage.removeItem(PREVIEW_KEY));

describe('a question', () => {
  beforeAll(() => fresh(`#/practice/${sid}`));

  test('react player: the router draws it in its own .ex, with the head, the dots and Check waiting', () => {
    expect(drawnByReact(host())).toBe(true);
    expect(host().querySelector(':scope > .ex-head h1')).toHaveTextContent(/Adding negative numbers/i);
    expect(host().querySelector('.dots')).toHaveAttribute('aria-label', expect.stringMatching(/^Question 1 of 7/));
    expect(checkButton()).toBeDisabled();
    expect(main().querySelector('nav.crumbs')).toBeNull(); // no breadcrumbs while a set is on screen
  });

  test('react player: typing is an update in place: the same box, and Check is ready', async () => {
    const box = answerBox();
    await typeInto(box, '-');
    expect(answerBox()).toBe(box);
    expect(checkButton()).toBeEnabled();
    expect(byId('ans-preview')).not.toBeVisible();
    await typeInto(box, '3/4');
    expect(answerBox()).toBe(box);
    expect(byId('ans-preview')!.querySelector('.frac')).not.toBeNull();
  });

  test('react player: a wrong answer draws afresh, keeps what was typed, and its Show me how works', async () => {
    const box = answerBox();
    await typeInto(box, '999');
    await user.click(checkButton());
    expect(answerBox()).not.toBe(box);
    expect(answerBox()).toHaveValue('999');
    expect(main().querySelector('.feedback.bad')).toBeInTheDocument();
    await user.click(page().getByRole('button', { name: 'Show me how' }));
    expect(main().querySelectorAll('#hints .hint:not(.nudge)').length).toBeGreaterThan(0);
  });

  test('react player: the Settings panel opens and closes in place, and Escape closes it', async () => {
    const opts = byId('opts-btn')!;
    await user.click(opts);
    expect(byId('opts-panel')).toBeVisible();
    expect(byId('opts-btn')).toBe(opts);
    await user.keyboard('{Escape}');
    expect(byId('opts-panel')).not.toBeVisible();
    expect(opts).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('a set to its end', () => {
  beforeAll(() => fresh(`#/practice/${sid}`));

  test('react player: 5, 7 or 10 questions, chosen in Settings before the first answer', async () => {
    await user.click(page().getByRole('button', { name: 'Settings' }));
    await user.click(page().getByRole('radio', { name: '5' }));
    expect(session().items).toHaveLength(5);
    expect(page().getByRole('radio', { name: '5' })).toHaveAttribute('aria-checked', 'true');
  });

  test('react player: every question right ends on the summary, and Practice again starts a new set', async () => {
    for (let k = 0; k < 12 && !main().querySelector('.summary'); k++) {
      await answerCurrent(true);
      await next();
    }
    expect(host().querySelector('.summary h1')).toHaveTextContent('Excellent work');
    expect(main().querySelector('.score')).toHaveTextContent('5 / 5');
    const before = session();
    await user.click(page().getByRole('button', { name: 'Practice again' }));
    expect(session()).not.toBe(before);
    expect(drawnByReact(host())).toBe(true);
    expect(checkButton()).toBeDisabled();
  });
});

describe('a paused set', () => {
  let key = '',
    n = 0;
  beforeAll(async () => {
    await fresh(`#/practice/${sid}`);
    key = location.hash;
    n = session().items.length;
    await answerCurrent(true);
    await next();
  });

  test('react player: Pause keeps the set, and coming back asks to pick it up', async () => {
    await user.click(page().getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(location.hash).not.toBe(key));
    await go(key);
    expect(page().getByRole('heading', { name: 'Pick up where you left off?' })).toBeInTheDocument();
    expect(main()).toHaveTextContent(`You paused this set at question 2 of ${n}.`);
  });

  test('react player: Continue the set carries on at the same question', async () => {
    await user.click(page().getByRole('button', { name: 'Continue the set' }));
    expect(session().i).toBe(1);
    expect(S.get().profile.paused?.[key]).toBeFalsy();
  });
});

describe('a page with a line of its own under the head', () => {
  const link = `#/unlimited/set/math7.circles,math7.add-negatives/${encodeURIComponent('From Ms. Lee')}`;

  test('react player: the line the page put there stays after the first frame', async () => {
    await go(link);
    const note = main().querySelector('#set-note');
    expect(note).toHaveTextContent(/A practice set of 2 skills/);
    expect(note!.previousElementSibling).toHaveClass('ex-head');
    expect(main().querySelectorAll('.ex-head')).toHaveLength(1);
  });

  test('react player: and goes at the next fresh draw, as the old player drew over it', async () => {
    await answerCurrent(false);
    expect(main().querySelector('#set-note')).toBeNull();
  });
});

describe('leaving', () => {
  test('react player: another page takes the element, and the set lets it go', async () => {
    await fresh(`#/practice/${sid}`);
    const el = host();
    await go('#/settings');
    expect(el.isConnected).toBe(false);
    await tick(1100); // the player's timer notices its element is gone
    expect(drawnByReact(el)).toBe(true);
    await tick(0);
    expect(el.childElementCount).toBe(0); // its React root is unmounted
  });
});
