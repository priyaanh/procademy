// Access and speed: what screen readers hear (right and wrong, an error in a tool, a quiz that runs out of time), the
// skip links, Settings' Reading and access and This device cards, lessons in simpler words, time limits, the study
// timer's end, Help's accessibility pages, the tab order and the drawings' descriptions, the problem log, an update
// that waits for the end of a set, progress that can't be read and storage that's full, and the tutor's answers kept
// for when it is offline. (How fractions are read, the spacing, the ruler, a set's dots, the chart colors, worksheet
// drawing and the read-aloud caption need a real browser: tests/e2e/scenarios/access/access-and-speed.e2e.ts.)
import { screen, waitFor, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const html = document.documentElement;
type Session = ReturnType<typeof ENGINE.start>;
/** the practice set the page has under way (the player keeps it on the page's element) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session!;
/** what the app last said to screen readers, in its own live region */
const said = () => document.getElementById('sr-say')?.textContent ?? '';
/** type an answer in practice and press Check */
async function answerWith(value: string) {
  await typeInto(page().getByRole('textbox', { name: 'Your answer' }), value);
  await user.click(page().getByRole('button', { name: 'Check' }));
}

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, enrolled: ['math-7'] });
});
afterAll(() => S.reset());

describe('right and wrong are said, once', () => {
  beforeAll(async () => {
    await go('#/practice/math7.add-negatives');
    // the page's name is said first; then the learner takes a moment over the question (an answer is said only once a
    // page has been open a moment)
    await waitFor(() => expect(said()).toMatch(/^Practice: Adding negative numbers/));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 500);
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  test('screen readers: a wrong answer is said once, and the redrawn region stays quiet', async () => {
    const q = session().items[session().i]!.q;
    await answerWith(String((q.answer as number) + 7));
    await waitFor(() => expect(said()).toMatch(/^Not quite/));
    expect(document.getElementById('feedback')).toHaveAttribute('aria-live', 'off');
  });

  test('screen readers: a right answer is said', async () => {
    await answerWith(String(session().items[session().i]!.q.answer));
    await waitFor(() => expect(said()).toMatch(/^Correct\./));
  });
});

describe('skip links: Skip to content stays on the page; Skip to the answer appears in practice', () => {
  const skipToContent = () => screen.getByRole('link', { name: 'Skip to content' });
  /** by its words: hidden, it has no name to find it by */
  const skipToAnswer = () => screen.getByText('Skip to the answer');

  test('skip links: Skip to the answer is offered in practice', async () => {
    await go('#/practice/math7.add-negatives');
    skipToContent().focus();
    expect(skipToAnswer()).toBeVisible();
  });

  test('skip links: Skip to the answer goes straight to the answer box', async () => {
    await user.click(skipToAnswer());
    expect(page().getByRole('textbox', { name: 'Your answer' })).toHaveFocus();
  });

  test('skip links: Skip to content moves to the page instead of opening a page called main', async () => {
    const before = location.hash;
    await user.click(skipToContent());
    expect(location.hash).toBe(before);
    expect(main()).toHaveFocus();
  });

  test('skip links: no answer link where there is no answer box', async () => {
    await go('#/courses');
    skipToContent().focus();
    expect(skipToAnswer()).not.toBeVisible();
  });
});

test('screen readers: an error message in a tool is said', async () => {
  await go('#/numbers');
  await typeInto(page().getByRole('textbox', { name: 'Numbers' }), '0');
  await user.click(page().getByRole('button', { name: 'Explore' }));
  const error = await page().findByText(/^Use whole numbers from 1 to/);
  await waitFor(() => expect(said()).toBe(error.textContent), { timeout: 3000 });
});

describe('Settings: Reading and access, and This device', () => {
  test('settings: Reading and access sits after Look, and This device (with Speed and storage) is there too', async () => {
    await go('#/settings');
    await page().findByRole('heading', { name: 'Reading and access' });
    const cards = page()
      .getAllByRole('heading', { level: 2 })
      .map((h) => text(h));
    expect(cards.indexOf('Reading and access')).toBe(cards.indexOf('Look') + 1);
    expect(cards).toContain('This device');
    expect(
      within(document.getElementById('set-device')!).getByRole('heading', { name: 'Speed and storage' }),
    ).toBeInTheDocument();
  });

  test('reading: and each one turns off again', async () => {
    const spacing = (name: string, choice: string) =>
      within(page().getByRole('radiogroup', { name })).getByRole('radio', { name: choice });
    const extras = [/^Fewer extras on screen/, /^Bigger focus outline/, /^Reading ruler/].map((name) =>
      page().getByRole('checkbox', { name }),
    );
    // each one on, as a learner would choose them
    await user.click(spacing('Line spacing', 'More'));
    await user.click(spacing('Word spacing', 'Most'));
    for (const box of extras) await user.click(box);
    // and each one off again
    for (const box of extras) await user.click(box);
    await user.click(spacing('Line spacing', 'Normal'));
    await user.click(spacing('Word spacing', 'Normal'));
    expect(html).not.toHaveAttribute('data-clutter');
    expect(html).not.toHaveAttribute('data-focus');
    expect(document.querySelector('.reading-ruler')).not.toBeInTheDocument();
    expect(html).not.toHaveAttribute('data-lines');
    expect(html).not.toHaveAttribute('data-words');
    expect(S.get().profile.calm).toBeFalsy();
  });

  test('settings: the cards come back when Settings draws itself again', async () => {
    S.setProfile({ easyRead: true });
    VIEWS.settings(main());
    await waitFor(() => {
      expect(page().getByRole('heading', { name: 'Reading and access' })).toBeInTheDocument();
      expect(page().getByRole('heading', { name: 'Speed and storage' })).toBeInTheDocument();
    });
    S.setProfile({ easyRead: false });
  });
});

test('reading: lessons in simpler words give a hard word a short meaning', async () => {
  const lesson = Object.keys(A.skills).find(
    (id) => A.whereIs(id) && /\bdenominator\b/.test(A.skills[id]!.learn || '') && !A.skills[id]!.learnEs,
  );
  expect(lesson).toBeDefined();
  S.setProfile({ simpleWords: true });
  await go(`#/skill/${lesson}`);
  await waitFor(() => expect(main().querySelector('.learn-body')).toHaveTextContent(/the bottom number/));
  S.setProfile({ simpleWords: null });
  await go(`#/skill/${lesson}`);
  expect(main().querySelector('.learn-body')).not.toHaveTextContent(/the bottom number/);
});

describe('time limits: more time, or none', () => {
  afterEach(() => S.setProfile({ timeLimits: null }));

  test('time limits: as set by default', () => {
    expect(S.timeLimit(300000)).toBe(300000);
  });

  test('time limits: more time is half as much again', () => {
    S.setProfile({ timeLimits: 'more' });
    expect(S.timeLimit(300000)).toBe(450000);
  });

  test('time limits: turned off, the warm-up has no countdown', async () => {
    S.setProfile({ timeLimits: 'off' });
    await go('#/warmup');
    expect(page().queryByRole('timer', { name: 'Time left' })).not.toBeInTheDocument();
    S.setProfile({ timeLimits: null });
    await go('#/warmup');
    expect(page().getByRole('timer', { name: 'Time left' })).toBeInTheDocument();
  });

  test('time limits: a quiz running out of time is said to screen readers as well as shown', async () => {
    const short = vi.spyOn(S, 'timeLimit').mockReturnValue(1200);
    try {
      await go('#/quiz/math-7/negatives-add');
      await waitFor(() => expect(said()).toMatch(/^Time’s up/), { timeout: 4000 });
    } finally {
      short.mockRestore();
    }
    expect(main().querySelector('.sum-extra')).toBeInTheDocument();
  });
});

test('timer: its end is shown as well as heard, until it is put away', async () => {
  const key = 'procademy.timer.v1';
  S.setProfile({ quiet: { from: 0, to: 24 } }); // quiet hours all day: no chime
  localStorage.setItem(
    key,
    JSON.stringify({ phase: 'focus', ends: Date.now() - 10, left: null, focus: 25, brk: 5, rounds: 0, day: S.today() }),
  );
  const note = await waitFor(
    () => {
      const shown = screen.queryAllByRole('alert').find((a) => /break/.test(a.textContent ?? ''));
      expect(shown).toBeDefined();
      return shown!;
    },
    { timeout: 3000 },
  );
  await user.click(within(note).getByRole('button', { name: 'OK' }));
  localStorage.removeItem(key);
  S.setProfile({ quiet: undefined });
});

describe('help: a keyboard guide, an accessibility statement and what to do when something goes wrong', () => {
  test('help: keyboard, accessibility and trouble articles, in full rows of three', () => {
    for (const id of ['keyboard', 'access', 'trouble'])
      expect(
        HELP.ARTICLES.some((a) => a[0] === id),
        id,
      ).toBe(true);
    expect(HELP.ARTICLES.length % 3).toBe(0);
  });

  test('help: the accessibility statement page', async () => {
    await go('#/help/access');
    expect(main()).toHaveTextContent(/WCAG/);
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/^Accessibility$/);
  });
});

