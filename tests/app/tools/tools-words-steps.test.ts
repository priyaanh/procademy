// Tools, the glossary and the step checker, easier to use: the tools page leads with what the learner used lately
// (the latest first), then what they study; formulas to search and words with pictures; Check my answer, which never gives it away.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto } from '../helpers/index.ts';

const S = STORE;

/** the page drawn afresh, as a learner coming back to it (from another page) */
const reopen = async (hash: string) => {
  await go('#/settings');
  return go(hash);
};

describe('the tools page', () => {
  beforeAll(async () => {
    S.reset();
    S.get().recent = ['math7.add-negatives'];
    S.save();
    // two calculators opened lately on this device
    await go('#/calc');
    await go('#/graph');
  });

  test('tools: tools for what you are studying, the ones used lately, and a Try example on each', async () => {
    await reopen('#/tools');
    expect(page().getByRole('heading', { name: 'For what you’re studying' })).toBeInTheDocument();
    expect(page().getAllByRole('link', { name: /^Try / }).length).toBeGreaterThanOrEqual(15);
    expect(page().getByRole('heading', { name: 'Used recently' })).toBeInTheDocument();
  });

  test('tools: the ones used lately come first, the latest first, and aren’t listed again for what you study', async () => {
    await reopen('#/tools');
    const sections = page()
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(sections.slice(0, 2)).toEqual(['Used recently', 'For what you’re studying']);
    const cards = (title: string) => {
      const grid = page().getByRole('heading', { name: title, level: 2 }).closest('.section-title')!.nextElementSibling;
      return [...grid!.querySelectorAll('a.tool b')].map((b) => b.textContent);
    };
    expect(cards('Used recently')).toEqual(['Graphing calculator', 'Calculator']);
    expect(cards('For what you’re studying')).not.toContain('Graphing calculator');
    expect(cards('For what you’re studying')).not.toContain('Calculator');
  });
});

describe('the glossary', () => {
  test('words: a formula sheet, searchable', async () => {
    await reopen('#/words/formulas');
    await typeInto(page().getByRole('searchbox', { name: 'Find a formula' }), 'slope');
    const titles = [...main().querySelectorAll('.formula h3')].map((h) => h.textContent ?? '');
    expect(titles.some((t) => /Slope/.test(t))).toBe(true);
    const tabs = page().getByRole('tablist', { name: 'Math words' });
    expect(within(tabs).getByRole('tab', { selected: true })).toHaveTextContent(/^Formulas$/);
  });

  test('words: some words have a picture', async () => {
    await reopen('#/words/slope');
    expect(document.querySelector('#w-slope .word-pic')).toBeInTheDocument();
  });
});

describe('check my answer', () => {
  const CA = (q: string, a: string) => STEPS.checkAnswer(q, a);

  test('check my answer: right or not, without giving the answer away', () => {
    expect(CA('2x + 5 = 17', 'x = 6').ok).toBe(true);
    expect(CA('2x + 5 = 17', '6').ok).toBe(true);
    expect(CA('2x + 5 = 17', '7').ok).toBe(false);
    expect(CA('2x + 5 = 17', '7').msg).toMatch(/17 = 17|19 = 17/);
    expect(CA('2x + 5 = 17', '7').msg).not.toMatch(/x = 6/);
  });

  test('check my answer: expressions, one that could be simpler, a step that isn’t finished, and a problem it can’t read', () => {
    expect(CA('3/4 + 1/6', '11/12').ok).toBe(true);
    expect(CA('3/4 + 1/6', '22/24').msg).toMatch(/simplified/);
    expect(CA('2x + 5 = 17', '2x = 12').ok).toBeNull();
    expect(CA('hello', '3').ok).toBeNull();
  });

  test('steps page: it opens with an example, and Check my answer is there', async () => {
    await reopen('#/steps');
    expect(page().getByRole('textbox', { name: 'Step 1' })).toHaveValue(STEPS.EXAMPLES[0]![1]);
    expect(page().getByRole('heading', { name: 'Check my answer' })).toBeInTheDocument();
    expect(document.getElementById('ca-form')).toBeInTheDocument();
  });
});
