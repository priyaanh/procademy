// The Tools page, the how-to on each tool page, and a tool opening as it was left.
import { expect, test } from 'vitest';
import { go, main, page, text } from '../helpers/index.ts';

const V = VIEWS;
/** a tool card's link, by the tool's name */
const toolLink = (name: string) =>
  page()
    .getAllByRole('link', { name })
    .find((a) => a.classList.contains('tool'));

test('tools: the new tools have cards', async () => {
  localStorage.removeItem('procademy.toolprefs.v1');
  await go('#/tools');
  expect(text(main())).toMatch(/Time, money and place value/);
  expect(toolLink('Ratio table')).toHaveAttribute('href', '#/ratios');
  expect(toolLink('Counting money')).toHaveAttribute('href', '#/money');
});

test('tools: a short how-to on each tool page', async () => {
  await go('#/data');
  expect(main().querySelector('.tool-how summary')).toHaveTextContent('How to use this tool');
  const guides = (V.tools as unknown as { GUIDES: Record<string, string[]> }).GUIDES;
  expect(guides.data!.length).toBeGreaterThanOrEqual(3);
});

test('tools: a tool opens as it was left', async () => {
  V.tools.pref!('fractions', { op: 'mul', ins: ['2/3', '3/4', ''] });
  await go('#/fractions');
  const lab = (main() as HTMLElement & { __fractions: { op: string; a: string } }).__fractions;
  expect(lab.op).toBe('mul');
  expect(lab.a).toBe('2/3');
  localStorage.removeItem('procademy.toolprefs.v1');
});
