// Home for a learner: the card on how Procademy keeps track, Continue and the goal ring, the tip for the day, the
// first-week list, the Today card's extras (the weekly challenge, tomorrow, the problem of the day, a busy day, a
// rest day, homework and a test date), new skills, badges, the tutor box, What should I do now?, a parent's note,
// arranging Home, Continue at the very question a set was left on, the next step with nothing saved, and a tool's
// first tip. (Settings' Take the tour again needs a real layout: tests/e2e/scenarios/home/site-tour.e2e.ts.)
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers/index.ts';
import { answerCurrent, fresh, hasSession, next, session } from '../helpers/player.ts';
import { free } from '../helpers/stand-ins/tutor.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
const today = S.today();
const math7 = A.courseById('math-7')!;
const homeGo = () => main().querySelector<HTMLAnchorElement>('#home-go')!;
const todayCard = () => page().getByRole('region', { name: 'Today' });

beforeAll(async () => {
  S.reset();
  S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12', enrolled: ['math-7'], goal: 20 });
  S.setSkill('math7.add-negatives', {
    level: 2,
    tries: 7,
    right: 5,
    sets: 1,
    last: Date.now(),
    due: S.dayShift(today, 1),
  });
  S.touchRecent('math7.add-negatives');
  S.logEvent({ kind: 'practice', skill: 'math7.add-negatives', total: 7, right: 5 });
  S.get().days[today] = { q: 4, right: 3, pts: 45, sec: 360 };
  await fresh('#/');
});

describe('after the first set', () => {
  const levels = () => page().queryByRole('region', { name: 'How Procademy keeps track' });

  test('home: after the first set, one card on points, streaks, badges and levels', () => {
    expect(levels()).toHaveTextContent(/How Procademy keeps track/);
    expect(levels()).toHaveTextContent(/Points/);
    expect(levels()).toHaveTextContent(/Badges/);
    expect(levels()).toHaveTextContent(/Mastered/);
  });

  test('home: Got it puts it away', async () => {
    await user.click(within(levels()!).getByRole('button', { name: 'Got it' }));
    expect(levels()).not.toBeInTheDocument();
    expect(S.get().profile.levelsSeen).toBeTruthy();
  });

  test('home: Continue shows the course’s progress', () => {
    const bar = within(homeGo()).getByRole('img', { name: /7th grade math: \d+% mastered/ });
    expect(bar).toHaveClass('go-bar');
  });

  test('home: the time practiced today, by the goal ring', () => {
    const goal = page().getByRole('button', { name: /^Daily goal/ });
    expect(goal).toHaveTextContent(/6 min practiced/);
    expect(goal).toHaveTextContent(/about \d+ min left/);
  });

  test('home: one saved course is a single row, with nothing to drag', () => {
    const mine = main().querySelector('#my-courses');
    expect(mine).toHaveClass('one');
    expect(mine!.querySelectorAll('[data-drag]')).toHaveLength(0);
  });

  test('home: a tip for the day, one kind on school days and another at the weekend', () => {
    const tip = text(main().querySelector('.home-tip'));
    const wd = new Date(today + 'T12:00').getDay();
    expect(tip.length).toBeGreaterThan(20);
    expect(/weekend/i.test(tip)).toBe(wd === 0 || wd === 6);
  });

  test('home: a first-week list: practice, the tutor, a puzzle and a goal', () => {
    const fw = main().querySelector<HTMLElement>('#first-week')!;
    expect(fw).toBeInTheDocument();
    expect(within(fw).getAllByRole('listitem')).toHaveLength(4);
    expect(fw.querySelectorAll('li.done').length).toBeGreaterThanOrEqual(2);
    expect(within(fw).getByRole('link', { name: /tutor/ })).toHaveAttribute('href', '#/tutor');
  });

  test('home: the first-week list can be put away', async () => {
    await user.click(page().getByRole('button', { name: 'Hide the first-week list' }));
    expect(main().querySelector('#first-week')).not.toBeInTheDocument();
    expect(S.get().profile.firstWeekDone).toBeTruthy();
  });
});

