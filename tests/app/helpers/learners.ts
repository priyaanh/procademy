/* The learners the app tests start from, all Sam, a 7th grader:
   - samWithAWeek: 7th grade math saved, a CPM chapter 3 test in six days, two skills practiced, a week of work this
     week and one two weeks ago (the "easier to use and more useful" files);
   - samAnsweredToday, then samWithAWeekOfWork: a daily goal of 10, practiced today, three skills coming due this
     week, the first unit's test taken twice (the "progress for a parent" files);
   - seedSamHistory, then samUsedProgress: two weeks of history for the Progress, report and Family pages, and what
     Sam then does on Progress before a parent looks.
   The course pages' own learner is courseLearner, in courses.ts. */
const A = ACADEMY,
  S = STORE;

export interface SamHistory {
  /** 7th grade math's skills, in order */
  ids: string[];
  /** today */
  t0: string;
  /** a 7th grade probability skill, and a fractions skill (not a percent one) */
  probSkill: string;
  fracSkill: string;
}

/** Sam's saved progress from scratch (the old suite's start of its progress block) */
export function seedSamHistory(): SamHistory {
  for (const k of ['procademy.progress.v1', 'procademy.family.v1', 'procademy.chats.v1', 'procademy.leap.v1'])
    localStorage.removeItem(k);
  S.reset();
  S.setProfile({ welcomed: true, name: 'Sam', grade: 7, enrolled: ['math-7'], goal: 20, weekGoal: 4 });
  const ids = A.courseSkills(A.courseById('math-7')!),
    t0 = S.today(),
    st0 = S.get();
  const at = (dd: number, h: number) => {
    const d = new Date(S.dayShift(t0, dd) + 'T00:00');
    d.setHours(h, 10);
    return d.getTime();
  };
  const sets: [number, number, string, number, number, [number, number] | null][] = [
    [-9, 16, ids[0]!, 7, 7, [0, 2]],
    [-8, 16, ids[0]!, 7, 7, [2, 3]],
    [-2, 19, ids[1]!, 3, 10, null],
    [-1, 16, ids[2]!, 7, 7, [2, 3]],
    [-1, 21, ids[3]!, 2, 7, null],
  ];
  for (const [dd, h, sk, r, n, ch] of sets) {
    st0.log.unshift({
      t: at(dd, h),
      kind: 'practice',
      course: 'math-7',
      skill: sk,
      right: r,
      total: n,
      pts: r * 15,
      changes: ch ? [{ skillId: sk, from: ch[0], to: ch[1] }] : [],
    });
    const iso = S.dayShift(t0, dd);
    const d = st0.days[iso] || (st0.days[iso] = { q: 0, right: 0, pts: 0, sec: 0 });
    d.q += n;
    d.right += r;
    d.sec = (d.sec || 0) + 300;
  }
  st0.days[t0] = { q: 5, right: 4, pts: 0, sec: 240 };
  st0.skills[ids[0]!] = { level: 3, tries: 14, right: 14, sets: 2, last: at(-8, 16) };
  st0.skills[ids[1]!] = { level: 1, tries: 10, right: 3, sets: 1, last: at(-2, 19) };
  st0.skills[ids[2]!] = { level: 3, tries: 7, right: 7, sets: 1, last: at(-1, 16) };
  st0.skills[ids[3]!] = { level: 1, tries: 7, right: 2, sets: 1, last: at(-1, 21) };
  st0.profile.flagged = [
    { skill: ids[3]!, seed: 'fl-1', why: 'answer', note: 'The sign looks off', t: Date.now() },
    { skill: ids[1]!, seed: 'fl-2', why: 'confusing', note: '', t: Date.now() },
  ];
  S.save();
  S.touchRecent(ids[3]!);
  const probSkill = ids.find((id) => /probability/i.test(A.skills[id]!.title))!;
  const fracSkill = ids.find(
    (id) => /fractions/i.test(A.stripTags(A.skills[id]!.title)) && !/percent/i.test(A.skills[id]!.title),
  )!;
  return { ids, t0, probSkill, fracSkill };
}

/** what Sam did on Progress in the old suite before the report and Family pages were opened: one flag cleared, the
    goal raised to 30, a note asking for help, a set on a topic, two daily puzzles, two badges, and a tutor chat */
