// A skill page's worked example (steps one at a time, another example, show it all), the easier-to-read setting,
// and reading each practice question aloud once. (The typeface itself is real CSS: tests/e2e/scenarios/settings/
// easier-reading.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
/** a skill whose questions have three or more steps */
const wsid = Object.keys(A.skills).find((id) => A.whereIs(id) && A.question(id, 'probe').hints.length >= 3)!;

beforeAll(() => S.reset());
afterAll(() => S.reset());

describe('worked example', () => {
  type WorkedBox = HTMLElement & { __worked?: { q: ReturnType<typeof A.question>; shown: number } };
  /** the worked example's card, and the example on it (the page keeps it on the card) */
  const box = () => main().querySelector<WorkedBox>('#worked')!;
  const worked = () => box().__worked!;
  const steps = () => box().querySelectorAll('.we-steps li');
  const answer = () => box().querySelector('#we-body .feedback');
  const nextStep = () => within(box()).getByRole('button', { name: /^Show the (first|next|last) step/ });

  test('worked example: a skill page shows a question with its steps hidden', async () => {
    await go('#/skill/' + encodeURIComponent(wsid));
    expect(box()).toBeInTheDocument();
    expect(within(box()).getByRole('heading', { name: 'Worked example' })).toBeInTheDocument();
    expect(worked().shown).toBe(0);
    expect(steps()).toHaveLength(0);
    expect(answer()).toBeNull();
    expect(box().querySelector('#we-body .question')).toBeInTheDocument();
  });

  test('worked example: the steps come one at a time', async () => {
    await user.click(nextStep());
    expect(steps()).toHaveLength(1);
    expect(answer()).toBeNull();
  });

  test('worked example: the answer comes after the last step, then “Now try some yourself”', async () => {
    const n = worked().q.hints.length;
    for (let k = 1; k < n; k++) await user.click(nextStep());
    expect(steps()).toHaveLength(n);
    expect(answer()).toHaveClass('good');
    expect(within(box()).getByRole('link', { name: 'Practice this skill' })).toHaveAttribute(
      'href',
      `#/practice/${encodeURIComponent(wsid)}`,
    );
  });

  test('worked example: Another example gives a new question, steps hidden again', async () => {
    const first = worked().q.prompt;
    let changed = false;
    for (let k = 0; k < 6 && !changed; k++) {
      await user.click(within(box()).getByRole('button', { name: 'Another example' }));
      changed = worked().q.prompt !== first;
    }
    expect(changed).toBe(true);
    expect(worked().shown).toBe(0);
    expect(steps()).toHaveLength(0);
  });

  test('worked example: Show it all shows every step and the answer', async () => {
    await user.click(within(box()).getByRole('button', { name: 'Show all steps' }));
    expect(worked().shown).toBe(worked().q.hints.length);
    expect(answer()).toHaveClass('good');
  });
});

describe('easier-to-read text', () => {
  test('easier reading: the setting changes the text everywhere', async () => {
    await go('#/settings');
    await user.click(page().getByRole('checkbox', { name: /Easier-to-read text/, hidden: true }));
    expect(document.documentElement).toHaveAttribute('data-read', 'easy');
    expect(S.get().profile.easyRead).toBe(true);
  });
});

describe('read each question aloud, once', () => {
  const said: unknown[] = [];
  const was = { say: COACH.say, readAlong: COACH.readAlong };
  beforeAll(() => {
    COACH.say = ((t: string) => {
      said.push(t);
    }) as typeof COACH.say;
    COACH.readAlong = ((items: unknown) => {
      said.push(items);
      return true;
    }) as typeof COACH.readAlong;
  });
  afterAll(() => {
    COACH.say = was.say;
    COACH.readAlong = was.readAlong;
    S.setProfile({ autoRead: false });
  });

  test('read-aloud: a question is read aloud when the setting is on; feedback is announced to screen readers', async () => {
    S.setProfile({ autoRead: true });
    await go('#/settings');
    await go('#/practice/' + encodeURIComponent(wsid));
    expect(said).toHaveLength(1);
    expect(main().querySelector('#feedback')).toHaveAttribute('aria-live', 'polite');
  });

  test('read-aloud: taking a hint doesn’t read the question again', async () => {
    const hint = main().querySelector<HTMLButtonElement>('#hint');
    if (hint && !hint.disabled) await user.click(hint);
    expect(said).toHaveLength(1);
  });

  test('read-aloud: off by default', async () => {
    S.setProfile({ autoRead: false });
    await go('#/settings');
    await go('#/practice/' + encodeURIComponent(wsid));
    expect(said).toHaveLength(1);
  });
});
