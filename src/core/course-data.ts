import { ACADEMY } from './content.ts';
import { ENGINE } from './engine.ts';
import { STORE } from './store.ts';
import type { Course } from './types.ts';

/** the CPM book a course follows, for its page's By CPM chapter view (issue #14): the integrated courses */
export const CPM_BOOK_FOR: Readonly<Record<string, string>> = { 'int-1': 'int1', 'int-2': 'int2', 'int-3': 'int3' };

/** The course offered for each grade, from Kindergarten through 12th grade. */
export const COURSE_FOR: readonly string[] = [
  'math-k',
  'math-1',
  'math-2',
  'math-3',
  'math-4',
  'math-5',
  'math-6',
  'math-7',
  'math-8',
  'algebra-1',
  'geometry',
  'algebra-2',
  'precalculus',
];

export const COURSE_AREAS = [
  ['math', 'Math'],
  ['prep', 'Test prep and contests'],
  ['money', 'Money'],
  ['coding', 'Coding and logic'],
  ['science', 'Science'],
  ['music', 'Music'],
  ['languages', 'Languages'],
] as const;

const courseArea = (course: Course) => COURSE_AREAS.find(([id]) => id === course.area) ?? COURSE_AREAS[0];
export const areaOf = (course: Course) => courseArea(course)[0];

export function courseCatalogFields(course: Course) {
  const [area, label] = courseArea(course);
  const band = String(course.subject);
  return {
    area,
    band,
    search: ACADEMY.normText(`${course.title} ${course.blurb || ''} ${band} ${label}`),
    saveId: course.id,
  };
}

export const courseHref = (course: { id: string }) => `#/course/${course.id}`;
export const nextInCourse = (course: Course) =>
  ENGINE.courseOrder(course).find((id) => STORE.skill(id).level < 3) || ACADEMY.courseSkills(course)[0];

/** A course added in the last week wears a New chip. */
export function freshCourse(course: Course): boolean {
  if (!course.added) return false;
  const age = Date.now() - new Date(`${course.added}T00:00`).getTime();
  return age >= 0 && age < 7 * 864e5;
}

function gradeFit(course: Course) {
  const profile = STORE.get().profile;
  if (profile.adult || profile.grade == null || course.grade == null) return null;
  const difference = course.grade - profile.grade;
  if (difference === 0) return { label: 'Your grade', kind: 'mine' };
  if (difference === 1) return { label: 'A step ahead', kind: 'ahead' };
  if (difference >= 2) return { label: 'Challenge', kind: 'ahead' };
  return { label: difference === -1 ? 'Review' : 'Easy review', kind: 'review' };
}

/** Younger learners' questions take less time. */
export function setMinutes(skillId: string): number {
  const where = ACADEMY.whereIs(skillId);
  const grade = where ? (where.course.grade ?? Infinity) : 6;
  return Math.max(3, Math.round((ENGINE.PRACTICE_N * (grade <= 2 ? 30 : grade <= 5 ? 45 : grade <= 8 ? 60 : 80)) / 60));
}

export function minutesLeft(course: Course): number {
  return ACADEMY.courseSkills(course).reduce((minutes, id) => {
    const level = STORE.skill(id).level;
    return minutes + (level >= 3 ? 0 : (level === 2 ? 1 : 2) * setMinutes(id));
  }, 0);
}

export function timeText(minutes: number): string {
  const hours = Math.round(minutes / 60);
  return minutes < 55
    ? `about ${Math.max(5, Math.round(minutes / 5) * 5)} minutes`
    : `about ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

export function courseCardProgress(course: Course) {
  const skills = ACADEMY.courseSkills(course);
  const units = course.units.length;
  const pct = ENGINE.mastery(skills).pct;
  const counts = `${units} ${units === 1 ? 'unit' : 'units'} · ${skills.length} ${skills.length === 1 ? 'skill' : 'skills'}`;
  return { counts, pct };
}

export function courseCardDetails(course: Course) {
  const left = minutesLeft(course);
  return {
    grade: course.grade === 0 ? 'Kindergarten' : `Grade ${course.grade}`,
    fit: gradeFit(course),
    fresh: freshCourse(course),
    time: left ? timeText(left) : 'all done',
  };
}

/** Older profiles may have no archive list. Ignore malformed or repeated entries. */
export function archivedIds(list: unknown = STORE.get().profile.archived): string[] {
  return Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === 'string'))] : [];
}

export function setArchived(id: string, on: boolean): void {
  STORE.setProfile({
    archived: archivedIds()
      .filter((saved) => saved !== id)
      .concat(on ? [id] : []),
  });
  if (on) STORE.enroll(id, false);
}

export function setSavedCourse(id: string, on: boolean): void {
  STORE.enroll(id, on);
  if (on && archivedIds().includes(id)) setArchived(id, false);
}
