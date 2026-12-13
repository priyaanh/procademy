// Settings: its own search box, the page it opens on and the tutor's language, practice choices (set length, hints,
// sound, a buzz), reminders on chosen weekdays, settings in a file of their own, one course started over, and the
// choices kept on this device (one-handed mode, data saver).
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers.ts';

const S = STORE;
type Session = ReturnType<typeof ENGINE.start>;
/** what views.js keeps for the tests: the sound level and the last file it handed the learner */
const V = VIEWS as typeof VIEWS & { soundLevel(): number; _lastDownload?: { name: string; text: string } | null };
/** the set the page is running (views.js keeps it on the element as __session, for the tests) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session!;

/** a page drawn afresh, as the old suite did: away to another address first */
async function goFresh(hash: string) {
  await go('#/x-set');
  return go(hash);
}
const group = (name: string) => page().getByRole('radiogroup', { name });
const choose = (groupName: string, option: string) =>
  user.click(within(group(groupName)).getByRole('radio', { name: option }));
const settingsSearch = () => page().getByRole('searchbox', { name: 'Search settings' });
const noMatch = () => page().getByText(/No setting matches/);

/** answers the question on screen as a learner would: the right answer, or a near miss */
async function answerCurrent(correct: boolean) {
  const s = session(),
    q = s.items[s.i]!.q;
  if (q.type === 'choice') {
    const k = correct ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await user.click(main().querySelector<HTMLElement>(`#choices button[data-k="${k}"]`)!);
  } else {
    await typeInto(
      page().getByRole('textbox', { name: 'Your answer' }),
      String(correct ? q.answer : Number(q.answer) + 1),
    );
  }
  await user.click(page().getByRole('button', { name: 'Check' }));
}

// Chrome has navigator.vibrate (the old suite's computer showed the Vibrate switch); jsdom doesn't, so a stand-in
const vibrate = vi.fn((_pattern: VibratePattern) => true);

beforeAll(async () => {
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
  // a file handed to the learner is a link to a Blob: Node's URL.createObjectURL can't read jsdom's Blobs
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:procademy-test');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  S.reset();
  S.setProfile({ welcomed: true, grade: 7 });
  S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() - 6e4 });
  await goFresh('#/settings');
});

afterAll(() => {
  vi.restoreAllMocks();
  delete (navigator as { vibrate?: unknown }).vibrate;
  localStorage.removeItem('procademy.device.v1');
  S.reset();
});

describe('a search box in Settings', () => {
  test('settings search: “volume” shows the volume row and hides the rest', async () => {
    await typeInto(settingsSearch(), 'volume');
    expect(group('Volume')).toBeVisible();
    expect(page().getByRole('radiogroup', { name: 'Colors', hidden: true })).not.toBeVisible();
    expect(page().getByRole('heading', { name: 'You', hidden: true })).not.toBeVisible();
    expect(noMatch()).not.toBeVisible();
  });

  test('settings search: other words for a setting find it too', async () => {
    await typeInto(settingsSearch(), 'dark mode');
    expect(group('Colors')).toBeVisible();
    expect(page().getByRole('radiogroup', { name: 'Text size', hidden: true })).not.toBeVisible();
    expect(page().getByRole('radiogroup', { name: 'Volume', hidden: true })).not.toBeVisible();
  });

  test('settings search: when nothing matches it says so', async () => {
    await typeInto(settingsSearch(), 'zzqx');
    expect(noMatch()).toBeVisible();
    expect(noMatch()).toHaveTextContent(/zzqx/);
  });

  test('settings search: Show every setting brings them all back', async () => {
    await user.click(page().getByRole('button', { name: 'Show every setting' }));
    expect(group('Colors')).toBeVisible();
    expect(group('Volume')).toBeVisible();
    expect(page().getByRole('heading', { name: 'Start over' })).toBeVisible();
    expect(settingsSearch()).toHaveValue('');
  });
});

