// The AMC courses' practice test on the course page: as long and as timed as the real contest, with its mix of topics
// in its order (the course's exam blueprint), easiest first, and the contest's own score at the end.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, page } from '../helpers/index.ts';
import { finishSet, seventhGrader, session } from '../helpers/practice-page.ts';

const A = ACADEMY;

/** the skills a blueprint entry allows: one, or several that take turns */
const allowed = (entry: string | string[]) => (Array.isArray(entry) ? entry : [entry]);

beforeAll(() => seventhGrader());

describe('every AMC course has a blueprint like the real contest', () => {
  // the AMC 12 shares many early problems with the AMC 10, so its blueprint may name AMC 10 skills
  test.each(['amc-8', 'amc-10', 'amc-12'])('%s: one entry per question, each a skill of the contest', (id) => {
    const c = A.courseById(id)!,
      ex = c.exam!,
      own = new Set([...A.courseSkills(c), ...(id === 'amc-12' ? A.courseSkills(A.courseById('amc-10')!) : [])]);
    expect(ex.n).toBe(25);
    expect(ex.minutes).toBe(id === 'amc-8' ? 40 : 75);
    expect(ex.blueprint).toHaveLength(ex.n);
    for (const entry of ex.blueprint!) for (const sid of allowed(entry)) expect(own.has(sid), sid).toBe(true);
    const [easy, middle] = ex.bands!;
    expect(0 < easy && easy < middle && middle < ex.n).toBe(true);
  });
});

describe('the AMC 8 course page', () => {
  test('its course challenge is the practice test: 25 questions in 40 minutes', async () => {
    await go('#/course/amc-8');
    const card = page().getByRole('heading', { name: 'AMC 8 practice test' }).parentElement!;
    expect(card).toHaveTextContent(/25 questions in 40 minutes, with no hints, like the real AMC 8/);
    expect(within(card).getByRole('link', { name: 'Start the practice test' })).toHaveAttribute(
      'href',
      '#/challenge/amc-8',
    );
    expect(page().queryByRole('heading', { name: 'Course challenge' })).not.toBeInTheDocument();
  });

  test('another course keeps its course challenge', async () => {
    await go('#/course/math-7');
    expect(page().getByRole('heading', { name: 'Course challenge' })).toBeInTheDocument();
    expect(page().queryByRole('link', { name: 'Start the practice test' })).not.toBeInTheDocument();
  });

  test('the test follows the blueprint in order, with a 40-minute clock and no hints', async () => {
    await go('#/challenge/amc-8');
    const s = session(),
      bp = A.courseById('amc-8')!.exam!.blueprint!;
    expect(s.kind).toBe('course-challenge');
    expect(s.title).toBe('AMC 8 practice test');
    expect(s.minutes).toBe(40);
    expect(s.hints).toBeFalsy();
    expect(s.items).toHaveLength(25);
    s.items.forEach((it, k) => expect(allowed(bp[k]!), `question ${k + 1}`).toContain(it.skillId));
    expect(page().getByRole('timer', { name: 'Time left' })).toBeInTheDocument();
    expect(page().getByText(/Like the real AMC 8/).parentElement!).toHaveTextContent(
      /25 questions from the whole contest, easiest first, 40 minutes and no hints\. .*a point for each/,
    );
  });

  test('the summary gives the AMC 8 score', async () => {
    const done = await finishSet();
    expect(done.querySelector('.sum-exam')).toHaveTextContent(/AMC 8 score: 25 out of 25\./);
    expect(page().getByRole('button', { name: 'Another practice test' })).toBeInTheDocument();
  });
});
