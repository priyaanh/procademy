// The progress report for a parent: last week, this month and last month; tutor use as counts only, the best time of
// day and the course forecast; areas, flagged questions, how to help, the note asking for help; and Home's Monday
// recap of last week, whose full report opens on last week.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';
import { type SamHistory, samUsedProgress, seedSamHistory } from '../helpers/learners.ts';

const S = STORE;
type Gathered = Parameters<typeof REPORT.asText>[0];

let h: SamHistory;
beforeAll(() => {
  h = seedSamHistory();
  samUsedProgress(h);
});

/** what the report on screen gathered (the page keeps it on its element) */
const gathered = () => (main() as HTMLElement & { __report?: Gathered }).__report!;

describe('the report', () => {
  test('report: last week, this month and last month', () => {
    expect(REPORT.span('lastweek').from).toBe(S.dayShift(REPORT.mondayOf(h.t0), -7));
    expect(REPORT.span('lastmonth').from.endsWith('-01')).toBe(true);
    expect(REPORT.span('month').to).toBe(h.t0);
  });

  test('report: tutor use as counts only, the best time of day and the course forecast', async () => {
    await go('#/report');
    await user.selectOptions(page().getByRole('combobox', { name: /^Period/ }), '30');
    const rt = REPORT.asText(gathered());
    expect(gathered().period).toBe('30');
    expect(rt).toMatch(/Tutor: 2 questions asked in 1 tutor chat\./);
    expect(rt).toMatch(/Practice goes best in the afternoon/);
    expect(rt).toMatch(/7th grade math: 2 of \d+ skills Proficient/);
    expect(rt).not.toMatch(/Negative fractions/);
  });

  test('report: areas, flagged questions, how to help, the note asking for help, and a privacy note', () => {
    expect(text(main())).toMatch(/Mastery by area/);
    expect(text(main())).toMatch(/Questions flagged as confusing/);
    expect(text(main())).toMatch(/How to help at home/);
    expect(main().querySelector('.rp-help')).toHaveTextContent(/Asked for help/);
    expect(main().querySelector('.pr-private')).toBeInTheDocument();
  });
});

describe('Home’s recap of last week', () => {
  test('recap: a fuller Monday recap of last week, whose report opens on last week', async () => {
    S.setProfile({ recapSeen: undefined });
    await go('#/');
    const recap = page().getByRole('region', { name: 'Your week in review' });
    expect(within(recap).getByRole('button', { name: 'Got it' })).toBeInTheDocument();
    expect(recap).toHaveTextContent(/week before/);
    expect(recap).toHaveTextContent(/For this week/);
    await user.click(within(recap).getByRole('link', { name: 'See the full report' }));
    await waitFor(() => {
      expect(location.hash).toBe('#/report');
      expect(page().getByRole('combobox', { name: /^Period/ })).toHaveValue('lastweek');
    });
    expect(gathered().period).toBe('lastweek');
  });
});
