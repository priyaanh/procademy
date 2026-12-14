// A course's own page: the time left, mixed practice, the coming test, finding a skill, units folded away for now, a
// printable outline, progress week by week, recent activity, next year's course beside it; archiving a course; and
// where to start a new one. (What builds on what, drawn over the map, needs real layout: course-pages-skill-map.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { courseLearner, ids7, stubPrint } from '../helpers/courses.ts';
import { go, page, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const u1 = A.courseById('math-7')!.units[0]!.id;
const print = stubPrint();

/** the units of 7th grade math marked done for now */
const doneUnits7 = () => (S.get().profile.doneUnits as Record<string, string[]> | undefined)?.['math-7'] ?? [];
const archived = () => (S.get().profile.archived as string[] | undefined) ?? [];
/** the first unit's row on the skill map */
const unitRow = () => document.querySelector<HTMLElement>(`#main li[data-unit="${u1}"]`)!;

beforeAll(() => courseLearner());
afterAll(() => {
  print.mockRestore();
  document.querySelectorAll('#skill-print').forEach((x) => x.remove());
  document.body.classList.remove('print-skill');
});

describe('the top of the course page', () => {
  test('course: about how long is left, at the daily goal', async () => {
    await go('#/course/math-7');
    expect(text(document.querySelector('#main .course-time'))).toMatch(
      /About \d+ (hours?|minutes) of practice left, about \d+ (days|weeks) at your daily goal/,
    );
  });

  test('course: Practice the whole course, mixed, at the top', () => {
    const hero = within(document.querySelector<HTMLElement>('#main .hero')!);
    expect(hero.getByRole('link', { name: /Practice the whole course, mixed/ })).toHaveAttribute(
      'href',
      '#/unlimited/course/math-7',
    );
  });

  test('course: the skills on the coming test, with the way to its test prep', () => {
    expect(VIEWS._h.testSoon()).not.toBeNull();
    const ct = page()
      .getByRole('heading', { name: /^On your .+ chapter 3 test/ })
      .closest<HTMLElement>('.course-test')!;
    expect(ct.querySelectorAll('.chip-btn').length).toBeGreaterThanOrEqual(1);
    expect(within(ct).getByRole('link', { name: 'Test prep' }).getAttribute('href')).toMatch(/^#\/prep\/cc2\/3/);
  });
});

describe('the skill map', () => {
  test('course: find a skill in the course, marked on the map', async () => {
    const find = page().getByRole('searchbox', { name: 'Find a skill in this course' });
    await typeInto(find, 'negative');
    const found = within(document.getElementById('sm-found')!)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')!.startsWith('#/skill/'));
    expect(found.length).toBeGreaterThanOrEqual(2);
    expect(document.querySelector('#main .sm-units.finding .sm-cell.hit')).toBeInTheDocument();
    await typeInto(find, '');
  });

  test('course: a unit marked done for now folds away', async () => {
    await user.click(page().getByRole('button', { name: 'Unit 1 is done for now: fold it away' }));
    expect(unitRow()).toHaveAttribute('hidden');
    expect(doneUnits7()).toContain(u1);
    expect(document.querySelector('#main .sm-folded')).toBeVisible();
  });

  test('course: folded units come back to view', async () => {
    await user.click(page().getByRole('button', { name: 'Show them' }));
    expect(unitRow()).toBeVisible();
  });

  test('course: and can be brought back', async () => {
    await user.click(page().getByRole('button', { name: 'Bring back unit 1' }));
    expect(doneUnits7()).toHaveLength(0);
  });
});

describe('the rest of the course page', () => {
  test('course: a printable outline of every unit and skill', async () => {
    await user.click(page().getByRole('button', { name: 'Print the course outline' }));
    const outline = document.getElementById('skill-print');
    expect(print).toHaveBeenCalledTimes(1);
    expect(outline).toBeInTheDocument();
    expect(outline!.querySelectorAll('.co-unit')).toHaveLength(A.courseById('math-7')!.units.length);
    expect(outline!.querySelectorAll('.co-skills li')).toHaveLength(ids7().length);
  });

  test('course: progress week by week, with the numbers as a table', () => {
    const weeks = document.querySelectorAll('#main .ct-col');
    expect(weeks).toHaveLength(10);
    expect(weeks[weeks.length - 1]!.getAttribute('aria-label')).toMatch(/mastered/);
    expect(document.querySelectorAll('#main .ct-table tbody tr')).toHaveLength(10);
  });

  test('course: recent activity in the course', () => {
    const recent = page().getByRole('heading', { name: 'Recent activity' }).parentElement!;
    expect(within(recent).getAllByRole('listitem')).toHaveLength(2);
  });

  test('course: compare it with next year', () => {
    const compare = document.querySelector<HTMLElement>('#main .compare-next')!;
    expect(compare.querySelector('summary')).toHaveTextContent(/8th grade math/);
    expect(compare.querySelectorAll('.cmp-col')).toHaveLength(2);
  });
});

describe('archiving a course', () => {
  test('archive: off the home page, its progress kept', async () => {
    await user.click(page().getByRole('button', { name: 'Archive' }));
    expect(S.get().profile.enrolled).not.toContain('math-7');
    expect(archived()).toContain('math-7');
    expect(S.skill(ids7()[0]!).level).toBe(3);
  });

  test('archive: the Saved tab lists archived courses', async () => {
    await go('#/courses/saved');
    const section = document.querySelector<HTMLElement>('#main .band-section[data-band="archived"]');
    expect(section).toBeVisible();
    expect(section!.querySelector('.course-card')).toBeInTheDocument();
  });

  test('archive: Save brings it back', async () => {
    const section = document.querySelector<HTMLElement>('#main .band-section[data-band="archived"]')!;
    await user.click(within(section).getByRole('button', { name: 'Save 7th grade math to your home page' }));
    expect(S.get().profile.enrolled).toContain('math-7');
    expect(archived()).not.toContain('math-7');
  });
});

test('course: start at the beginning, or where I’m ready', async () => {
  await go('#/course/math-8');
  expect(document.querySelectorAll('#main .start-opt')).toHaveLength(2);
  expect(
    page()
      .getByRole('link', { name: /^Start at the beginning/ })
      .getAttribute('href'),
  ).toMatch(/^#\/skill\//);
  expect(page().getByRole('link', { name: /^Start where I’m ready/ })).toHaveAttribute('href', '#/placement/math-8');
});