describe('the Today card’s extras', () => {
  test('home: the weekly challenge’s status', () => {
    expect(main().querySelector('.today-wk')).toHaveTextContent(/This week’s challenge: not solved yet/);
  });

  test('home: … solved once it is', async () => {
    S.setProfile({ weekly: { [E.weekOf()]: { at: Date.now(), first: true } } });
    await fresh('#/');
    expect(main().querySelector('.today-wk')).toHaveTextContent(/This week’s challenge: solved/);
  });

  test('home: tomorrow isn’t previewed before today’s practice', () => {
    expect(main().querySelector('.today-tmr')).not.toBeInTheDocument();
  });

  test('home: after today’s practice, a look at tomorrow', async () => {
    S.get().days[today]!.daily = 1;
    S.setProfile({ pod: today });
    await fresh('#/');
    expect(main().querySelector('.today-tmr')).toHaveTextContent(/Tomorrow: 1 skill to review/);
  });

  test('home: the problem of the day, once solved, shows how it’s worked out', () => {
    const how = main().querySelector<HTMLElement>('.pod-how')!;
    expect(how.querySelector('.question')).toBeInTheDocument();
    expect(how.textContent).toMatch(/The answer is/);
    expect(how.querySelectorAll('.hint').length).toBeGreaterThanOrEqual(1);
  });

  test('home: one tap lowers today’s goal for a busy day', async () => {
    await user.click(page().getByRole('button', { name: /^Busy day\?/ }));
    expect(S.get().profile.goal).toBe(10);
    expect(S.get().profile.busy?.day).toBe(today);
    await waitFor(() => expect(todayCard()).toHaveTextContent(/Busy day: today’s goal is 10/));
  });

  test('home: the next day the goal is back', async () => {
    S.setProfile({ busy: { day: S.dayShift(today, -1), goal: 20 } });
    await fresh('#/');
    expect(S.get().profile.goal).toBe(20);
    expect(S.get().profile.busy).toBeFalsy();
  });

  test('home: a weekly rest day keeps the streak going', async () => {
    const restDay = new Date(S.dayShift(today, -2) + 'T12:00').getDay();
    const what = within(todayCard()).getAllByRole('button', { name: 'What is this?' })[0]!;
    await user.click(what);
    await user.selectOptions(page().getByRole('combobox', { name: /A rest day each week/ }), String(restDay));
    S.get().days[S.dayShift(today, -1)] = { q: 5, right: 5, pts: 0 };
    S.get().days[S.dayShift(today, -3)] = { q: 5, right: 5, pts: 0 };
    delete S.get().days[S.dayShift(today, -2)];
    expect(S.get().profile.restDay).toBe(restDay);
    expect(S.streak().days).toBe(3);
  });

  test('home: without it, a missed day ends the streak', () => {
    S.setProfile({ restDay: null });
    expect(S.streak().days).toBe(2);
  });
});

describe('homework due, and a test date, from Home', () => {
  const plans = () => main().querySelector('.today-plan');
  beforeAll(() => fresh('#/'));

  test('home: a homework due date, shown until it’s due', async () => {
    await user.click(page().getByRole('button', { name: /Homework due date/ }));
    const form = within(main().querySelector<HTMLElement>('#hw-form')!);
    await typeInto(form.getByLabelText('What’s due'), 'Problems 1 to 10');
    await typeInto(form.getByLabelText('Due'), S.dayShift(today, 1));
    await user.click(form.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(plans()).toHaveTextContent(/Homework due tomorrow: Problems 1 to 10/));
    expect(S.get().profile.homework?.due).toBe(S.dayShift(today, 1));
  });

  test('home: a test date added from Home makes a test prep plan', async () => {
    await user.click(page().getByRole('button', { name: /Test date/ }));
    const form = within(main().querySelector<HTMLElement>('#test-form')!);
    await user.selectOptions(form.getByRole('combobox', { name: 'Book' }), 'cc2');
    await user.selectOptions(form.getByRole('combobox', { name: 'Chapter' }), '3');
    await typeInto(form.getByLabelText('Test date'), S.dayShift(today, 6));
    await user.click(form.getByRole('button', { name: 'Make a plan' }));
    await waitFor(() => expect(S.get().profile.prep?.ch).toBe(3));
    expect(page().getByRole('heading', { name: 'Next assignment' }).parentElement).toHaveTextContent(
      'Problems 1 to 10',
    );
    expect(S.get().profile.prep?.book).toBe('cc2');
    expect(S.get().profile.prep?.ch).toBe(3);
    expect(plans()).toHaveTextContent(/chapter 3 test/i);
  });

  test('home: homework can be marked handed in', async () => {
    await user.click(main().querySelector<HTMLElement>('#hw-clear')!);
    expect(S.get().profile.homework).toBeFalsy();
  });
});

