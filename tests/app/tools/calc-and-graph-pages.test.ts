// The calculators, easier to use: the calculator's first look, Copy beside each form, and its Y= graphs opened in
// the graphing calculator; the graphing page's starters, key points, table of values, undo and redo, and saving.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers.ts';

type Calculator = HTMLElement & { __calc: { shown: string | null } };
type Grapher = HTMLElement & { __calc: { lines(): string[] } };

/** the page drawn afresh, as a learner coming back to it (from another page) */
const reopen = async (hash: string) => {
  await go('#/settings');
  return go(hash);
};

// jsdom has no scrollBy (the calculator scrolls its answer into view): a browser's, that does nothing here
window.scrollBy = (() => {}) as typeof window.scrollBy;

beforeAll(() => {
  STORE.reset();
  localStorage.removeItem('procademy.calc.v1');
  localStorage.removeItem('procademy.graph.v1');
});
afterAll(() => {
  localStorage.removeItem('procademy.calc.v1');
  localStorage.removeItem('procademy.graph.v1');
});

describe('the calculator page', () => {
  const firstLook = () => page().queryByRole('note', { name: 'How to use the calculator' });

  test('calc page: a first visit shows how to use it', async () => {
    await reopen('#/calc');
    expect(firstLook()).toBeInTheDocument();
    expect(within(firstLook()!).getByRole('button', { name: 'Try an example' })).toBeInTheDocument();
  });

  test('calc page: Try an example works one out as a decimal, with Copy beside each form (the fraction too)', async () => {
    await user.click(within(firstLook()!).getByRole('button', { name: 'Try an example' }));
    expect(firstLook()).not.toBeInTheDocument();
    expect((main() as Calculator).__calc.shown).toBe('0.5833333333');
    // what each Copy button copies is in its data-copy (nothing on screen says it)
    const forms = document.getElementById('cx-forms')!;
    expect(forms.querySelector('.cx-copy[data-copy="0.5833333333"]')).toBeInTheDocument();
    expect(forms.querySelector('.cx-copy[data-copy="7/12"]')).toBeInTheDocument();
    expect(
      within(document.getElementById('cx-big')!).getByRole('button', { name: 'Copy the answer' }),
    ).toBeInTheDocument();
  });

  test('calc page: the first look shows once', async () => {
    await reopen('#/calc');
    expect(firstLook()).not.toBeInTheDocument();
  });

  test('calc page: the Y= graphs open in the graphing calculator', async () => {
    const st = JSON.parse(localStorage.getItem('procademy.calc.v1')!);
    st.ys = ['X²−4', '2X+1', '', '', '', ''];
    st.on = [true, true, true, true, true, true];
    localStorage.setItem('procademy.calc.v1', JSON.stringify(st));
    await reopen('#/calc');
    const card = document.getElementById('cx-tograph')!;
    expect(card.hidden).toBe(false);
    const open = page().getByRole('link', { name: 'Open in the graphing calculator' });
    expect(DRAW.decode(open.getAttribute('href')!.replace('#/graph/', ''))).toBe('y = x²-4\ny = 2x+1');
  });
});

describe('the graphing page', () => {
  const explain = () => document.getElementById('calc-explain')!;
  const lines = () => (main() as Grapher).__calc.lines().filter((l) => l.trim());
  let before = '';

  test('graph: a starter says what it shows in a sentence', async () => {
    localStorage.removeItem('procademy.graph.v1');
    await reopen('#/graph');
    const starters = page().getByRole('group', { name: 'Start with' });
    await user.click(within(starters).getByRole('button', { name: 'A line' }));
    expect(explain().hidden).toBe(false);
    expect(explain()).toHaveTextContent(/slope/);
  });

  test('graph: the key points are listed under the graph', () => {
    expect(document.querySelectorAll('#calc-below-body [data-key]').length).toBeGreaterThanOrEqual(1);
  });

  test('graph: a table of values', async () => {
    await user.click(page().getByRole('tab', { name: 'Table' }));
    const table = within(document.getElementById('calc-below-body')!).getByRole('table');
    const body = within(table).getAllByRole('rowgroup')[1]!; // the rows under the heading
    expect(within(body).getAllByRole('row').length).toBeGreaterThanOrEqual(5);
  });

  test('graph: Undo brings back what Clear took away', async () => {
    before = lines().join('|');
    await user.click(page().getByRole('button', { name: 'Clear' }));
    await user.click(page().getByRole('button', { name: 'Undo' }));
    expect(lines().join('|')).toBe(before);
  });

  test('graph: Redo does it again', async () => {
    await user.click(page().getByRole('button', { name: 'Redo' }));
    expect(lines()).toHaveLength(0);
  });

  test('graph: a graph can be saved by name', async () => {
    await user.click(page().getByRole('button', { name: 'Undo' }));
    await user.click(page().getByRole('button', { name: 'Save' }));
    await typeInto(page().getByRole('textbox', { name: 'Name' }), 'My line');
    await user.click(page().getByRole('button', { name: 'Save graph' }));
    const saved = document.getElementById('calc-saved')!;
    expect(saved.hidden).toBe(false);
    expect(saved).toHaveTextContent(/My line/);
    expect(JSON.parse(localStorage.getItem('procademy.graph.v1')!).saved[0].name).toBe('My line');
  });
});
