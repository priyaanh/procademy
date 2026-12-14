// Questions like a picture: a typed question (or a picture, in tests/e2e/scenarios/practice/like-a-picture.e2e.ts:
// reading one needs a real canvas) is matched to its skill, and practice of that skill starts at once.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, tick, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
type Session = ReturnType<typeof ENGINE.start>;
const session = () => (main() as HTMLElement & { __session?: Session }).__session;

/** the title of the skill a question is most like ('' when none) */
const title = (q: string) => {
  const id = UNLIMITED.likeThis(q)[0];
  return id ? A.stripTags(A.skills[id]!.title) : '';
};
/** the Questions like yours box, on the Practice page's Pictures tab */
const shotBox = () => within(main().querySelector<HTMLElement>('#ul-shot')!);
/** type a question into the box and press Find */
const find = async (q: string) => {
  await typeInto(shotBox().getByRole('textbox', { name: 'Type a question' }), q);
  await user.click(shotBox().getByRole('button', { name: 'Find' }));
};
const best = () => main().querySelector<HTMLAnchorElement>('.shot-match.best');

beforeAll(() => {
  S.reset();
  S.setProfile({ grade: 7, welcomed: true });
});

test('like a picture: a question is matched to its skill by its words and its kind of math', () => {
  expect(title('-7 + 4')).toBe('Adding negative numbers');
  expect(title('2x + 5 = 17')).toMatch(/Two-step equations/);
  expect(title('3/4 + 1/6')).toMatch(/fractions/i);
  expect(title('A shirt costs $25 and is on sale for 20% off. What is the sale price?')).toMatch(/Percent increase/);
  expect(title('3.2 × 10^4')).toMatch(/Scientific notation/);
  expect(UNLIMITED.likeThis('qwzx plorb')).toHaveLength(0);
});

describe('a typed question', () => {
  test('like a picture: the Practice page takes a picture or a typed question', async () => {
    await go('#/unlimited/pictures');
    expect(shotBox().getByRole('button', { name: /Choose a picture or PDF/ })).toBeInTheDocument();
    expect(shotBox().getByRole('textbox', { name: 'Type a question' })).toBeInTheDocument();
  });

  test('like a picture: the closest skills show as cards, the best first', async () => {
    await find('-7 + 4');
    await expect.poll(() => main().querySelectorAll('.shot-match').length).toBeGreaterThanOrEqual(2);
    expect(best()).toHaveTextContent(/Adding negative numbers/);
  });

  test('like a picture: a typed question starts practice of its skill at once, saying what it was', async () => {
    await user.click(best()!);
    const note = await page().findByText(/From your question/);
    expect(location.hash).toMatch(/^#\/unlimited\/similar\/math7\.add-negatives/);
    expect(session()?.items[0]?.skillId).toBe('math7.add-negatives');
    expect(note).toHaveClass('find-note');
  });
});

test('like a picture: when nothing matches, it says so and offers other ways', async () => {
  await go('#/unlimited/pictures');
  await find('qwzx plorb');
  await tick(30);
  expect(location.hash).toBe('#/unlimited/pictures');
  expect(shotBox().getByRole('button', { name: 'Find a skill instead' })).toBeInTheDocument();
});

test('like a picture: its own address opens the Practice page at the box', async () => {
  await go('#/unlimited/picture');
  expect(main().querySelector('#ul-shot')).toBeInTheDocument();
  expect(shotBox().getByRole('button', { name: /Choose a picture or PDF/ })).toHaveFocus();
});
