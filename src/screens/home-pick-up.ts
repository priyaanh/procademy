/* Home's "Pick up where you left off": the skills practiced lately, except that a skill already Proficient or
   Mastered gives its place to the next skill to learn, so the card always offers something still worth practicing.
   The next skill comes from the same course (the skills after it, then any left before it), else from a saved
   course, else from the course for the learner's grade. Home's Continue button starts the first of them. */
import { ACADEMY } from '../core/content.ts';
import { COURSE_FOR } from '../core/course-data.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { Course } from '../core/types.ts';

/** a skill to offer; after: the skill it took the place of, when it isn't one practiced lately */
export interface PickUp {
  id: string;
  after?: string;
}

export interface PickUpWorld<C> {
  /** a course's skills in the order to learn them */
  skillsOf(course: C): readonly string[];
  /** the course a skill is in, or null */
  courseOf(id: string): C | null;
  /** a skill's level, 0 (not started) to 4 (Mastered) */
  levelOf(id: string): number;
}

/** the level from which a skill counts as learned: Proficient */
export const LEARNED = 3;

export function pickUpSkills<C>(
  recent: readonly string[],
  fallbacks: readonly C[],
  world: PickUpWorld<C>,
  count = 3,
): PickUp[] {
  const picks: PickUp[] = [];
  const taken = (id: string) => picks.some((p) => p.id === id) || recent.slice(0, count).includes(id);
  const open = (id: string) => world.levelOf(id) < LEARNED && !taken(id);
  const nextIn = (course: C, from?: string) => {
    const list = world.skillsOf(course);
    const at = from === undefined ? -1 : list.indexOf(from);
    return list
      .slice(at + 1)
      .concat(list.slice(0, Math.max(at, 0)))
      .find(open);
  };
  for (const id of recent.slice(0, count)) {
    if (world.levelOf(id) < LEARNED) {
      picks.push({ id });
      continue;
    }
    const own = world.courseOf(id);
    const next = (own && nextIn(own, id)) || fallbacks.map((course) => nextIn(course)).find(Boolean);
    if (next) picks.push({ id: next, after: id });
  }
  return picks;
}

/** the learner's own picks: their recent skills, falling back on their saved courses, then their grade's course */
export function learnerPickUps(count = 3): PickUp[] {
  const learner = STORE.get();
  const saved = learner.profile.enrolled.map(ACADEMY.courseById).filter((course): course is Course => !!course);
  const grade = learner.profile.grade == null ? null : ACADEMY.courseById(COURSE_FOR[learner.profile.grade]!);
  return pickUpSkills(
    learner.recent.filter((id) => ACADEMY.skills[id] && ACADEMY.whereIs(id)),
    grade && !saved.includes(grade) ? [...saved, grade] : saved,
    {
      skillsOf: (course) => ENGINE.courseOrder(course),
      courseOf: (id) => ACADEMY.whereIs(id)?.course ?? null,
      levelOf: (id) => STORE.skill(id).level,
    },
    count,
  );
}
