// Moving progress to another computer with a link: no account, no file. Profile makes the link; opening it shows
// whose progress it is and replaces or adds; a link is untrusted, so it is rebuilt field by field.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers.ts';

const S = STORE;
const SPRINTS = 'procademy.sprints.v1';

// jsdom's Blob has no stream(), which the link's packing reads through (CompressionStream): a browser's, filled in here
Blob.prototype.stream ??= function stream(this: Blob) {
  const blob = this;
  return new ReadableStream<Uint8Array>({
    async start(c) {
      c.enqueue(new Uint8Array(await blob.arrayBuffer()));
      c.close();
    },
  }) as ReturnType<Blob['stream']>;
};

/** a page drawn afresh (Settings first, as the old suite did) */
const open = async (hash: string) => {
  await go('#/settings');
  return go(hash);
};
/** a button on the page, also where it sits in a section that starts closed */
const button = (name: string | RegExp) => page().getByRole('button', { name, hidden: true });
const queryButton = (name: string | RegExp) => page().queryByRole('button', { name, hidden: true });
const REPLACE = /^Use (this|only the link’s) progress/,
  ADD = 'Add to this computer’s progress';

let code = '';

beforeAll(() => {
  ACCOUNT.useBackend(null);
  S.reset();
  S.setProfile({ name: 'Mover', avatar: { emoji: '\u{1F989}', hue: 265 } }); // an older avatar: an owl emoji
  S.setSkill('math7.add-negatives', { level: 3, tries: 7, right: 7, sets: 1, last: Date.now() });
  for (let k = 0; k < 5; k++) S.countAnswer(true);
  S.earnBadges(['first']);
  localStorage.setItem(
    SPRINTS,
    JSON.stringify({ times: { best: 22, plays: 2, weak: [{ key: '-3x4', q: '−3 × 4', a: -12 }] } }),
  );
});
afterAll(() => {
  S.reset();
  localStorage.removeItem(SPRINTS);
});

describe('a link from one computer to another', () => {
  test('move: Profile makes a link that carries the progress, compressed', async () => {
    await open('#/profile');
    MOVE._last = null;
    await user.click(button('Create a transfer link'));
    await waitFor(() => expect(MOVE._last).toBeTruthy());
    expect(MOVE._last).toMatch(/#\/move\/z/);
    expect(MOVE._last!.length).toBeLessThan(20000);
    expect(page().getByRole('textbox', { name: 'Your transfer link', hidden: true })).toBeInTheDocument();
    code = MOVE._last!.split('#/move/')[1]!;
  });

  test('move: on the other computer it shows whose progress, and how much', async () => {
    S.reset();
    localStorage.removeItem(SPRINTS);
    await open(`#/move/${code}`);
    await waitFor(() => button(REPLACE));
    expect(main()).toHaveTextContent(/Mover/);
    expect(main()).toHaveTextContent(/5 questions/);
    expect(button(REPLACE)).toBeInTheDocument();
    expect(queryButton(ADD)).not.toBeInTheDocument();
  });

  test('move: the progress, profile, badges and sprint bests arrive, and the address no longer holds them', async () => {
    await user.click(button(REPLACE));
    await waitFor(() => expect(location.hash).toBe('#/'));
    expect(S.skill('math7.add-negatives').level).toBe(3);
    expect(S.get().profile.name).toBe('Mover');
    expect(S.get().badges.first).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(SPRINTS)!).times.weak[0].a).toBe(-12);
  });

  test('move: on a computer with its own progress, adding keeps both', async () => {
    S.reset();
    S.setSkill('math8.slope', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    S.countAnswer(true);
    await open(`#/move/${code}`);
    await user.click(await waitFor(() => button(ADD)));
    await waitFor(() => expect(location.hash).toBe('#/'));
    expect(S.skill('math8.slope').level).toBe(2);
    expect(S.skill('math7.add-negatives').level).toBe(3);
  });
});

describe('links are untrusted', () => {
  let evil = '';
  beforeAll(async () => {
    evil = await MOVE.pack({
      app: 'procademy-move',
      state: {
        profile: { name: '<img src=x onerror="window.__moved=1">', enrolled: ['math-7', '<b>x</b>'] },
        skills: { 'math7.circles': { level: '9', tries: 'lots' }, '<script>': { level: 4 } },
        days: { 'not-a-day': { q: 5 }, '2026-10-01': { q: '7' } },
      },
    });
  });

  test('move: a link is rebuilt field by field: wrong types fixed, anything unknown dropped', async () => {
    const cl = MOVE.clean(await MOVE.unpack(evil));
    expect(cl.state.skills['math7.circles']!.level).toBe(4);
    expect(cl.state.skills['math7.circles']!.tries).toBe(0);
    expect(cl.state.skills['<script>']).toBeUndefined();
    expect(cl.state.days['not-a-day']).toBeUndefined();
    expect(cl.state.days['2026-10-01']!.q).toBe(7);
    expect(cl.state.profile.enrolled.join()).toBe('math-7');
  });

  test('move: a name in a link is shown as plain text, never run', async () => {
    await open(`#/move/${evil}`);
    await waitFor(() => expect(queryButton(REPLACE) || queryButton(ADD)).toBeTruthy());
    const card = main().querySelector<HTMLElement>('.move-card')!;
    expect(within(card).queryByRole('img')).not.toBeInTheDocument();
    expect(card.querySelector('img')).not.toBeInTheDocument();
    expect((window as { __moved?: number }).__moved).toBeUndefined();
    expect(card).toHaveTextContent(/<img/);
  });

  test('move: a short link built to unpack into something huge is refused', async () => {
    const bomb = await MOVE.pack({ app: 'procademy-move', pad: 'a'.repeat(4 * 1024 * 1024), state: {} });
    await expect(MOVE.unpack(bomb)).rejects.toThrow(/too big/);
    expect(bomb.length).toBeLessThan(30000);
  });

  test('move: a broken or cut-short link says so', async () => {
    await open('#/move/zAAAA');
    expect(await page().findByRole('heading', { name: /doesn’t work/ })).toBeInTheDocument();
  });

  test('move: Settings offers it too', async () => {
    await open('#/settings');
    expect(button('Create a transfer link')).toBeInTheDocument();
  });
});