export function samUsedProgress(h: SamHistory): void {
  const p = S.get().profile;
  p.flagged = p.flagged!.filter((f) => f.seed !== 'fl-1');
  S.save();
  S.setProfile({ goal: 30 });
  S.setProfile({ helpNote: { text: 'I don’t get this one', skill: h.ids[3]!, t: Date.now(), seen: false } });
  S.get().log.unshift({
    t: Date.now() - 1000,
    kind: 'topic',
    title: 'Pizza fractions',
    right: 8,
    total: 10,
    pts: 0,
    changes: [],
  });
  S.save();
  localStorage.setItem('procademy.leap.v1', JSON.stringify({ level: 3, stars: { 1: 3, 2: 2 }, daily: { [h.t0]: 3 } }));
  S.earnBadges(['first']);
  S.get().badges.q100 = Date.now() + 1;
  S.save();
  localStorage.setItem(
    'procademy.chats.v1',
    JSON.stringify({
      chats: [
        {
          id: 'c1',
          title: 'Negative fractions',
          created: Date.now() - 3600e3,
          updated: Date.now(),
          messages: [
            { role: 'user', content: 'a' },
            { role: 'assistant', content: 'b' },
            { role: 'user', content: 'c' },
          ],
        },
      ],
    }),
  );
}

/** the Monday of this week, as a day key ('2026-12-07') */
export const mondayThisWeek = (): string => {
  const today = STORE.today();
  return STORE.dayShift(today, -((new Date(today + 'T12:00').getDay() + 6) % 7));
};

/** Sam with a week of practice: Adding negative numbers leveled up to Proficient on Monday, Subtracting started */
export function samWithAWeek(): void {
  const S = STORE,
    today = S.today(),
    mon = mondayThisWeek();
  S.reset();
  S.setProfile({
    welcomed: true,
    grade: 7,
    enrolled: ['math-7'],
    name: 'Sam',
    prep: { book: 'cc2', ch: 3, date: S.dayShift(today, 6), tests: [], done: {} },
  });
  S.setSkill('math7.add-negatives', { level: 3, tries: 7, right: 6, sets: 1, last: Date.now() });
  S.setSkill('math7.sub-negatives', { level: 1, tries: 5, right: 2, sets: 1, last: Date.now() });
  S.get().days[mon] = { q: 12, right: 9, pts: 90 };
  S.get().days[S.dayShift(mon, -14)] = { q: 20, right: 12, pts: 120 };
  S.get().log.unshift({
    t: new Date(mon + 'T10:00').getTime(),
    kind: 'practice',
    skill: 'math7.add-negatives',
    right: 6,
    total: 7,
    pts: 60,
    changes: [{ skillId: 'math7.add-negatives', from: 1, to: 3 }],
  });
  S.save();
}

/** Sam, with one answer counted today; gives back today's record */
export function samAnsweredToday() {
  const S = STORE;
  S.reset();
  S.setProfile({ welcomed: true, name: 'Sam', grade: 7, enrolled: ['math-7'], goal: 10 });
  S.countAnswer(true);
  return S.get().days[S.today()]!;
}

/** then today becomes 12 questions, 9 right, in 10 minutes; the first three skills of 7th grade math are Mastered,
    Attempted and Proficient, due in 2 days, today and in 4 days; and the first unit's test scored 7 then 9 of 10.
    Gives back the course's skills, in order. */
export function samWithAWeekOfWork(): string[] {
  const S = STORE,
    A = ACADEMY;
  const d0 = S.get().days[S.today()]!;
  d0.sec = 600;
  d0.q = 12;
  d0.right = 9;
  S.save();
  const ids = A.courseSkills(A.courseById('math-7')!);
  S.setSkill(ids[0]!, { level: 4, tries: 10, right: 10, sets: 2, last: Date.now(), due: S.dayShift(S.today(), 2) });
  S.setSkill(ids[1]!, { level: 1, tries: 6, right: 2, sets: 1, last: Date.now(), due: S.today() });
  S.setSkill(ids[2]!, { level: 3, tries: 8, right: 7, sets: 1, last: Date.now(), due: S.dayShift(S.today(), 4) });
  const u0 = A.whereIs(ids[0]!)!.unit.id;
  S.logEvent({ kind: 'unit-test', course: 'math-7', unit: u0, right: 7, total: 10, pts: 50, changes: [] });
  S.logEvent({ kind: 'unit-test', course: 'math-7', unit: u0, right: 9, total: 10, pts: 50, changes: [] });
  return ids;
}