test('focus order: no element jumps the tab order on the main pages', async () => {
  for (const address of ['#/', '#/settings', '#/practice/math7.circles', '#/progress', '#/tools']) {
    await go(address);
    const jumps = [...main().querySelectorAll<HTMLElement>('[tabindex]')].filter((el) => el.tabIndex > 0);
    expect(jumps, address).toHaveLength(0);
  }
});

test('drawings: every drawing in a question has a text description', () => {
  const box = document.createElement('div'),
    unlabeled: string[] = [];
  for (const id of Object.keys(A.skills)) {
    if (!A.whereIs(id)) continue;
    let q: ReturnType<typeof A.question>;
    try {
      q = A.question(id, 'acc-1');
    } catch {
      continue;
    }
    box.innerHTML = q.prompt;
    box.querySelectorAll('svg').forEach((drawing) => {
      const described =
        drawing.getAttribute('role') === 'img' &&
        (drawing.getAttribute('aria-label') || drawing.querySelector('title'));
      if (!drawing.parentElement!.closest('svg') && drawing.getAttribute('aria-hidden') !== 'true' && !described)
        unlabeled.push(id);
    });
  }
  expect(unlabeled).toEqual([]);
});

describe('the problem log, the speed readout, and This device', () => {
  const PK = 'procademy.problems.v1';
  const deviceCard = () => within(document.getElementById('device-card')!);
  /** the file the app last saved (its own record, for the tests: a saved file shows nowhere on the page) */
  const lastFile = () => APP._lastFile;
  beforeAll(() => localStorage.removeItem(PK));
  afterAll(() => localStorage.removeItem(PK));

  test('problem log: kept on this device, repeats counted, with the browser named', () => {
    APP.logProblem!('error', 'A test problem', 'lib/x.js:1');
    APP.logProblem!('error', 'A test problem', 'lib/x.js:1');
    const log = APP.problemText!();
    expect(log).toMatch(/A test problem/);
    expect(log).toMatch(/2 times/);
    expect(log).toMatch(/Browser:/);
  });

  test('problem log: saved as a file to send', async () => {
    await go('#/settings');
    APP._lastFile = null;
    await user.click(await deviceCard().findByRole('button', { name: 'Save as a file' }));
    expect(lastFile()?.name).toMatch(/^procademy-problems-\d{4}-\d\d-\d\d\.txt$/);
    expect(lastFile()?.text).toMatch(/A test problem/);
  });

  test('This device: how quickly Procademy started, and what it keeps', () => {
    expect(deviceCard().getByText(/^Ready \d/)).toBeInTheDocument();
    expect(deviceCard().getByText(/Procademy keeps/)).toBeInTheDocument();
  });

  test('problem log: cleared', async () => {
    await user.click(deviceCard().getByRole('button', { name: 'Clear' }));
    expect(localStorage.getItem(PK)).toBeNull();
    expect(deviceCard().getByText(/No problems/)).toBeInTheDocument();
  });
});

