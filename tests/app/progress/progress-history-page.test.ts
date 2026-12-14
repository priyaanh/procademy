// The Progress page with two weeks of history: a filter and sections that fold, each chart explained, this month
// against last, the time of day, a forecast, mastery by area, a skill's growth, goal history, last week's recap,
// flagged questions, a note asking a parent for help, topic practice and puzzles, the badge timeline, and the
// privacy note. (The progress picture needs a real canvas: tests/e2e/scenarios/progress/progress-picture.e2e.ts.)
import { fireEvent, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { type SamHistory, seedSamHistory } from '../helpers/learners.ts';

const A = ACADEMY,
  S = STORE;

let h: SamHistory;
beforeAll(() => {
  h = seedSamHistory();
});

/** a section's fold button (the section's heading), and the part it folds */
const fold = (title: string | RegExp) => page().getByRole('button', { name: title });
const folded = (title: string | RegExp) => document.getElementById(fold(title).getAttribute('aria-controls')!)!;
/** the section whose heading is the period the filter shows */
const periodTitle = () => text(main().querySelector('[data-sec="period"] .pr-fold'));
/** the filter's choices: their labels hold the options too, so the name starts with the label's word */
const filter = () => within(page().getByRole('group', { name: 'Show progress for' }));
const pick = async (label: string, value: string) =>
  user.selectOptions(filter().getByRole('combobox', { name: new RegExp(`^${label}`) }), value);
const prefs = () => JSON.parse(localStorage.getItem('procademy.progress.v1')!);

describe('folding and the filter', () => {
  test('progress: a filter, and sections that fold, under this week', async () => {
    await go('#/progress');
    expect(main().querySelector('.card')).toBe(page().getByRole('region', { name: 'Your week' }));
    expect(main().querySelectorAll('.pr-sec .pr-fold').length).toBeGreaterThanOrEqual(12);
    expect(filter().getByRole('combobox', { name: /^Course/ })).toBeInTheDocument();
    expect(filter().getByRole('combobox', { name: /^Dates/ })).toBeInTheDocument();
  });

  test('progress: a folded section stays folded; the extras start folded', async () => {
    await user.click(fold('How it’s going'));
    await go('#/progress');
    expect(folded('How it’s going')).not.toBeVisible();
    expect(fold('How it’s going')).toHaveAttribute('aria-expanded', 'false');
    expect(folded('Practice next')).toBeVisible();
    expect(folded('Skill growth')).not.toBeVisible();
  });

  test('progress: and it opens again', async () => {
    await user.click(fold('How it’s going'));
    expect(folded('How it’s going')).toBeVisible();
    expect(prefs().fold.trend).toBe(false);
  });

  test('progress: each chart has a sentence that explains it, and a table of its numbers for screen readers', () => {
    const charts = [
      '.pr-trend',
      '.pr-time [data-time-view="days"]',
      '[data-sec="activity"]',
      '[data-sec="mastery"]',
      '.pr-map',
      '.pr-areas',
    ];
    for (const chart of charts) expect(main().querySelector(chart + ' .pr-say'), chart).toBeInTheDocument();
    expect(main().querySelectorAll('.pr-trend .visually-hidden table tbody tr')).toHaveLength(8);
    expect(main().querySelector('.pr-time .visually-hidden table caption')).toBeInTheDocument();
  });

  test('progress: filtered by course and dates, the totals, activity and recent sets follow', async () => {
    await pick('Course', 'math-7');
    await pick('Dates', '7');
    expect(periodTitle()).toMatch(/Last 7 days · 7th grade math/);
    expect(main().querySelector('.pr-filter-note')).toBeInTheDocument();
    expect(main().querySelectorAll('.pr-log li')).toHaveLength(3);
    expect(main().querySelectorAll('.heat span.out').length).toBeGreaterThan(100);
  });

  test('progress: or between two chosen dates', async () => {
    await pick('Dates', 'custom');
    // a date box changes when a whole date is chosen (the page listens for change)
    fireEvent.change(filter().getByLabelText('From'), { target: { value: S.dayShift(h.t0, -9) } });
    fireEvent.change(filter().getByLabelText('To'), { target: { value: S.dayShift(h.t0, -8) } });
    expect(main().querySelectorAll('.pr-log li')).toHaveLength(2);
    expect(periodTitle()).toMatch(/ to /);
  });

  test('progress: Show everything clears the filter', async () => {
    await user.click(page().getByRole('button', { name: 'Show everything' }));
    expect(main().querySelector('.pr-filter-note')).not.toBeInTheDocument();
    expect(periodTitle()).toMatch(/All time/);
  });
});

describe('the charts', () => {
  test('progress: this month against last month', () => {
    expect(main().querySelectorAll('.pr-mgrid > div')).toHaveLength(6);
    expect(main().querySelector('.pr-month')).toHaveTextContent(
      new Date().toLocaleDateString(undefined, { month: 'long' }),
    );
  });

  test('progress: the time of day practice goes best', () => {
    const tod = REPORT.timeOfDay(S.get(), 0);
    expect(tod.best).toBeTruthy();
    expect(tod.best!.id).toBe('afternoon');
    expect(tod.best!.pct).toBe(100);
    expect(REPORT.timeSentence(tod)).toMatch(/goes best in the afternoon: 100%/);
  });

  test('progress: shown as a tab under time practicing', async () => {
    await user.click(page().getByRole('tab', { name: 'Time of day' }));
    const view = main().querySelector<HTMLElement>('[data-time-view="tod"]')!;
    expect(view).toBeVisible();
    expect(view.querySelector('.pr-say')).toHaveTextContent(/afternoon/);
  });

  test('progress: when the course should be finished, at the pace of the last four weeks', () => {
    const fc = REPORT.forecast(S.get(), A.courseById('math-7')!);
    expect(fc.done).toBe(2);
    expect(fc.perWeek).toBe(0.5);
    expect(fc.date).toBeTruthy();
    expect(main().querySelector('.pr-forecast')).toHaveTextContent(/At this pace/);
  });

  test('progress: mastery by area, across courses', () => {
    expect(REPORT.areaOf('math7.add-negatives')).toBe('number');
    expect(REPORT.areaOf(h.probSkill)).toBe('data');
    expect(REPORT.areaOf(h.fracSkill)).toBe('fractions');
    expect(main().querySelectorAll('.pr-area-list li').length).toBeGreaterThanOrEqual(5);
  });

  test('progress: a growth timeline for each skill', async () => {
    // Skill growth starts folded, so its picker is found as the old suite changed it
    await user.selectOptions(page().getByRole('combobox', { name: 'Skill', hidden: true }), h.ids[0]!);
    const view = document.getElementById('pr-growth-view')!;
    expect(view.querySelectorAll('.pr-growth-list li')).toHaveLength(2);
    expect(view.querySelector('.pr-say')).toHaveTextContent(/Now Proficient/);
    expect(view.querySelector('.pr-gplot path')).toBeInTheDocument();
  });

  test('progress: goal history, with each change of goal', () => {
    S.setProfile({ goal: 30 });
    const gh = REPORT.goalHistory(S.get());
    expect(gh.rows).toHaveLength(8);
    expect(gh.changes).toHaveLength(1);
    expect(gh.changes[0]!.goal).toBe(30);
    expect(gh.changes[0]!.was!.goal).toBe(20);
  });

  test('progress: last week as a recap, compared with the week before', async () => {
    await go('#/progress');
    await user.click(page().getByRole('tab', { name: 'Last week' }));
    expect(main().querySelector('[data-wk-view="last"]')).toBeVisible();
    expect(main().querySelector('[data-wk-view="now"]')).not.toBeVisible();
    expect(main().querySelector('.pr-recap')).toBeInTheDocument();
    expect(main().querySelector('.pr-recap')).toHaveTextContent(/week before/);
  });
});

describe('flagged questions and a note asking for help', () => {
  const flagged = () => main().querySelectorAll<HTMLElement>('.pr-flag-list > li');

  test('flagged: the questions a learner flagged are listed on Progress, each with the question and its answer', () => {
    expect(flagged()).toHaveLength(2);
    expect(main().querySelector('.pr-flag-list details .question')).toBeInTheDocument();
    expect(main().querySelector('.pr-flags')).toHaveTextContent(/The sign looks off/);
  });

  test('flagged: and cleared one at a time', async () => {
    await user.click(within(flagged()[0]!).getByRole('button', { name: 'Clear' }));
    expect(S.get().profile.flagged).toHaveLength(1);
    expect(flagged()).toHaveLength(1);
  });

  test('help: a learner leaves a parent a note asking for help', async () => {
    await user.click(page().getByRole('button', { name: 'Stuck? Ask a parent for help' }));
    await user.selectOptions(page().getByRole('combobox', { name: 'What’s it about?' }), h.ids[3]!);
    await typeInto(page().getByRole('textbox', { name: 'Your note' }), 'I don’t get this one');
    await user.click(page().getByRole('button', { name: 'Leave the note' }));
    const note = S.get().profile.helpNote!;
    expect(note.text).toBe('I don’t get this one');
    expect(note.skill).toBe(h.ids[3]);
    expect(main().querySelector('.pr-help-was')).toHaveTextContent(/not read yet/);
    expect(FAMILY.summarize(S.get()).help!.skill).toBe(h.ids[3]);
  });
});

describe('the extras', () => {
  test('progress: topic practice and puzzles count', async () => {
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
    localStorage.setItem(
      'procademy.leap.v1',
      JSON.stringify({ level: 3, stars: { 1: 3, 2: 2 }, daily: { [h.t0]: 3 } }),
    );
    S.earnBadges(['first']);
    S.get().badges.q100 = Date.now() + 1;
    S.save();
    await go('#/progress');
    expect(main().querySelector('.pr-extras')).toHaveTextContent(/Practice on a topic: 1 set, 10 questions/);
    expect(main().querySelector('.pr-extras')).toHaveTextContent(/Daily puzzles solved: 1/);
  });

  test('badges: a timeline of the badges earned, beside the shelf', async () => {
    await user.click(page().getByRole('tab', { name: 'Timeline' }));
    expect(main().querySelector('[data-bview-panel="time"]')).toBeVisible();
    expect(main().querySelectorAll('.bdg-time .bdg-month li').length).toBeGreaterThanOrEqual(2);
    expect(main().querySelectorAll('.badges .badge')).toHaveLength(BADGES.LIST.length);
  });

  test('progress: a note that the data stays private, and a print-friendly page', () => {
    expect(main().querySelector('.pr-private')).toHaveTextContent(/Private:/);
    expect(page().getByRole('button', { name: 'Print this page' })).toBeInTheDocument();
  });
});
