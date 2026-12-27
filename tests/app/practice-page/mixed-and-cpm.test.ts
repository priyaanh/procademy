// The Practice page's Courses tab: two courses mixed, a CPM chapter's lessons chosen one by one, and practice like
// the test.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, page, user } from '../helpers/index.ts';
import { finishSet, seventhGrader, session } from '../helpers/practice-page.ts';

const A = ACADEMY,
  S = STORE;

/** a part of the Courses tab by its heading ('Mix two courses', 'A CPM chapter, your way') */
const tool = (name: string) => within(page().getByRole('region', { name }));
const lessonBoxes = () =>
  within(tool('A CPM chapter, your way').getByRole('group', { name: 'Lessons to include' })).getAllByRole(
    'checkbox',
  ) as HTMLInputElement[];
const chapterGo = () => tool('A CPM chapter, your way').getByRole('link', { name: /^Practice/ });
const backLink = () => page().getByRole('link', { name: /Unlimited practice/ });

let lessonHref = '';
let wantIds = new Set<string>();

beforeAll(() => seventhGrader());

describe('two courses, mixed', () => {
  test('two courses: your course and the one before it, to start with', async () => {
    await go('#/unlimited/courses');
    expect(tool('Mix two courses').getByRole('link', { name: 'Practice both, mixed' })).toHaveAttribute(
      'href',
      '#/unlimited/mix/math-7,math-6',
    );
    expect(tool('Mix two courses').getByText(/skills in all/)).toBeInTheDocument();
  });

  test('two courses: one session from both, mixed', async () => {
    await go('#/unlimited/mix/math-7,math-8');
    const c7 = new Set(A.courseSkills(A.courseById('math-7')!)),
      c8 = new Set(A.courseSkills(A.courseById('math-8')!)),
      s = session(),
      skills = s.skills!;
    expect(s.kind).toBe('endless');
    expect(skills.some((id) => c7.has(id))).toBe(true);
    expect(skills.some((id) => c8.has(id))).toBe(true);
    expect(skills.every((id) => c7.has(id) || c8.has(id))).toBe(true);
    expect(s.title).toMatch(/7th grade math and 8th grade math/);
    expect(backLink()).toHaveAttribute('href', '#/unlimited/courses');
  });
});

describe('a CPM chapter, your way', () => {
  test('CPM chapter: every lesson to start with, which is the whole chapter', async () => {
    await go('#/unlimited/courses');
    await user.selectOptions(tool('A CPM chapter, your way').getByRole('combobox', { name: 'Book' }), 'cc2');
    await user.selectOptions(tool('A CPM chapter, your way').getByRole('combobox', { name: 'Chapter' }), '3');
    const boxes = lessonBoxes();
    expect(boxes.length).toBeGreaterThanOrEqual(3);
    for (const b of boxes) expect(b).toBeChecked();
    expect(chapterGo()).toHaveAttribute('href', '#/unlimited/chapter/cc2/3');
  });

  test('CPM chapter: the lessons chosen are the ones practiced', async () => {
    const boxes = lessonBoxes();
    for (const b of boxes.slice(2)) await user.click(b);
    const two = boxes.slice(0, 2).map((x) => x.value);
    lessonHref = `#/unlimited/lesson/cc2/${two.map(encodeURIComponent).join(',')}`;
    wantIds = new Set(
      two.flatMap((id) => A.cpmLesson('cc2', id)!.lesson.skills.filter((s) => A.skills[s] && A.whereIs(s))),
    );
    expect(chapterGo()).toHaveAttribute('href', lessonHref);
    expect(chapterGo()).toHaveTextContent(/Practice 2 lessons/);
  });

  test('CPM chapter: only those lessons’ skills, counted toward the chapter', async () => {
    await go(lessonHref);
    const s = session();
    expect(s.skills).toHaveLength(wantIds.size);
    for (const id of s.skills!) expect(wantIds.has(id), id).toBe(true);
    expect((s.cpm as { chapter?: number }).chapter).toBe(3);
  });
});

describe('practice like the test', () => {
  test('like the test: every course offers it', async () => {
    await go('#/unlimited/courses');
    const courses = within(page().getByRole('tabpanel', { name: 'Courses' })),
      exams = courses.getAllByRole('link', { name: 'Practice like the test' });
    expect(exams.map((a) => a.getAttribute('href'))).toContain('#/unlimited/exam/math-7');
    expect(exams.filter((a) => a.getAttribute('href')!.startsWith('#/unlimited/exam/'))).toHaveLength(A.courses.length);
  });

  test('like the test: 12 questions, timed, no hints, from the units practiced so far', async () => {
    const u0 = A.courseById('math-7')!.units[0]!;
    S.setSkill(u0.skills[0]!, { level: 1, tries: 2, last: Date.now() });
    await go('#/unlimited/exam/math-7');
    const s = session();
    expect(s.kind).toBe('mix');
    expect(s.items).toHaveLength(12);
    expect(s.hints).toBeFalsy();
    expect(page().getByRole('timer', { name: 'Time left' })).toBeInTheDocument();
    for (const it of s.items) expect(A.whereIs(it.skillId)!.unit.id).toBe(u0.id);
    expect(page().getByText(/Like the real test/)).toBeInTheDocument();
  });

  test('like the AMC 10: 25 questions from the whole contest in 75 minutes, scored as the AMC is', async () => {
    await go('#/unlimited/exam/amc-10');
    const s = session();
    expect(s.kind).toBe('mix');
    expect(s.items).toHaveLength(25);
    expect(s.hints).toBeFalsy();
    for (const it of s.items) expect(A.whereIs(it.skillId)!.course.id).toBe('amc-10');
    expect(new Set(s.items.map((it) => A.whereIs(it.skillId)!.unit.id)).size).toBeGreaterThan(2);
    const banner = page().getByText(/Like the real AMC 10/).parentElement!; // the bold label, in its banner
    expect(banner).toHaveTextContent(/25 questions from the whole contest, easiest first, 75 minutes and no hints/);
    expect(banner).toHaveTextContent(/6 points for each right answer, 1\.5 for each question you leave blank/);
    expect(page().getByRole('timer', { name: 'Time left' })).toBeInTheDocument();
    const done = await finishSet();
    expect(done.querySelector('.sum-exam')).toHaveTextContent(/AMC 10 score: 150 out of 150\./);
  });

  test('like the AMC 8: 40 minutes, a point for each right answer', async () => {
    await go('#/unlimited/exam/amc-8');
    const bp = A.courseById('amc-8')!.exam!.blueprint!;
    expect(session().items).toHaveLength(25);
    // the real contest's mix of topics, in its order
    session().items.forEach((it, k) => {
      const entry = bp[k]!;
      expect(Array.isArray(entry) ? entry : [entry]).toContain(it.skillId);
    });
    expect(page().getByText(/Like the real AMC 8/).parentElement!).toHaveTextContent(
      /40 minutes and no hints\. .*a point for each/,
    );
    const done = await finishSet();
    expect(done.querySelector('.sum-exam')).toHaveTextContent(/AMC 8 score: 25 out of 25\./);
  });
});
