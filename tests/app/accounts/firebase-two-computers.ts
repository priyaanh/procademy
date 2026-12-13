/* A stand-in for Firebase that behaves like it, as the old browser suite had for profiles and accounts: users and
   saved documents kept in memory on one "server", which every device made from it shares, so a second computer sees
   what the first saved. Like Firebase: one account per email address; saving needs a confirmed email (or a sign-in
   button, or a username's made-up address); the sign-in buttons say who you are. The server's switches stand in
   for Firebase still loading or unreachable, a pop-up closed, an email that can't be sent. */
import { waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers.ts';

type Backend = NonNullable<Parameters<typeof ACCOUNT.useBackend>[0]>;
interface ServerUser {
  uid: string;
  pw: string | null;
  email: string | null;
  key: string;
  name?: string;
  verified?: boolean;
  via?: string;
}
interface Who {
  email?: string | null;
  login?: string;
  id?: string;
}
export interface Server {
  users: Record<string, ServerUser>;
  docs: Record<string, { state: string; username: string } & Record<string, unknown>>;
  n: number;
  mails: string[];
  /** who each sign-in button says you are */
  as: Record<string, Who>;
  status?: string | null;
  providers?: string[] | null;
  sendFail?: string | null;
  socialFail?: string | null;
}

/** a fresh server, with who each sign-in button says you are */
export function makeServer(): Server {
  return {
    users: {},
    docs: {},
    n: 0,
    mails: [],
    as: {
      google: { email: 'kid@gmail.com' },
      github: { login: 'OctoKid', email: 'octo@example.com' },
      facebook: { email: 'kid@gmail.com' },
    },
  };
}

/** a computer signing in to the server: each has its own signed-in user */
export function device(server: Server): Backend {
  let cur: ServerUser | null = null;
  const err = (c: string) => Object.assign(new Error(c), { code: c });
  const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));
  const b = {
    ready: Promise.resolve(),
    status: () => server.status || 'ready',
    providers: server.providers || ['google'],
    onChange() {},
    current: () =>
      cur && { uid: cur.uid, email: cur.email, via: cur.via || null, verified: !!cur.verified, name: cur.name || '' },
    async signUp(email: string, pw: string, name: string) {
      if (Object.values(server.users).some((u) => u.email === email)) throw err('auth/email-already-in-use');
      const uid = 'u' + ++server.n;
      server.users[email] = { uid, pw, email, key: email, name, verified: false };
      cur = server.users[email]!;
      return { uid, email, verified: false, name };
    },
    async signIn(email: string, pw: string) {
      const u = server.users[email];
      if (!u || u.pw !== pw) throw err('auth/invalid-credential');
      cur = u;
      return { uid: u.uid, email, verified: !!u.verified, name: u.name || '' };
    },
    async sendVerification() {
      if (server.sendFail) throw err(server.sendFail);
      server.mails.push(cur!.email!);
    },
    async checkVerified() {
      return !!cur!.verified;
    },
    async social(name: string) {
      if (server.socialFail) throw err(server.socialFail);
      const who = server.as[name]!,
        key = name + ':' + (who.login || who.email || who.id);
      if (!server.users[key]) {
        if (who.email && Object.values(server.users).some((u) => u.email === who.email))
          throw err('auth/account-exists-with-different-credential');
        server.users[key] = { uid: 'u' + ++server.n, pw: null, email: who.email || null, via: name, key };
      }
      cur = server.users[key]!;
      return { uid: cur.uid, email: cur.email, via: name, login: who.login || null };
    },
    async signOut() {
      cur = null;
    },
    async load(uid: string) {
      if (!cur || cur.uid !== uid) throw err('permission-denied');
      return server.docs[uid] ? copy(server.docs[uid]) : null;
    },
    async save(uid: string, data: Server['docs'][string]) {
      if (!cur || cur.uid !== uid || (!cur.via && !cur.verified && !cur.email!.endsWith('@learners.procademy.invalid')))
        throw err('permission-denied');
      server.docs[uid] = copy(data);
    },
    async changePassword(o: string, n: string) {
      if (cur!.pw !== o) throw err('auth/invalid-credential');
      cur!.pw = n;
    },
    async reauth(pw: string) {
      if (!cur || cur.pw !== pw) throw err('auth/invalid-credential');
    },
    async remove(pw: string | null) {
      if (cur!.via ? pw !== null : cur!.pw !== pw) throw err('auth/invalid-credential');
      delete server.docs[cur!.uid];
      delete server.users[cur!.key];
      cur = null;
    },
    async resetPassword() {},
  };
  return b as unknown as Backend;
}

/** the progress saved online for a uid, read back */
export const savedState = (server: Server, uid: string) =>
  JSON.parse(server.docs[uid]!.state) as { skills: Record<string, { level: number }> };

/** the profile page, drawn afresh */
export async function openProfile(): Promise<HTMLElement> {
  await go('#/settings');
  return go('#/profile');
}

/** the account part of the profile page */
export const account = () => document.getElementById('account')!;
/** the words of the message under a form (its .ac-msg, a live alert) */
export const msgOf = (sel: string) => main().querySelector(`${sel} .ac-msg`)?.textContent ?? '';

/** make an account as a learner does, step by step: the grade (when asked) at the top, then a username, Next, a
    password twice, Next, an email if given, and Create my account. A step that is refused stops there, with its
    message under the form. */
export async function createAccount(o: { user: string; pass: string; pass2?: string; email?: string; grade?: string }) {
  const form = main().querySelector<HTMLElement>('#ac-new')!,
    f = within(form),
    step = () => form.querySelector('#ac-step-n')!.textContent ?? '';
  // back to the first step, where a refused try left off
  for (let back = f.queryByRole('button', { name: 'Back' }); back; back = f.queryByRole('button', { name: 'Back' }))
    await user.click(back);
  if (o.grade !== undefined) {
    const grade = page().queryByRole('combobox', { name: 'What grade are you in?' });
    if (grade) await user.selectOptions(grade, o.grade);
  }
  await typeInto(f.getByRole('textbox', { name: 'Username' }), o.user);
  await user.click(f.getByRole('button', { name: 'Next' }));
  if (!/^Step 2/.test(step())) return;
  await typeInto(f.getByLabelText('Password'), o.pass);
  await typeInto(f.getByLabelText('Password again'), o.pass2 ?? o.pass);
  await user.click(f.getByRole('button', { name: 'Next' }));
  if (!/^Step 3/.test(step())) return;
  if (o.email !== undefined) await typeInto(f.getByRole('textbox', { name: /^Email/ }), o.email);
  await user.click(f.getByRole('button', { name: 'Create my account' }));
}

/** log in with the Log in tab */
export async function logIn(id: string, pw: string): Promise<void> {
  await user.click(within(account()).getByRole('tab', { name: 'Log in' }));
  const form = within(main().querySelector<HTMLElement>('#ac-in')!);
  await typeInto(form.getByLabelText('Username or email'), id);
  await typeInto(form.getByLabelText('Password'), pw);
  await user.click(form.getByRole('button', { name: 'Log in' }));
}

/** deleting asks for the username typed out: type it and confirm */
export async function confirmDelete(): Promise<void> {
  const sure = document.getElementById('ac-del-form')!;
  await typeInto(within(sure).getByLabelText(/To be sure, type your username/), ACCOUNT.user()!.username);
  await user.click(document.getElementById('ac-del-yes')!);
  await waitFor(() => expect(ACCOUNT.user()).toBeNull());
}
