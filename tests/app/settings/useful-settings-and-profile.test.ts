// Settings and Profile, easier to use: one tab strip for both, the look put back in one tap, a saved session that has
// signed out elsewhere, the reminder beside the summary, the last username filled in, and signing up a step at a time
// with the password rules shown.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers/index.ts';
import { samWithAWeek } from '../helpers/learners.ts';

const S = STORE;
/** the strip of tabs Profile and Settings share */
const meTabs = () => page().getByRole('navigation', { name: 'Your profile and settings' });

beforeAll(() => samWithAWeek());

describe('Settings', () => {
  test('settings: tabs for Profile and Settings', async () => {
    await go('#/settings');
    expect(
      within(meTabs())
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['#/profile', '#/settings']);
    const on = within(meTabs()).getByRole('link', { name: 'Settings' });
    expect(on).toHaveClass('on');
    expect(on).toHaveAttribute('aria-current', 'page');
  });

  test('settings: Reset to defaults puts the look back', async () => {
    const choice = (group: string, name: string) =>
      within(page().getByRole('radiogroup', { name: group, hidden: true })).getByRole('radio', { name, hidden: true });
    await user.click(choice('Colors', 'Dark'));
    await user.click(choice('Text size', 'Large'));
    await user.click(page().getByRole('button', { name: 'Reset to defaults', hidden: true }));
    expect(S.get().profile.theme).toBe('system');
    expect(S.get().profile.textSize).toBe('normal');
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });
});

describe('Profile, with accounts on', () => {
  /** an account service that is ready, with no one signed in */
  const signedOut = {
    ready: Promise.resolve(),
    status: () => 'ready',
    providers: [],
    onChange() {},
    current: () => null,
    reauth: async () => {},
  } as unknown as Parameters<typeof ACCOUNT.useBackend>[0];
  /** the sign-up form's own part */
  const signUp = () => within(document.getElementById('ac-new')!);
  const stepShown = (n: number) => !main().querySelector<HTMLElement>(`.ac-step[data-step="${n}"]`)!.hidden;

  beforeAll(() => ACCOUNT.useBackend(signedOut));
  afterAll(() => {
    ACCOUNT.useBackend(null);
    localStorage.removeItem('procademy.lastuser.v1');
  });

  test('accounts: a saved session that has signed out starts signed out, without an error', async () => {
    // a session saved on this browser that has since signed out (elsewhere, or expired)
    localStorage.setItem('procademy.account.v1', JSON.stringify({ uid: 'u-gone', username: 'gone_1' }));
    await ACCOUNT.start!();
    expect(ACCOUNT.user()).toBeFalsy();
    localStorage.removeItem('procademy.account.v1');
  });

  test('profile: the same tabs, and the reminder sits with the summary', async () => {
    localStorage.setItem('procademy.lastuser.v1', 'sam_7');
    await go('#/profile');
    const on = within(meTabs()).getByRole('link', { name: 'Profile' });
    expect(on).toHaveClass('on');
    expect(on).toHaveAttribute('href', '#/profile');
    expect(main().querySelector('.profile-grid > .reminder')).toBeInTheDocument();
  });

  test('profile: the last username used here is filled in to log in', () => {
    expect(page().getByLabelText('Username or email')).toHaveValue('sam_7');
  });

  test('sign up: a step is checked before the next one', async () => {
    await typeInto(signUp().getByLabelText('Username'), 'x');
    await user.click(signUp().getByRole('button', { name: 'Next' }));
    expect(stepShown(1)).toBe(true);
    expect(signUp().getByRole('alert')).toHaveTextContent(/3 to 20/);
  });

  test('sign up: one short step at a time', async () => {
    await typeInto(signUp().getByLabelText('Username'), 'sam_7');
    await user.click(signUp().getByRole('button', { name: 'Next' }));
    expect(stepShown(2)).toBe(true);
    expect(document.getElementById('ac-step-n')).toHaveTextContent(/Step 2 of 3/);
  });

  test('sign up: the rules show what is still missing', async () => {
    await typeInto(signUp().getByLabelText('Password'), 'short');
    expect(signUp().getByText('At least 8 characters')).not.toHaveClass('ok');
  });

  test('sign up: every rule is ticked as it is met', async () => {
    await typeInto(signUp().getByLabelText('Password'), 'telescope9');
    await typeInto(signUp().getByLabelText('Password again'), 'telescope9');
    const rules = main().querySelectorAll('#ac-new [data-rule]');
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule).toHaveClass('ok');
  });

  test('sign up: Show reveals the password', async () => {
    const password = signUp().getByLabelText('Password');
    const show = within(password.parentElement!).getByRole('button', { name: 'Show the password' });
    await user.click(show);
    expect(password).toHaveAttribute('type', 'text');
    expect(show).toHaveAttribute('aria-pressed', 'true');
  });
});
