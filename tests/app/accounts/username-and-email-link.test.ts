// Accounts, with a stand-in for the sign-in service: a new account keeps the progress, each device's last save, a
// new username (which needs the password), two copies side by side, and signing in with a link sent by email.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers/index.ts';
import { standInService } from '../helpers/stand-ins/accounts.ts';

const S = STORE;
const { srv, device } = standInService();
const me = () => ACCOUNT.user();
const docState = (uid: string) => JSON.parse(srv.docs[uid]!.state);
const form = (id: string) => within(document.getElementById(id)!);

/** the Profile page drawn afresh, as the old suite did: away to another address first */
async function goProfile() {
  await go('#/x-set');
  return go('#/profile');
}

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, name: 'Ria', grade: 7 });
  S.setSkill('math7.circles', { level: 3, tries: 7, right: 7, sets: 1, last: Date.now() });
  ACCOUNT.useBackend(device(false));
  await goProfile();
});

afterAll(async () => {
  if (me()) await ACCOUNT.logOut(true);
  ACCOUNT.useBackend(null);
  localStorage.removeItem('procademy.linkemail.v1');
  S.reset();
});

describe('a new account, its devices, and a new username', () => {
  let oldUid = '';
  const changeIt = () => user.click(page().getByRole('button', { name: 'Change it' }));

  test('email link: not offered until the owner switches it on', () => {
    expect(page().queryByRole('button', { name: 'Email me a link' })).not.toBeInTheDocument();
  });

  test('devices: each device’s last save goes with the account and shows on the Profile page', async () => {
    const steps = form('ac-new');
    await typeInto(steps.getByLabelText('Username'), 'comet7');
    await user.click(steps.getByRole('button', { name: 'Next' }));
    await typeInto(steps.getByLabelText('Password'), 'orbit12345');
    await typeInto(steps.getByLabelText('Password again'), 'orbit12345');
    await user.click(steps.getByRole('button', { name: 'Next' }));
    await user.click(steps.getByRole('button', { name: 'Create my account' }));
    await waitFor(() => expect(me() && srv.docs[me()!.uid]).toBeTruthy());
    oldUid = me()!.uid;
    await goProfile();
    expect(page().getByText('This device').closest('.ac-devices')).toBeInTheDocument();
    expect(docState(oldUid).profile.devices[ACCOUNT.deviceId()].at).toBeGreaterThan(0);
  });

  test('devices: two copies keep every device, each with its latest time', () => {
    const dm = ACCOUNT.merge(
      {
        saved: 2,
        profile: { name: 'A', devices: { a: { name: 'iPad, Safari', at: 5 } } },
        days: { [S.today()]: { q: 1, right: 1, pts: 1 } },
      },
      { saved: 1, profile: { devices: { a: { name: 'iPad, Safari', at: 9 }, b: { name: 'Mac, Chrome', at: 3 } } } },
    );
    const devices = (dm.profile as { devices: Record<string, { at: number }> }).devices;
    expect(devices.a!.at).toBe(9);
    expect(devices.b!.at).toBe(3);
  });

  test('new username: the wrong password changes nothing', async () => {
    await user.click(page().getByRole('button', { name: 'Change username' }));
    await typeInto(page().getByLabelText('New username'), 'nova_7');
    await typeInto(page().getByLabelText('Your password'), 'not-it-123');
    await changeIt();
    await waitFor(() => expect(form('ac-name-form').getByRole('alert')).toHaveTextContent(/isn’t your password/));
    expect(me()!.username).toBe('comet7');
    expect(srv.users['comet7@learners.procademy.invalid']).toBeTruthy();
  });

  test('new username: the account moves to the new name with all its progress, and the old name is freed', async () => {
    await typeInto(page().getByLabelText('Your password'), 'orbit12345');
    await changeIt();
    await waitFor(() => expect(me()?.username).toBe('nova_7'));
    const nu = me()!;
    expect(srv.users['comet7@learners.procademy.invalid']).toBeUndefined();
    expect(srv.users['nova_7@learners.procademy.invalid']).toBeTruthy();
    expect(srv.docs[oldUid]).toBeUndefined();
    expect(srv.docs[nu.uid]!.username).toBe('nova_7');
    expect(docState(nu.uid).skills['math7.circles'].level).toBe(3);
    await ACCOUNT.logOut(true);
  });
});

