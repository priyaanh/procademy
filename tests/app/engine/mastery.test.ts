// The mastery rules: what a practice set, a unit test, the course and mastery challenges and review do to a
// skill's level and points; the streak; and saving everything to a file and back.
import { beforeEach, describe, expect, test } from 'vitest';
import { drive, rightFor, wrongFor } from '../helpers/engine.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
const sid = 'math7.add-negatives';
const level = (id: string) => S.skill(id).level;

describe('a practice set', () => {
  beforeEach(() => S.reset());

  test('practice set has 7 distinct questions', () => {
    const s = E.start('practice', { skillId: sid, seed: 't1' });
    expect(s.items).toHaveLength(E.PRACTICE_N);
    expect(new Set(s.items.map((i) => i.q.prompt)).size).toBe(s.items.length);
  });

  test('practice: 7/7 first try → Proficient', () => {
    const f = drive(E.start('practice', { skillId: sid, seed: 't1' }), () => 'right');
    expect(f.right).toBe(7);
    expect(level(sid)).toBe(3);
    expect(f.changes).toHaveLength(1);
    expect(f.changes[0]!.to).toBe(3);
  });

  test('practice: points = answers + set bonus + level-up bonus', () => {
    const f = drive(E.start('practice', { skillId: sid, seed: 't1' }), () => 'right');
    expect(f.pts).toBe(7 * E.POINTS.correct + E.POINTS.set + E.POINTS.levelUp[3]!);
    expect(S.get().points).toBe(f.pts);
  });

  test('practice: 5/7 (retries do not count) → Familiar', () => {
    const f = drive(E.start('practice', { skillId: sid, seed: 't2' }), (_, k) => (k < 5 ? 'right' : 'wrong'));
    expect(f.right).toBe(5);
    expect(level(sid)).toBe(2);
  });

  describe('after hints', () => {
    test('practice: hinted answers do not count; misses are saved for review', () => {
      const f = drive(E.start('practice', { skillId: sid, seed: 't3' }), (_, k) => (k < 2 ? 'right' : 'hint'));
      expect(f.right).toBe(2);
      expect(level(sid)).toBe(1);
      expect(S.get().missed).toHaveLength(5);
    });

    test('practice: a perfect set later lifts Attempted to Proficient', () => {
      drive(E.start('practice', { skillId: sid, seed: 't3' }), (_, k) => (k < 2 ? 'right' : 'hint'));
      drive(E.start('practice', { skillId: sid, seed: 't4' }), () => 'right');
      expect(level(sid)).toBe(3);
    });

    test('practice never lowers a level', () => {
      drive(E.start('practice', { skillId: sid, seed: 't4' }), () => 'right');
      drive(E.start('practice', { skillId: sid, seed: 't5' }), () => 'skip');
      expect(level(sid)).toBe(3);
    });
  });
});

describe('a unit test', () => {
  const unit = (seed: string) => E.start('unit-test', { courseId: 'math-7', unitId: 'negatives-add', seed });
  beforeEach(() => {
    S.reset();
    S.setSkill('math7.abs-distance', { level: 4 });
    S.setSkill('math7.sub-negatives', { level: 3 });
  });

  test('unit test: one question per skill, no hints', () => {
    const s = unit('u1');
    expect(s.items).toHaveLength(3);
    expect(s.hints).toBeFalsy();
    expect(new Set(s.items.map((i) => i.skillId)).size).toBe(3);
  });

  test('unit test: wrong → down one, right → up one, first right → Familiar', () => {
    drive(unit('u1'), (it) => (it.skillId === 'math7.abs-distance' ? 'wrong' : 'right'));
    expect([level('math7.abs-distance'), level('math7.sub-negatives'), level(sid)]).toEqual([3, 4, 2]);
  });

  test('unit test: misses step down, never below Attempted', () => {
    drive(unit('u1'), (it) => (it.skillId === 'math7.abs-distance' ? 'wrong' : 'right'));
    drive(unit('u2'), () => 'wrong');
    expect(level(sid)).toBe(1);
    expect(level('math7.abs-distance')).toBe(2);
  });

  test('unit test: Attempted stays Attempted', () => {
    drive(unit('u1'), (it) => (it.skillId === 'math7.abs-distance' ? 'wrong' : 'right'));
    drive(unit('u2'), () => 'wrong');
    drive(unit('u3'), () => 'wrong');
    expect(level(sid)).toBe(1);
  });

  test('unit test: skills already Mastered get a spot check of two, so the test is about what’s still being learned', () => {
    S.reset();
    const course = A.courseById('math-8')!;
    const u8 = A.unitById('math-8', course.units.find((u) => u.skills.filter((id) => A.skills[id]).length >= 4)!.id)!;
    const ids = u8.skills.filter((id) => A.skills[id]);
    for (const id of ids.slice(1)) S.setSkill(id, { level: 4 });
    const s = E.start('unit-test', { courseId: 'math-8', unitId: u8.id, seed: 'u4' });
    expect(s.items).toHaveLength(3);
    expect(s.items.some((it) => it.skillId === ids[0])).toBe(true);
  });

  describe('a second chance', () => {
    let s: ReturnType<typeof E.start>;
    beforeEach(() => {
      S.reset();
      S.setSkill(sid, { level: 3 });
      S.setSkill('math7.sub-negatives', { level: 3 });
      s = unit('u5');
      s.items.forEach((it, k) => {
        E.answer(s, it.skillId === sid ? wrongFor(it.q) : rightFor(it.q));
        if (k < s.items.length - 1) E.next(s);
      });
    });

    test('unit test: a missed skill gets one more question at the end, once', () => {
      expect(E.followUps(s)).toBe(1);
      const again = s.items[s.items.length - 1]!;
      expect(again.skillId).toBe(sid);
      expect(again.why).toBe('again');
      expect(E.followUps(s)).toBe(0);
    });

    test('unit test: right on the second chance keeps the level; right the first time goes up', () => {
      E.followUps(s);
      const again = s.items[s.items.length - 1]!;
      E.next(s);
      E.answer(s, rightFor(again.q));
      E.next(s);
      E.finish(s);
      expect(level(sid)).toBe(3);
      expect(level('math7.sub-negatives')).toBe(4);
    });
  });
});