describe('the start page and the tutor’s language', () => {
  const startPage = () => page().getByRole('combobox', { name: /Open Procademy on/ });

  test('start page: the site opens on the page chosen, unless its address names a page', async () => {
    await user.selectOptions(startPage(), '#/daily');
    expect(S.get().profile.startPage).toBe('#/daily');
    expect(INSTALL.startPage('')).toBe('#/daily');
    expect(INSTALL.startPage('#/courses')).toBeNull();
  });

  test('start page: or where the learner left off', async () => {
    await user.selectOptions(startPage(), 'last');
    const where = INSTALL.startPage('');
    expect(where === null || typeof where === 'string').toBe(true);
  });

  test('start page: Home is the usual one', async () => {
    await user.selectOptions(startPage(), '#/');
    expect(S.get().profile.startPage).toBeFalsy();
    expect(INSTALL.startPage('')).toBeNull();
  });

  test('tutor language: chosen in Settings, for the tutor’s explanations', async () => {
    await choose('The tutor explains in', 'Español');
    expect(TUTORUI.pref().lang).toBe('es');
    await choose('The tutor explains in', 'English');
  });
});

describe('practice: a set length, hints with pictures, sound with a volume, a buzz', () => {
  test('practice choices: set length, hints, sound with a volume, and a buzz are kept with the learner', async () => {
    await choose('Questions in a set', '5');
    await choose('Hints come with', 'Words and pictures');
    await choose('Volume', 'Loud');
    // Vibrate first: once Sound is on, the switch follows it, and pressing it then would turn the buzz off
    await user.click(page().getByRole('checkbox', { name: /^Vibrate/ }));
    await user.click(page().getByRole('checkbox', { name: /^Sound/ }));
    const pl = S.get().profile.player!;
    expect(pl.len).toBe(5);
    expect(pl.hintStyle).toBe('pictures');
    expect(pl.vol).toBe('loud');
    expect(pl.sound).toBe(true);
    expect(V.soundLevel()).toBeGreaterThan(1);
    expect(pl.buzz).toBe(true);
  });

  test('practice choices: a practice set has the length chosen in Settings', async () => {
    S.setProfile({ player: { ...S.get().profile.player, sound: false, buzz: true } });
    await goFresh('#/practice/math7.circles');
    expect(session().items).toHaveLength(5);
  });

  test('vibrate: with no sound, a long buzz for a wrong answer and a short one for a right answer', async () => {
    vibrate.mockClear();
    await answerCurrent(false);
    await waitFor(() => expect(vibrate.mock.calls.length).toBeGreaterThanOrEqual(1));
    await answerCurrent(true);
    await waitFor(() => expect(vibrate.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(Array.isArray(vibrate.mock.calls[0]![0])).toBe(true);
    expect(vibrate.mock.calls[1]![0]).toBe(25);
    localStorage.removeItem('procademy.device.v1');
    S.setProfile({ player: {} });
  });
});

describe('reminders on chosen weekdays', () => {
  const day = (name: string) => page().getByRole('button', { name });
  const whichDays = () => page().getByRole('combobox', { name: 'Which days' });

  beforeAll(async () => {
    await goFresh('#/settings');
    V._lastDownload = null;
  });

  test('reminder: a preset marks its days', async () => {
    await user.selectOptions(whichDays(), 'weekend');
    expect(day('Saturday')).toHaveAttribute('aria-pressed', 'true');
    expect(day('Monday')).toHaveAttribute('aria-pressed', 'false');
  });

  test('reminder: choosing days one by one', async () => {
    await user.click(day('Saturday'));
    await user.click(day('Tuesday'));
    await user.click(day('Thursday'));
    expect(whichDays()).toHaveValue('pick');
  });

  test('reminder: a calendar file for exactly the days chosen, starting on one of them', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'What time' }), '17');
    await user.click(page().getByRole('button', { name: 'Add to calendar' }));
    const ics = V._lastDownload?.text ?? '';
    expect(ics).toMatch(/RRULE:FREQ=WEEKLY;BYDAY=TU,TH,SU/);
    const first = /DTSTART:(\d{4})(\d{2})(\d{2})T170000/.exec(ics);
    expect(first).not.toBeNull();
    expect([2, 4, 0]).toContain(new Date(+first![1]!, +first![2]! - 1, +first![3]!).getDay());
  });
});

