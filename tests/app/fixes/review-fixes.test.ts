// Fixes from review: a deleted note stays deleted across computers, a link naming a built-in ("constructor") isn't
// taken for a skill, the More sheet closes on the page already open, and a won Balance puzzle keeps its win.
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;

beforeAll(() => S.reset());

test('notes: a deleted note stays deleted when another computer still has the old one', () => {
  S.setNote('math7.add-negatives', 'Remember the signs');
  S.setNote('math7.add-negatives', '');
  const merged = ACCOUNT.merge(S.get(), { notes: { 'math7.add-negatives': { text: 'Remember the signs', t: 1 } } });
  expect(merged.notes['math7.add-negatives']!.text).toBe('');
  expect(S.note('math7.add-negatives')).toBe('');
});

test('links: an id like “constructor” isn’t mistaken for a skill or course', () => {
  const link = DRAW.encode(JSON.stringify({ k: 'p', id: 'constructor', seed: 'a1', score: 1, total: 7 }));
  expect(CHALLENGE.read(link)).toBeFalsy();
  expect(A.skills.constructor).toBeFalsy();
  expect(A.courseById('__proto__')).toBeFalsy();
  expect(A.whereIs('toString')).toBeFalsy();
});

test('tab bar: More closes even when the page chosen is the one already open', async () => {
  await go('#/settings');
  const tabbar = document.querySelector<HTMLElement>('nav.tabbar')!,
    sheet = document.getElementById('more-sheet')!;
  await user.click(within(tabbar).getByRole('button', { name: 'More' }));
  expect(sheet).toBeVisible();
  const settings = within(sheet)
    .getAllByRole('link')
    .find((a) => a.getAttribute('href') === '#/settings')!;
  await user.click(settings);
  expect(sheet).not.toBeVisible();
});

test('balance: once level, Show a hint is off and the win stays on screen', async () => {
  localStorage.removeItem(BALANCE.KEY);
  await go('#/balance/1');
  const board = () => (main() as HTMLElement & { __balance?: { solution: { p: number }[]; won: boolean } }).__balance!;
  const right = board().solution[0]!.p;
  await user.click(within(page().getByRole('group', { name: 'Weight cards' })).getByRole('button'));
  await user.click(
    page().getByRole('button', { name: new RegExp(`^Peg ${Math.abs(right)} on the ${right < 0 ? 'left' : 'right'}:`) }),
  );
  expect(board().won).toBe(true);
  expect(page().getByRole('button', { name: 'Show a hint' })).toBeDisabled();
  expect(main().querySelector('#bl-status')).toHaveTextContent(/Balanced/);
  localStorage.removeItem(BALANCE.KEY);
});