describe('the course and mastery challenges', () => {
  const c7 = () => A.courseById('math-7')!;
  beforeEach(() => S.reset());

  test('course challenge: distinct skills from across the course', () => {
    const s = E.start('course-challenge', { courseId: 'math-7', seed: 'c1' });
    expect(s.items).toHaveLength(Math.min(E.CHALLENGE_N, A.courseSkills(c7()).length));
    expect(new Set(s.items.map((i) => i.skillId)).size).toBe(s.items.length);
  });

  test('course challenge: every unit is represented', () => {
    const s = E.start('course-challenge', { courseId: 'math-7', seed: 'c1' });
    expect(new Set(s.items.map((i) => A.whereIs(i.skillId)!.unit.id)).size).toBe(c7().units.length);
  });

  test('mastery challenge: unavailable until something is Familiar or Proficient', () => {
    expect(() => E.start('mastery-challenge', { courseId: 'math-7', seed: 'm0' })).toThrow();
    expect(E.masteryPool(c7())).toHaveLength(0);
  });

  describe('with skills to master', () => {
    beforeEach(() => {
      for (const id of [sid, 'math7.sub-negatives']) S.setSkill(id, { level: 3 });
      S.setSkill('math7.abs-distance', { level: 2 });
      S.setSkill('math7.circles', { level: 4 });
    });

    test('mastery challenge: draws only Familiar and Proficient skills', () => {
      const s = E.start('mastery-challenge', { courseId: 'math-7', seed: 'm1' });
      expect(s.items).toHaveLength(3);
      for (const it of s.items) expect([2, 3]).toContain(level(it.skillId));
    });

    test('mastery challenge: right answers level up, Proficient → Mastered', () => {
      drive(E.start('mastery-challenge', { courseId: 'math-7', seed: 'm1' }), () => 'right');
      expect(level(sid)).toBe(4);
      expect(level('math7.abs-distance')).toBe(3);
    });
  });
});

describe('review', () => {
  let missed: ReturnType<typeof S.get>['missed'];
  beforeEach(() => {
    S.reset();
    drive(E.start('practice', { skillId: sid, seed: 'r1' }), (_, k) => (k < 4 ? 'right' : 'skip'));
    missed = S.get().missed.slice();
  });

  test('missed questions are collected', () => {
    expect(missed).toHaveLength(3);
  });

  test('review rebuilds the exact missed questions, with hints', () => {
    const s = E.start('review', { seed: 'r2' });
    expect(s.items.map((it) => it.seed)).toEqual(missed.map((m) => m.seed));
    expect(s.hints).toBeTruthy();
  });

  test('review: a right answer counts toward clearing the question; levels do not change', () => {
    drive(E.start('review', { seed: 'r2' }), (_, k) => (k === 0 ? 'right' : 'skip'));
    expect(S.get().missed).toHaveLength(3);
    expect(S.get().missed.find((m) => m.seed === missed[0]!.seed)!.wins).toBe(1);
    expect(level(sid)).toBe(1);
  });

  test('review: right a second time clears it', () => {
    drive(E.start('review', { seed: 'r2' }), (_, k) => (k === 0 ? 'right' : 'skip'));
    drive(E.start('review', { items: [missed[0]!] }), () => 'right');
    expect(S.get().missed).toHaveLength(2);
  });
});

describe('the streak', () => {
  beforeEach(() => {
    S.reset();
    const t = S.today();
    S.get().days[S.dayShift(t, -2)] = { q: 3, right: 2, pts: 10 };
    S.get().days[S.dayShift(t, -1)] = { q: 1, right: 1, pts: 5 };
  });

  test('streak: yesterday and the day before count, today still open', () => {
    expect(S.streak()).toMatchObject({ days: 2, today: false });
  });

  test('streak: practising today extends it', () => {
    S.countAnswer(true);
    expect(S.streak().days).toBe(3);
    expect(S.streak().today).toBeTruthy();
  });

  test('streak: a gap resets it', () => {
    S.countAnswer(true);
    S.get().days[S.dayShift(S.today(), -1)] = { q: 0, right: 0, pts: 0 };
    expect(S.streak().days).toBe(1);
  });
});

describe('saving to a file and back', () => {
  let json: string;
  beforeEach(() => {
    S.reset();
    S.addPoints(123);
    S.setSkill(sid, { level: 2 });
    S.setProfile({ name: 'Test' });
    json = S.exportJSON();
    S.reset();
  });

  test('reset clears points', () => {
    expect(S.get().points).toBe(0);
  });

  test('export → import round-trips points, levels and profile', () => {
    S.importJSON(json);
    expect(S.get().points).toBe(123);
    expect(level(sid)).toBe(2);
    expect(S.get().profile.name).toBe('Test');
  });

  test('import rejects a foreign file and keeps the data', () => {
    S.importJSON(json);
    expect(() => S.importJSON('{"nope":1}')).toThrow();
    expect(S.get().points).toBe(123);
  });
});
