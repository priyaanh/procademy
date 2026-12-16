// Math in questions the AI writes on any topic reads like math, as in the tutor's answers: x^2 raised, 1/2 stacked,
// and LaTeX the AI writes anyway (\(x^2\), \frac{19}{2}) as plain math, in the question, its choices, the reason and
// the summary at the end. (The rules of the layout: tests/unit/math-text.test.ts.)
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { go, main, user } from '../helpers/index.ts';
import { standInAi } from '../helpers/stand-ins/topic-ai.ts';

const TU = TUTOR;
const ai = standInAi();
const use0 = TU.cloud.use.slice();
const box = () => main().querySelector<HTMLElement>('.question p')!;
const choices = () => main().querySelector<HTMLElement>('#choices')!;
const fracs = (el: Element) =>
  [...el.querySelectorAll('.frac')].map(
    (f) => `${f.querySelector('.num')!.textContent}|${f.querySelector('.den')!.textContent}`,
  );

beforeAll(() => {
  vi.spyOn(TU, 'fetch').mockImplementation(ai.fetch);
  for (const k of Object.keys(TU._nextFree)) delete TU._nextFree[k];
  for (const k of ['procademy.topicq.v1', 'procademy.aiwait.v1', 'procademy.topicnames.v1']) localStorage.removeItem(k);
  TU.cloud.use = ['llm7'];
  STORE.reset();
  STORE.setProfile({ grade: 9 });
  ai.write = (i) => ({
    question: `Question ${i}: what is \\(x^2\\) when x = 3, plus 1/2?`,
    choices: [`Right ${i}: \\frac{19}{2}`, `Wrong ${i}: 6 1/2`, `Wrong ${i}: 3^2`, `Wrong ${i}: 7`],
    answer: 0,
    why: `Because 3^2 = 9, and 9 + 1/2 = 19/2.`,
  });
});
afterAll(() => {
  ai.write = null;
  vi.mocked(TU.fetch).mockRestore();
  TU.cloud.use = use0;
  for (const k of ['procademy.topicq.v1', 'procademy.aiwait.v1', 'procademy.topicnames.v1']) localStorage.removeItem(k);
  STORE.reset();
});

test('topics: the question’s math reads like math, its LaTeX as plain math', async () => {
  await go('#/unlimited/topic/9/squares%20and%20halves');
  await waitFor(() => expect(choices()).toBeInTheDocument());
  expect(box().textContent).not.toMatch(/\\|\^/);
  expect(box().querySelector('sup')).toHaveTextContent('2');
  expect(fracs(box())).toEqual(['1|2']);
});

test('topics: the choices’ math reads like math', () => {
  const c = choices();
  expect(c.textContent).not.toMatch(/\\|\^|frac/);
  expect(fracs(c).sort()).toEqual(['19|2', '1|2'].sort()); // the choices come shuffled
  expect(c.querySelector('sup')).toHaveTextContent('2');
});

test('topics: the reason after an answer reads like math', async () => {
  await user.click(
    within(choices())
      .getAllByRole('button')
      .find((b) => /Right/.test(b.textContent ?? ''))!,
  );
  const why = main().querySelector<HTMLElement>('.tp-why')!;
  expect(why.textContent).not.toMatch(/\^/);
  expect(fracs(why)).toEqual(['1|2', '19|2']);
});
