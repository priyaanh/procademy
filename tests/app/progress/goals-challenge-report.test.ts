// Goals and badges, challenging a friend with the same questions (a practice set or a sprint), and the progress
// report.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { playAll, session } from '../practice/play-through-set.ts';

const S = STORE;
/** the first message that pops up at the bottom */
const toastText = () => text(document.querySelector('.toast'));
/** the daily goal on Home */
const goalTile = () => page().getByRole('button', { name: /^Daily goal:/ });

beforeAll(() => {
  S.reset();
  S.setProfile({ name: 'Sam', enrolled: ['math-7'] });
  localStorage.removeItem('procademy.sprints.v1');
});
afterAll(() => localStorage.removeItem('procademy.sprints.v1'));

/** the first set's questions, to compare with the friend's */
let seedP: ReturnType<typeof session>['seed'];
let promptsP = '';

describe('goals and badges', () => {
  test('badges: none before anything is done', () => {
    BADGES.check(true);
    expect(Object.keys(S.get().badges)).toHaveLength(0);
  });

  test('badges: a perfect first set earns First steps, Perfect set and Proficient, announced once', async () => {
    await go('#/practice/math7.add-negatives');
    seedP = session().seed;
    promptsP = session()
      .items.map((it) => it.q.prompt)
      .join('|');
    await playAll([], true);
    const got = S.get().badges;
    expect(got.first).toBeTruthy();
    expect(got.perfect).toBeTruthy();
    expect(got.proficient).toBeTruthy();
    expect(toastText()).toMatch(/badge/i);
  });

  test('goals: Home shows today against the daily goal, and the badges', async () => {
    await go('#/');
    expect(text(goalTile())).toMatch(/7 \/ 20/);
    // the count and its words are separate lines on the tile (jsdom has no innerText to put a break between them)
    expect(text(main().querySelector('.badge-tile'))).toMatch(/3\s*badges earned/i);
  });

  test('goals: the goal can be changed from the ring', async () => {
    await user.click(goalTile());
    const picker = document.getElementById('goal-pick')!;
    await user.click(within(picker).getByRole('button', { name: '10' }));
    expect(S.get().profile.goal).toBe(10);
    expect(text(goalTile())).toMatch(/7 \/ 10/);
  });

  test('goals: meeting it fills the ring and earns Goal!', async () => {
    for (let k = 0; k < 3; k++) S.countAnswer(true);
    await go('#/settings');
    await go('#/');
    expect(text(goalTile())).toMatch(/Goal met/);
    expect(S.get().badges.goal).toBeTruthy();
  });

  test('badges: Progress shows every badge, earned ones first, and how to earn the rest', async () => {
    await go('#/progress');
    expect(main().querySelectorAll('.badges .badge')).toHaveLength(BADGES.LIST.length);
    expect(main().querySelectorAll('.badges .badge.got').length).toBeGreaterThanOrEqual(4);
    expect(main().querySelector('a[href="#/report"]')).toBeInTheDocument();
  });
});

