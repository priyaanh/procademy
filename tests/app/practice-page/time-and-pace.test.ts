// How long to practice: suggestions that fit the time chosen; picking up where a session stopped; a sound when the
// time is up; and the pace, in questions a minute, after a session.
import { waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';
import { answerCurrent, endSession, nextButton, seventhGrader } from '../helpers/practice-page.ts';

const A = ACADEMY,
  S = STORE,
  LEN = 'procademy.ullen.v1';

/** the choice of how long, and the suggestions under it */
const lengths = () => within(page().getByRole('radiogroup', { name: 'How long do you want to practice?' }));
const suggested = () =>
  within(document.getElementById('ul-sug')!)
    .getAllByRole('link')
    .map((a) => a.getAttribute('href'));

let rang = 0;

beforeAll(() => {
  seventhGrader();
  // a skill tried and still Attempted: something for Your weak skills
  S.setSkill(A.courseById('math-7')!.units[0]!.skills[0]!, { level: 1, tries: 2, last: Date.now() });
});
afterEach(() => vi.useRealTimers());

describe('the time', () => {
  test('the time: suggestions fit the time chosen, short rounds for 5 minutes and a practice test for 20', async () => {
    await go('#/unlimited');
    await user.click(lengths().getByRole('radio', { name: '5 minutes' }));
    const five = suggested();
    await user.click(lengths().getByRole('radio', { name: '20 minutes' }));
    const twenty = suggested();
    expect(five).toHaveLength(3);
    expect(twenty).toHaveLength(3);
    expect(five).toContain('#/unlimited/day');
    expect(twenty).toContain('#/unlimited/exam/math-7');
    expect(page().getByRole('heading', { name: 'Good for 20 minutes' })).toBeInTheDocument();
    expect(localStorage.getItem(LEN)).toBe('m20');
  });
});

describe('picking up, and a sound when the time is up', () => {
  beforeAll(() => {
    UNLIMITED._bell = () => {
      rang += 1;
    };
  });

  test('picking up: a session left before its end is offered, with what was left of it', async () => {
    await user.click(page().getByRole('checkbox', { name: 'Play a sound when the time is up' }));
    S.setProfile({
      ulLast: {
        href: '#/unlimited/weak',
        title: 'Your weak skills',
        n: 4,
        right: 3,
        left: { ms: 1200 },
        t: Date.now(),
      },
    });
    await go('#/');
    await go('#/unlimited');
    expect(page().getByText(/^Your weak skills:/)).toHaveTextContent(/4 questions answered, 3 right, 1 min to go/);
  });

  test('picking up: Continue starts it again, with the time that was left', async () => {
    await user.click(page().getByRole('button', { name: 'Continue' }));
    const note = await page().findByText(/^Picking up where you stopped/);
    expect(location.hash).toBe('#/unlimited/weak');
    expect(note).toHaveTextContent(/Picking up where you stopped: 4 questions answered before, 3 right/);
    expect(S.get().profile.ulLast).toBeFalsy();
  });

  test('sound: when the time is up a sound plays (turned on, on this device), and the session ends', async () => {
    // the 1.2 seconds that were left go by
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 2000);
    await waitFor(() => expect(main().querySelector('.summary')).not.toBeNull(), { timeout: 4000 });
    expect(rang).toBe(1);
    expect(S.get().profile.ulLast).toBeFalsy();
    UNLIMITED._bell = null;
  });

  test('picking up: leaving a session halfway keeps where it stopped (2 of 10)', async () => {
    localStorage.setItem(LEN, 'q10');
    await go('#/unlimited/skill/math7.circles');
    await answerCurrent(true);
    await user.click(nextButton()!);
    await answerCurrent(true);
    await go('#/unlimited');
    const left = S.get().profile.ulLast!;
    expect(left.href).toBe('#/unlimited/skill/math7.circles');
    expect(left.n).toBe(2);
    expect(left.right).toBe(2);
    expect(left.left!.questions).toBe(8);
    expect(page().getByText('Pick up where you stopped')).toBeInTheDocument();
  });

  test('picking up: a session finished with End session (no limit) leaves nothing waiting', async () => {
    localStorage.removeItem(LEN);
    await go('#/unlimited/skill/math7.circles');
    await answerCurrent(true);
    await endSession();
    expect(S.get().profile.ulLast).toBeFalsy();
  });
});

describe('the pace', () => {
  test('pace: after a session, questions a minute, under the score', async () => {
    await go('#/unlimited/skill/math7.add-negatives');
    vi.useFakeTimers({ toFake: ['Date'] });
    for (let k = 0; k < 3; k++) {
      vi.setSystemTime(Date.now() + 20_000); // twenty seconds a question
      await answerCurrent(true);
      await user.click(nextButton()!);
    }
    await endSession();
    const summary = main().querySelector<HTMLElement>('.summary')!;
    expect(summary).toHaveTextContent(/Your pace: about 3 questions a minute \(3 questions in 1 minute\)/);
    // under the score: straight after what the session was
    await waitFor(() => expect(summary.querySelector('.what + .sum-pace')).not.toBeNull());
  });
});
