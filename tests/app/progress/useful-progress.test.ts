// Progress, more useful: this week first with what got better, what to practice next and why, eight weeks of
// questions, everything else further down, a report printed in one tap, and the progress link for a parent.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, expect, type MockInstance, test, vi } from 'vitest';
import { samWithAWeek } from '../courses/useful-helpers.ts';
import { go, main, page, text, user } from '../helpers.ts';

let print: MockInstance<() => void>;

beforeAll(() => {
  samWithAWeek();
  print = vi.spyOn(window, 'print').mockImplementation(() => {});
});
afterAll(() => print.mockRestore());

test('progress: this week comes first, with what got better', async () => {
  await go('#/progress');
  const week = page().getByRole('region', { name: 'Your week' });
  expect(week).toHaveTextContent('This week');
  expect(week.querySelector('.pr-ups')).toHaveTextContent('Adding negative numbers');
  expect(main().querySelector('.card')).toBe(week);
});

test('progress: what to practice next, each with why and a Practice button', () => {
  const rows = [...main().querySelectorAll<HTMLElement>('.pr-next li')];
  expect(rows.length).toBeGreaterThanOrEqual(2);
  for (const li of rows) {
    expect(text(li.querySelector('.sub'))).not.toBe('');
    expect(within(li).getByRole('link', { name: 'Practice' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^#\/practice\//),
    );
  }
});

test('progress: eight weeks of questions and first-try rights', () => {
  const chart = main().querySelector('.pr-chart')!;
  expect(chart.querySelectorAll('.pr-col')).toHaveLength(8);
  expect(chart).toHaveAttribute('aria-label', expect.stringContaining('questions'));
});

test('progress: everything else is still there, further down', () => {
  expect(main()).toHaveTextContent('Due this week');
  expect(main()).toHaveTextContent('Activity');
  expect(main()).toHaveTextContent('Mastery');
});

test('progress: Print a report opens the report and prints it in one tap', async () => {
  await user.click(page().getByRole('link', { name: 'Print a report' }));
  await waitFor(() => expect(location.hash).toBe('#/report'));
  await waitFor(() => expect(main().querySelector('.report')).toBeInTheDocument());
  await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
});

test('progress: Share with a parent copies the read-only progress link', async () => {
  await go('#/progress');
  await user.click(page().getByLabelText('Share or print'));
  await user.click(page().getByRole('button', { name: 'Share with a parent' }));
  expect(FAMILY._last).toContain('#/family/add/');
});
