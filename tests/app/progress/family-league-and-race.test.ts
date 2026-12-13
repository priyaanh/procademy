// A family league, by link: started, joined by a member's link, never set back by an older link, checked field by
// field, in the sprints' family standings, and rolled over to a new week; then racing the computer.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { hook } from '../tools/labs-hooks.ts';

const S = STORE;

beforeAll(() => {
  localStorage.removeItem('procademy.sprints.v1');
  S.reset();
  S.setProfile({ welcomed: true, seenNews: 'n12', name: 'Pia', grade: 7, enrolled: ['math-7'] });
});
afterAll(() => localStorage.removeItem('procademy.sprints.v1'));

describe('a family league, by link', () => {
  interface League {
    rows: { n: string; p: number }[];
  }
  const league = () => hook<League>('__league');
  /** a link a member sends: their row for this week */
  let other: { v: number; k: string; id: string; name: string; from: string; rows: Record<string, unknown>[] };
  let mon = '';

  test('league: a family league is started, with the learner in it and a link to send', async () => {
    await go('#/league');
    await typeInto(page().getByRole('textbox', { name: 'League name' }), 'Our family');
    await typeInto(page().getByRole('textbox', { name: 'Your name in it' }), 'Pia');
    await user.click(page().getByRole('button', { name: 'Start a league' }));
    const lg = S.get().profile.league!;
    mon = BADGES.week().mon;
    expect(lg).toBeTruthy();
    expect(lg.name).toBe('Our family');
    expect(league().rows).toHaveLength(1);
    expect(S.get().badges.league).toBeTruthy();
    expect(TROPHIES.linkFor()).toMatch(/#\/league\/./);
    other = {
      v: 1,
      k: 'lg',
      id: lg.id,
      name: 'Our family',
      from: 'zzzz9999',
      rows: [{ m: 'zzzz9999', n: 'Dad', w: mon, p: 5000, d: 3, q: 80, z: 2, s: { times: 41 }, t: Date.now() - 1000 }],
    };
  });

  test('league: a member’s link adds them to this week’s table, most points first', async () => {
    await go('#/league/' + DRAW.encode(JSON.stringify(other)));
    expect(location.hash).toBe('#/league');
    expect(league().rows).toHaveLength(2);
    expect(league().rows[0]!.n).toBe('Dad');
  });

  test('league: an older link never replaces a newer one', () => {
    const older = JSON.parse(JSON.stringify(other));
    older.rows[0].p = 10;
    older.rows[0].t = Date.now() - 5000;
    expect(TROPHIES.merge(TROPHIES.readLink(DRAW.encode(JSON.stringify(older)))!)).toBe(0);
    expect(TROPHIES.table()[0]!.n).toBe('Dad');
  });

  test('league: a link is checked field by field', () => {
    const sneaky = JSON.parse(JSON.stringify(other));
    sneaky.rows[0].n = '<img src=x onerror=1>Dad';
    sneaky.rows.push({ m: 'bad', n: 'X', w: mon, p: -5 });
    const sr = TROPHIES.readLink(DRAW.encode(JSON.stringify(sneaky)))!;
    expect(sr).toBeTruthy();
    expect(sr.rows).toHaveLength(1);
    expect(sr.rows[0]!.n).not.toMatch(/[<>]/);
    expect(TROPHIES.readLink('not-a-link')).toBeFalsy();
  });

  test('sprints: family standings include the league’s best scores', async () => {
    await go('#/sprint');
    expect(page().getByRole('heading', { name: 'Family standings' }).closest('.sp-fam-card')).toBeInTheDocument();
    const box = text(document.getElementById('sp-fam-box'));
    expect(box).toMatch(/Dad/);
    expect(box).toMatch(/41/);
  });

  test('league: a new week keeps last week’s table, and reminds', () => {
    const lastWeek = S.dayShift(mon, -7);
    S.setProfile({
      league: Object.assign({}, S.get().profile.league, {
        week: lastWeek,
        rows: { zzzz9999: Object.assign({}, other.rows[0], { w: lastWeek }) },
      }),
    });
    expect(TROPHIES.rollWeek()).toBeTruthy();
    expect(S.get().profile.league!.last!.rows[0]!.n).toBe('Dad');
    expect(S.get().profile.league!.remind).toBeTruthy();
  });

  test('league: the reminder says who came first last week', async () => {
    await go('#/league');
    const remind = text(main().querySelector('.lg-remind'));
    expect(remind).toMatch(/A new league week has started/);
    expect(remind).toMatch(/Dad came first/);
    expect(main().querySelector('.lg-last')).toBeInTheDocument();
  });
});

describe('race the computer', () => {
  interface Race {
    me: number;
    cur: { a: number };
    finish(): void;
  }

  test('race: a right answer moves you along the track', async () => {
    await go('#/sprint/times/race');
    await user.click(page().getByRole('radio', { name: /^Quick/ }));
    await user.click(page().getByRole('button', { name: 'Start the race' }));
    const rc = hook<Race>('__race');
    await typeInto(page().getByRole('textbox', { name: 'Your answer' }), String(rc.cur.a));
    expect(rc.me).toBe(1);
    expect(text(document.getElementById('rc-score'))).toMatch(/You 1/);
  });

  test('race: beating the computer is kept, with points and a badge', () => {
    const rc = hook<Race>('__race'),
      sp0 = S.get().points;
    rc.me = SPRINT.GOAL;
    rc.finish();
    expect(text(main())).toMatch(/You won the race/);
    expect(JSON.parse(localStorage.getItem('procademy.sprints.v1')!).times.race.hard).toBe(1);
    expect(S.get().badges.racer).toBeTruthy();
    expect(S.get().points).toBeGreaterThan(sp0);
  });
});
