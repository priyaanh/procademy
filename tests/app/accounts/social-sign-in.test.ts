// Signing in with Google, GitHub and Facebook through the stand-in Firebase: one click signs in and saves this
// device's progress, with no password controls; what it says while sign-in loads, can't load, or its window is
// closed; another computer gets the progress back; deleting asks the sign-in service; GitHub gives the username;
// one account per email; an account with no email still works.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { main, page, text, user } from '../helpers/index.ts';
import {
  account,
  confirmDelete,
  device,
  makeServer,
  msgOf,
  openProfile,
  savedState,
} from '../helpers/stand-ins/firebase.ts';

const S = STORE;
const server = makeServer();
/** a sign-in button, by the service's name */
const signInWith = (name: string) => page().getByRole('button', { name: new RegExp(`Continue with ${name}`) });
/** the sign-in buttons' message */
const socialMsg = () => msgOf('#ac-g');
/** delete a signed-in account: its button (in the folded Delete my account part), then the username typed out */
async function deleteAccount() {
  const danger = within(main().querySelector<HTMLElement>('details.ac-danger')!);
  await user.click(danger.getByRole('button', { name: 'Delete my account', hidden: true }));
  await waitFor(() => expect(document.getElementById('ac-del-form')).toBeInTheDocument());
  await confirmDelete();
}

afterAll(async () => {
  await ACCOUNT.logOut(true);
  server.providers = null;
  ACCOUNT.useBackend(null);
  S.reset();
});

describe('Google: one click signs in and saves this device’s progress; no password controls; deleting asks Google', () => {
  const G = 'google:kid@gmail.com';

  beforeAll(async () => {
    ACCOUNT.useBackend(device(server));
    S.reset();
    S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    await openProfile();
  });

  test('google: the profile offers Continue with Google, and a username and password as well', () => {
    expect(signInWith('Google')).toHaveTextContent(/Continue with Google/);
    expect(main().querySelector('#ac-new')).toBeInTheDocument();
  });

  test('google: a click before sign-in has loaded asks to press again, instead of a pop-up the browser would block', async () => {
    server.status = 'loading';
    await user.click(signInWith('Google'));
    await waitFor(() => expect(socialMsg()).toMatch(/still loading/));
    expect(ACCOUNT.user()).toBeNull();
    expect(server.users[G]).toBeUndefined();
  });

  test('google: when sign-in can’t load, it says so plainly', async () => {
    server.status = 'failed';
    await user.click(signInWith('Google'));
    await waitFor(() => expect(socialMsg()).toMatch(/can’t be reached/));
    expect(ACCOUNT.user()).toBeNull();
  });

  test('google: closing the Google window says so, and the button works again', async () => {
    server.status = null;
    server.socialFail = 'auth/popup-closed-by-user';
    await user.click(signInWith('Google'));
    await waitFor(() => expect(socialMsg()).toMatch(/The Google window was closed before/));
    expect(ACCOUNT.user()).toBeNull();
    expect(signInWith('Google')).toBeEnabled();
  });

  test('google: one click signs in, saves this device’s progress online, and shows no password controls', async () => {
    server.socialFail = null;
    await user.click(signInWith('Google'));
    await waitFor(() => expect(text(main())).toMatch(/Signed in as @kid \(kid@gmail\.com\) with Google/));
    const gUser = server.users[G]!;
    expect(ACCOUNT.user()).toBeTruthy();
    expect(gUser).toBeTruthy();
    await waitFor(() => expect(server.docs[gUser.uid]).toBeTruthy());
    expect(savedState(server, gUser.uid).skills['math7.circles']).toBeTruthy();
    expect(within(account()).queryByRole('button', { name: 'Change password', hidden: true })).toBeNull();
    expect(main().querySelector('#ac-del-pw')).not.toBeInTheDocument();
  });

  test('google: signing in with Google on another computer brings the progress back', async () => {
    await ACCOUNT.logOut(true);
    ACCOUNT.useBackend(device(server));
    await openProfile();
    await user.click(signInWith('Google'));
    await waitFor(() => expect(ACCOUNT.user()).toBeTruthy());
    await waitFor(() => expect(S.skill('math7.circles').level).toBe(2));
  });

  test('google: deleting a Google account asks Google, not a password, and removes everything saved online', async () => {
    const uid = server.users[G]!.uid;
    await deleteAccount();
    expect(server.docs[uid]).toBeUndefined();
    expect(server.users[G]).toBeUndefined();
    expect(ACCOUNT.user()).toBeNull();
  });
});

