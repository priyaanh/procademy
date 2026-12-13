// Progress for a parent: the time each answer took, how ready for the next unit test, minutes by day and by week, the
// strongest skills and the ones that need work, what is due each day, test scores over time, a mastery map, and the
// printable report with all of that in one sentence.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers.ts';
import { samAnsweredToday, samWithAWeekOfWork } from './parent-progress-helpers.ts';

const A = ACADEMY,
  S = STORE;
let ids: string[];

test('time: each answer counts the time it took; days from before are estimated', () => {
  const today = samAnsweredToday();
  expect(today.sec).toBeGreaterThan(0);
  expect(S.minutes({ q: 10, right: 0, pts: 0 })).toBe(6);
  expect(S.minutes({ q: 3, sec: 600, right: 0, pts: 0 })).toBe(10);
});

describe('the Progress page', () => {
  beforeAll(async () => {
    ids = samWithAWeekOfWork();
    await go('#/progress');
  });

  test('progress: how ready for the next unit test', () => {
    const ready = main().querySelector<HTMLElement>('.pr-ready')!;
    expect(within(ready).getAllByRole('img', { name: /% ready$/ }).length).toBeGreaterThanOrEqual(1);
    expect(ready).toHaveTextContent('Unit test:');
    expect(ready.querySelector('.pr-ready-pct')).toHaveTextContent(/\d+%/);
  });

  test('progress: minutes practicing, by day', () => {
    expect(main().querySelector('[data-time-view="days"] .pr-tbars')).toBeInTheDocument();
    expect(main()).toHaveTextContent(/10 min in the last 7 days/);
  });

  test('progress: and by week', async () => {
    await user.click(within(page().getByRole('tablist', { name: 'Show' })).getByRole('tab', { name: 'Weeks' }));
    expect(main().querySelector('[data-time-view="weeks"]')).not.toHaveAttribute('hidden');
    expect(main().querySelector('[data-time-view="days"]')).toHaveAttribute('hidden');
  });

  test('progress: strongest skills and the ones that need work', () => {
    const strong = page().getByRole('heading', { level: 3, name: 'Strongest' }).parentElement;
    const weak = page().getByRole('heading', { level: 3, name: 'Needs work' }).parentElement;
    expect(strong).toHaveTextContent(A.stripTags(A.skills[ids[0]!]!.title));
    expect(weak).toHaveTextContent(A.stripTags(A.skills[ids[1]!]!.title));
  });

  test('progress: what is due each day this week', () => {
    const due = main().querySelector<HTMLElement>('.pr-due')!;
    expect(due).toHaveTextContent('Today');
    expect(due.querySelectorAll('.pr-due-days li').length).toBeGreaterThanOrEqual(3);
  });

  test('progress: test scores over time, with a chart', () => {
    const tests = main().querySelector<HTMLElement>('.pr-tests')!;
    expect(tests.querySelector('.pr-tchart polyline')).toBeInTheDocument();
    expect(tests).toHaveTextContent('9 / 10');
  });

  test('progress: a mastery map of every course', () => {
    const map = main().querySelector<HTMLElement>('.pr-map')!;
    expect(map.querySelector('.sm-cell.l4')).toBeInTheDocument();
    expect(map.querySelectorAll('.sm-cell').length).toBeGreaterThan(400);
  });
});

describe('the report', () => {
  type Report = ReturnType<typeof REPORT.gather>;
  let report: Report;

  test('report: minutes, test scores, strongest skills and how ready', async () => {
    const m = await go('#/report');
    report = (m as HTMLElement & { __report: Report }).__report;
    expect(report.min).toBe(10);
    expect(report.tests).toHaveLength(2);
    expect(report.strong).toContain(ids[0]);
    expect(m).toHaveTextContent('Tests in this period');
    expect(m).toHaveTextContent('How ready for the next test');
    expect(m).toHaveTextContent(/10\s*minutes practicing/);
  });

  test('report: the period in one sentence', () => {
    expect(REPORT.asText(report)).toMatch(
      /^Practiced on 1 of 7 days: 12 questions, 75% correct on the first try, about 10 minutes in all\./m,
    );
  });
});