describe('challenge a friend with the same questions', () => {
  test('challenge: a finished set offers a challenge with its own seed', async () => {
    await go('#/practice/math7.add-negatives');
    await playAll([], true);
    const vs = page().getByRole('button', { name: 'Challenge a friend' });
    expect(JSON.parse(vs.getAttribute('data-vs')!).seed).toBe(session().seed);
  });

  test('challenge: the link holds the skill, the seed, the score and (if ticked) the name', async () => {
    await user.click(page().getByRole('button', { name: 'Challenge a friend' }));
    await user.click(page().getByRole('button', { name: 'Copy the link' }));
    const link = CHALLENGE._last!,
      code = link.split('#/vs/')[1]!,
      c = CHALLENGE.read(code)!;
    expect(c).toBeTruthy();
    expect(c.k).toBe('p');
    expect(c.id).toBe('math7.add-negatives');
    expect(c.score).toBe(7);
    expect(c.name).toBe('Sam');
    expect(S.get().flags.challenge).toBeTruthy();
  });

  test('challenge: a friend opening it sees who, what and the score to beat', async () => {
    const code2 = DRAW.encode(
      JSON.stringify({ k: 'p', id: 'math7.add-negatives', seed: seedP, score: 6, total: 7, name: 'Sam' }),
    );
    await go('#/vs/' + code2);
    expect(text(main())).toMatch(/Sam has sent you a challenge/);
    expect(text(main())).toMatch(/6 \/ 7/);
  });

  test('challenge: the friend gets exactly the same questions', async () => {
    await user.click(page().getByRole('button', { name: 'Accept the challenge' }));
    expect(
      session()
        .items.map((it) => it.q.prompt)
        .join('|'),
    ).toBe(promptsP);
  });

  test('challenge: the result says who won, and offers a challenge back', async () => {
    await playAll([0, 1], true);
    expect(text(main().querySelector('.vs-result'))).toMatch(/Sam has the higher score/);
    expect(text(main())).toMatch(/Challenge Sam back/);
  });

  test('challenge: a link with a made-up skill is refused', async () => {
    await go(
      '#/vs/' +
        DRAW.encode(JSON.stringify({ k: 'p', id: '<img src=x onerror=alert(1)>', seed: 'x', score: 1, total: 7 })),
    );
    expect(text(main())).toMatch(/doesn’t work/);
    expect(main().querySelector('img')).not.toBeInTheDocument();
  });

  test('challenge: a name in a link is shown as plain text', async () => {
    const name = '<b>Hi</b><script>x</script>';
    await go(
      '#/vs/' +
        DRAW.encode(JSON.stringify({ k: 'p', id: 'math7.add-negatives', seed: 'ab1', score: 3, total: 7, name })),
    );
    expect(main().querySelector('.vs-card b b')).not.toBeInTheDocument();
    expect(main().querySelector('script')).not.toBeInTheDocument();
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Hi/);
  });

  test('challenge: a broken link says so', async () => {
    await go('#/vs/not-a-real-code');
    expect(text(main())).toMatch(/doesn’t work/);
  });

  test('challenge: a sprint challenge gives the same facts in the same order, and compares scores', async () => {
    const sCode = DRAW.encode(JSON.stringify({ k: 's', id: 'times', secs: 30, seed: 'test7', score: 12, name: 'Ana' }));
    interface Round {
      cur: { q: string; a: number };
      finish(): void;
    }
    const firstFour = async () => {
      await go('#/vs/' + sCode);
      await user.click(page().getByRole('button', { name: 'Accept the challenge' }));
      const rd = (main() as HTMLElement & { __sprint: Round }).__sprint,
        seen: string[] = [];
      for (let k = 0; k < 4; k++) {
        seen.push(rd.cur.q);
        const box = page().getByRole('textbox', { name: 'Your answer' });
        await typeInto(box, String(rd.cur.a));
        // the next fact comes up a moment later, with the box empty
        await waitFor(() => expect(box).toHaveValue(''));
      }
      rd.finish();
      return seen.join('|');
    };
    const r1 = await firstFour(),
      r2 = await firstFour();
    expect(r1).toBe(r2);
    expect(text(main().querySelector('.vs-result'))).toMatch(/Ana/);
    expect(text(main().querySelector('.vs-result'))).toMatch(/You 4/);
  });
});

describe('the progress report', () => {
  interface Report {
    q: number;
    ups: { id: string; to: number }[];
  }

  test('report: the week on one page: questions, skills levelled up, a bar a day', async () => {
    await go('#/report');
    const rp = (main() as HTMLElement & { __report: Report }).__report;
    expect(rp).toBeTruthy();
    expect(rp.q).toBeGreaterThanOrEqual(14);
    expect(rp.ups.some((u) => u.id === 'math7.add-negatives' && u.to === 3)).toBe(true);
    expect(text(main().querySelector('.report h1'))).toMatch(/Sam/);
    expect(main().querySelectorAll('.rp-bars > div')).toHaveLength(7);
  });

  test('report: it copies as text for a message', async () => {
    await user.click(page().getByRole('button', { name: 'Copy as text' }));
    expect(REPORT._lastText).toMatch(/Procademy progress report for Sam/);
    expect(REPORT._lastText).toMatch(/Leveled up/);
    expect(REPORT._lastText).toMatch(/correct on the first try/);
  });

  test('report: or the last 30 days', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: /Period/ }), '30');
    expect(main().querySelectorAll('.rp-bars > div')).toHaveLength(30);
  });
});
