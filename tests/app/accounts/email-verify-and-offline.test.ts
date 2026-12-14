// An account made with an email, through the stand-in Firebase: one email with a link, and nothing saved online until
// it is clicked; an older account whose email was never confirmed; an email that can't be sent; and the offline file,
// which explains that accounts are on the website.
import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { main, text, user } from '../helpers/index.ts';
import {
  account,
  createAccount,
  device,
  logIn,
  makeServer,
  openProfile,
  savedState,
} from '../helpers/stand-ins/firebase.ts';

const S = STORE;
const server = makeServer();
/** the message on the account card (the waiting screen's alert) */
const accountMsg = () => text(account().querySelector('.ac-msg'));

afterAll(async () => {
  server.sendFail = null;
  delete (window as { PROCADEMY_OFFLINE?: unknown }).PROCADEMY_OFFLINE;
  await ACCOUNT.logOut(true);
  ACCOUNT.useBackend(null);
  S.reset();
});

describe('an account made with an email: one email with a link, and nothing saved online until it is clicked', () => {
  const V = 'parent@example.com';

  beforeAll(async () => {
    ACCOUNT.useBackend(device(server));
    S.reset();
    S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    await openProfile();
  });

  test('verify: an account made with an email gets one email, and saves nothing online until it is confirmed', async () => {
    await createAccount({ user: 'stargazer', pass: 'telescope9', email: V, grade: '7' });
    await waitFor(() => expect(text(account())).toMatch(/Check your email/));
    expect(text(account())).toMatch(/parent@example\.com/);
    expect(server.mails).toHaveLength(1);
    expect(server.docs[server.users[V]!.uid]).toBeUndefined();
    expect(ACCOUNT.status().state).not.toBe('saved');
  });

  test('verify: “I clicked the link” before clicking it says not yet', async () => {
    await user.click(within(account()).getByRole('button', { name: 'I have confirmed my email' }));
    await waitFor(() => expect(accountMsg()).toMatch(/been confirmed yet/));
    expect(server.docs[server.users[V]!.uid]).toBeUndefined();
  });

  test('verify: the link can be sent again, when asked', async () => {
    await user.click(within(account()).getByRole('button', { name: 'Send the link again' }));
    await waitFor(() => expect(accountMsg()).toMatch(/Sent again/));
    expect(server.mails).toHaveLength(2);
  });

  test('verify: coming back after clicking the link carries on: the progress is saved online, under the chosen username', async () => {
    server.users[V]!.verified = true;
    // coming back to the page (a tab shown again), which userEvent can't do
    fireEvent(document, new Event('visibilitychange'));
    await waitFor(() => expect(text(main())).toMatch(/Signed in as @stargazer \(parent@example\.com\)/));
    const uid = server.users[V]!.uid;
    await waitFor(() => expect(server.docs[uid]).toBeTruthy());
    expect(savedState(server, uid).skills['math7.circles']).toBeTruthy();
    expect(server.docs[uid]!.username).toBe('stargazer');
  });
});

describe('an older account whose email was never confirmed: logging in sends nothing, and waits', () => {
  beforeAll(async () => {
    await ACCOUNT.logOut(true);
    server.users['old@example.com'] = {
      uid: 'u' + ++server.n,
      pw: 'oldpassword1',
      email: 'old@example.com',
      key: 'old@example.com',
      name: 'oldtimer',
      verified: false,
    };
    ACCOUNT.useBackend(device(server));
    await openProfile();
  });

  test('verify: logging in never sends an email; it says to use the link from sign-up, or ask for it again', async () => {
    const mailsBefore = server.mails.length;
    await logIn('old@example.com', 'oldpassword1');
    await waitFor(() => expect(text(account())).toMatch(/when you made your account/));
    expect(server.mails).toHaveLength(mailsBefore);
    expect(within(account()).getByRole('button', { name: 'Send the link again' })).toBeInTheDocument();
  });

  test('verify: log out from the waiting screen', async () => {
    await user.click(within(account()).getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(ACCOUNT.user()).toBeNull());
    await waitFor(() => expect(text(main())).toMatch(/Create an account/));
  });
});

test('verify: when the email can’t be sent, it says so and offers to send it again', async () => {
  server.sendFail = 'auth/too-many-requests';
  ACCOUNT.useBackend(device(server));
  await openProfile();
  await createAccount({ user: 'comet', pass: 'nucleus123', email: 'busy@example.com', grade: '7' });
  await waitFor(() => expect(text(account())).toMatch(/couldn’t be sent just now/));
  expect(within(account()).getByRole('button', { name: 'Send the link again' })).toBeInTheDocument();
  server.sendFail = null;
});

test('accounts: the offline file explains that accounts are on the website', async () => {
  await ACCOUNT.logOut(true);
  (window as { PROCADEMY_OFFLINE?: unknown }).PROCADEMY_OFFLINE = { build: 'test' };
  await openProfile();
  expect(text(account())).toMatch(/not in the offline file/);
  delete (window as { PROCADEMY_OFFLINE?: unknown }).PROCADEMY_OFFLINE;
});
