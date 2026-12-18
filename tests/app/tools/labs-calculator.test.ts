// The classroom calculator: answers as decimals or fractions, the TI-84 Evo keypad, typed fraction bars, / on the
// calculator, the % of key, its history and stored numbers, large keys, and its answer offered to the answer box.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, page, text, typeInto, user, hook } from '../helpers/index.ts';

const Cc = CALCULATOR;
/** what the calculator holds (main.__calc): the answer shown, the entry line, the model and the answer form */
interface CalcState {
  shown: string | null;
  entry: string;
  input: string;
  model: string;
  am: string;
}
const state = () => hook<CalcState>('calc');
const calc = () => page().getByRole('group', { name: /^Calculator,/ });
/** press the calculator's keys by their names, as a learner taps them */
async function press(...keys: string[]) {
  for (const k of keys) await user.click(within(calc()).getByRole('button', { name: k }));
}

beforeAll(async () => {
  localStorage.removeItem('procademy.toolprefs.v1');
  localStorage.setItem('procademy.calc.v1', JSON.stringify({ seenHow: true }));
  await go('#/calc');
});
afterAll(() => {
  localStorage.removeItem('procademy.toolprefs.v1');
  localStorage.removeItem('procademy.calc.v1');
});

describe('keys and models', () => {
  test('calculator: answers come out as decimals, and Fraction shows the same answer as 7/12', async () => {
    await press('1', 'Divide', '3', 'Plus', '1', 'Divide', '4', 'Enter');
    const asDec = state().shown;
    const answersAs = within(page().getByRole('radiogroup', { name: 'Answers as' }));
    await user.click(answersAs.getByRole('radio', { name: 'Fraction' }));
    const asFrac = state().shown;
    await user.click(answersAs.getByRole('radio', { name: 'Decimal' }));
    expect(asDec).toBe('0.5833333333');
    expect(asFrac).toBe('7/12');
    expect(state().shown).toBe('0.5833333333');
    expect(state().am).toBe('dec');
  });

  test('calculator: the TI-84 Evo keypad (fraction key, ◄► switch, xRoot on 2nd x^, undo on 2nd clear), then back to the Plus CE', async () => {
    const model = within(page().getByRole('radiogroup', { name: 'Calculator model' }));
    await user.click(model.getByRole('radio', { name: 'TI-84 Evo' }));
    const evo = within(calc());
    // the Evo's keys, as they are while it is chosen
    const evoKeys = ['Fraction', 'Switch between a fraction and a decimal', 'Apps', 'Reciprocal'].filter((name) =>
      evo.queryByRole('button', { name }),
    );
    await press('1', 'Fraction', '2', 'Plus', '1', 'Fraction', '3', 'Enter');
    const ev1 = state().shown;
    await press('Switch between a fraction and a decimal');
    const ev2 = state().shown;
    await press('3', 'Second', 'Power', '8', 'Enter');
    const ev3 = state().shown;
    await press('4', '5', 'Clear', 'Second', 'Clear');
    const ev4 = state().entry;
    await press('Clear');
    await user.click(model.getByRole('radio', { name: 'TI-84 Plus CE' }));
    expect(evoKeys).toContain('Fraction');
    expect(evoKeys).toContain('Switch between a fraction and a decimal');
    expect(evoKeys).not.toContain('Apps');
    expect(evoKeys).not.toContain('Reciprocal');
    expect(ev1).toBe('0.8333333333');
    expect(ev2).toBe('5/6');
    expect(ev3).toBe('2');
    expect(ev4).toBe('45');
    expect(state().model).toBe('ce');
    expect(within(calc()).getByRole('button', { name: 'Apps' })).toBeInTheDocument();
  });

  test('calculator: on the Plus CE, alpha then X,T,θ,n types a fraction bar', async () => {
    await press('1', 'Alpha', 'X, T, theta, n', '4', 'Enter');
    expect(state().shown).toBe('0.25');
  });

  test('calculator: / typed on the calculator divides, and doesn’t jump to the search box', async () => {
    calc().focus();
    await user.keyboard('/');
    const typed = state().entry,
      stolen = document.activeElement === document.getElementById('search-input');
    await press('Clear');
    expect(typed).toBe('/');
    expect(stolen).toBe(false);
  });

  test('calculator: the % of key works out a percent of a number exactly', async () => {
    await press('2', '0');
    await user.click(page().getByRole('button', { name: '% of' }));
    await press('5', '0', 'Enter');
    expect(state().input).toBe('20% of 50');
    expect(state().shown).toBe('10');
    expect(Cc.calc('12.5% of 80').answer!.text).toBe('= 10');
  });

  test('calculator: each model opens DISTR using its own keypad sequence', async () => {
    const model = within(page().getByRole('radiogroup', { name: 'Calculator model' }));
    await press('Second', 'Variables', '2');
    expect(text(calc().querySelector('.cx-title'))).toBe('normalcdf');
    await press('Negative', '1', 'Enter', '1');
    await user.click(within(calc()).getByRole('button', { name: 'Paste' }));
    expect(state().entry).toBe('normalcdf(-1,1,0,1)');
    await press('Enter');
    await user.click(model.getByRole('radio', { name: 'TI-84 Evo' }));
    await press('Alpha', 'Stat', '4', '1');
    expect(text(calc().querySelector('.cx-title'))).toBe('binompdf');
    await press('6', 'Enter', 'Decimal point', '2', 'Enter', '2', 'Window');
    expect(state().entry).toBe('binompdf(6,.2,2)');
    await press('Enter');
    expect(state().shown).toBe('0.24576');
    await user.click(model.getByRole('radio', { name: 'TI-84 Plus CE' }));
  });

  test('calculator: store a full binomial distribution and use it in list math', async () => {
    await press('Second', 'Variables', 'Alpha', 'Math', '2', 'Enter', 'Decimal point', '5');
    await user.click(within(calc()).getByRole('button', { name: 'Paste' }));
    await press('Store', 'Second', '1', 'Enter');
    expect(text(calc().querySelector('.cx-title'))).toBe('Stored in L1');
    expect(JSON.parse(localStorage.getItem('procademy.calc.v1')!).lists.L1.map(Number)).toEqual([
      expect.closeTo(0.25, 12),
      expect.closeTo(0.5, 12),
      expect.closeTo(0.25, 12),
    ]);
    await press('Enter', 'Second', 'Stat', 'Right', 'Right', '5', 'Second', '1', 'Enter');
    expect(state().shown).toBe('1');
  });

  test('calculator: edit a matrix on the Plus CE and use it on either model', async () => {
    const model = within(page().getByRole('radiogroup', { name: 'Calculator model' }));
    await press('Second', 'Reciprocal', 'Right', 'Right', '1');
    await press('2', 'Enter', '2', 'Enter', '1', 'Enter', '2', 'Enter', '3', 'Enter', '4', 'Enter');
    await press('Second', 'Mode', 'Second', 'Reciprocal', 'Right', '1', 'Second', 'Reciprocal', '1', 'Enter');
    expect(state().shown).toBe('−2');
    await user.click(model.getByRole('radio', { name: 'TI-84 Evo' }));
    await press('Second', 'Variables', 'Right', 'Alpha', 'Fraction', 'Second', 'Variables', '1', 'Enter');
    expect(text(calc().querySelector('.cx-title'))).toBe('Matrix 2 × 2');
    expect([...calc().querySelectorAll('.cx-res span:last-child')].map((node) => node.textContent)).toEqual([
      '[1, 0]',
      '[0, 1]',
    ]);
    await press('Enter');
    await user.click(model.getByRole('radio', { name: 'TI-84 Plus CE' }));
    await go('#/calc/' + encodeURIComponent('Matr►list([A],2,L3)'));
    await go('#/calc/' + encodeURIComponent('List►matr(L3,L3,[B])'));
    const stored = JSON.parse(localStorage.getItem('procademy.calc.v1')!);
    expect(stored.lists.L3).toEqual(['2', '4']);
    expect(stored.matrices['[B]']).toEqual([
      [2, 2],
      [4, 4],
    ]);
    await press('Enter');
  });
});