describe('new skills, badges, good days and the tutor box', () => {
  test('home: skills new in a saved course are noted', async () => {
    S.setProfile({ courseSeen: { 'math-7': A.courseSkills(math7).slice(1) } });
    await fresh('#/');
    const first = A.stripTags(A.skills[A.courseSkills(math7)[0]!]!.title);
    expect(text(main().querySelector('#new-in'))).toContain(first);
  });

  test('home: … until Got it', async () => {
    await user.click(within(main().querySelector<HTMLElement>('#new-in')!).getByRole('button', { name: 'Got it' }));
    expect(main().querySelector('#new-in')).not.toBeInTheDocument();
    expect((S.get().profile.courseSeen as Record<string, string[]>)['math-7']).toHaveLength(
      A.courseSkills(math7).length,
    );
  });

  test('home: the latest badges, linking to the badges on Progress', async () => {
    S.earnBadges(['first', 'streak3']);
    await fresh('#/');
    const earned = Object.keys(S.get().badges).length;
    const tile = main().querySelector<HTMLElement>('.badge-tile')!;
    expect(tile.querySelectorAll('.mini-medal')).toHaveLength(Math.min(4, earned));
    expect(earned).toBeGreaterThanOrEqual(2);
    expect(tile).toHaveAttribute('href', '#/progress');
    expect(tile).toHaveAttribute('data-to-badges');
  });

  test('home: a gentle note after three good days', async () => {
    for (const k of [-2, -1, 0]) S.get().days[S.dayShift(today, k)] = { q: 25, right: 20, pts: 0 };
    await fresh('#/');
    expect(main().querySelector('.home-hello')).toHaveTextContent(/on a roll: three good days in a row/);
  });

  test('home: submitting the tutor box opens a new conversation on the tutor page', async () => {
    free();
    const fetch = vi
      .spyOn(TUTOR, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'A ratio compares two quantities.' } }] }));
    try {
      const box = page().getByRole('textbox', { name: 'Ask the tutor' });
      const form = within(box.closest('form')!);
      await typeInto(box, 'What is a ratio?');
      await user.click(form.getByRole('button', { name: 'Ask the tutor' }));
      await waitFor(() => {
        expect(location.hash).toMatch(/^#\/tutor\//);
        expect(main().querySelector('.ai-msg.user')).toHaveTextContent('What is a ratio?');
        expect(main().querySelector('.ai-msg.bot')).toHaveTextContent('A ratio compares two quantities.');
        expect(page().getByRole('button', { name: 'History' })).toHaveAttribute('aria-expanded', 'false');
      });
    } finally {
      fetch.mockRestore();
    }
  });

  test('home: the tutor box is the tutor page’s own: Enter asks, with how the tutor explains picked in the box', async () => {
    free();
    const fetch = vi
      .spyOn(TUTOR, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'Parts of a whole.' } }] }));
    try {
      await go('#/');
      const box = page().getByRole('textbox', { name: 'Ask the tutor' });
      const form = within(box.closest('form')!);
      const how = form.getByRole('combobox', { name: 'How the tutor explains' });
      expect(how).toHaveValue('explain');
      await user.selectOptions(how, 'short');
      await typeInto(box, 'What is a fraction?');
      await user.type(box, '{Enter}');
      await waitFor(() => {
        expect(location.hash).toMatch(/^#\/tutor\//);
        expect(main().querySelector('.ai-msg.user')).toHaveTextContent('What is a fraction?');
        expect(main().querySelector<HTMLSelectElement>('#ai-mode')).toHaveValue('short');
      });
    } finally {
      fetch.mockRestore();
    }
  });

  test('home: + in the tutor box opens the Tutor’s own add menu right on Home', async () => {
    free();
    const fetch = vi.spyOn(TUTOR, 'fetch');
    try {
      await go('#/');
      const box = page().getByRole('textbox', { name: 'Ask the tutor' });
      const form = within(box.closest('form')!);
      await typeInto(box, 'Is my answer right?');
      const plus = form.getByRole('button', { name: 'Add to your question' });
      expect(plus).toHaveAttribute('popovertarget', 'home-ask-add-menu');
      expect(plus).toHaveAttribute('aria-expanded', 'false');
      const menu = main().querySelector<HTMLElement>('#home-ask-add-menu')!;
      expect(menu).toHaveAttribute('popover');
      expect([...menu.querySelectorAll('.ai-add-option')].map((item) => item.textContent?.trim())).toEqual([
        'Upload files',
        'Take a photo',
        'Canvas',
        'Guided learning',
      ]);
      expect(main().querySelector('#home-ask-canvas-dialog')).toBeInTheDocument();
      await user.click(plus);
      expect(location.hash).toBe('#/');
      expect(box).toHaveValue('Is my answer right?');
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });

  /** add a file in Home's tutor box, and wait until it has been read */
  const addOnHome = async (file: File) => {
    await user.upload(main().querySelector<HTMLInputElement>('#home-ask-file')!, file);
    const tray = main().querySelector<HTMLElement>('#home-ask-tray')!;
    await waitFor(() => expect(tray.querySelector('.tray-item')).toBeInTheDocument());
    await expect
      .poll(() => [...tray.querySelectorAll('.tray-state')].some((s) => s.textContent!.trim()), { timeout: 3000 })
      .toBe(false);
    return tray;
  };

  test('home: a file added with + waits in the box, then goes with the question to the tutor page', async () => {
    free();
    const fetch = vi
      .spyOn(TUTOR, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'Apples are the most popular.' } }] }));
    try {
      await go('#/');
      const tray = await addOnHome(new File(['fruit,count\nApples,5\nBananas,3'], 'fruit.csv', { type: 'text/csv' }));
      expect(tray).toBeVisible();
      expect(tray).toHaveTextContent('fruit.csv');
      expect(location.hash).toBe('#/');
      const box = page().getByRole('textbox', { name: 'Ask the tutor' });
      await typeInto(box, 'Which fruit is the favorite?');
      await user.click(within(box.closest('form')!).getByRole('button', { name: 'Ask the tutor' }));
      await waitFor(() => {
        expect(location.hash).toMatch(/^#\/tutor\//);
        expect(main().querySelector('.ai-msg.user')).toHaveTextContent('Which fruit is the favorite?');
        expect(main().querySelector('.ai-msg.user')).toHaveTextContent('fruit.csv');
        expect(main().querySelector('.ai-msg.bot')).toHaveTextContent('Apples are the most popular.');
      });
      expect(fetch.mock.calls.some(([, init]) => String(init?.body).includes('Bananas'))).toBe(true);
      expect(main().querySelector('#ai-tray')).not.toBeVisible();
    } finally {
      fetch.mockRestore();
    }
  });

  test('home: a file alone can be asked about from Home', async () => {
    free();
    const fetch = vi
      .spyOn(TUTOR, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'This is a list of fruit.' } }] }));
    try {
      await go('#/');
      await addOnHome(new File(['Apples\nBananas'], 'list.txt', { type: 'text/plain' }));
      await user.click(page().getByRole('button', { name: 'Ask the tutor' }));
      await waitFor(() => {
        expect(location.hash).toMatch(/^#\/tutor\//);
        expect(main().querySelector('.ai-msg.user')).toHaveTextContent('list.txt');
        expect(main().querySelector('.ai-msg.bot')).toHaveTextContent('This is a list of fruit.');
      });
    } finally {
      fetch.mockRestore();
    }
  });
});