describe('two copies: what each one holds, side by side', () => {
  test('two copies: what is on this computer and in the account, side by side, with what adding keeps', async () => {
    S.setSkill('math8.slope', { level: 1, tries: 3, right: 1, sets: 1, last: Date.now() });
    ACCOUNT.useBackend(device(false));
    await goProfile();
    await user.click(page().getByRole('tab', { name: 'Log in' }));
    const logIn = form('ac-in');
    await typeInto(logIn.getByLabelText('Username or email'), 'nova_7');
    await typeInto(logIn.getByLabelText('Password'), 'orbit12345');
    await user.click(logIn.getByRole('button', { name: 'Log in' }));
    await page().findByRole('button', { name: 'Add it to my account' });
    const copies = main().querySelector('.mg-copies');
    expect(main().querySelectorAll('.mg-copy')).toHaveLength(2);
    expect(copies).toHaveTextContent(/In your account/);
    expect(copies).toHaveTextContent(/1 skill practiced/);
    expect(main().querySelector('.ac-how')).toBeInTheDocument();
    await user.click(page().getByRole('button', { name: 'Use only my account’s progress' }));
    await waitFor(() => expect(page().queryByRole('button', { name: 'Add it to my account' })).not.toBeInTheDocument());
    await ACCOUNT.logOut(true);
  });
});

describe('sign in with an email link, once switched on', () => {
  let linkUid = '';

  beforeAll(async () => {
    ACCOUNT.useBackend(device(true));
    await goProfile();
  });

  test('email link: the link is emailed once asked for', async () => {
    await typeInto(page().getByLabelText('Email'), 'kid@example.com');
    await user.click(page().getByRole('button', { name: 'Email me a link' }));
    await waitFor(() => expect(srv.links).toHaveLength(1));
    expect(srv.links[0]).toBe('kid@example.com');
    await waitFor(() => expect(form('ac-link').getByRole('alert')).toHaveTextContent(/We sent a link/));
  });

  test('email link: opening it on the same device signs in, with no password to ask for', async () => {
    expect(await ACCOUNT.finishLink(null, 'https://example.test/?apiKey=k&mode=signIn&oobCode=good')).toBe('uploaded');
    expect(me()!.via).toBe('link');
    expect(ACCOUNT.lock.locked()).toBe(false);
  });

  test('email link: no password controls for an account without a password', async () => {
    await goProfile();
    expect(page().queryByRole('button', { name: 'Change password' })).not.toBeInTheDocument();
    expect(main().querySelector('#account')).toHaveTextContent(/with an email link/);
  });

  test('new username: an account that logs in by email needs no password to change its name', async () => {
    await user.click(page().getByRole('button', { name: 'Change username' }));
    expect(page().queryByLabelText('Your password')).not.toBeInTheDocument();
  });

  test('new username: the same account, under its new name', async () => {
    linkUid = me()!.uid;
    await typeInto(page().getByLabelText('New username'), 'kidmath');
    await user.click(page().getByRole('button', { name: 'Change it' }));
    await waitFor(() => expect(me()!.username).toBe('kidmath'));
    expect(me()!.uid).toBe(linkUid);
    expect(srv.docs[linkUid]!.username).toBe('kidmath');
    await ACCOUNT.logOut(true);
  });
});

describe('an email link opened on another device', () => {
  beforeAll(() => {
    localStorage.removeItem('procademy.linkemail.v1');
    ACCOUNT.useBackend(device(true));
  });

  test('email link: opened on another device, it asks for the email first', async () => {
    expect(await ACCOUNT.finishLink(null, 'https://example.test/?mode=signIn&oobCode=good')).toBe('email');
    expect(me()).toBeNull();
  });

  test('email link: then signs in to the same account', async () => {
    await goProfile();
    await typeInto(form('ac-link-done').getByLabelText('Email'), 'kid@example.com');
    await user.click(page().getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(me()).toBeTruthy());
    expect(me()!.username).toBe('kidmath');
  });
});