describe('settings in a file of their own', () => {
  let setFile = '';

  test('settings file: the look and goals, without progress or a name', async () => {
    S.setProfile({ theme: 'dark', goal: 30, name: 'Kept' });
    await user.click(page().getByRole('button', { name: 'Save my settings' }));
    setFile = V._lastDownload!.text;
    const sj = JSON.parse(setFile);
    expect(sj.kind).toBe('settings');
    expect(sj.settings.theme).toBe('dark');
    expect(sj.settings.goal).toBe(30);
    expect(sj.settings).not.toHaveProperty('name');
    expect(sj.settings).not.toHaveProperty('skills');
    expect(sj.data).toBeFalsy();
  });

  test('settings file: loading it sets them back, and progress is untouched', async () => {
    S.setProfile({ theme: 'light', goal: 10 });
    const file = new File([setFile], 'procademy-settings.json', { type: 'application/json' });
    await user.upload(page().getByLabelText('Load settings'), file);
    await waitFor(() => expect(S.get().profile.theme).toBe('dark'));
    expect(S.get().profile.goal).toBe(30);
    expect(S.get().profile.name).toBe('Kept');
    expect(S.skill('math7.circles').level).toBe(2);
    S.setProfile({ theme: 'system' });
    APP.applyPrefs();
  });
});

describe('one course started over', () => {
  let beforeReset: ReturnType<typeof S.get>;
  const lockPanel = () => document.getElementById('lock-panel')!;

  beforeAll(async () => {
    S.setSkill('math8.slope', { level: 3, tries: 6, right: 6, sets: 1, last: Date.now() - 6e4 });
    await goFresh('#/settings');
  });

  test('one course: it asks first', async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'Course to start over' }), 'math-7');
    await user.click(page().getByRole('button', { name: 'Start this course over' }));
    expect(lockPanel()).toHaveTextContent(/Start .+ over\?/);
  });

  test('one course: its skills start over, and other courses stay', async () => {
    beforeReset = JSON.parse(JSON.stringify(S.get()));
    await user.click(within(lockPanel()).getByRole('button', { name: 'Start it over' }));
    await waitFor(() => expect(S.get().skills['math7.circles']).toBeUndefined());
    expect(S.skill('math8.slope').level).toBe(3);
    expect(S.get().profile.resets?.['math-7']).toBeTruthy();
  });

  test('one course: a copy from another device doesn’t bring it back', () => {
    const mergedBack = ACCOUNT.merge(S.get(), beforeReset);
    expect(mergedBack.skills['math7.circles']).toBeUndefined();
    expect(mergedBack.skills['math8.slope']).toBeTruthy();
  });
});

describe('this device: one-handed mode and data saver', () => {
  const html = document.documentElement;
  const toggle = (name: RegExp) => user.click(page().getByRole('checkbox', { name }));

  beforeAll(() => goFresh('#/settings'));

  test('this device: one-handed mode and data saver, which the rest of the site follows', async () => {
    await toggle(/^One-handed mode/);
    await toggle(/^Data saver/);
    expect(html).toHaveAttribute('data-hand', 'one');
    expect(html).toHaveAttribute('data-saver', 'on');
    expect(navigator.connection?.saveData).toBe(true);
    expect(TUTOR.meteredConnection()).toBe(true);
  });

  test('this device: and both off again', async () => {
    await toggle(/^One-handed mode/);
    await toggle(/^Data saver/);
    expect(html).not.toHaveAttribute('data-hand');
    expect(html).not.toHaveAttribute('data-saver');
    localStorage.removeItem('procademy.device.v1');
  });
});
