// A set with a friend: ten questions of a set, then a link with the same questions and the score; the friend sees
// who sent it, gets exactly the same questions, and then who scored higher. A strange link is refused.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers/index.ts';
import { finishSet, seventhGrader, session } from '../helpers/practice-page.ts';

const U = UNLIMITED;

let roundHref = '',
  prompts = '',
  seed = '',
  code = '';
const promptsOf = () =>
  session()
    .items.map((it) => it.q.prompt)
    .join('|');

beforeAll(() => {
  seventhGrader();
  U.keepSet({ name: 'Negatives', ids: ['math7.add-negatives', 'math7.sub-negatives', 'math7.mul-div-negatives'] });
});

describe('a set with a friend', () => {
  test('a set with a friend: My sets offer Challenge a friend', async () => {
    await go('#/unlimited');
    const sets = within(page().getByRole('region', { name: 'My sets' })),
      link = sets.getByRole('link', { name: 'Challenge a friend' });
    roundHref = link.getAttribute('href')!;
    expect(roundHref).toMatch(/^#\/unlimited\/round\//);
  });

  test('a set with a friend: ten questions of the set first', async () => {
    await go(roundHref);
    const s = session();
    prompts = promptsOf();
    seed = String(s.seed);
    expect(s.kind).toBe('mix');
    expect(s.items).toHaveLength(10);
    expect(page().getByText(/A set to share/)).toBeInTheDocument();
  });

  test('a set with a friend: the summary offers Challenge a friend', async () => {
    const m = await finishSet();
    expect(m.querySelector('.score')).toHaveTextContent(/10 \/ 10/);
    expect(page().getByRole('button', { name: 'Challenge a friend' })).toBeInTheDocument();
    expect(m.querySelector('[data-vs]')).toBeNull(); // not the challenge sheet of a practice set
  });

  test('a set with a friend: the link holds the skills, the questions’ code, the score and the name', async () => {
    await user.click(page().getByRole('button', { name: 'Challenge a friend' }));
    const nameBox = page().getByRole('checkbox', { name: /^Include my name in the link/ });
    if (!(nameBox as HTMLInputElement).checked) await user.click(nameBox);
    await typeInto(page().getByRole('textbox', { name: 'Name to show' }), 'Sam');
    await user.click(page().getByRole('button', { name: 'Copy the link' }));
    code = String(U._lastVs || '').split('#/unlimited/vs/')[1]!;
    const data = U.readVs(code)!;
    expect(data.score).toBe(10);
    expect(data.n).toBe(10);
    expect(data.name).toBe('Sam');
    expect(data.seed).toBe(seed);
    expect(CHALLENGE.history()[0]!.dir).toBe('sent');
  });

  test('a set with a friend: the friend sees who sent it, and the score', async () => {
    await go(`#/unlimited/vs/${code}`);
    expect(page().getByRole('heading', { name: 'Sam has sent you a practice set' })).toBeInTheDocument();
    expect(main()).toHaveTextContent(/Sam scored 10 \/ 10/);
  });

  test('a set with a friend: exactly the same questions', async () => {
    await user.click(page().getByRole('button', { name: 'Accept the challenge' }));
    expect(promptsOf()).toBe(prompts);
  });

  test('a set with a friend: who scored higher, and Challenge them back', async () => {
    const m = await finishSet();
    expect(m.querySelector('.vs-result')).toHaveTextContent(/scores are tied/);
    expect(page().getByRole('button', { name: /Challenge Sam back/ })).toBeInTheDocument();
    expect(CHALLENGE.history()[0]!.dir).toBe('got');
  });

  test('a set with a friend: a link with an unknown skill, a strange code or an impossible score is refused', () => {
    const read = (o: object) => U.readVs(DRAW.encode(JSON.stringify(o)));
    expect(read({ ids: ['nope.skill'], seed: 'abc', n: 10, score: 3 })).toBeNull();
    expect(read({ ids: ['math7.circles'], seed: 'a b<', n: 10, score: 3 })).toBeNull();
    expect(read({ ids: ['math7.circles'], seed: 'abc', n: 10, score: 11 })).toBeNull();
    expect(U.readVs('%%%')).toBeNull();
  });
});
