// Unlimited practice: questions without end, a running score and Stop instead of seven dots, every 7 answers saved
// like a practice set, a mixed unit that never asks the same skill twice in a row, leaving the page saves what was
// answered, and Enter on Stop never moves on.
import { fireEvent, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { answerCurrent, endless, hasSession, next, session } from '../helpers/player.ts';

const A = ACADEMY,
  S = STORE;

const $ = <T extends Element = HTMLElement>(sel: string) => main().querySelector<T>(sel);
const stop = () => page().getByRole('button', { name: 'End session' });
/** the main menu's link to a page (the header's menu: jsdom has no CSS to hide the phone's tab bar) */
const navLink = (name: string) =>
  within(
    within(document.querySelector<HTMLElement>('header.top')!).getByRole('navigation', { name: 'Main' }),
  ).getByRole('link', { name: new RegExp(`^${name}`) });

beforeAll(() => S.reset());

describe('the Unlimited practice page', () => {
  test('unlimited: every course and CPM book, and Everything (nothing practiced yet, so no “everything you’ve practiced”)', async () => {
    await go('#/unlimited');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Unlimited practice/);
    expect(main().querySelectorAll('.ul-course')).toHaveLength(A.courses.length + A.cpm.length);
    expect($('a[href="#/unlimited/all"]')).toBeInTheDocument();
    expect($('a[href="#/unlimited/mine"]')).not.toBeInTheDocument();
  });

  test('unlimited: the search finds skills by name', async () => {
    await user.click(page().getByRole('tab', { name: /Courses/ }));
    await typeInto(page().getByRole('searchbox', { name: 'Find any skill' }), 'slope');
    const found = [...main().querySelectorAll('#ul-found a')];
    expect(found.length).toBeGreaterThanOrEqual(2);
    for (const a of found) expect(a.getAttribute('href')).toMatch(/^#\/unlimited\/skill\//);
  });

  test('unlimited: Practice in the top bar is lit on this page', () => {
    expect(navLink('Practice')).toHaveClass('active');
  });
});

describe('one skill without end', () => {
  test('unlimited: a running score and Stop, instead of seven dots', async () => {
    await go('#/unlimited/skill/math7.add-negatives');
    expect(endless().kind).toBe('endless');
    expect($('.ul-tally')).toBeInTheDocument();
    expect(stop()).toBeInTheDocument();
    expect($('.dots span')).not.toBeInTheDocument();
  });

  test('unlimited: questions keep coming; 7 right in a row are saved as a practice set (Proficient)', async () => {
    for (let k = 0; k < 9; k++) {
      await answerCurrent(k !== 7);
      if (k === 7) await answerCurrent(true);
      await next();
    }
    expect(endless().items).toHaveLength(10);
    expect(endless().saved).toBe(7);
    expect(S.skill('math7.add-negatives').level).toBe(3);
    expect(S.skill('math7.add-negatives').sets).toBe(1);
  });

  test('unlimited: the score counts answers, first-try rights and the best streak', () => {
    expect(text($('.ul-tally'))).toMatch(/9/);
    expect(text($('.ul-tally'))).toMatch(/best 7/);
    expect(main()).toHaveTextContent(/Question 10/);
  });

  test('unlimited: Stop saves the rest and shows the score; the missed one goes to Review', async () => {
    const us = endless();
    await user.click(stop());
    expect($('.summary')).toBeInTheDocument();
    expect(text($('.score'))).toMatch(/8 \/ 9/);
    expect(main()).toHaveTextContent(/Longest streak: 7/);
    expect(us.saved).toBe(9);
    expect(S.get().missed.some((x) => x.skill === 'math7.add-negatives')).toBe(true);
  });
});

describe('a mix, and leaving the page', () => {
  let us: ReturnType<typeof endless>;
  test('unlimited: a whole unit, mixed, never the same skill twice in a row', async () => {
    await go(`#/unlimited/unit/math-7/${A.whereIs('math7.add-negatives')!.unit.id}`);
    us = endless();
    for (let k = 0; k < 3; k++) {
      await answerCurrent(true);
      await next();
    }
    expect(us.skills.length).toBeGreaterThan(1);
    us.items.forEach((it, k) => {
      if (k) expect(it.skillId).not.toBe(us.items[k - 1]!.skillId);
    });
  });

  test('unlimited: leaving the page saves what was answered; now “everything you’ve practiced” is offered', async () => {
    const ulLog = S.get().log.length;
    await go('#/unlimited');
    expect(us.saved).toBe(3);
    expect(S.get().log).toHaveLength(ulLog + 1);
    expect($('a[href="#/unlimited/mine"]')).toBeInTheDocument();
  });

  test('unlimited: an empty pick says so', async () => {
    await go('#/unlimited/due');
    expect(/Nothing to practice here yet/.test(text(main())) || hasSession()).toBe(true);
  });

  test('unlimited: every skill page offers it', async () => {
    await go('#/skill/math7.add-negatives');
    expect($('a[href="#/unlimited/skill/math7.add-negatives"]')).toBeInTheDocument();
  });
});

describe('Stop after one answer', () => {
  beforeAll(async () => {
    S.reset();
    await go('#/unlimited/skill/math7.circles');
    await answerCurrent(true);
    await next();
  });

  test('unlimited: Enter on Stop doesn’t check or skip a question', () => {
    // the key alone, as the suite sent it: the player's Enter (check, or go on) must leave Stop's key presses alone
    stop().focus();
    fireEvent.keyDown(stop(), { key: 'Enter' });
    expect(session().i).toBe(1);
    expect($('.feedback')).not.toBeInTheDocument();
  });

  test('unlimited: one right answer then Stop counts, but is not enough for Familiar', async () => {
    await user.click(stop());
    expect(S.skill('math7.circles').level).toBe(1);
    expect(S.skill('math7.circles').tries).toBe(1);
  });

  test('unlimited: saved courses count each skill once', () => {
    S.setProfile({ enrolled: ['cpm:cc2', 'math-7'] });
    const ulSaved = UNLIMITED.pool('saved')!.skills;
    expect(ulSaved.length).toBeGreaterThan(50);
    expect(new Set(ulSaved).size).toBe(ulSaved.length);
  });
});