describe('GitHub and Facebook: offered once switched on; GitHub gives the username; one account per email', () => {
  const GH = 'github:OctoKid';

  beforeAll(async () => {
    server.providers = ['google', 'github', 'facebook'];
    ACCOUNT.useBackend(device(server));
    S.reset();
    await openProfile();
  });

  test('sign-in buttons: GitHub and Facebook are offered once switched on, beside Google and a username', () => {
    expect(signInWith('GitHub')).toHaveTextContent(/Continue with GitHub/);
    expect(signInWith('Facebook')).toHaveTextContent(/Continue with Facebook/);
    expect(signInWith('Google')).toBeInTheDocument();
    expect(main().querySelector('#ac-new')).toBeInTheDocument();
  });

  test('github: closing the GitHub window says so, by name', async () => {
    server.socialFail = 'auth/popup-closed-by-user';
    await user.click(signInWith('GitHub'));
    await waitFor(() => expect(socialMsg()).toMatch(/The GitHub window was closed before/));
    expect(ACCOUNT.user()).toBeNull();
  });

  test('github: one click signs in, the username is the GitHub login, and there are no password controls', async () => {
    server.socialFail = null;
    await user.click(signInWith('GitHub'));
    await waitFor(() => expect(text(main())).toMatch(/Signed in as @octokid \(octo@example\.com\) with GitHub/));
    const ghUser = server.users[GH]!;
    expect(ACCOUNT.user()).toBeTruthy();
    expect(ghUser).toBeTruthy();
    await waitFor(() => expect(server.docs[ghUser.uid]).toBeTruthy());
    expect(document.getElementById('ac-del-box')!.textContent).toMatch(/GitHub will ask you to confirm/);
    expect(within(account()).queryByRole('button', { name: 'Change password', hidden: true })).toBeNull();
    expect(main().querySelector('#ac-del-pw')).not.toBeInTheDocument();
  });

  test('github: deleting asks GitHub, not a password, and removes everything saved online', async () => {
    const uid = server.users[GH]!.uid;
    await deleteAccount();
    expect(server.docs[uid]).toBeUndefined();
    expect(server.users[GH]).toBeUndefined();
    expect(ACCOUNT.user()).toBeNull();
  });

  test('facebook: an email that already has an account (from Google) says to sign in that way', async () => {
    // a Google account for the same email as Facebook gives
    await waitFor(() => expect(signInWith('Google')).toBeInTheDocument());
    await user.click(signInWith('Google'));
    await waitFor(() => expect(ACCOUNT.user()).toBeTruthy());
    await ACCOUNT.logOut(true);
    ACCOUNT.useBackend(device(server));
    await openProfile();
    await user.click(signInWith('Facebook'));
    await waitFor(() => expect(socialMsg()).toMatch(/already has a Procademy account, made another way/));
    expect(ACCOUNT.user()).toBeNull();
    expect(signInWith('Facebook')).toBeEnabled();
  });

  test('facebook: an account with no email (signed up by phone) still works', async () => {
    server.as.facebook = { id: 'fb-phone-only', email: null };
    await user.click(signInWith('Facebook'));
    await waitFor(() => expect(text(main())).toMatch(/Signed in as @facebook with Facebook\./));
    expect(ACCOUNT.user()).toBeTruthy();
    expect(document.getElementById('ac-del-box')!.textContent).toMatch(/Facebook will ask you to confirm/);
  });
});
