// Settings: the learner's name and the theme; then Home greets by name, search finds skills, and a course page's
// Save button puts the course on Home and takes it off.
import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { go, page, typeInto, user } from '../helpers/index.ts';

const S = STORE;
/** a theme pill: Settings keeps its look section closed, so the pills are found as the old suite pressed them */
const theme = (name: string) =>
  within(page().getByRole('radiogroup', { name: 'Colors', hidden: true })).getByRole('radio', { name, hidden: true });

describe('settings', () => {
  test('settings: the name is saved; the brand stays Procademy', async () => {
    await go('#/settings');
    await typeInto(page().getByRole('textbox', { name: /name/i }), 'Sam');
    expect(S.get().profile.name).toBe('Sam');
    expect(document.querySelector('[data-brand]')).toHaveTextContent('Procademy');
  });

  test('settings: theme applies to <html>', async () => {
    await user.click(theme('Dark'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  test('settings: system theme removes the attribute', async () => {
    await user.click(theme('Device'));
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  test('home greets by name', async () => {
    await go('#/');
    expect(screen.getByRole('main')).toHaveTextContent('Sam');
  });

  test('search finds skills by title', async () => {
    await go('#/search/negative');
    expect(page().getAllByText(/Adding negative numbers/).length).toBeGreaterThan(0);
  });
});

describe('a course page’s Save button', () => {
  test('course: ☆ Save puts the course on the home page', async () => {
    await go('#/course/math-7');
    const save = page().getByRole('button', { name: /^Save 7th grade math/ });
    await user.click(save);
    expect(S.get().profile.enrolled).toContain('math-7');
    expect(document.getElementById('enroll')).toHaveTextContent('Saved');
  });

  test('course: pressing it again takes it off', async () => {
    await user.click(document.getElementById('enroll')!);
    expect(S.get().profile.enrolled).not.toContain('math-7');
    expect(document.getElementById('enroll')).toHaveTextContent(/^\W*Save\b/);
  });
});
