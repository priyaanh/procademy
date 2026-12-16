// The tutor's panel while the AI on this device downloads (unlimited mode): each step of its progress brings the
// percentage up to date, and leaves the rest of the panel as it is: the chat, an open More, the settings' controls,
// and the one the keyboard is on.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { go, tick } from '../helpers/index.ts';
import { answerWith, askAndWait, free, panel } from '../helpers/stand-ins/tutor.ts';

const T = TUTOR,
  UI = TUTORUI;
const local0 = { ...T.local };
const net = answerWith(['Add the tops: 1/4 + 2/4 = 3/4.']);
/** steps of a download, as the on-device AI reports them */
const download = (...steps: number[]) => {
  for (const f of steps) {
    T.local = { ...T.local, state: 'loading', progress: { text: '', fraction: f } };
    T._emit();
  }
};

beforeAll(async () => {
  STORE.reset();
  STORE.setProfile({ welcomed: true, grade: 7, tutor: undefined });
  free();
  await go('#/courses');
  UI.open();
  UI.reset();
  await tick(20);
  await askAndWait('How do I add 1/4 and 2/4?');
});
afterAll(() => {
  net.restore();
  T.local = local0;
  T._emit();
  UI.close();
});

test('tutor panel: a download’s progress leaves the chat as it is, an open More included', () => {
  const answer = panel().querySelector<HTMLElement>('.tmsg.assistant:last-child')!;
  const more = within(answer).getByRole('button', { name: 'More' });
  more.click();
  expect(more).toHaveAttribute('aria-expanded', 'true');
  download(0.1, 0.2, 0.3);
  expect(panel().querySelector('.tmsg.assistant:last-child')).toBe(answer);
  expect(more).toHaveAttribute('aria-expanded', 'true');
  expect(within(answer).getByRole('button', { name: 'Copy' })).toBeVisible();
});

test('tutor panel: in the settings, the percentage moves and the checkbox with the keyboard keeps it', () => {
  UI.showSettings();
  download(0.4);
  const box = within(panel()).getByRole('checkbox', { name: /Also run the free AI on this device/ });
  box.focus();
  download(0.45, 0.5);
  expect(panel()).toHaveTextContent('Getting ready · 50%');
  expect(within(panel()).getByRole('checkbox', { name: /Also run the free AI on this device/ })).toBe(box);
  expect(box).toHaveFocus();
});
