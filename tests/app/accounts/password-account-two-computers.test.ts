// An account with a username and password, on two computers that share the stand-in Firebase: making one (the grade
// first, the username and password checked before anything is sent), erasing progress behind the password, saving
// online by itself, logging out, logging in on another computer, a shared computer asking before mixing progress, a
// taken username, and deleting the account.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import {
  account,
  confirmDelete,
  createAccount,
  device,
  logIn,
  makeServer,
  msgOf,
  openProfile,
  savedState,
} from '../helpers/stand-ins/firebase.ts';

const S = STORE;
const server = makeServer();
const EMAIL = 'priyaan@learners.procademy.invalid';
let uid1 = '';

beforeAll(async () => {
  // computer 1: Priyaan, some progress, then an account
  ACCOUNT.useBackend(null);
  S.reset();
  S.setProfile({ name: 'Priyaan', grade: 7, avatar: { hue: 140 } });
  S.setSkill('math7.add-negatives', { level: 3, tries: 7, right: 7, sets: 1, last: Date.now() });
  ACCOUNT.useBackend(device(server));
  await openProfile();
  S.setProfile({ grade: null });
  await openProfile();
});
afterAll(async () => {
  await ACCOUNT.logOut(true);
  ACCOUNT.useBackend(null);
  S.reset();
});

describe('computer 1: making an account', () => {
  test('accounts: making one asks the grade first', async () => {
    await createAccount({ user: 'priyaan', pass: 'mathrocks1' });
    expect(page().getByRole('combobox', { name: 'What grade are you in?' })).toBeInTheDocument();
    expect(msgOf('#ac-new')).toMatch(/Choose your grade/);
    expect(server.users[EMAIL]).toBeUndefined();
  });

  test('accounts: a username with spaces is refused before anything is sent', async () => {
    await createAccount({ grade: '7', user: 'Bad Name', pass: 'mathrocks1' });
    expect(msgOf('#ac-new')).toMatch(/3 to 20 letters/);
  });

  test('accounts: a short password is refused', async () => {
    await createAccount({ user: 'priyaan', pass: 'short' });
    expect(msgOf('#ac-new')).toMatch(/at least 8/);
  });

  test('accounts: making an account saves this device’s progress online, and the header shows you are signed in', async () => {
    await createAccount({ user: 'priyaan', pass: 'mathrocks1' });
    await waitFor(() => expect(text(main())).toMatch(/Signed in as @priyaan/));
    uid1 = server.users[EMAIL]!.uid;
    expect(uid1).toBeTruthy();
    expect(server.docs[uid1]).toBeTruthy();
    expect(savedState(server, uid1).skills['math7.add-negatives']!.level).toBe(3);
    expect(document.querySelector('#avatar-btn .av-dot')).toBeInTheDocument();
  });
});

describe('Erase all progress while signed in with a password: it asks for the password', () => {
  const LK = ACCOUNT.lock;

  test('erase: signed in with a password, the button says it erases the account’s progress too', async () => {
    await go('#/settings');
    expect(LK.locked()).toBeTruthy();
    expect(text(document.getElementById('lock-card'))).toMatch(/here and in your account/);
  });

  test('erase: it asks for the account password', async () => {
    const card = within(document.getElementById('lock-card')!);
    await user.click(card.getByRole('button', { name: 'Erase all progress', hidden: true }));
    expect(text(document.getElementById('lock-form'))).toMatch(/Your account password/);
  });

  test('erase: the wrong password erases nothing', async () => {
    const form = within(document.getElementById('lock-form')!);
    await typeInto(form.getByLabelText('Your account password'), 'not-it-123');
    await user.click(form.getByRole('button', { name: 'Erase all progress', hidden: true }));
    await waitFor(() => expect(text(document.getElementById('lk-msg'))).toMatch(/isn’t your account password/), {
      timeout: 4000,
    });
    expect(S.skill('math7.add-negatives').level).toBe(3);
  });

  test('erase: the right password is accepted', async () => {
    expect(await LK.check('mathrocks1')).toBeTruthy();
    await user.click(
      within(document.getElementById('lock-form')!).getByRole('button', { name: 'Cancel', hidden: true }),
    );
  });
});

