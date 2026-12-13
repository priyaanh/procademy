// Settings a parent uses: quiet hours that run past midnight, a calendar reminder on chosen days (never inside quiet
// hours), the progress as spreadsheets, and the copies kept on this device.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, page, user } from '../helpers.ts';
import { samAnsweredToday, samWithAWeekOfWork } from '../progress/parent-progress-helpers.ts';

const S = STORE;
/** the last file Settings handed the browser to save (views.js keeps it for tests) */
const views = VIEWS as typeof VIEWS & { _lastDownload: { name: string; text: string } | null };
const lastFile = () => views._lastDownload;
let ids: string[];

/** a control in Settings: its sections start folded, so found as the old suite pressed them */
const combo = (name: string | RegExp) => page().getByRole('combobox', { name, hidden: true });
const button = (name: string) => page().getByRole('button', { name, hidden: true });

beforeAll(async () => {
  samAnsweredToday();
  ids = samWithAWeekOfWork();
  // a gap in jsdom under Vitest: an object URL can't be made for a jsdom Blob, so a file to save gets a stand-in
  // address, as a browser would give it one
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:stand-in');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  await go('#/settings');
});
afterAll(() => vi.restoreAllMocks());

describe('quiet hours and reminders', () => {
  test('quiet hours: kept, and they run past midnight', async () => {
    await user.selectOptions(combo(/^Quiet hours/), '21-7');
    expect(S.get().profile.quiet?.from).toBe(21);
    expect(S.quietNow(new Date(2026, 0, 1, 23))).toBe(true);
    expect(S.quietNow(new Date(2026, 0, 1, 6))).toBe(true);
    expect(S.quietNow(new Date(2026, 0, 1, 12))).toBe(false);
  });

  test('reminder: a calendar file for school days at 4 pm', async () => {
    views._lastDownload = null;
    await user.selectOptions(combo('Which days'), 'school');
    await user.selectOptions(combo('What time'), '16');
    await user.click(button('Add to calendar'));
    expect(lastFile()?.text).toMatch(/RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR/);
    expect(lastFile()?.text).toMatch(/T160000/);
  });

  test('reminder: not inside quiet hours', async () => {
    await user.selectOptions(combo(/^Quiet hours/), '20-7');
    views._lastDownload = null;
    await user.selectOptions(combo('What time'), '20');
    await user.click(button('Add to calendar'));
    expect(lastFile()).toBeNull();
    S.setProfile({ quiet: undefined });
  });
});

describe('spreadsheets', () => {
  test('spreadsheet: every day', async () => {
    await user.click(button('Download days'));
    expect(lastFile()?.text).toMatch(/^Date,Questions,Right the first time,Percent right,Minutes,Points\r\n/);
    expect(lastFile()?.text).toMatch(/,12,9,75,10,/);
  });

  test('spreadsheet: every skill', async () => {
    await user.click(button('Download skills'));
    expect(lastFile()?.text).toMatch(/^Course,Unit,Skill,Level/);
    expect(lastFile()?.text).toContain('Mastered');
  });
});

describe('copies kept on this device', () => {
  test('copies: going back to a copy kept on this device, and the newer progress is kept as a copy', () => {
    S.copyNow();
    const before = S.skill(ids[2]!).level;
    S.setSkill(ids[2]!, { level: 1 });
    S.restoreCopy(0);
    expect(S.skill(ids[2]!).level).toBe(before);
    expect(S.copies()).toHaveLength(2);
  });

  test('copies: Settings lists them', async () => {
    await go('#/x');
    await go('#/settings');
    const copies = page().getByRole('heading', { name: 'Copies kept on this device', hidden: true }).parentElement!;
    expect(within(copies).getAllByRole('button', { name: 'Go back to this copy', hidden: true })).toHaveLength(2);
  });
});
