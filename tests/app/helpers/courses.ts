/* What the course and lesson page tests share: Sam, a 7th grader with 7th grade math saved, a CPM chapter 3 test in
   six days, two skills under way and two sets in the log (one 20 days ago, one 2 days ago); printing that only
   counts; and the long lesson the old suite picked. */
import { vi } from 'vitest';

const A = ACADEMY,
  S = STORE;

/** take a key off this device's storage */
export const forget = (k: string) => {
  try {
    localStorage.removeItem(k);
  } catch {
    /* nothing kept */
  }
};

/** the drawings and answers kept with lessons on this device */
export const forgetDrawings = () =>
  Object.keys(localStorage)
    .filter((k) => /^procademy\.(drawings|answers)\.v1/.test(k))
    .forEach(forget);

/** 7th grade math's skills, in course order */
export const ids7 = () => A.courseSkills(A.courseById('math-7')!);

/** the learner the old suite set up for these pages */
export function courseLearner(): void {
  ['procademy.ui.subject', 'procademy.read.v1', 'procademy.lesson.v1'].forEach(forget);
  forgetDrawings();
  const today = S.today(),
    ids = ids7();
  S.reset();
  S.setProfile({
    welcomed: true,
    grade: 7,
    enrolled: ['math-7'],
    name: 'Sam',
    prep: { book: 'cc2', ch: 3, date: S.dayShift(today, 6), tests: [], done: {} },
  });
  S.setSkill(ids[0]!, { level: 3, tries: 7, right: 6, last: Date.now() });
  S.setSkill(ids[1]!, { level: 2, tries: 5, right: 3, last: Date.now() });
  const day = 864e5;
  S.get().log.unshift({
    t: Date.now() - 20 * day,
    kind: 'practice',
    course: 'math-7',
    skill: ids[0],
    right: 6,
    total: 7,
    pts: 60,
    changes: [{ skillId: ids[0]!, from: 0, to: 3 }],
  });
  S.get().log.unshift({
    t: Date.now() - 2 * day,
    kind: 'practice',
    course: 'math-7',
    skill: ids[1],
    right: 5,
    total: 7,
    pts: 50,
    changes: [{ skillId: ids[1]!, from: 0, to: 2 }],
  });
  S.save();
}

/** window.print counted, not opened (restore it with mockRestore) */
export const stubPrint = () => vi.spyOn(window, 'print').mockImplementation(() => {});

/** the first skill with a long lesson (four parts or more, over 900 letters), as the old suite chose it */
export function longLessonSkill(): string {
  return Object.keys(A.skills).find((id) => {
    if (!A.whereIs(id)) return false;
    const d = document.createElement('div');
    d.innerHTML = A.skills[id]!.learn || '';
    return d.children.length >= 4 && (d.textContent ?? '').length > 900;
  })!;
}