test('updates: an update waits while a practice set is under way, and shows once it is left', async () => {
  await go('#/practice/math7.add-negatives');
  let ran = false;
  APP.whenFree!(() => {
    ran = true;
  });
  expect(APP.inSet!()).toBe(true);
  expect(ran).toBe(false);
  await go('#/courses');
  await waitFor(() => expect(ran).toBe(true));
});

describe('damaged progress goes back to the newest copy; storage that is full says so and makes room', () => {
  const fullWords = /new progress isn’t being saved/;
  afterAll(() => {
    S.useMemory(true);
    S.reset();
    S.setProfile({ welcomed: true });
    document.getElementById('recover-note')?.remove();
  });

  test('storage: progress that can’t be read goes back to the newest copy, and the damaged text is kept aside', () => {
    S.useMemory(true, {
      seed: {
        'procademy.v1': '{"skills":{"math7.circles":{"lev',
        'procademy.backup.v1': JSON.stringify([
          {
            t: Date.UTC(2026, 10, 5, 12),
            data: JSON.stringify({ skills: { 'math7.circles': { level: 3, tries: 5, right: 5 } }, points: 40 }),
          },
        ]),
      },
    });
    expect(S.skill('math7.circles').level).toBe(3);
    expect(S.get().points).toBe(40);
    expect(S.recovered()?.from).toBeTruthy();
    expect(S.damaged()).not.toBeNull();
    expect(S.damaged()!.text).toMatch(/"lev$/);
  });

  test('storage: with no copy, it starts fresh instead of breaking', () => {
    S.useMemory(true, { seed: { 'procademy.v1': 'not json' } });
    expect(S.get().points).toBe(0);
    expect(S.recovered()).not.toBeNull();
    expect(S.recovered()!.from).toBe(0);
  });

  test('storage: room to spare at first', () => {
    S.useMemory(true, {
      limit: 6000,
      seed: { 'procademy.speed.v1': 'x'.repeat(1500), 'procademy.problems.v1': 'y'.repeat(1500) },
    });
    S.setProfile({ name: 'Room' });
    expect(S.isFull()).toBe(false);
    expect(S.usage().some((u) => u.spare)).toBe(true);
  });

  test('storage: when it fills up, what Procademy can rebuild makes room first', () => {
    S.setProfile({ note: 'n'.repeat(3000) });
    expect(S.isFull()).toBe(false);
    expect(S.usage().some((u) => u.spare)).toBe(false);
    expect(S.get().profile.note).toHaveLength(3000);
  });

  test('storage: when nothing more can go, the page says progress isn’t being saved', () => {
    S.setProfile({ note: 'n'.repeat(7000) });
    expect(S.isFull()).toBe(true);
    expect(screen.getByText(fullWords).closest('[role="alert"]')).toBeInTheDocument();
  });

  test('storage: and once there is room again, the message goes', () => {
    S.setProfile({ note: '' });
    expect(S.isFull()).toBe(false);
    expect(screen.queryByText(fullWords)).not.toBeInTheDocument();
  });

  test('storage: Free up space clears what Procademy can rebuild', () => {
    S.useMemory(true, { seed: { 'procademy.tutorcache.v1': '{}', 'procademy.recentpages.v1.l2': '[]' } });
    expect(S.freeUp()).toBeGreaterThan(0);
    expect(S.usage()).toHaveLength(0);
  });
});

describe('the tutor’s answer to a question asked before, when it can’t reach the internet', () => {
  type History = Parameters<typeof TUTOR.ask>[0];

  test('tutor: an answer given before is there again offline', async () => {
    expect((TUTOR.ask as typeof TUTOR.ask & { __kept?: boolean }).__kept).toBe(true);
    const kept = APP._tutorKept!,
      history: History = [{ role: 'user', content: 'What is a ratio?' }];
    localStorage.removeItem(kept.name());
    kept.put(kept.key(history, {})!, 'A ratio compares two amounts.');
    let streamed = '',
      got = '';
    const offline = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    try {
      got = await TUTOR.ask(history, {}, (t: string) => {
        streamed = t;
      });
    } finally {
      offline.mockRestore();
    }
    expect(got).toMatch(/^A ratio compares two amounts\./);
    expect(got).toMatch(/asked this before/);
    expect(streamed).toBe(got);
    expect(navigator.onLine).not.toBe(false);
    localStorage.removeItem(kept.name());
  });

  test('tutor: follow-ups in a chat aren’t kept (they depend on the chat)', () => {
    const chat: History = [
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello' },
      { role: 'user', content: 'More' },
    ];
    expect(APP._tutorKept!.key(chat, {})).toBeNull();
  });
});
