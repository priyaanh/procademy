// Find your starting point: one question from the end of each unit; the first unit missed is where practice starts,
// on the course page, the check's own page and from the welcome.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { drive } from '../helpers/engine.ts';
import { go, main, page, text, user } from '../helpers/index.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;
type Session = ReturnType<typeof ENGINE.start>;
/** the set the page is running (views.js keeps it on the element as __session, for the tests) */
const session = () => (main() as HTMLElement & { __session?: Session }).__session;

const c7 = A.courseById('math-7')!;
const skillsOf = (k: number) => c7.units[k]!.skills.filter((id) => A.skills[id]);
const plan = E.placementPlan(c7);
const sid = 'math7.add-negatives';

describe('the plan and its result', () => {
  beforeAll(() => {
    S.reset();
    S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12' });
    S.enroll('math-7', true);
  });

  test('placement: one question per unit, in order, from the end of each unit', () => {
    expect(plan).toHaveLength(c7.units.length);
    plan.forEach((x, k) => {
      expect(x.unitId).toBe(c7.units[k]!.id);
      expect(x.skillId).toBe(skillsOf(k).slice(-1)[0]);
    });
  });

  test('placement: a course with many units is checked with at most 15 questions, spread evenly', () => {
    const big = { id: 'big', units: Array.from({ length: 30 }, (_, k) => ({ id: `u${k}`, skills: [sid] })) };
    expect(E.placementPlan(big as unknown as typeof c7)).toHaveLength(15);
  });

  test('placement: the course page offers to find the starting point, or to start at the beginning', async () => {
    await go('#/course/math-7');
    const choice = within(main().querySelector<HTMLElement>('.start-choice')!);
    expect(choice.getByRole('link', { name: /Start where I’m ready/ })).toHaveAttribute('href', '#/placement/math-7');
    expect(choice.getByRole('link', { name: /Start at the beginning/ })).toHaveAttribute(
      'href',
      expect.stringMatching(/^#\/skill\//),
    );
  });

  describe('after the check', () => {
    let fp: ReturnType<typeof drive>;
    let missed0 = 0;
    beforeAll(() => {
      S.setSkill(plan[7]!.skillId, { level: 3, tries: 7, right: 7 });
      missed0 = S.get().missed.length;
      fp = drive(E.start('placement', { courseId: 'math-7' }), (_, k) =>
        k === 5 || k === 7 || k === 9 ? 'skip' : 'right',
      );
    });

    test('placement: the first unit missed is the start; units answered right are known; a guess isn’t added to the mistakes to review', () => {
      const placed = S.get().profile.placed!['math-7']!;
      expect(fp.placed).toBeTruthy();
      expect(placed.start).toBe(c7.units[5]!.id);
      expect(placed.known).toHaveLength(9);
      expect(placed.known).not.toContain(c7.units[5]!.id);
      expect(S.get().missed).toHaveLength(missed0);
    });

    test('placement: a skill answered right becomes Familiar, a missed one Attempted with nothing to review, and nothing is ever lowered', () => {
      expect(S.skill(plan[0]!.skillId).level).toBe(2);
      expect(S.skill(plan[5]!.skillId).level).toBe(1);
      expect(S.skill(plan[7]!.skillId).level).toBe(3);
      expect(S.skill(plan[5]!.skillId).due).toBeFalsy();
    });

    test('placement: today’s practice and Continue start at that unit', () => {
      const fresh = E.dailyPlan().fresh;
      expect(fresh.length).toBeGreaterThan(0);
      expect(A.whereIs(fresh[0]!)!.unit.id).toBe(c7.units[5]!.id);
      expect(E.courseOrder(c7)[0]).toBe(skillsOf(5)[0]);
    });

    test('placement: the course page shows the starting point, with Check again', async () => {
      await go('#/course/math-7');
      const call = main().querySelector<HTMLElement>('.place-call')!;
      expect(call).toHaveTextContent(/Your starting point: Unit 6/);
      expect(within(call).getByRole('link', { name: 'Check again' })).toHaveAttribute('href', '#/placement/math-7');
    });
  });
});

describe('the page: an intro, then the questions, then the result', () => {
  beforeAll(() => {
    S.reset();
    S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12' });
  });

  test('placement: the intro says how many questions, that “I don’t know” is fine, and that nothing goes down', async () => {
    await go('#/placement/math-7');
    expect(text(main())).toMatch(new RegExp(`${plan.length} questions, one from each unit`));
    expect(main()).toHaveTextContent(/I don’t know/);
    expect(main()).toHaveTextContent(/Nothing you’ve already earned can go down/);
  });

  test('placement: the questions have no hints, and “I don’t know”', async () => {
    await user.click(page().getByRole('button', { name: 'Start' }));
    expect(session()?.kind).toBe('placement');
    expect(session()?.hints).toBeFalsy();
    expect(page().getByRole('button', { name: 'I don’t know' })).toBeInTheDocument();
  });

  test('placement: not knowing any unit yet starts at Unit 1, kindly, with today’s practice one tap away', async () => {
    for (let k = 0; k < 40 && session() && !E.isDone(session()!); k++) {
      if (!main().querySelector('#next')) await user.click(page().getByRole('button', { name: 'I don’t know' }));
      await user.click(main().querySelector<HTMLElement>('#next')!);
    }
    await waitFor(() => expect(main()).toHaveTextContent(/Let’s start at the beginning/));
    expect(main().querySelectorAll('.place-units li')).toHaveLength(plan.length);
    expect(main().querySelector('.place-units li.here')).toBeInTheDocument();
    expect(page().getByRole('link', { name: 'Start today’s practice' })).toHaveAttribute('href', '#/daily');
    expect(S.get().profile.placed!['math-7']!.start).toBe(c7.units[0]!.id);
  });
});

describe('the welcome offers it first', () => {
  beforeAll(() => S.reset());

  test('welcome: finding the starting point waits for “who is learning”', async () => {
    await go('#/');
    await user.click(page().getByRole('button', { name: 'Set up Procademy' }));
    expect(page().getByRole('button', { name: 'Find my starting point' })).toBeDisabled();
  });

  test('welcome: Find my starting point saves the choices and opens the check for that course', async () => {
    await user.click(page().getByRole('radio', { name: '7th grade' }));
    await user.click(page().getByRole('button', { name: 'Find my starting point' }));
    await waitFor(() => expect(location.hash).toBe('#/placement/math-7'));
    expect(S.get().profile.grade).toBe(7);
    expect(S.get().profile.enrolled).toContain('math-7');
  });
});
