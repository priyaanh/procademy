/* Sam, a 7th grader with two weeks of history, for the Progress, report and Family pages: three afternoon sets all
   right, an evening set and a late one mostly wrong, two skills Proficient, and two questions flagged. Then what Sam
   does on Progress before a parent looks (a note asking for help, a topic set, puzzles, badges, a tutor chat), for
   the files that start after it. */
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
