/* What the "easier to use and more useful" files share: Sam, a 7th grader with 7th grade math saved and a CPM
   chapter 3 test in six days, who has practiced two skills, with a week of work this week and a week two weeks ago. */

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
