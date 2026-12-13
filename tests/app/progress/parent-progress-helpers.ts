/* What the "progress for a parent" files share: Sam, a 7th grader with a daily goal of 10, who practiced today, has
   three skills at different levels coming due this week, and has taken the first unit's test twice. */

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
