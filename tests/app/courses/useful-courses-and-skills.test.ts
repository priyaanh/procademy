// Courses and skills, easier to use: each course card's grade and fit with a course recommended first, a Practice
// button on every unit of the skill map, and a skill page with its big idea, sample questions, a summary to print,
// the coming test, and a long lesson shown a step at a time.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, type MockInstance, test, vi } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';
import { samWithAWeek } from '../helpers/learners.ts';

const A = ACADEMY;
let print: MockInstance<() => void>;

beforeAll(() => {
  samWithAWeek();
  print = vi.spyOn(window, 'print').mockImplementation(() => {});
});
afterAll(() => {
  print.mockRestore();
  document.getElementById('skill-print')?.remove();
});

describe('the Courses page', () => {
  test('courses: each card shows its grade and how it fits; a course is recommended first', async () => {
    await go('#/courses');
    const card = page().getByRole('heading', { level: 3, name: '7th grade math' }).closest('.course-card')!;
    const meta = card.querySelector('.course-meta');
    expect(meta).toHaveTextContent('Grade 7');
    expect(meta).toHaveTextContent('Your grade');
    const rec = document.getElementById('rec-course')!;
    expect(rec).toHaveTextContent('Recommended for you');
    expect(within(rec).getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^#\/practice\//),
    );
  });
});

test('skill map: every unit has a Practice button', async () => {
  await go('#/course/math-7');
  const practice = page().getAllByRole('link', { name: /^Practice unit \d+,/ });
  expect(practice).toHaveLength(main().querySelectorAll('.sm-unit').length);
  expect(practice[0]).toHaveAttribute('href', expect.stringMatching(/^#\/unlimited\/unit\/math-7\//));
});

describe('a skill page', () => {
  test('skill: the big idea, the time a set takes, and what to know first', async () => {
    await go('#/skill/math7.add-negatives');
    expect(main().querySelector('.big-idea')).toHaveTextContent(/The big idea:/);
    expect(main().querySelector('.hero')).toHaveTextContent(/about \d+ minutes/);
    const first = page().getByText('Good to know first:').closest('.before-this') as HTMLElement;
    expect(within(first).getAllByRole('link').length).toBeGreaterThanOrEqual(1);
  });

  test('skill: three sample questions, each with its answer a tap away', () => {
    const samples = main().querySelectorAll<HTMLElement>('.sample-list > li');
    expect(samples).toHaveLength(3);
    for (const li of samples) {
      const answer = li.querySelector('details')!;
      expect(within(answer).getByText('Show the answer')).toBeInTheDocument();
      expect(answer).not.toHaveAttribute('open');
      expect(text(answer.querySelector('p'))).not.toBe('');
    }
  });

  test('skill: a one-page summary prints, with the lesson and a worked example', async () => {
    await user.click(page().getByRole('button', { name: 'Print a one-page summary', hidden: true }));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    const sheet = document.getElementById('skill-print');
    expect(sheet).toHaveTextContent('Adding negative numbers');
    expect(sheet!.querySelector('.we-steps li')).toBeInTheDocument();
    expect(sheet).toHaveTextContent('Answer:');
  });

  test('skill: a skill on the coming test says when', async () => {
    const testSid = [...(VIEWS._h.testSoon()?.ids ?? [])][0];
    expect(testSid, 'the chapter 3 test in six days has skills').toBeDefined();
    await go('#/skill/' + encodeURIComponent(testSid!));
    expect(main().querySelector('.hero .test-chip')).toBeInTheDocument();
  });
});

describe('a long lesson in steps', () => {
  /** the first skill whose lesson is long: four parts or more, and more than 900 letters */
  const longSid = Object.keys(A.skills).find((id) => {
    if (!A.whereIs(id)) return false;
    const d = document.createElement('div');
    d.innerHTML = A.skills[id]!.learn || '';
    return d.children.length >= 4 && (d.textContent ?? '').length > 900;
  })!;
  const lessonNav = () => main().querySelector<HTMLElement>('.learn-nav');

  beforeAll(() => localStorage.removeItem('procademy.read.v1'));
  afterAll(() => localStorage.removeItem('procademy.read.v1'));

  test('lesson: a long lesson shows one step at a time', async () => {
    await go('#/skill/' + encodeURIComponent(longSid));
    const steps = [...main().querySelectorAll<HTMLElement>('.learn-step')];
    expect(steps.length).toBeGreaterThanOrEqual(2);
    expect(steps.filter((x) => !x.hidden)).toHaveLength(1);
    expect(lessonNav()).toHaveTextContent(/Step 1 of/);
  });

  test('lesson: coming back opens the step you were on', async () => {
    await user.click(within(lessonNav()!).getByRole('button', { name: 'Next' }));
    await go('#/skill/' + encodeURIComponent(longSid));
    expect(lessonNav()).toHaveTextContent(/Step 2 of/);
  });

  test('lesson: Show it all shows every step', async () => {
    await user.click(within(lessonNav()!).getByRole('button', { name: 'Show it all' }));
    expect([...main().querySelectorAll<HTMLElement>('.learn-step')].some((x) => x.hidden)).toBe(false);
    expect(lessonNav()).not.toBeInTheDocument();
  });
});