describe('what should I do now?', () => {
  const pick = () => main().querySelector<HTMLElement>('#now-pick')!;

  test('home: What should I do now? picks the best next thing, and says why', async () => {
    S.addMissed('math7.circles', 'w1');
    S.setProfile({ prep: null });
    await fresh('#/');
    await user.click(page().getByRole('button', { name: 'What should I do now?' }));
    expect(pick()).toBeVisible();
    expect(pick()).toHaveTextContent(/Fix 1 mistake/);
    expect(within(pick()).getAllByRole('link')[0]).toHaveAttribute('href', '#/review');
  });

  test('home: Something else offers the next best', async () => {
    const first = text(pick().querySelector('b'));
    await user.click(within(pick()).getByRole('button', { name: 'Something else' }));
    expect(text(pick().querySelector('b'))).not.toBe(first);
  });
});

test('home: a reply to a parent’s note is kept with it', async () => {
  S.setProfile({ parentNote: { text: 'Ten minutes before dinner?', by: 'Dad', t: Date.now(), seen: false } });
  await fresh('#/');
  await user.click(
    within(page().getByRole('region', { name: 'From a parent' })).getByRole('button', { name: /^Will do/ }),
  );
  const note = S.get().profile.parentNote!;
  expect(note.seen).toBeTruthy();
  expect(note.reply?.text).toBe('Will do.');
  expect(main().querySelector('.ps-note')).not.toBeInTheDocument();
});