describe('history, stored numbers and large keys', () => {
  test('calculator: the history can be searched', async () => {
    await press('5', 'Store', 'Alpha', 'Math', 'Enter');
    await typeInto(page().getByRole('searchbox', { name: 'Search your history' }), 'of');
    const hist = document.querySelector<HTMLElement>('#main .cx-hist')!;
    expect(within(hist).getAllByRole('listitem')).toHaveLength(1);
    expect(text(hist)).toMatch(/20% of 50/);
  });

  test('calculator: a line from the history goes back on the entry line', async () => {
    await user.click(page().getByTitle('Put this calculation on the entry line'));
    expect(state().entry).toBe('20% of 50');
  });

  test('calculator: a panel shows the numbers stored in letters', async () => {
    await user.click(page().getByRole('tab', { name: 'Stored numbers' }));
    expect(text(document.querySelector('#main .cx-vars'))).toMatch(/A\s*5/);
    expect(page().getByRole('button', { name: 'Use A' })).toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Forget A' })).toBeInTheDocument();
  });

  test('calculator: large keys, remembered', async () => {
    await user.click(page().getByRole('button', { name: 'Large keys' }));
    expect(document.querySelector('#main .cx-page')).toHaveClass('cx-large');
    expect(JSON.parse(localStorage.getItem('procademy.calc.v1')!).large).toBe(true);
  });

  test('calculator: its last answer is offered in a form the practice answer box reads', () => {
    expect(Cc.forAnswerBox({ q: true, n: 7n, d: 12n }, '7/12')).toBe('7/12');
    expect(Cc.forAnswerBox({ q: true, n: -3n, d: 1n }, '−3')).toBe('−3');
    expect(Cc.forAnswerBox({ q: true, n: 1n, d: 3n }, '0.3333333333')).toBe('0.3333333333');
    expect(Cc.offered()!.text).toBeTruthy();
  });
});