describe('saved online, logged out, and on another computer', () => {
  test('accounts: practice is saved online automatically', async () => {
    await openProfile();
    S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    // a change is saved online by itself, a few seconds later
    await expect
      .poll(() => savedState(server, uid1).skills['math7.circles'], { timeout: 8000, interval: 200 })
      .toBeTruthy();
    await waitFor(() => expect(text(document.getElementById('sync-line'))).toMatch(/Saved online/));
  });

  test('accounts: logging out clears this computer (unless a copy is kept)', async () => {
    await user.click(within(account()).getByRole('button', { name: 'Log out' }));
    await user.click(within(document.getElementById('ac-more')!).getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(ACCOUNT.user()).toBeNull());
    expect(Object.keys(S.get().skills)).toHaveLength(0);
    await waitFor(() => expect(text(main())).toMatch(/Create an account/));
  });

  test('accounts: a wrong password is refused', async () => {
    // computer 2: a different device logs in and gets everything
    ACCOUNT.useBackend(device(server));
    S.reset();
    await openProfile();
    await logIn('priyaan', 'wrongpass1');
    await waitFor(() => expect(msgOf('#ac-in')).toMatch(/don’t match/));
    expect(ACCOUNT.user()).toBeNull();
  });

  test('accounts: logging in on another computer brings all the progress and the profile', async () => {
    await typeInto(within(main().querySelector<HTMLElement>('#ac-in')!).getByLabelText('Password'), 'mathrocks1');
    await user.click(within(main().querySelector<HTMLElement>('#ac-in')!).getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(ACCOUNT.user()).toBeTruthy());
    await waitFor(() => expect(S.skill('math7.add-negatives').level).toBe(3));
    expect(S.skill('math7.circles').level).toBe(2);
    expect(S.get().profile.name).toBe('Priyaan');
  });
});

describe('a shared computer with someone else’s progress: ask first', () => {
  beforeAll(async () => {
    await ACCOUNT.logOut(true);
    S.reset();
    S.setSkill('math8.slope', { level: 1, tries: 3, right: 1, sets: 1, last: Date.now() });
    ACCOUNT.useBackend(device(server));
    await openProfile();
  });

  test('accounts: when this computer already has other progress, it asks before mixing them', async () => {
    await logIn('priyaan', 'mathrocks1');
    await waitFor(() => expect(text(main())).toMatch(/Two sets of progress/));
    expect(page().getByRole('button', { name: 'Add it to my account' })).toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Use only my account’s progress' })).toBeInTheDocument();
  });

  test('accounts: "use only my account’s progress" leaves the other progress out of the account', async () => {
    await user.click(page().getByRole('button', { name: 'Use only my account’s progress' }));
    await waitFor(() => expect(S.get().skills['math8.slope']).toBeUndefined());
    await waitFor(() => expect(S.skill('math7.add-negatives').level).toBe(3));
    expect(savedState(server, uid1).skills['math8.slope']).toBeUndefined();
  });
});

describe('username taken; delete the account', () => {
  beforeAll(async () => {
    await ACCOUNT.logOut(true);
    ACCOUNT.useBackend(device(server));
    await openProfile();
  });

  test('accounts: a taken username says so', async () => {
    await createAccount({ user: 'priyaan', pass: 'another123', grade: '7' });
    await waitFor(() => expect(msgOf('#ac-new')).toMatch(/already taken/));
  });

  test('accounts: deleting first asks for the username to be typed out', async () => {
    await logIn('priyaan', 'mathrocks1');
    await waitFor(() => expect(ACCOUNT.user()).toBeTruthy());
    const danger = await waitFor(() => within(main().querySelector<HTMLElement>('details.ac-danger')!));
    // deleting asks for the password, then for the username typed out
    await typeInto(danger.getByLabelText('Password'), 'mathrocks1');
    await user.click(danger.getByRole('button', { name: 'Delete my account', hidden: true }));
    await waitFor(() => expect(document.getElementById('ac-del-yes')).toBeInTheDocument());
    expect(server.docs[uid1]).toBeTruthy();
    expect(document.getElementById('ac-del-yes')).toBeDisabled();
  });

  test('accounts: deleting the account removes everything saved online', async () => {
    await confirmDelete();
    expect(server.docs[uid1]).toBeUndefined();
    expect(server.users[EMAIL]).toBeUndefined();
    expect(ACCOUNT.user()).toBeNull();
  });
});