describe('arrange Home: move, hide, a short phone Home, and back', () => {
  const panel = () => page().getByRole('region', { name: 'Arrange Home' });
  /** a section's row in the panel */
  const row = (name: string) => within(within(panel()).getByText(name, { selector: '.arr-name' }).closest('li')!);
  const layout = () => S.get().profile.homeLayout as { order: string[]; hidden: string[] };

  test('arrange: every Home section listed, with the focus in the panel', async () => {
    await user.click(page().getByRole('button', { name: 'Arrange Home' }));
    expect(panel().querySelectorAll('[data-k]')).toHaveLength(6);
    expect(panel()).toContainElement(document.activeElement as HTMLElement);
  });

  test('arrange: a section moves down', async () => {
    await user.click(within(panel()).getByRole('button', { name: 'Move Today down' }));
    expect(layout().order.slice(0, 2).join()).toBe('tiles,today');
    expect(main().querySelector<HTMLElement>('.home-sec')!.dataset.sec).toBe('tiles');
  });

  test('arrange: a section can be hidden', async () => {
    await user.click(row('My courses').getByRole('checkbox', { name: 'Show' }));
    expect(main().querySelector('#my-courses')).not.toBeInTheDocument();
    expect(layout().hidden).toContain('courses');
  });

  test('arrange: a short Home for phones, with the rest one tap away', async () => {
    await user.click(within(panel()).getByRole('checkbox', { name: /A short Home on a phone/ }));
    expect(main().querySelector('.home-body.home-compact')).toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Show all of Home' })).toBeInTheDocument();
  });

  test('arrange: back to the usual order', async () => {
    await user.click(within(panel()).getByRole('button', { name: 'Back to the usual order' }));
    expect(layout().order[0]).toBe('today');
    expect(layout().hidden).toHaveLength(0);
    expect(main().querySelector('#my-courses')).toBeInTheDocument();
    await user.click(within(panel()).getByRole('button', { name: 'Done' }));
    S.setProfile({ homeLayout: null });
  });
});

describe('Continue: back to the very question a set was left on', () => {
  test('continue: a set left halfway is offered, at its question', async () => {
    await go('#/practice/math7.circles');
    for (let k = 0; k < 2; k++) {
      await answerCurrent(true);
      await next();
    }
    await go('#/');
    expect(S.get().profile.lastSet?.key).toBe('#/practice/math7.circles');
    expect(homeGo()).toHaveAttribute('href', '#/practice/math7.circles');
    expect(homeGo()).toHaveTextContent(/question 3 of 7/);
  });

  test('continue: it opens at that very question', async () => {
    await user.click(homeGo());
    await waitFor(() => {
      expect(hasSession()).toBe(true);
      expect(main().querySelector('#resume')).not.toBeInTheDocument();
      expect(main().querySelector('#check')).toBeInTheDocument();
    });
    expect(session().i).toBe(2);
    expect(session().results[0]?.done).toBeTruthy();
    expect(main().querySelector('.resume-card')).not.toBeInTheDocument();
  });
});

describe('no course yet: the next step is one tap', () => {
  test('home: with no course saved, the grade’s course is one tap away', async () => {
    S.setProfile({ enrolled: [] });
    await fresh('#/');
    expect(page().getByRole('button', { name: 'Save 7th grade math' })).toHaveAttribute('data-course', 'math-7');
  });

  test('home: … and saved with it', async () => {
    await user.click(page().getByRole('button', { name: 'Save 7th grade math' }));
    expect(S.get().profile.enrolled).toContain('math-7');
  });

  test('home: with no grade either, choosing it saves its course', async () => {
    S.setProfile({ enrolled: [], grade: null });
    await fresh('#/');
    await user.selectOptions(page().getByRole('combobox', { name: 'Your grade' }), '5');
    await user.click(main().querySelector<HTMLElement>('#save-grade')!);
    expect(S.get().profile.grade).toBe(5);
    expect(S.get().profile.enrolled).toContain('math-5');
  });
});

describe('a tip the first time a tool opens', () => {
  const tip = () => page().queryByRole('complementary', { name: 'Tip' });

  test('tools: a short tip the first time a tool opens', async () => {
    S.setProfile({ tipsSeen: {} });
    await go('#/numbers');
    await waitFor(() => expect(tip()).toBeInTheDocument());
    expect(tip()).toHaveTextContent(/Tip:/);
    expect(S.get().profile.tipsSeen?.numbers).toBeTruthy();
  });

  test('tools: … and only the first time', async () => {
    await go('#/');
    await go('#/numbers');
    await tick(); // a tip is put in on the turn after the page is drawn
    expect(tip()).not.toBeInTheDocument();
  });
});
