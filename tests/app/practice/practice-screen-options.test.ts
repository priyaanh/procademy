// The practice screen's options: a timer, focus mode, going on by itself and flagging a question, then the summary;
// 5, 7 or 10 questions, a perfect set, Next skill leading after a good set, and hints read aloud. How focus mode
// looks (the menus hidden) needs real CSS: it is in tests/e2e/scenarios/practice/practice-screen-by-hand.e2e.ts.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers/index.ts';
import { answerCurrent, byId, clearDevicePrefs, fresh, next, session } from '../helpers/player.ts';

const S = STORE;
const sid = 'math7.add-negatives';
const focusMode = () => document.documentElement.classList.contains('pc-focus');
/** an option in the Settings menu, by its name */
const option = (name: RegExp) =>
  within(page().getByRole('group', { name: 'Practice settings', hidden: true })).getByRole('checkbox', {
    name,
    hidden: true,
  });

beforeAll(() => {
  clearDevicePrefs();
  S.reset();
  S.setProfile({ welcomed: true });
});
afterAll(() => {
  clearDevicePrefs();
  S.reset();
});

describe('options: a timer, focus mode, going on by itself; flagging', () => {
  beforeAll(() => fresh(`#/practice/${sid}`));

  test('options: sound, a timer, going on by itself and focus mode, folded into one menu', async () => {
    await user.click(page().getByRole('button', { name: 'Settings' }));
    expect(page().getByRole('group', { name: 'Practice settings' })).toBeVisible();
    expect(option(/^Sound/)).not.toBeChecked();
  });

  test('settings: Close the settings shuts it, and the focus goes back to Settings', async () => {
    const settings = page().getByRole('button', { name: 'Settings' });
    await user.click(page().getByRole('button', { name: 'Close the settings' }));
    expect(byId('opts-panel')).not.toBeVisible();
    expect(settings).toHaveAttribute('aria-expanded', 'false');
    expect(settings).toHaveFocus();
    await user.click(settings);
  });

  test('timer: an on-screen timer for the set', async () => {
    // focus mode on first, as the suite had it (how it looks is checked in Playwright)
    await user.click(option(/^Focus mode/));
    await user.click(option(/^Timer/));
    expect(S.get().profile.player!.timer).toBe(true);
    expect(page().getByRole('timer', { name: 'Time so far' })).toHaveTextContent(/0:0\d/);
  });

  test('flag: what’s wrong with the question, with a note', async () => {
    await user.click(option(/^Go on by itself/));
    await user.click(page().getByRole('button', { name: 'Flag this question' }));
    expect(byId('flag-box')).toBeInTheDocument();
    expect(within(byId('flag-why')!).getAllByRole('radio')).toHaveLength(3);
  });

  test('flag: kept with the learner’s progress, and the question shows as flagged', async () => {
    await user.click(within(byId('flag-why')!).getByRole('radio', { name: 'The answer looks wrong' }));
    await typeInto(byId('flag-note')!, 'I think 3 is right');
    await user.click(byId('flag-save')!);
    const fl0 = S.get().profile.flagged![0]!;
    expect(fl0.why).toBe('answer');
    expect(fl0.note).toBe('I think 3 is right');
    expect(fl0.skill).toBe(sid);
    expect(byId('flag-btn')).toHaveAttribute('aria-pressed', 'true');
    expect(byId('flag-box')).not.toBeInTheDocument();
  });

  test('go on by itself: after a right answer the Next button fills', async () => {
    await answerCurrent(true);
    expect(byId('next')).toHaveClass('auto-go');
  });

  test('go on by itself: the next question comes up', async () => {
    await waitFor(() => expect(session().i).toBe(1), { timeout: 3000 });
  });

  test('go on by itself: a tap first keeps the answer on screen', async () => {
    // time moves on its own (Testing Library waits a real moment after each event), and 2.1 s are skipped at once
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    try {
      await answerCurrent(true);
      await user.pointer({ keys: '[MouseLeft]', target: main().querySelector<HTMLElement>('.feedback')! });
      vi.advanceTimersByTime(2100);
    } finally {
      vi.useRealTimers();
    }
    expect(session().i).toBe(1);
    expect(main().querySelector('#next.auto-go')).not.toBeInTheDocument();
  });

  test('summary: the time, the longest streak, the flagged question, and the menus back', async () => {
    // the fifth question wrong, then "I don't know"; every other one right
    for (let k = 0; k < 16 && !main().querySelector('.summary'); k++) {
      if (byId('next')) await next();
      else if (main().querySelector('.feedback.bad') && byId('giveup')) await user.click(byId('giveup')!);
      else await answerCurrent(session().i !== 4);
    }
    const what = main().querySelector('.summary .what');
    expect(main().querySelector('.summary')).toBeInTheDocument();
    expect(what).toHaveTextContent(/Time: \d+:\d\d/);
    expect(what).toHaveTextContent(/Longest streak: 4 in a row/);
    expect(main().querySelector('.sum-flags')).toBeInTheDocument();
    expect(focusMode()).toBe(false);
  });

  test('focus mode: off the practice screen the menus are always there', async () => {
    await go('#/');
    expect(focusMode()).toBe(false);
  });
});

