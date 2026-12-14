// The graphing page's best fit and course graphs: "best fit" becomes the least-squares line, y = lines go to the
// calculator, and the learner's course has starter graphs. Grabbing a point to drag it needs real layout: that check
// is in tests/e2e/scenarios/tools/math-tools-graphing.e2e.ts.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, page, user } from '../helpers/index.ts';

const S = STORE;

beforeAll(() => {
  S.reset();
});

describe('best fit and the calculator', () => {
  test('graphing: “best fit” becomes the least-squares line through the points', () => {
    const fit = CALC.bestFit(['points (1, 3) (2, 5) (3, 7)', 'best fit'])!;
    expect(fit).toBeTruthy();
    expect(fit.a).toBeCloseTo(2, 9);
    expect(fit.b).toBeCloseTo(1, 9);
    expect(fit.r).toBeCloseTo(1, 9);
    expect(CALC.expand(['points (1, 3) (2, 5)', 'best fit'])[1]).toBe('y = 2x + 1');
  });

  test('graphing: y = lines go to the calculator, sliders as their values', () => {
    expect(CALC.toCalculator(['y = m x + b', 'm = 2', 'b = -1', 'y < 3x', 'y = x² - 4'])).toEqual([
      '(2) X + (−1)',
      'X² − 4',
    ]);
  });
});

describe('graphs for the learner’s course', () => {
  beforeAll(() => {
    S.setProfile({ grade: 8, enrolled: ['math-8'] });
    localStorage.removeItem('procademy.graph.v1');
  });

  test('graphing: starter graphs for the units of the learner’s course', () => {
    const cst = CALC.courseStarters()!;
    expect(cst).toBeTruthy();
    expect(cst.list.length).toBeGreaterThanOrEqual(3);
    for (const g of cst.list) {
      expect(g.lines).toBeTruthy();
      expect(g.unit).toBeTruthy();
    }
  });

  test('graphing: the best-fit starter shows its equation and r, and the course row shows', async () => {
    await go('#/graph');
    const starters = within(page().getByRole('group', { name: 'Start with' }));
    await user.click(starters.getByRole('button', { name: 'A best-fit line' }));
    await expect.poll(() => document.getElementById('calc-fit')?.textContent).toMatch(/Best fit: /);
    expect(document.querySelector('#calc-course [data-unit]')).toBeInTheDocument();
  });
});