describe('5, 7 or 10 questions, chosen at the first question; a perfect set; Next skill leads after a good set', () => {
  const length = (n: number) =>
    within(page().getByRole('radiogroup', { name: 'Questions' })).getByRole('radio', { name: String(n) });
  beforeAll(async () => {
    S.reset();
    S.setProfile({ welcomed: true });
    await fresh(`#/practice/${sid}`);
  });

  test('set length: 5, 7 or 10, chosen in Settings before the first answer', async () => {
    await user.click(page().getByRole('button', { name: 'Settings' }));
    expect(length(7)).toHaveAttribute('aria-checked', 'true');
  });

  test('set length: five questions, and the choice is kept', async () => {
    await user.click(length(5));
    expect(session().items).toHaveLength(5);
    expect(S.get().profile.player!.len).toBe(5);
  });

  test('set length: Settings stays open on the new set, on the length chosen', () => {
    expect(page().getByRole('group', { name: 'Practice settings' })).toBeVisible();
    expect(length(5)).toHaveFocus();
  });

  test('set length: no choosing once the set has begun', async () => {
    await answerCurrent(true);
    expect(page().queryByRole('radiogroup', { name: 'Questions', hidden: true })).not.toBeInTheDocument();
  });

  describe('a good set', () => {
    beforeAll(async () => {
      for (let k = 0; k < 12 && !main().querySelector('.summary'); k++) {
        if (byId('next')) await next();
        else await answerCurrent(true);
      }
    });

    test('a perfect set: celebrated', () => {
      expect(main().querySelector('.perfect-banner')).toBeInTheDocument();
      expect(main().querySelector('.confetti')).toBeInTheDocument();
      expect(main().querySelector('.score')).toHaveTextContent(/5 \/ 5/);
    });

    test('Next skill: it leads after a good set', () => {
      const nxt = main().querySelector('.summary .btn-row .btn');
      expect(nxt).toHaveTextContent(/Next skill/);
      expect(nxt).toHaveClass('primary');
      expect(byId('again')).not.toHaveClass('primary');
    });
  });

  test('set length: the next set has the length chosen', async () => {
    await fresh(`#/practice/${sid}`);
    expect(session().items).toHaveLength(5);
  });

  describe('hints can be read aloud', () => {
    // jsdom has no voice: a device with one (speechSynthesis) gives each hint Read aloud
    beforeAll(() => {
      vi.stubGlobal('speechSynthesis', {
        speaking: false,
        pending: false,
        speak: () => {},
        cancel: () => {},
        getVoices: () => [],
      });
      vi.stubGlobal('SpeechSynthesisUtterance', class {});
    });
    afterAll(() => vi.unstubAllGlobals());

    test('hints: each one has Read aloud (where the device has a voice)', async () => {
      expect(COACH.canSpeak()).toBe(true);
      await user.click(byId('hint')!);
      await user.click(byId('hint')!);
      const step = main().querySelector<HTMLElement>('.hints .hint:not(.nudge)')!;
      expect(within(step).getByRole('button', { name: 'Read this hint aloud' })).toHaveTextContent('Read aloud');
    });
  });
});
