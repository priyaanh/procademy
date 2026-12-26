/* Profiles and accounts (#/profile): your own profile (a name, an avatar, your grade) and, with an account,
   your progress saved online so you can log in on any computer, with no files to move.

   Accounts use Firebase (Google): Firebase Authentication keeps the passwords (hashed, with lockouts after
   repeated wrong guesses), and Cloud Firestore keeps one document per learner that only that learner can
   read or write (firestore.rules). A learner picks a username; no email is needed. The username becomes
   a sign-in address inside the site owner's own Firebase project, which never receives mail; an email,
   if given, is used instead and lets a forgotten password be reset. An account made with an email gets one
   email with a link to confirm the address, and saves online only once it is confirmed (logging in never
   sends one; the learner can ask for the link again). Or a learner signs in with Google,
   GitHub or Facebook (whichever src/account/firebase-config.ts lists): one click in a pop-up, no password to
   remember (the site's policy allows the one frame those pop-ups report back through, from the project's
   own firebaseapp.com address). What is saved online is
   what the site keeps on the device — levels, history, settings, badges, sprint bests — not tutor chats or files.
   Changes are saved a few seconds after they happen and when the page is hidden; another computer's
   changes are merged in when the page is opened or comes back into view.

   A learner can also sign in with a link sent by email (no password), once the owner switches that on (Firebase
   console: Authentication, Sign-in method, Email/Password, Email link) and adds 'emailLink' to signIn in
   src/account/firebase-config.ts. A username can be changed: for an account that logs in with its username, that means a
   new sign-in under the new name with the same progress, and the old one removed.

   The owner turns accounts on once, by following SETUP-ACCOUNTS.md and filling src/account/firebase-config.ts.
   Until then (and in the one-file offline build) the Profile page works on this device only. */

import { AVATAR_HUES as HUES, AVATAR_PERSON_PATHS } from '../core/avatar.ts';
import type { Avatar, DayLog, Devices, Learner, LogEvent, Profile } from '../core/store.ts';

type FirebaseConfig = NonNullable<typeof window.PROCADEMY_FIREBASE>;

interface FbUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  providerData?: { providerId: string }[];
  getIdToken(forceRefresh?: boolean): Promise<string>;
}
interface FbAuth {
  currentUser: FbUser | null;
}
interface FbCredential {
  user: FbUser;
}
interface FbProvider {
  setCustomParameters(params: Record<string, string>): void;
}
interface FbAppSdk {
  initializeApp(options: { apiKey: string; authDomain: string; projectId: string; appId: string }): unknown;
}
interface FbAuthSdk {
  initializeAuth(app: unknown, deps: { persistence: unknown[] }): FbAuth;
  indexedDBLocalPersistence: unknown;
  browserLocalPersistence: unknown;
  browserPopupRedirectResolver: unknown;
  onAuthStateChanged(auth: FbAuth, next: (u: FbUser | null) => void): () => void;
  GithubAuthProvider: new () => FbProvider;
  FacebookAuthProvider: new () => FbProvider;
  GoogleAuthProvider: new () => FbProvider;
  EmailAuthProvider: { credential(email: string | null, password: string): unknown };
  sendSignInLinkToEmail(
    auth: FbAuth,
    email: string,
    settings: { url: string; handleCodeInApp: boolean },
  ): Promise<void>;
  isSignInWithEmailLink(auth: FbAuth, href: string): boolean;
  signInWithEmailLink(auth: FbAuth, email: string, href: string): Promise<FbCredential>;
  updateProfile(user: FbUser, profile: { displayName: string }): Promise<void>;
  createUserWithEmailAndPassword(auth: FbAuth, email: string, password: string): Promise<FbCredential>;
  signInWithEmailAndPassword(auth: FbAuth, email: string, password: string): Promise<FbCredential>;
  sendEmailVerification(user: FbUser, settings?: { url: string } | null): Promise<void>;
  reload(user: FbUser): Promise<void>;
  signInWithPopup(auth: FbAuth, provider: FbProvider, resolver: unknown): Promise<FbCredential>;
  getAdditionalUserInfo(cred: FbCredential): { username?: string | null } | null;
  signOut(auth: FbAuth): Promise<void>;
  reauthenticateWithCredential(user: FbUser, credential: unknown): Promise<FbCredential>;
  reauthenticateWithPopup(user: FbUser, provider: FbProvider, resolver: unknown): Promise<FbCredential>;
  updatePassword(user: FbUser, password: string): Promise<void>;
  deleteUser(user: FbUser): Promise<void>;
  sendPasswordResetEmail(auth: FbAuth, email: string): Promise<void>;
}
interface FbStoreSdk {
  getFirestore(app: unknown): unknown;
  doc(db: unknown, collection: string, id: string): unknown;
  getDoc(ref: unknown): Promise<{ exists(): boolean; data(): AccountDoc }>;
  setDoc(ref: unknown, data: Record<string, unknown>): Promise<void>;
  setDoc(ref: unknown, data: AccountDoc): Promise<void>;
  deleteDoc(ref: unknown): Promise<void>;
}
interface FbError {
  code?: string;
  message?: string;
}

/** who signed in, as the backend tells it */
interface SignedIn {
  uid: string;
  email: string | null;
  via?: string | null;
  verified?: boolean;
  name?: string;
  login?: string | null;
}
/** the learner signed in on this device */
interface Me {
  uid: string;
  username: string;
  email: string | null;
  created: number | null | undefined;
  via?: string | null;
  waiting?: boolean;
  sent?: boolean;
}
type SyncState = 'off' | 'saving' | 'saved' | 'offline' | 'error';
/** what is saved online for one learner (see pack) */
interface AccountDoc {
  v: number;
  username: string;
  created: number;
  updated: number;
  state: string;
  sprints: string;
}
/** the stand-in backends in the tests may leave these out */
type Optional = 'status' | 'setName' | 'reauth';
type Backend = Omit<ReturnType<typeof firebaseBackend>, Optional> &
  Partial<Pick<ReturnType<typeof firebaseBackend>, Optional>>;
interface SavedSession {
  uid?: string;
  username?: string;
  created?: number | null;
  via?: string;
}
interface Sprint {
  best?: number;
  plays?: number;
  last?: number;
  weak?: unknown;
}
/** anything with a name and an avatar: a profile, or a learner */
interface HasAvatar {
  name?: string;
  avatar?: unknown;
  banner?: unknown;
}
type Need = [kind: 'q' | 'run' | 'm' | 'pts', amount: number] | null;
type Look = [id: string, name: string, need: Need];
type LookKind = 'pattern' | 'frame' | 'shade' | 'banner';
/** a piano log entry, note card, merit badge or calendar event: the newer edit wins */
interface Dated {
  t?: number;
}
/** ACCOUNT as built first; the rest is added at the end of the file */
interface AccountCore {
  enabled(): boolean;
  user(): Me | null;
  status(): { state: SyncState; at: number; error: string };
  on(fn: () => void): () => boolean;
  merge: typeof merge;
  mergeSprints: typeof mergeSprints;
  useBackend(b: Backend | null): void;
  sendFeedback(input: { kind: string; subject: string; message: string }): Promise<void>;
  start?: () => Promise<void>;
  /** the last reminder file made, for the tests */
  _lastIcs?: string;
}

const S = window.STORE,
  V = window.VIEWS,
  H = V._h,
  esc = H.esc;
const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/';
const CFG = window.PROCADEMY_FIREBASE || null;
const SPRINTS = 'procademy.sprints.v1';
const USERNAME = /^[a-z0-9][a-z0-9_-]{2,19}$/;
/** an avatar is the learner's initial on a chosen color, or this outline before there is a name */
const PERSON = `<svg viewBox="0 0 24 24" width="60%" height="60%" aria-hidden="true">${AVATAR_PERSON_PATHS}</svg>`;
const LOGO: Record<string, string> = {
  google:
    '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  github:
    '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#0866FF" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>',
};
/** the sign-in buttons there can be, by the name src/account/firebase-config.ts lists them under */
const SOCIAL: Record<string, { label: string; id: string }> = {
  google: { label: 'Google', id: 'google.com' },
  github: { label: 'GitHub', id: 'github.com' },
  facebook: { label: 'Facebook', id: 'facebook.com' },
};
/** a favorite subject, for the profile (and the tutor's suggestions) */
const SUBJECTS: [string, string][] = [
  ['', 'Not chosen'],
  ['math', 'Math'],
  ['science', 'Science'],
  ['reading', 'Reading and writing'],
  ['history', 'History and social studies'],
  ['geography', 'Geography'],
  ['languages', 'Languages'],
  ['computers', 'Computer science'],
  ['art', 'Art and music'],
];
const GRADES: string[][] = [
  ['', 'Not set'],
  ['0', 'Kindergarten'],
].concat(
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => [
    String(g),
    `${g}${['th', 'st', 'nd', 'rd'][g % 10 > 3 || Math.floor(g / 10) === 1 ? 0 : g % 10]} grade`,
  ]),
);

/* ---------- the backend: Firebase, behind a small interface (tests put a stand-in here) ---------- */
function firebaseBackend(cfg: FirebaseConfig) {
  let U: FbAuthSdk,
    F: FbStoreSdk,
    auth: FbAuth,
    db: unknown,
    user: FbUser | null = null;
  const watchers = new Set<() => void>();
  const ready = (async () => {
    const [A, Au, Fs] = await Promise.all([
      import(/* @vite-ignore */ SDK + 'firebase-app.js') as Promise<FbAppSdk>,
      import(/* @vite-ignore */ SDK + 'firebase-auth.js') as Promise<FbAuthSdk>,
      import(/* @vite-ignore */ SDK + 'firebase-firestore-lite.js') as Promise<FbStoreSdk>,
    ]);
    U = Au;
    F = Fs;
    const app = A.initializeApp({
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      projectId: cfg.projectId,
      appId: cfg.appId,
    });
    auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] }); // the pop-up helper is passed only for the sign-in buttons, so password sign-in loads no frames
    db = F.getFirestore(app);
    await new Promise<void>((res) => {
      const off = U.onAuthStateChanged(auth, (u) => {
        user = u;
        off();
        res();
      });
    });
    U.onAuthStateChanged(auth, (u) => {
      user = u;
      watchers.forEach((fn) => fn());
    });
  })();
  let status: 'loading' | 'ready' | 'failed' = 'loading';
  ready.then(
    () => {
      status = 'ready';
    },
    () => {
      status = 'failed';
    },
  );
  const ref = (uid: string) => F.doc(db, 'users', uid);
  const feedbackRef = (uid: string, id: string) => F.doc(db, 'feedback', uid + '_' + id);
  /** which sign-in button an account uses ('google', 'github', 'facebook'), or null for a password */
  const via = (u: FbUser) => {
    const d = (u.providerData || []).find((x) => Object.keys(SOCIAL).some((n) => SOCIAL[n]!.id === x.providerId));
    return d ? Object.keys(SOCIAL).find((n) => SOCIAL[n]!.id === d.providerId) : null;
  };
  const provider = (name: string) => {
    if (name === 'github') return new U.GithubAuthProvider();
    if (name === 'facebook') {
      const p = new U.FacebookAuthProvider();
      p.setCustomParameters({ display: 'popup' });
      return p;
    }
    const p = new U.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    return p;
  };
  return {
    ready,
    status: () => status,
    async sendFeedback(input: { kind: string; subject: string; message: string }) {
      await ready;
      if (!auth.currentUser) throw new Error('Sign in to Procademy to send feedback.');
      const u = auth.currentUser;
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await F.setDoc(feedbackRef(u.uid, id), {
        uid: u.uid,
        username: u.displayName || '',
        kind: input.kind,
        subject: input.subject,
        message: input.message,
        created: Date.now(),
        status: 'new',
      });
    },
    providers: (cfg.signIn || ['google']).filter((n) => SOCIAL[n]),
    /** sign-in with a link sent by email: only once the owner has switched it on (see the top of this file) */
    linkOn: (cfg.signIn || []).includes('emailLink') && /^https?:$/.test(location.protocol),
    /** the email with a sign-in link; the link comes back to this page */
    async sendLink(email: string) {
      await ready;
      await U.sendSignInLinkToEmail(auth, email, {
        url: location.href.split('#')[0]!.split('?')[0]!,
        handleCodeInApp: true,
      });
    },
    async finishLink(email: string, href: string): Promise<SignedIn> {
      await ready;
      if (!U.isSignInWithEmailLink(auth, href))
        throw Object.assign(new Error('Not a sign-in link'), { code: 'auth/invalid-action-code' });
      const c = await U.signInWithEmailLink(auth, email, href);
      return { uid: c.user.uid, email: c.user.email, verified: true, via: 'link', name: c.user.displayName || '' };
    },
    /** the username kept on the account (an account made with an email or a button logs in the same way after) */
    async setName(name: string) {
      await ready;
      if (auth.currentUser) await U.updateProfile(auth.currentUser, { displayName: name });
    },
    onChange(fn: () => void) {
      watchers.add(fn);
    },
    current: (): SignedIn | null =>
      user
        ? {
            uid: user.uid,
            email: user.email,
            via: via(user),
            verified: user.emailVerified,
            name: user.displayName || '',
          }
        : null,
    /** the username is kept on the account (displayName), so it survives until the first save, whichever
        computer that happens on (an account made with an email saves only once the email is confirmed) */
    async signUp(email: string, pw: string, username: string): Promise<SignedIn> {
      await ready;
      // Firebase signs the new user in before this resolves, so auth.currentUser is that user
      await U.createUserWithEmailAndPassword(auth, email, pw);
      const u = auth.currentUser!;
      try {
        await U.updateProfile(u, { displayName: username });
      } catch {
        /* the email's first part is used instead */
      }
      return { uid: u.uid, email, verified: u.emailVerified, name: username };
    },
    async signIn(email: string, pw: string): Promise<SignedIn> {
      await ready;
      await U.signInWithEmailAndPassword(auth, email, pw);
      const u = auth.currentUser!;
      return { uid: u.uid, email: u.email, verified: u.emailVerified, name: u.displayName || '' };
    },
    /** the email that confirms the address; its link comes back to the Profile page on the website */
    async sendVerification() {
      await ready;
      const back = /^https?:$/.test(location.protocol) ? { url: location.href.split('#')[0] + '#/profile' } : null;
      try {
        await U.sendEmailVerification(auth.currentUser!, back);
      } catch (e) {
        if (back && /continue-uri|unauthorized-domain/.test((e as FbError).code || ''))
          await U.sendEmailVerification(auth.currentUser!);
        else throw e;
      }
    },
    /** has the link been clicked? (asks Firebase again; a fresh token then carries the confirmed address) */
    async checkVerified() {
      await ready;
      await U.reload(auth.currentUser!);
      if (auth.currentUser!.emailVerified) await auth.currentUser!.getIdToken(true);
      return auth.currentUser!.emailVerified;
    },
    // the pop-up must open straight from the click: the page only calls this once status() is 'ready'
    async social(name: string): Promise<SignedIn> {
      await ready;
      const c = await U.signInWithPopup(auth, provider(name), U.browserPopupRedirectResolver);
      const info = U.getAdditionalUserInfo(c); // GitHub tells the account's login name
      return { uid: c.user.uid, email: c.user.email, via: name, login: (info && info.username) || null };
    },
    async signOut() {
      await ready;
      await U.signOut(auth);
    },
    async load(uid: string): Promise<AccountDoc | null> {
      await ready;
      const snap = await F.getDoc(ref(uid));
      return snap.exists() ? snap.data() : null;
    },
    async save(uid: string, data: AccountDoc) {
      await ready;
      await F.setDoc(ref(uid), data);
    },
    async reauth(pw: string) {
      await ready;
      await U.reauthenticateWithCredential(
        auth.currentUser!,
        U.EmailAuthProvider.credential(auth.currentUser!.email, pw),
      );
    },
    async changePassword(oldPw: string, newPw: string) {
      await this.reauth(oldPw);
      await U.updatePassword(auth.currentUser!, newPw);
    },
    /** pw null: an account from a sign-in button, which proves who it is in that service's pop-up instead */
    async remove(pw: string | null) {
      if (pw != null) await this.reauth(pw);
      else if (via(auth.currentUser!))
        await U.reauthenticateWithPopup(
          auth.currentUser!,
          provider(via(auth.currentUser!)!),
          U.browserPopupRedirectResolver,
        );
      // signed in with an email link: no password and no pop-up; Firebase allows it soon after signing in
      await F.deleteDoc(ref(auth.currentUser!.uid));
      await U.deleteUser(auth.currentUser!);
    },
    async resetPassword(email: string) {
      await ready;
      await U.sendPasswordResetEmail(auth, email);
    },
  };
}
/** what a Firebase error means, in plain words (who: the sign-in button's service, for the pop-up errors) */
function why(e: unknown, who?: string) {
  const c = ((e as FbError | null) && (e as FbError).code) || '',
    w = who || 'sign-in';
  if (/email-already-in-use/.test(c)) return 'That username (or email) is already taken. Try another, or log in.';
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c))
    return 'That username and password don’t match.';
  if (/too-many-requests/.test(c)) return 'Too many tries. Wait a few minutes, then try again.';
  if (/weak-password|password-does-not-meet/.test(c)) return 'Choose a longer password: at least 8 characters.';
  if (/network-request-failed|unavailable/.test(c))
    return 'No connection to the internet right now. Try again when you are online.';
  if (/invalid-email/.test(c)) return 'That email doesn’t look right.';
  if (/requires-recent-login/.test(c)) return 'For safety, log in again first.';
  if (/popup-closed-by-user|cancelled-popup-request/.test(c))
    return `The ${w} window was closed before signing in finished.`;
  if (/popup-blocked/.test(c))
    return `Your browser blocked the ${w} window. Allow pop-ups for this site, then try again.`;
  if (/account-exists-with-different-credential/.test(c))
    return 'That email already has a Procademy account, made another way (with a password, or a different button). Sign in that way instead.';
  if (/user-mismatch/.test(c)) return `That is a different ${w} account from the one signed in here.`;
  if (/operation-not-allowed/.test(c)) return `${who || 'This'} sign-in isn’t switched on for this copy of Procademy.`;
  if (/unauthorized-domain|operation-not-supported/.test(c))
    return `${who || 'This'} sign-in works on the Procademy website, not on this copy.`;
  if (/invalid-action-code|expired-action-code/.test(c))
    return 'That sign-in link has expired or was already used. Ask for a new one.';
  if (/missing-continue-uri|invalid-continue-uri|unauthorized-continue-uri/.test(c))
    return 'Sign-in links work on the Procademy website, not on this copy.';
  if (/permission-denied/.test(c))
    return 'The account storage refused this. (Has the owner published the security rules from SETUP-ACCOUNTS.md?)';
  return (e as FbError | null) && (e as FbError).message
    ? 'Something went wrong: ' + (e as FbError).message!.replace(/^Firebase:\s*/, '')
    : 'Something went wrong.';
}

/* ---------- merging two copies of progress ---------- */
/** combine progress from this device and the account, keeping the most of both: higher levels, longer
    histories, earliest badges; settings and the mistakes list come from whichever was saved last */
function merge(a: unknown, b: unknown): Learner {
  const x = S.migrate(JSON.parse(JSON.stringify(a || {}))),
    y = S.migrate(JSON.parse(JSON.stringify(b || {})));
  // the newer copy gives the settings, but an empty copy (a new computer, or one just cleared) never wins
  const weight = (st: Learner) => (hasProgress(st) || (st.profile && st.profile.name) ? (st.saved || 0) + 1 : 0);
  const newer = weight(x) >= weight(y) ? x : y,
    older = newer === x ? y : x;
  const out: Learner = JSON.parse(JSON.stringify(newer));
  Object.keys(older.skills).forEach((id) => {
    const p = older.skills[id]!,
      q = out.skills[id];
    if (!q) {
      out.skills[id] = p;
      return;
    }
    const later = (p.last || 0) > (q.last || 0) ? p : q;
    out.skills[id] = {
      level: Math.max(p.level || 0, q.level || 0),
      tries: Math.max(p.tries || 0, q.tries || 0),
      right: Math.max(p.right || 0, q.right || 0),
      sets: Math.max(p.sets || 0, q.sets || 0),
      last: Math.max(p.last || 0, q.last || 0),
      ivl: later.ivl,
      due: later.due,
    };
  });
  Object.keys(older.days).forEach((d) => {
    const p = older.days[d]!,
      q: Partial<DayLog> = out.days[d] || {};
    out.days[d] = {
      q: Math.max(p.q || 0, q.q || 0),
      right: Math.max(p.right || 0, q.right || 0),
      pts: Math.max(p.pts || 0, q.pts || 0),
    };
    if (p.daily || q.daily) out.days[d]!.daily = Math.max(p.daily || 0, q.daily || 0);
    if (p.sec || q.sec) out.days[d]!.sec = Math.max(p.sec || 0, q.sec || 0); // seconds practiced, kept from whichever copy has more
  });
  const seen = new Set<string>(),
    log: LogEvent[] = [];
  out.log
    .concat(older.log)
    .sort((m, n) => n.t - m.t)
    .forEach((e) => {
      const k = e.t + '|' + e.kind;
      if (!seen.has(k)) {
        seen.add(k);
        log.push(e);
      }
    });
  out.log = log.slice(0, 500);
  Object.keys(older.mistakes).forEach((k) => {
    const p = older.mistakes[k]!,
      q = out.mistakes[k] || { n: 0, skills: {} };
    const skills = Object.assign({}, q.skills);
    Object.keys(p.skills || {}).forEach((id) => {
      skills[id] = Math.max(skills[id] || 0, p.skills[id]!);
    });
    out.mistakes[k] = { n: Math.max(p.n || 0, q.n || 0), skills };
  });
  (['badges', 'flags'] as const).forEach((f) =>
    Object.keys(older[f]).forEach((k) => {
      out[f][k] = out[f][k] ? Math.min(out[f][k], older[f][k]!) : older[f][k]!;
    }),
  );
  out.savers.used = Object.assign({}, older.savers.used, out.savers.used); // a day a saver kept, on either computer, stays kept
  Object.keys(older.notes || {}).forEach((k) => {
    const p = older.notes[k]!,
      q = out.notes[k];
    if (!q || (p.t || 0) > (q.t || 0)) out.notes[k] = p;
  }); // the newer note wins
  Object.keys(older.words).forEach((k) => {
    const p = older.words[k]!,
      q = out.words[k];
    if (!q || (p.ivl || 0) > (q.ivl || 0)) out.words[k] = p;
  });
  // when each device last saved to the account: the later time from either copy
  const dv: Devices = Object.assign({}, older.profile.devices);
  Object.entries(newer.profile.devices || {}).forEach(([k, v]) => {
    if (v && (!dv[k] || (v.at || 0) >= (dv[k].at || 0))) dv[k] = v;
  });
  if (Object.keys(dv).length) out.profile.devices = dv;
  // a course started over in Settings stays started over: its practice from before then, in either copy, is left out
  const resets: Record<string, number> = {};
  [older, newer].forEach((c) =>
    Object.entries(c.profile.resets || {}).forEach(([cid, t]) => {
      resets[cid] = Math.max(resets[cid] || 0, Number(t) || 0);
    }),
  );
  if (Object.keys(resets).length) {
    out.profile.resets = resets;
    Object.entries(resets).forEach(([cid, t]) => {
      const c = window.ACADEMY && ACADEMY.courseById(cid);
      if (c)
        ACADEMY.courseSkills(c).forEach((id) => {
          const k = out.skills[id];
          if (k && (k.last || 0) < t) delete out.skills[id];
        });
    });
  }
  // the piano log and note cards, merit badges and the family calendar: entry by entry, the newer edit wins (a removal is a dated entry too)
  (
    [
      ['piano', 'log'],
      ['piano', 'cards'],
      ['scouts', 'badges'],
      ['calendar', 'events'],
    ] as const
  ).forEach(([k, f]) => {
    const a = older.profile[k] && (older.profile[k] as Record<string, unknown>)[f],
      b = out.profile[k] && (out.profile[k] as Record<string, unknown>)[f];
    if (!a || typeof a !== 'object') return;
    const both = Object.assign({}, b && typeof b === 'object' ? b : {}) as Record<string, Dated | null | undefined>;
    Object.keys(a).forEach((id) => {
      const p = (a as Record<string, Dated | null | undefined>)[id],
        q = both[id];
      if (p && typeof p === 'object' && (!q || (p.t || 0) > (q.t || 0))) both[id] = p;
    });
    out.profile[k] = Object.assign({}, older.profile[k], out.profile[k], { [f]: both });
  });
  out.points = Math.max(x.points || 0, y.points || 0);
  out.saved = Math.max(x.saved || 0, y.saved || 0);
  return out;
}
function mergeSprints(a: string | null, b: string | null | undefined): string {
  let x: Record<string, Sprint> = {},
    y: Record<string, Sprint> = {};
  try {
    x = JSON.parse(a || '{}') || {};
  } catch {
    /* none */
  }
  try {
    y = JSON.parse(b || '{}') || {};
  } catch {
    /* none */
  }
  const out = Object.assign({}, y, x);
  Object.keys(y).forEach((id) => {
    if (x[id]) {
      const p = x[id],
        q = y[id]!;
      out[id] = {
        best: Math.max(p.best || 0, q.best || 0),
        plays: Math.max(p.plays || 0, q.plays || 0),
        last: Math.max(p.last || 0, q.last || 0),
        weak: (p.last || 0) >= (q.last || 0) ? p.weak : q.weak,
      };
    }
  });
  return JSON.stringify(out);
}
const hasProgress = (st: Learner) =>
  Object.values(st.days || {}).some((d) => d.q) || Object.keys(st.skills || {}).length > 0;

/* ---------- the session: who is signed in, and keeping their copy in step ---------- */
let backend: Backend | null = null,
  me: Me | null = null,
  sync: { state: SyncState; at: number; error: string } = { state: 'off', at: 0, error: '' },
  timer: ReturnType<typeof setTimeout> | 0 = 0,
  pending = false,
  pulling = false,
  lastPull = 0,
  moving = false;
let linkPending: string | null = null,
  askLater: SignedIn | null = null,
  askDoc: AccountDoc | null = null; // a sign-in link waiting for its email; a merge question for the Profile page
const watchers = new Set<() => void>();
const emit = () => {
  watchers.forEach((fn) => {
    try {
      fn();
    } catch {
      /* fine */
    }
  });
  avatarButton();
};
const ACCOUNT: AccountCore = {
  enabled: () => !!(backend || (CFG && CFG.apiKey && !window.PROCADEMY_OFFLINE)),
  user: () => me,
  status: () => sync,
  on(fn: () => void) {
    watchers.add(fn);
    return () => watchers.delete(fn);
  },
  merge,
  mergeSprints,
  /** tests: a stand-in backend with the same interface */
  async sendFeedback(input: { kind: string; subject: string; message: string }) {
    const b = getBackend();
    if (!b) throw new Error('Feedback needs an online Procademy account.');
    if (!me) throw new Error('Sign in to Procademy to send feedback.');
    await b.sendFeedback(input);
  },
  useBackend(b: Backend | null) {
    backend = b;
    me = null;
    sync = { state: 'off', at: 0, error: '' };
  },
};
function getBackend(): Backend | null {
  if (!backend && CFG && CFG.apiKey && !window.PROCADEMY_OFFLINE) backend = firebaseBackend(CFG);
  return backend;
}
/* ---------- the lock: the account's password before progress is erased or replaced ----------
   Signed in with a username or email and a password, erasing or loading a copy needs that password, checked by
   the sign-in service itself (reauth) and never stored here. Five misses in a row mean a 30-second wait. */
let misses = 0,
  waitUntil = 0;
const LOCK = {
  locked: () => !!(me && !me.via && !me.waiting && getBackend() && getBackend()!.reauth),
  /** is this the account's password? */
  async check(pw: unknown) {
    pw = String(pw || '');
    if (Date.now() < waitUntil)
      throw new Error(`Too many tries. Wait ${Math.ceil((waitUntil - Date.now()) / 1000)} seconds, then try again.`);
    if (!pw || !LOCK.locked()) return false;
    try {
      await getBackend()!.reauth!(pw as string);
      misses = 0;
      return true;
    } catch (e) {
      const c = ((e as FbError | null) && (e as FbError).code) || '';
      if (!/wrong-password|invalid-credential|invalid-login|missing-password/.test(c)) throw new Error(why(e));
    }
    if (++misses >= 5) {
      misses = 0;
      waitUntil = Date.now() + 30000;
    }
    return false;
  },
};
const emailFor = (id: string) =>
  id.includes('@')
    ? id.trim().toLowerCase()
    : `${id.trim().toLowerCase()}@${(CFG && (CFG.usernameDomain || CFG.projectId + '.firebaseapp.com')) || 'learners.procademy.invalid'}`;
/* ---------- this device, by name, and when each device last saved to the account (profile.devices) ---------- */
const DEVICE_ID = 'procademy.deviceid.v1';
function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID);
    if (!id) {
      id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      localStorage.setItem(DEVICE_ID, id);
    }
    return id;
  } catch {
    return 'here';
  }
}
function deviceName() {
  const ua = navigator.userAgent || '',
    touch = navigator.maxTouchPoints > 1;
  const kind =
    /iPad/.test(ua) || (/Macintosh/.test(ua) && touch)
      ? 'iPad'
      : /iPhone/.test(ua)
        ? 'iPhone'
        : /Android/.test(ua)
          ? /Mobile/.test(ua)
            ? 'Android phone'
            : 'Android tablet'
          : /CrOS/.test(ua)
            ? 'Chromebook'
            : /Mac/.test(ua)
              ? 'Mac'
              : /Windows/.test(ua)
                ? 'Windows computer'
                : /Linux/.test(ua)
                  ? 'Linux computer'
                  : 'Computer';
  const app = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\/|FxiOS/.test(ua)
      ? 'Firefox'
      : /Chrome\/|CriOS/.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : '';
  return app ? `${kind}, ${app}` : kind;
}
/** what is saved online: this device's progress, with this device marked as saving now (only the copy sent is
    marked, so saving never makes another change to save) */
function pack(username: string, created?: number | null): AccountDoc {
  const st: Learner = JSON.parse(JSON.stringify(S.get())),
    all: Devices = Object.assign({}, st.profile.devices, {
      [deviceId()]: { name: deviceName(), at: Date.now() },
    });
  st.profile.devices = Object.fromEntries(
    Object.entries(all)
      .filter(([, v]) => v && v.at)
      .sort((a, b) => b[1]!.at! - a[1]!.at!)
      .slice(0, 8),
  );
  return {
    v: 1,
    username,
    created: created || Date.now(),
    updated: Date.now(),
    state: JSON.stringify(st),
    sprints: localStorage.getItem(SPRINTS) || '{}',
  };
}
function setSync(state: SyncState, error?: string) {
  sync = { state, at: state === 'saved' ? Date.now() : sync.at, error: error || '' };
  emit();
}

async function push() {
  const b = getBackend();
  if (!b || !me || me.waiting || moving) return;
  clearTimeout(timer);
  pending = false;
  if (!navigator.onLine) {
    setSync('offline');
    pending = true;
    return;
  }
  setSync('saving');
  try {
    await b.save(me.uid, pack(me.username, me.created));
    setSync('saved');
  } catch (e) {
    pending = true;
    setSync('error', why(e));
  }
}
function schedule() {
  if (!me || me.waiting || moving) return;
  pending = true;
  clearTimeout(timer);
  timer = setTimeout(push, 3000);
}
/** fetch the account's copy and merge it into this device's */
async function pull(force?: boolean) {
  const b = getBackend();
  if (!b || !me || me.waiting || moving || pulling || (!force && Date.now() - lastPull < 20000)) return;
  pulling = true;
  lastPull = Date.now();
  try {
    const doc = await b.load(me.uid);
    if (doc && doc.state) {
      const before = JSON.stringify(S.get());
      const merged = merge(S.get(), JSON.parse(doc.state));
      S.replace(merged, { quiet: true });
      try {
        localStorage.setItem(SPRINTS, mergeSprints(localStorage.getItem(SPRINTS), doc.sprints));
      } catch {
        /* fine */
      }
      me.created = doc.created || me.created;
      me.username = doc.username || me.username;
      if (JSON.stringify(S.get()) !== before && window.APP) {
        APP.applyPrefs();
        APP.refreshStats();
        if (
          !/^#\/(practice|test|challenge|mastery|daily|review|sprint\/|unlimited\/|cpm-practice|prep\/[^/]+\/\d+\/)/.test(
            location.hash,
          )
        )
          APP.render();
      }
      if (JSON.stringify(merged) !== doc.state) await push();
      else setSync('saved');
    } else await push();
  } catch (e) {
    setSync('error', why(e));
  }
  pulling = false;
}
/** an account made with a real email that hasn't been confirmed yet (usernames and sign-in buttons need nothing) */
const usernameDomain = () =>
  '@' + ((CFG && (CFG.usernameDomain || CFG.projectId + '.firebaseapp.com')) || 'learners.procademy.invalid');
const needsConfirming = (u: SignedIn | null) =>
  !!(u && u.email && !u.via && !u.verified && !u.email.endsWith(usernameDomain()));
/** waiting for the email's link: nothing is saved online yet; progress stays on this device */
function waitFor(u: SignedIn, username: string, sent: boolean) {
  me = { uid: u.uid, username, email: u.email, created: null, via: null, waiting: true, sent: !!sent };
  remember();
  setSync('off');
}
/** the link was clicked: carry on as a normal sign-in. Resolves to arrive()'s answer, or null when not yet */
async function confirmed(): Promise<'uploaded' | 'ask' | 'merged' | null> {
  if (!me || !me.waiting) return null;
  const ok = await getBackend()!.checkVerified();
  if (!ok || !me || !me.waiting) return null;
  const r = await arrive({ uid: me.uid, email: me.email, via: null }, { username: me.username });
  remember();
  return r;
}
/** after signing in: bring this device and the account together (asking first if both have progress) */
async function arrive(
  u: SignedIn,
  how: { username: string },
  choice?: 'merge' | 'replace',
): Promise<'uploaded' | 'ask' | 'merged'> {
  me = { uid: u.uid, username: how.username, email: u.email, created: null, via: u.via || null };
  const doc = await getBackend()!.load(u.uid);
  if (doc) {
    me.username = doc.username || me.username;
    me.created = doc.created;
  }
  if (!doc || !doc.state) {
    me.created = me.created || Date.now();
    await push();
    return 'uploaded';
  }
  const local = S.get();
  if (hasProgress(local) && choice == null) {
    askDoc = doc;
    return 'ask';
  }
  if (choice === 'replace') {
    S.replace(JSON.parse(doc.state), { quiet: true });
    try {
      localStorage.setItem(SPRINTS, doc.sprints || '{}');
    } catch {
      /* fine */
    }
  }
  await pull(true);
  return 'merged';
}

S.onChange(() => schedule());
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!me) return;
    if (document.hidden) {
      if (pending) push();
      return;
    }
    // back from the email: once the link has been clicked, the Profile page carries on as if "I clicked the link" was pressed
    if (me.waiting)
      getBackend()!
        .checkVerified()
        .then(
          (ok) => {
            const b = ok && document.querySelector<HTMLElement>('#ac-check');
            if (b) b.click();
          },
          () => {},
        );
    else pull();
  });
  window.addEventListener('online', () => {
    if (me && pending) pull(true);
  }); // merge with the account's copy first, so another device's newer save isn't overwritten
}
/** on page load: if this browser is still signed in, pick the session up and merge */
ACCOUNT.start = async function () {
  const saved = ((): SavedSession | null => {
    try {
      return JSON.parse(localStorage.getItem('procademy.account.v1') || 'null');
    } catch {
      return null;
    }
  })();
  // back from a sign-in link sent by email
  if (
    /[?&]oobCode=/.test(location.search) &&
    /[?&]mode=signIn\b/.test(location.search) &&
    getBackend() &&
    getBackend()!.linkOn
  ) {
    try {
      await finishLink(null, location.href);
    } catch (e) {
      linkPending = null;
      V.toast(why(e));
    }
    return;
  }
  // nobody has signed in on this browser: don't download the sign-in library on every visit (Profile loads it)
  if (!backend && !(saved && saved.uid)) {
    emit();
    return;
  }
  const b = getBackend();
  if (!b) return;
  try {
    await b.ready;
  } catch {
    setSync('error', 'The account service couldn’t be reached.');
    return;
  }
  const u = b.current();
  const username =
    (saved && u && saved.uid === u.uid && saved.username) || (u && u.name) || ((u && u.email) || '').split('@')[0]!;
  if (u && needsConfirming(u)) {
    waitFor(u, username, false);
    emit();
  } else if (u) {
    me = {
      uid: u.uid,
      username,
      email: u.email,
      created: saved && saved.created,
      via: u.via || (saved && saved.uid === u.uid && saved.via === 'link' ? 'link' : null),
    };
    emit();
    await pull(true);
  } else emit();
};
const remember = () => {
  try {
    localStorage.setItem(
      'procademy.account.v1',
      JSON.stringify(
        me
          ? Object.assign(
              { uid: me.uid, username: me.username, created: me.created },
              me.via === 'link' ? { via: 'link' } : {},
            )
          : null,
      ),
    );
  } catch {
    /* fine */
  }
};

/* ---------- signing in with a link sent by email ---------- */
const LINKMAIL = 'procademy.linkemail.v1';
const nameFrom = (t: string) =>
  String(t || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .replace(/^[_-]+/, '')
    .slice(0, 20) || 'learner';
/** send the link (the address is kept on this device, so opening the link here needs no typing) */
async function sendLink(email: string) {
  email = String(email || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    throw Object.assign(new Error('bad email'), { code: 'auth/invalid-email' });
  await getBackend()!.sendLink(email);
  try {
    localStorage.setItem(LINKMAIL, email);
  } catch {
    /* they type it again when the link opens */
  }
}
/** the link was opened: sign in (asking for the email first when it was sent from another device) */
async function finishLink(
  email: string | null,
  href: string,
  fromPage?: boolean,
): Promise<'email' | 'uploaded' | 'ask' | 'merged'> {
  const b = getBackend(),
    here = href === location.href;
  try {
    email = email || localStorage.getItem(LINKMAIL);
  } catch {
    /* asked below */
  }
  if (!email) {
    linkPending = href;
    emit();
    if (here && location.hash !== '#/profile') location.hash = '#/profile';
    return 'email';
  }
  const u = await b!.finishLink(email, href);
  linkPending = null;
  try {
    localStorage.removeItem(LINKMAIL);
  } catch {
    /* fine */
  }
  if (here)
    try {
      history.replaceState(null, '', location.pathname + '#/profile');
    } catch {
      /* the address keeps the link */
    }
  const r = await arrive(u, { username: nameFrom(u.name || email.split('@')[0]!) });
  remember();
  keepUser(email);
  if (r === 'ask') askLater = u;
  else {
    V.toast(
      r === 'uploaded'
        ? `Welcome, @${me!.username}. Your progress is now saved online.`
        : `Welcome back, @${me!.username}.`,
    );
    if (window.BADGES) BADGES.check();
  }
  if (here && !fromPage && window.APP) {
    if (location.hash === '#/profile') APP.render();
    else location.hash = '#/profile';
  }
  emit();
  return r;
}

/* ---------- a new username ----------
   An account made with an email or a sign-in button keeps logging in the same way, so only the name changes. An
   account that logs in with its username gets a new sign-in under the new name, with the same password and all
   the same progress; then the old one is removed. */
async function rename(name: string, pw: string | null): Promise<'same' | 'renamed' | 'moved'> {
  name = String(name || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();
  if (!me || me.waiting) throw new Error('Sign in first.');
  if (!USERNAME.test(name))
    throw new Error('Usernames are 3 to 20 letters, numbers, - or _, starting with a letter or number.');
  if (name === me.username) return 'same';
  const b = getBackend()!,
    byName = !me.via && !!me.email && me.email.endsWith(usernameDomain());
  if (!byName) {
    me.username = name;
    try {
      if (b.setName) await b.setName(name);
    } catch {
      /* the saved copy carries the name */
    }
    await push();
    remember();
    return 'renamed';
  }
  if (!pw) throw new Error('Type your password to change the username you log in with.');
  if (pw.toLowerCase().includes(name))
    throw new Error('Your password includes the new username. Change the password first, or choose another name.');
  const oldEmail = me.email!,
    newEmail = emailFor(name);
  moving = true;
  clearTimeout(timer);
  try {
    try {
      await b.reauth!(pw);
    } catch (e) {
      throw new Error(
        /invalid-credential|wrong-password|invalid-login|missing-password/.test(
          ((e as FbError | null) && (e as FbError).code) || '',
        )
          ? 'That isn’t your password.'
          : why(e),
      );
    }
    const data = pack(name, me.created);
    let nu: SignedIn;
    try {
      nu = await b.signUp(newEmail, pw, name);
    } catch (e) {
      throw new Error(
        /email-already-in-use/.test(((e as FbError | null) && (e as FbError).code) || '')
          ? 'That username is already taken. Try another.'
          : why(e),
      );
    }
    try {
      await b.save(nu.uid, data);
    } catch (e) {
      try {
        await b.remove(pw);
      } catch {
        /* the new sign-in stays empty */
      }
      await b.signIn(oldEmail, pw);
      throw new Error(why(e));
    }
    // the old sign-in goes; then this device is signed in under the new name
    try {
      await b.signIn(oldEmail, pw);
      await b.remove(pw);
    } catch {
      /* the old name stays taken, with nothing in it */
    }
    await b.signIn(newEmail, pw);
    me = Object.assign({}, me, { uid: nu.uid, username: name, email: newEmail });
    remember();
    keepUser(name);
    setSync('saved');
    return 'moved';
  } finally {
    moving = false;
  }
}

/* ---------- avatars: a shape, a color, and the first letter of the name or a symbol ---------- */
const SHAPES: [string, string][] = [
  ['circle', 'Circle'],
  ['square', 'Rounded square'],
  ['hex', 'Hexagon'],
  ['blob', 'Pebble'],
];
const fill = (d: string) =>
  `<svg viewBox="0 0 24 24" width="56%" height="56%" fill="currentColor" aria-hidden="true">${d}</svg>`;
const FACES: [string, string, string][] = [
  ['initial', 'First letter', ''],
  ['pi', 'Pi', '<span class="av-glyph">π</span>'],
  ['inf', 'Infinity', '<span class="av-glyph">∞</span>'],
  ['sigma', 'Sigma', '<span class="av-glyph">Σ</span>'],
  ['star', 'Star', fill('<path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>')],
  ['bolt', 'Lightning', fill('<path d="M13.6 2 4.6 13.6h6.1L9.4 22l10-12.6h-6.3z"/>')],
  [
    'heart',
    'Heart',
    fill('<path d="M12 21s-8.6-5.3-8.6-11.5A4.7 4.7 0 0 1 12 6.9a4.7 4.7 0 0 1 8.6 2.6C20.6 15.7 12 21 12 21z"/>'),
  ],
  ['moon', 'Moon', fill('<path d="M20.4 14.8A8.7 8.7 0 0 1 9.2 3.6a8.7 8.7 0 1 0 11.2 11.2z"/>')],
  [
    'leaf',
    'Leaf',
    fill(
      '<path d="M20.6 3.4C11 3.4 4.4 8 4.4 15c0 1.6.4 3 1 4.2C7 15.1 10 12.1 14.6 10.6 10.6 13.1 8 16.3 7 20.1c1.3.6 2.7.9 4.2.9 6.7 0 9.4-7.7 9.4-17.6z"/>',
    ),
  ],
  ['note', 'Music note', fill('<path d="M20 3.4 9 5.9v9.4a3 3 0 1 0 2 2.8V9.5l7-1.6v5.4a3 3 0 1 0 2 2.8z"/>')],
];
const HUE_NAMES: Record<number, string> = {
  215: 'Blue',
  265: 'Purple',
  330: 'Pink',
  0: 'Red',
  25: 'Orange',
  45: 'Gold',
  140: 'Green',
  175: 'Teal',
};
function avatarOf(p?: HasAvatar | null) {
  p = p || S.get().profile;
  const a = (p.avatar || {}) as Avatar,
    n = (p.name || '').trim();
  return {
    initial: n ? Array.from(n)[0]!.toUpperCase() : '',
    hue: a.hue == null ? 215 : Number(a.hue) || 0,
    shape: SHAPES.some((x) => x[0] === a.shape) ? a.shape : 'circle',
    face: FACES.some((x) => x[0] === a.face) ? a.face : 'initial',
    looks: lookClasses(a),
  };
}
const faceHtml = (a: ReturnType<typeof avatarOf>) =>
  a.face !== 'initial' ? FACES.find((x) => x[0] === a.face)![2] : a.initial ? esc(a.initial) : PERSON;
/** an avatar from a profile (or a learner: anything with a name and an avatar) */
const avatarHtml = (p?: HasAvatar | null, big?: boolean): string => {
  const a = avatarOf(p);
  return `<span class="avatar${big ? ' big' : ''}${a.looks.length ? ' ' + a.looks.join(' ') : ''}"${a.shape !== 'circle' ? ` data-shape="${a.shape}"` : ''} style="--av:${a.hue}" aria-hidden="true">${faceHtml(a)}</span>`;
};

/* ---------- avatar looks earned by practicing, beside the shape, color and inside chosen freely: patterns (streaks
   and mastered skills), frames and blue shades (points), and a profile banner (skills mastered). All drawn with
   CSS: no pictures, no emojis. Kept in profile.avatar { pattern, frame, shade } and profile.banner. ---------- */
const qTotal = (st: Learner) => Object.values(st.days).reduce((a, d) => a + (d.q || 0), 0);
const masteredN = (st: Learner) => Object.values(st.skills).filter((x) => x.level >= 4).length;
const bestRun = (st: Learner) => (window.TROPHIES ? TROPHIES.longest(st) : S.streak().days);
/** each choice: [id, name, what earns it: [kind, amount] or null for free] */
const LOOKS: Record<LookKind, Look[]> = {
  pattern: [
    ['none', 'Plain', null],
    ['dots', 'Dots', ['run', 3]],
    ['stripes', 'Stripes', ['m', 1]],
    ['rings', 'Rings', ['run', 7]],
    ['grid', 'Grid', ['m', 5]],
  ],
  frame: [
    ['none', 'No frame', null],
    ['ring', 'Ring', ['pts', 200]],
    ['bold', 'Bold ring', ['pts', 600]],
    ['double', 'Double ring', ['pts', 1200]],
    ['dashed', 'Dashed ring', ['pts', 2000]],
  ],
  shade: [
    ['sky', 'Sky', ['pts', 300]],
    ['ocean', 'Ocean', ['pts', 800]],
    ['cobalt', 'Cobalt', ['pts', 1500]],
    ['ice', 'Ice', ['pts', 2500]],
    ['royal', 'Royal', ['pts', 4000]],
    ['midnight', 'Midnight', ['pts', 6000]],
  ],
  banner: [
    ['none', 'Plain', null],
    ['dots', 'Dots', ['m', 1]],
    ['waves', 'Waves', ['m', 5]],
    ['grid', 'Grid', ['m', 10]],
    ['peaks', 'Peaks', ['m', 25]],
    ['stars', 'Stars', ['m', 50]],
  ],
};
const NEED: Record<string, (n: number) => string> = {
  q: (n) => `Answer ${n.toLocaleString()} questions`,
  run: (n) => `Practice ${n} days in a row`,
  m: (n) => (n === 1 ? 'Master a skill' : `Master ${n} skills`),
  pts: (n) => `Earn ${n.toLocaleString()} points`,
};
/** is a look earned? */
function earned(need: Need, st?: Learner) {
  if (!need) return true;
  st = st || S.get();
  const [k, n] = need;
  return (k === 'q' ? qTotal(st) : k === 'run' ? bestRun(st) : k === 'm' ? masteredN(st) : st.points) >= n;
}
const pick = (kind: LookKind, id: unknown) => LOOKS[kind].find((x) => x[0] === id) || null;
/** the classes a chosen look adds to an avatar */
function lookClasses(a: Avatar) {
  const c: string[] = [];
  if (pick('pattern', a.pattern) && a.pattern !== 'none') c.push('av-p-' + a.pattern);
  if (pick('frame', a.frame) && a.frame !== 'none') c.push('av-f-' + a.frame);
  if (pick('shade', a.shade)) c.push('av-sh-' + a.shade);
  return c;
}
/** the profile banner's class, for the profile and the trophy room */
const bannerClass = (p?: HasAvatar | null) => {
  p = p || S.get().profile;
  return pick('banner', p.banner) && p.banner !== 'none' ? 'bn-' + p.banner : '';
};

/** the looks to choose from on the profile page: earned ones to pick, the rest with what earns them */
function looksHtml(p: Profile) {
  const st = S.get(),
    a: Avatar = p.avatar || {},
    cur: Record<LookKind, string | null> = {
      pattern: a.pattern || 'none',
      frame: a.frame || 'none',
      shade: a.shade || null,
      banner: p.banner || 'none',
    };
  const n = Object.keys(LOOKS).reduce((x, k) => x + LOOKS[k as LookKind].filter((l) => earned(l[2], st)).length, 0),
    all = Object.keys(LOOKS).reduce((x, k) => x + LOOKS[k as LookKind].length, 0);
  const row = (kind: LookKind, title: string, help?: string) =>
    `<div class="lk-row"><span class="label">${title}</span>${help ? `<span class="help">${help}</span>` : ''}<div class="lk-opts" role="radiogroup" aria-label="${title}">${LOOKS[
      kind
    ]
      .map(([id, nm, need]) => {
        const ok = earned(need, st),
          on = cur[kind] === id,
          prev =
            kind === 'banner'
              ? `<span class="lk-banner bn-${id}" aria-hidden="true"></span>`
              : avatarHtml({ name: p.name, avatar: Object.assign({}, a, { [kind]: id }) }, false);
        return `<button type="button" role="radio" aria-checked="${on}" class="lk-opt${on ? ' on' : ''}${ok ? '' : ' locked'}" data-look="${kind}" data-id="${id}"${ok ? '' : ' aria-disabled="true"'} title="${esc(nm)}${ok ? '' : ': ' + esc(NEED[need![0]]!(need![1]))}">${prev}<span class="lk-name">${esc(nm)}</span>${ok ? '' : `<span class="lk-need">${esc(NEED[need![0]]!(need![1]))}</span>`}</button>`;
      })
      .join('')}</div></div>`;
  return `<details class="lk"><summary>Earned styles and banner <span class="muted small">${n} of ${all} earned</span></summary>
      <p class="small muted">Practice earns more looks: patterns for streaks and mastered skills, frames and blue shades for points (you have ${st.points.toLocaleString()}), and banners for mastered skills.</p>
      ${row('shade', 'Blue shades', 'Pick one to use it in place of the color above.')}${row('pattern', 'Pattern')}${row('frame', 'Frame', avatarOf(p).shape === 'hex' ? 'Frames show on every shape but the hexagon.' : '')}${row('banner', 'Profile banner')}</details>`;
}
function avatarButton() {
  const el = typeof document !== 'undefined' && document.getElementById('avatar-btn');
  if (!el) return;
  el.innerHTML =
    avatarHtml() +
    (me
      ? `<span class="av-dot ${sync.state === 'error' || sync.state === 'offline' ? 'warn' : sync.state === 'saving' ? 'saving' : ''}" aria-hidden="true"></span>`
      : '');
  el.title = me
    ? `Signed in as ${me.username}${sync.state === 'saving' ? ' · saving' : sync.state === 'saved' ? ' · saved online' : sync.state === 'offline' ? ' · offline' : sync.state === 'error' ? ' · not saved yet' : ''}`
    : 'Your profile';
  el.setAttribute('aria-label', me ? `Your profile (signed in as ${me.username})` : 'Your profile');
}

/** the last username (or email) used to log in on this device, so logging in again is quicker; never the password */
const LASTUSER = 'procademy.lastuser.v1';
const lastUser = () => {
  try {
    return localStorage.getItem(LASTUSER) || '';
  } catch {
    return '';
  }
};
const keepUser = (id: string | null) => {
  try {
    if (id) localStorage.setItem(LASTUSER, String(id).slice(0, 80));
    else localStorage.removeItem(LASTUSER);
  } catch {
    /* a private window */
  }
};
/** a Show / Hide button on every password field in el */
function reveal(el: ParentNode | null) {
  if (!el) return;
  el.querySelectorAll<HTMLInputElement>('input[type="password"]:not([data-reveal])').forEach((inp) => {
    inp.dataset.reveal = '1';
    const wrap = document.createElement('span');
    wrap.className = 'pw-wrap';
    inp.before(wrap);
    wrap.appendChild(inp);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pw-show';
    b.textContent = 'Show';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Show the password');
    b.addEventListener('click', () => {
      const on = inp.type === 'password';
      inp.type = on ? 'text' : 'password';
      b.textContent = on ? 'Hide' : 'Show';
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Hide the password' : 'Show the password');
      inp.focus();
    });
    wrap.appendChild(b);
  });
}

/* ---------- the profile page ---------- */
function page(root: HTMLElement) {
  const draw = () => {
    const st = S.get(),
      p = st.profile,
      a = avatarOf(p);
    const q = Object.values(st.days).reduce((x, d) => x + (d.q || 0), 0);
    const badges = window.BADGES ? BADGES.all().filter((b) => b.at) : [];
    const mastered = Object.values(st.skills).filter((x) => x.level === 4).length;
    root.innerHTML = `
        <div class="profile">
          ${V.meTabs ? V.meTabs('profile') : ''}
          <div class="card profile-head${bannerClass(p) ? ' ' + bannerClass(p) : ''}">
            ${avatarHtml(p, true)}
            <div class="profile-who"><h1>${esc(p.name.trim() || 'Your profile')}</h1>
              <div class="muted">${me ? `@${esc(me.username)}${me.created ? ` · member since ${new Date(me.created).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}` : ''}` : 'Not signed in · saved on this device'}</div>
              ${p.favSubject && SUBJECTS.some((x) => x[0] === p.favSubject) ? `<div class="profile-fav"><span class="chip">Favorite subject: ${esc(SUBJECTS.find((x) => x[0] === p.favSubject)![1])}</span></div>` : ''}</div>
            <div class="profile-sum"><h2 class="visually-hidden">Summary</h2>
              <div class="profile-stats"><div><b>${S.streak().days}</b><span>days in a row</span></div><div><b>${q}</b><span>questions</span></div><div><b>${mastered}</b><span>skills mastered</span></div><div><b>${badges.length}</b><span>badges</span></div></div>
              ${
                badges.length
                  ? `<div class="profile-badges">${badges
                      .slice(-4)
                      .map((b) => `<span class="chip">${esc(b.name)}</span>`)
                      .join('')}</div>`
                  : ''
              }
              <a class="small" href="#/progress">View all progress →</a>
            </div>
          </div>
          ${window.LEARNERS ? LEARNERS.strip() : ''}
          <div class="profile-grid">
            <div class="card">
              <h2>About you</h2>
              <div class="field"><label for="pf-name">Name</label><input id="pf-name" type="text" maxlength="40" value="${esc(p.name)}" placeholder="Your first name" autocomplete="off"></div>
              <div class="field"><label for="pf-grade">Grade</label><select id="pf-grade">${GRADES.map(([v, l]) => `<option value="${v}" ${!p.adult && String(p.grade == null ? '' : p.grade) === v ? 'selected' : ''}>${l}</option>`).join('')}<option value="adult" ${p.adult ? 'selected' : ''}>Adult learner</option></select><div class="help">Puzzles, practice and the tutor start at your level.</div></div>
              <div class="field"><label for="pf-fav">Favorite subject</label><select id="pf-fav">${SUBJECTS.map(([v, l]) => `<option value="${v}" ${(p.favSubject || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="help">Shown on your profile.</div></div>
              </div>
            <div class="card av-card"><h2 id="av-l">Your avatar</h2><div class="field av-build">
                <div class="avb-parts"><div class="avb-main"><span class="avb-now" id="avb-now">${avatarHtml(p, true)}</span>
                  <div class="avb-part"><span class="small muted" id="av-shape-l">Shape</span><div class="avb-row" role="radiogroup" aria-labelledby="av-shape-l">${SHAPES.map(([v, l]) => `<button type="button" role="radio" class="avb-btn" aria-checked="${a.shape === v}" aria-label="${l}" title="${l}" data-av-shape="${v}">${avatarHtml({ name: p.name, avatar: Object.assign({}, p.avatar, { shape: v }) })}</button>`).join('')}</div></div></div>
                  <div class="avb-part"><span class="small muted" id="av-hue-l">Color</span><div class="av-hues" role="radiogroup" aria-labelledby="av-hue-l">${HUES.map((h) => `<button type="button" role="radio" aria-checked="${a.hue === h && !a.looks.some((c) => c.startsWith('av-sh-'))}" aria-label="${HUE_NAMES[h]}" title="${HUE_NAMES[h]}" class="av-hue${a.hue === h && !a.looks.some((c) => c.startsWith('av-sh-')) ? ' on' : ''}" data-hue="${h}" style="--av:${h}"></button>`).join('')}</div></div>
                  <div class="avb-part"><span class="small muted" id="av-face-l">Inside</span><div class="avb-row" role="radiogroup" aria-labelledby="av-face-l">${FACES.map(([v, l]) => `<button type="button" role="radio" class="avb-btn" aria-checked="${a.face === v}" aria-label="${l}" title="${l}" data-av-face="${v}">${avatarHtml({ name: p.name, avatar: Object.assign({}, p.avatar, { face: v }) })}</button>`).join('')}</div></div></div></div>
              ${looksHtml(p)}
            </div>
            <div class="card reminder"><h2>Daily reminder</h2><p class="muted small">Short, regular practice works better than one long session. Add a reminder to the calendar on a phone, computer or tablet:</p>
              <div class="row" style="gap:8px;flex-wrap:wrap"><label class="small">Every day at <select id="rm-time">${[15, 16, 17, 18, 19, 20].map((h) => `<option value="${h}" ${h === 16 ? 'selected' : ''}>${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'pm' : 'am'}</option>`).join('')}</select></label><button class="btn sm" id="rm-ics" type="button">Add to calendar</button></div>
                <p class="small muted" style="margin:10px 0 0">Only some days? Choose them in <a href="#/settings">Settings</a>, under Goals.</p></div>
          </div>
          <div class="card account" id="account">${accountCard()}</div>
        </div>`;
    bind();
    reveal(root);
    if (askLater && me) {
      const u = askLater;
      askLater = null;
      askMerge(u);
    }
    // Switch learner (from Settings) lands on the learners
    let go: string | null = null;
    try {
      go = sessionStorage.getItem('procademy.goLearners');
      sessionStorage.removeItem('procademy.goLearners');
    } catch {
      go = null;
    }
    if (go)
      setTimeout(() => {
        const l = root.querySelector('.learners');
        if (l) l.scrollIntoView({ block: 'start' });
      }, 80);
  };
  function accountCard() {
    const move = window.MOVE ? `<h3 style="margin-top:14px">Move to another computer</h3>${MOVE.box()}` : '';
    if (window.PROCADEMY_OFFLINE)
      return `<h2>Your account</h2><p class="muted">Accounts work on the Procademy website, not in the offline file. Progress in this file stays on this computer.</p>${move}`;
    if (!ACCOUNT.enabled())
      return `<h2>Your progress on other computers</h2><p class="muted">Online accounts aren’t switched on for this copy of Procademy yet, so everything is saved on this device. (For the site’s owner: see SETUP-ACCOUNTS.md.)</p>${move}`;
    if (me && me.waiting) {
      return `<h2>Check your email</h2>
          <p>${me.sent ? 'We sent a link to' : 'To start saving online, confirm your email: click the link in the email we sent to'} <b>${esc(me.email)}</b>${me.sent ? '. Click it to finish making your account, then come back here.' : ' when you made your account.'}</p>
          <p class="small muted">It can take a minute to arrive; look in spam or junk too. Until then, your progress is saved on this computer.</p>
          <div class="btn-row"><button class="btn primary" id="ac-check" type="button">I have confirmed my email</button><button class="btn sm" id="ac-resend" type="button">Send the link again</button><button class="btn sm ghost" id="ac-out-w" type="button">Log out</button></div>
          <p class="ac-msg" role="alert"></p>`;
    }
    if (me) {
      return `<h2>Your account</h2>
          <p>Signed in as <b>@${esc(me.username)}</b>${me.email && !me.email.endsWith(domain()) ? ` (${esc(me.email)})` : ''}${me.via ? ' with ' + viaLabel(me.via) : ''}. Your progress is saved online: log in on any computer to pick up where you left off.</p>
          <p class="sync-line ${sync.state}" id="sync-line">${syncLine()}</p>
          <div class="btn-row"><button class="btn sm" id="ac-sync">Sync now</button><button class="btn sm" id="ac-name">Change username</button>${me.via ? '' : '<button class="btn sm" id="ac-pw">Change password</button>'}<button class="btn sm primary" id="ac-out">Log out</button></div>
          <p class="small muted ac-out-note">Logging out keeps everything saved in your account, and you choose whether this computer keeps a copy.</p>
          <div id="ac-more"></div>
          ${devicesHtml()}
          <details class="ac-how"><summary class="small"><b>How your devices stay in step</b></summary>${V.mergeHelp ? V.mergeHelp() : ''}</details>
          <details class="ac-danger"><summary class="small">Delete my account</summary><p class="small muted">This deletes your account and everything saved online. Progress on this computer stays unless you log out.</p>
            ${
              me.via
                ? `<div id="ac-del-box"><p class="small muted">${me.via === 'link' ? 'This works soon after signing in with an email link. If it has been a while, log out and sign in with a new link first.' : `${viaLabel(me.via)} will ask you to confirm it is you.`}</p><button class="btn sm danger" id="ac-del-g">Delete my account</button></div>`
                : '<div class="row" style="gap:8px;flex-wrap:wrap"><input type="password" id="ac-del-pw" placeholder="Your password" autocomplete="current-password" aria-label="Password"><button class="btn sm danger" id="ac-del">Delete my account</button></div>'
            }
            <div id="ac-del-sure"></div></details>`;
    }
    if (linkPending) {
      return `<h2>Finish signing in</h2><p>You opened a sign-in link on a different device or browser from the one it was sent from. Type the email it was sent to.</p>
          <form id="ac-link-done" class="ac-form" novalidate><div class="field"><label for="ac-link-email2">Email</label><input id="ac-link-email2" type="email" autocomplete="email" required></div>
          <div class="btn-row"><button class="btn primary" type="submit">Sign in</button><button class="btn ghost" type="button" id="ac-link-cancel">Cancel</button></div><p class="ac-msg" role="alert"></p></form>`;
    }
    const p = S.get().profile,
      gradeKnown = p.grade != null || p.adult,
      linkOn = !!(getBackend() && getBackend()!.linkOn);
    return `<div class="ac-cols"><div class="ac-col"><h2>Save your progress online</h2>
        <p class="muted">Keep your progress safe and pick up where you left off on any computer.${social().length ? '' : ' You only need a username and a password.'} <a href="privacy.html">What is saved</a>.</p>
        ${
          gradeKnown
            ? ''
            : `<div class="field ac-grade"><label for="ac-grade">What grade are you in?</label><select id="ac-grade"><option value="">Choose your grade</option>${GRADES.slice(
                1,
              )
                .map(([v, l]) => `<option value="${v}">${l}</option>`)
                .join(
                  '',
                )}<option value="adult">Adult learner</option></select><div class="help">Puzzles, practice and the tutor start at your level.</div></div>`
        }
        ${
          social().length
            ? `<div class="ac-social" id="ac-g">${social()
                .map(
                  (n) =>
                    `<button class="btn ac-social-btn" type="button" id="ac-${n}" data-social="${n}">${LOGO[n]} Continue with ${SOCIAL[n]!.label}</button>`,
                )
                .join('')}<p class="ac-msg" role="alert"></p>
          ${linkOn ? '' : '<div class="ac-or"><span>or use a username and password</span></div>'}</div>`
            : ''
        }
        ${
          linkOn
            ? `<form class="ac-link" id="ac-link" novalidate>${social().length ? '<div class="ac-or"><span>or get a sign-in link by email</span></div>' : '<h3 class="ac-link-h">Sign in with a link by email</h3>'}
          <p class="small muted">No password: we email you a link, and opening it on this device signs you in. A new email makes a new account.</p>
          <div class="ac-link-row"><label class="visually-hidden" for="ac-link-email">Email</label><input id="ac-link-email" type="email" autocomplete="email" placeholder="Your email, or a parent’s"><button class="btn" type="submit">Email me a link</button></div>
          <p class="ac-msg" role="alert"></p>
          <div class="ac-or"><span>or use a username and password</span></div></form>`
            : ''
        }</div>
        <div class="ac-col"><div class="tabs ac-tabs" role="tablist"><button class="tab on" role="tab" aria-selected="true" data-tab="new">Create an account</button><button class="tab" role="tab" aria-selected="false" data-tab="in">Log in</button></div>
        <form id="ac-new" class="ac-form ac-steps" autocomplete="on" novalidate>
          <div class="ac-stepbar" aria-hidden="true"><span class="on"></span><span></span><span></span></div>
          <p class="small muted ac-step-n" id="ac-step-n" aria-live="polite">Step 1 of 3: a username</p>
          <div class="ac-step" data-step="1">
            <div class="field"><label for="ac-user">Username</label><input id="ac-user" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="3–20 letters, numbers, - or _"><div class="help">Not your full name. Nobody else sees it.</div></div></div>
          <div class="ac-step" data-step="2" hidden>
            <div class="field"><label for="ac-pass">Password</label><input id="ac-pass" type="password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters"></div>
            <div class="field"><label for="ac-pass2">Password again</label><input id="ac-pass2" type="password" autocomplete="new-password" minlength="8"></div>
            <ul class="pw-rules" id="pw-rules" aria-live="polite">${[
              ['len', 'At least 8 characters'],
              ['user', 'Doesn’t include your username'],
              ['same', 'Both passwords match'],
            ]
              .map(
                ([k, t]) =>
                  `<li data-rule="${k}"><span class="pw-mark" aria-hidden="true">${window.ICONS ? ICONS.svg('check', 12) : ''}</span>${t}</li>`,
              )
              .join('')}</ul></div>
          <div class="ac-step" data-step="3" hidden>
            <div class="field"><label for="ac-email">Email <span class="muted">(optional)</span></label><input id="ac-email" type="email" autocomplete="email" placeholder="A parent’s email is fine"><div class="help">With an email you can reset a forgotten password. We send a link to confirm it first. Without one, keep your password somewhere safe.</div></div>
            ${hasProgress(S.get()) ? '<p class="small">Your progress on this device goes into the new account.</p>' : ''}</div>
          <div class="btn-row ac-step-btns"><button class="btn ghost" type="button" id="ac-back" hidden>Back</button><button class="btn primary" type="button" id="ac-next">Next</button><button class="btn primary" type="submit" id="ac-create" hidden>Create my account</button></div>
          <p class="ac-msg" role="alert"></p></form>
        <form id="ac-in" class="ac-form" hidden autocomplete="on">
          <div class="field"><label for="ac-id">Username or email</label><input id="ac-id" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" required value="${esc(lastUser())}"></div>
          <div class="field"><label for="ac-pw-in">Password</label><input id="ac-pw-in" type="password" autocomplete="current-password" required></div>
          <button class="btn primary" type="submit">Log in</button> <button class="btn ghost sm" type="button" id="ac-forgot">Forgot your password?</button><p class="ac-msg" role="alert"></p></form></div></div>`;
  }
  function syncLine() {
    const when = sync.at ? new Date(sync.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
    return sync.state === 'saving'
      ? '⏳ Saving…'
      : sync.state === 'saved'
        ? `✓ Saved online${when ? ' at ' + when : ''}`
        : sync.state === 'offline'
          ? 'Offline. Changes will be saved when you are back online.'
          : sync.state === 'error'
            ? esc(sync.error)
            : '…';
  }
  const social = () => {
    const b = getBackend();
    return ((b && b.providers) || []).filter((n) => SOCIAL[n]);
  };
  const viaLabel = (v: string | null | undefined) =>
    SOCIAL[v!] ? SOCIAL[v!]!.label : v === 'link' ? 'an email link' : '';
  /** each device that saves to this account, and when it last did */
  function devicesHtml() {
    const mine = deviceId(),
      list: Devices = Object.assign({}, S.get().profile.devices);
    const here = list[mine] || { name: deviceName(), at: 0 };
    list[mine] = { name: here.name || deviceName(), at: Math.max(here.at || 0, sync.at || 0) };
    const when = (t: number | undefined) => {
      if (!t) return 'not yet';
      const d = new Date(t),
        today = new Date().toDateString() === d.toDateString();
      return (
        (today ? 'today at ' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' at ') +
        d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
      );
    };
    const rows = Object.entries(list).sort(
      (x, y) =>
        ((y[0] === mine) as unknown as number) - ((x[0] === mine) as unknown as number) ||
        (y[1]!.at || 0) - (x[1]!.at || 0),
    );
    return `<div class="ac-devices"><h3>Devices</h3><ul>${rows.map(([id, d]) => `<li><span><b>${esc(d!.name || 'A device')}</b>${id === mine ? ' <span class="chip">This device</span>' : ''}</span><span class="small muted">last synced ${when(d!.at)}</span></li>`).join('')}</ul>
        ${rows.length === 1 ? '<p class="small muted">Log in on another device, and it shows here with the time it last synced.</p>' : ''}</div>`;
  }
  const domain = () =>
    '@' + ((CFG && (CFG.usernameDomain || CFG.projectId + '.firebaseapp.com')) || 'learners.procademy.invalid');
  function bind() {
    bindProfile();
    bindAccount();
    if (window.LEARNERS) LEARNERS.wire(root, draw);
    root
      .querySelector('#rm-ics')!
      .addEventListener('click', () => reminder(Number(root.querySelector<HTMLSelectElement>('#rm-time')!.value)));
  }
  function bindProfile() {
    root.querySelector('#pf-name')!.addEventListener('input', (ev) => {
      S.setProfile({ name: (ev.target as HTMLInputElement).value.slice(0, 40) });
      if (window.APP) APP.applyPrefs();
      avatarButton();
      root.querySelector('.profile-who h1')!.textContent =
        (ev.target as HTMLInputElement).value.trim() || 'Your profile';
    });
    root.querySelector('#pf-grade')!.addEventListener('change', (ev) => {
      V.setGrade((ev.target as HTMLSelectElement).value);
      V.toast('Saved');
      draw();
      const sel = root.querySelector<HTMLElement>('#pf-grade');
      if (sel) sel.focus();
    });
    root.querySelector('#pf-fav')!.addEventListener('change', (ev) => {
      S.setProfile({ favSubject: (ev.target as HTMLSelectElement).value || null });
      V.toast((ev.target as HTMLSelectElement).value ? 'Saved' : 'Favorite subject cleared');
      draw();
      const sel = root.querySelector<HTMLElement>('#pf-fav');
      if (sel) sel.focus();
    });
    // the avatar: each choice is kept and drawn at once, and focus stays on the choice
    const setAv = (patch: Avatar, sel: string) => {
      S.setProfile({ avatar: Object.assign({}, S.get().profile.avatar, patch) });
      avatarButton();
      draw();
      const b = root.querySelector<HTMLElement>(sel);
      if (b) b.focus();
    };
    root
      .querySelectorAll<HTMLElement>('[data-hue]')
      .forEach((b) =>
        b.addEventListener('click', () =>
          setAv({ hue: Number(b.dataset.hue), shade: null }, `[data-hue="${b.dataset.hue}"]`),
        ),
      );
    root
      .querySelectorAll<HTMLElement>('[data-av-shape]')
      .forEach((b) =>
        b.addEventListener('click', () =>
          setAv({ shape: b.dataset.avShape }, `[data-av-shape="${b.dataset.avShape}"]`),
        ),
      );
    root
      .querySelectorAll<HTMLElement>('[data-av-face]')
      .forEach((b) =>
        b.addEventListener('click', () => setAv({ face: b.dataset.avFace }, `[data-av-face="${b.dataset.avFace}"]`)),
      );
    root.querySelectorAll<HTMLElement>('[data-look]').forEach((b) =>
      b.addEventListener('click', () => {
        const kind = b.dataset.look as LookKind,
          id = b.dataset.id,
          l = pick(kind, id);
        if (!l) return;
        if (!earned(l[2])) {
          const how = NEED[l[2]![0]]!(l[2]![1]);
          V.toast(`${l[1]}: ${how.charAt(0).toLowerCase() + how.slice(1)} to unlock it.`);
          return;
        }
        if (kind === 'banner') S.setProfile({ banner: id });
        else
          S.setProfile({
            avatar: Object.assign({}, S.get().profile.avatar, {
              [kind]: kind === 'shade' && (S.get().profile.avatar || {}).shade === id ? null : id,
            }),
          });
        avatarButton();
        draw();
        const box = root.querySelector<HTMLDetailsElement>('details.lk');
        if (box) box.open = true;
        const again = root.querySelector<HTMLElement>(`[data-look="${kind}"][data-id="${id}"]`);
        if (again) again.focus();
      }),
    );
  }
  function bindAccount() {
    const acc = root.querySelector<HTMLElement>('#account')!;
    if (window.MOVE) MOVE.wire(acc);
    acc.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) =>
      t.addEventListener('click', () => {
        acc.querySelectorAll('[data-tab]').forEach((x) => {
          x.classList.toggle('on', x === t);
          x.setAttribute('aria-selected', String(x === t));
        });
        acc.querySelector<HTMLElement>('#ac-new')!.hidden = t.dataset.tab !== 'new';
        acc.querySelector<HTMLElement>('#ac-in')!.hidden = t.dataset.tab !== 'in';
      }),
    );
    const say = (form: ParentNode, msg: string, good?: boolean) => {
      const m = form.querySelector('.ac-msg')!;
      m.textContent = msg;
      m.classList.toggle('good', !!good);
    };
    const busy = (form: ParentNode, on: boolean) =>
      form.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input').forEach((x) => {
        x.disabled = on;
      });
    const g = acc.querySelector('#ac-g');
    if (g)
      g.querySelectorAll<HTMLElement>('[data-social]').forEach((btn) =>
        btn.addEventListener('click', async () => {
          const name = btn.dataset.social!,
            who = SOCIAL[name]!.label;
          // waiting for the SDK here would open the pop-up too long after the click, and browsers block that
          const st = getBackend()!.status ? getBackend()!.status!() : 'ready';
          if (st === 'loading')
            return say(g, `${who} sign-in is still loading. Press the button again in a moment.`, true);
          if (st === 'failed')
            return say(g, `${who} sign-in can’t be reached right now. Check the internet, then reload the page.`);
          const gSel = acc.querySelector<HTMLSelectElement>('#ac-grade');
          if (gSel && gSel.value) V.setGrade(gSel.value);
          busy(g, true);
          say(g, `Waiting for ${who}…`, true);
          try {
            const u = await getBackend()!.social(name);
            // the username starts as the GitHub login or the email's first part (Facebook may give neither)
            const r = await arrive(u, {
              username: (u.login || (u.email || '').split('@')[0] || name).toLowerCase().slice(0, 40),
            });
            remember();
            if (r === 'ask') return askMerge(u);
            V.toast(
              r === 'uploaded'
                ? `Welcome, @${me!.username}. Your progress is now saved online.`
                : `Welcome back, @${me!.username}.`,
            );
            if (window.BADGES) BADGES.check();
            draw();
            const pf = S.get().profile;
            if (pf.grade == null && !pf.adult) {
              const sel = root.querySelector<HTMLElement>('#pf-grade');
              if (sel) {
                sel.scrollIntoView({ block: 'center' });
                sel.focus();
                V.toast('One more thing: choose your grade, so puzzles and practice start at your level.');
              }
            }
          } catch (e) {
            me = null;
            busy(g, false);
            say(g, why(e, who));
          }
        }),
      );
    const fNew = acc.querySelector<HTMLFormElement>('#ac-new');
    /** what's wrong with a step, as [message, field] or null */
    const problem = (n: number): [string, string] | null => {
      const user = fNew!.querySelector<HTMLInputElement>('#ac-user')!.value.trim().toLowerCase(),
        pw = fNew!.querySelector<HTMLInputElement>('#ac-pass')!.value,
        pw2 = fNew!.querySelector<HTMLInputElement>('#ac-pass2')!.value;
      if (n === 1 && !USERNAME.test(user))
        return ['Usernames are 3 to 20 letters, numbers, - or _, starting with a letter or number.', '#ac-user'];
      if (n === 2 && pw.length < 8) return ['Choose a password of at least 8 characters.', '#ac-pass'];
      if (n === 2 && pw !== pw2) return ['The two passwords are different.', '#ac-pass2'];
      if (n === 2 && user && pw.toLowerCase().includes(user))
        return ['Don’t put your username in your password.', '#ac-pass'];
      return null;
    };
    let stepAt = 1;
    const stepNames = ['a username', 'a password', 'an email, if you like'];
    const goStep = (n: number) => {
      stepAt = n;
      fNew!.querySelectorAll<HTMLElement>('.ac-step').forEach((x) => {
        x.hidden = Number(x.dataset.step) !== n;
      });
      fNew!.querySelectorAll('.ac-stepbar span').forEach((x, k) => x.classList.toggle('on', k < n));
      fNew!.querySelector('#ac-step-n')!.textContent = `Step ${n} of 3: ${stepNames[n - 1]}`;
      fNew!.querySelector<HTMLElement>('#ac-back')!.hidden = n === 1;
      fNew!.querySelector<HTMLElement>('#ac-next')!.hidden = n === 3;
      fNew!.querySelector<HTMLElement>('#ac-create')!.hidden = n !== 3;
    };
    const rules = () => {
      const user = fNew!.querySelector<HTMLInputElement>('#ac-user')!.value.trim().toLowerCase(),
        pw = fNew!.querySelector<HTMLInputElement>('#ac-pass')!.value,
        pw2 = fNew!.querySelector<HTMLInputElement>('#ac-pass2')!.value;
      const ok: Record<string, boolean> = {
        len: pw.length >= 8,
        user: !!pw && !(user && pw.toLowerCase().includes(user)),
        same: !!pw && pw === pw2,
      };
      fNew!
        .querySelectorAll<HTMLElement>('[data-rule]')
        .forEach((li) => li.classList.toggle('ok', ok[li.dataset.rule!]));
    };
    if (fNew) {
      fNew.querySelector('#ac-next')!.addEventListener('click', () => {
        const bad = problem(stepAt);
        if (bad) {
          say(fNew, bad[0]);
          fNew.querySelector<HTMLElement>(bad[1])!.focus();
          return;
        }
        say(fNew, '');
        goStep(stepAt + 1);
        const f = fNew.querySelector<HTMLElement>(`.ac-step[data-step="${stepAt}"] input`);
        if (f) f.focus();
      });
      fNew.querySelector('#ac-back')!.addEventListener('click', () => {
        say(fNew, '');
        goStep(stepAt - 1);
      });
      fNew.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && stepAt < 3 && (ev.target as HTMLElement).matches('input')) {
          ev.preventDefault();
          fNew.querySelector<HTMLElement>('#ac-next')!.click();
        }
      });
      ['#ac-user', '#ac-pass', '#ac-pass2'].forEach((sel) => fNew.querySelector(sel)!.addEventListener('input', rules));
    }
    if (fNew)
      fNew.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const user = fNew.querySelector<HTMLInputElement>('#ac-user')!.value.trim().toLowerCase(),
          pw = fNew.querySelector<HTMLInputElement>('#ac-pass')!.value,
          email = fNew.querySelector<HTMLInputElement>('#ac-email')!.value.trim();
        for (const n of [1, 2]) {
          const bad = problem(n);
          if (bad) {
            goStep(n);
            return say(fNew, bad[0]);
          }
        }
        const gSel = acc.querySelector<HTMLSelectElement>('#ac-grade');
        if (gSel && !gSel.value) {
          gSel.focus();
          return say(fNew, 'Choose your grade first, at the top.');
        }
        if (gSel) V.setGrade(gSel.value);
        busy(fNew, true);
        say(fNew, 'Creating your account…', true);
        try {
          const u = await getBackend()!.signUp(email || emailFor(user), pw, user);
          if (needsConfirming(u)) {
            waitFor(u, user, true);
            draw();
            try {
              await getBackend()!.sendVerification();
            } catch (e) {
              me!.sent = false;
              draw();
              say(
                root.querySelector('#account')!,
                'The email couldn’t be sent just now (' + why(e) + ') Press “Send the link again” in a minute.',
              );
            }
            return;
          }
          me = { uid: u.uid, username: user, email: u.email, created: Date.now() };
          await push();
          remember();
          keepUser(email || user);
          V.toast(`Welcome, @${user}. Your progress is now saved online.`);
          if (window.BADGES) BADGES.check();
          draw();
        } catch (e) {
          busy(fNew, false);
          say(fNew, why(e));
        }
      });
    const fIn = acc.querySelector<HTMLFormElement>('#ac-in');
    if (fIn) {
      fIn.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const id = fIn.querySelector<HTMLInputElement>('#ac-id')!.value.trim(),
          pw = fIn.querySelector<HTMLInputElement>('#ac-pw-in')!.value;
        if (!id || !pw) return;
        busy(fIn, true);
        say(fIn, 'Logging in…', true);
        try {
          const u = await getBackend()!.signIn(emailFor(id), pw);
          const username = u.name || (id.includes('@') ? id.split('@')[0]! : id.toLowerCase());
          if (needsConfirming(u)) {
            waitFor(u, username, false);
            draw();
            return;
          } // logging in never sends an email
          const r = await arrive(u, { username });
          remember();
          keepUser(id);
          if (r === 'ask') return askMerge(u);
          V.toast(`Welcome back, @${me!.username}.`);
          draw();
        } catch (e) {
          me = null;
          busy(fIn, false);
          say(fIn, why(e));
        }
      });
      fIn.querySelector('#ac-forgot')!.addEventListener('click', async () => {
        const id = fIn.querySelector<HTMLInputElement>('#ac-id')!.value.trim();
        if (!id.includes('@'))
          return say(
            fIn,
            'A password can be reset only for an account made with an email: type that email above, then press this again. Accounts with only a username can’t be reset, so keep the password somewhere safe.',
          );
        try {
          await getBackend()!.resetPassword(id);
          say(fIn, 'If that email has an account, a reset link is on its way.', true);
        } catch (e) {
          say(fIn, why(e));
        }
      });
    }
    const on = (id: string, fn: () => void) => {
      const b = acc.querySelector(id);
      if (b) b.addEventListener('click', fn);
    };
    on('#ac-check', async () => {
      try {
        const r = await confirmed();
        if (!r)
          return say(
            acc,
            'The email address hasn’t been confirmed yet. Open the email from Procademy, select the link, and then try again.',
          );
        if (r === 'ask') return askMerge({ uid: me!.uid, email: me!.email, via: null });
        V.toast(`Your email address is confirmed. Welcome, @${me!.username}.`);
        if (window.BADGES) BADGES.check();
        draw();
      } catch (e) {
        say(acc, why(e));
      }
    });
    on('#ac-resend', async () => {
      try {
        await getBackend()!.sendVerification();
        me!.sent = true;
        say(acc, `Sent again to ${me!.email}.`, true);
      } catch (e) {
        say(acc, why(e));
      }
    });
    on('#ac-out-w', async () => {
      await logOut(false);
      draw();
    });
    on('#ac-sync', async () => {
      await push();
      await pull(true);
      draw();
    });
    on('#ac-out', () => {
      const more = acc.querySelector('#ac-more')!;
      more.innerHTML = `<div class="card tight ac-confirm"><p><b>Log out?</b> Your progress is saved online.</p><label class="small"><input type="checkbox" id="ac-keep"> Keep a copy of my progress on this computer</label><p class="small muted">Leave it unchecked on a shared computer, so the next person starts fresh.</p><div class="btn-row"><button class="btn sm primary" id="ac-out-yes">Log out</button><button class="btn sm ghost" id="ac-out-no">Cancel</button></div></div>`;
      more.querySelector('#ac-out-no')!.addEventListener('click', () => {
        more.innerHTML = '';
      });
      more.querySelector('#ac-out-yes')!.addEventListener('click', async () => {
        await logOut(!more.querySelector<HTMLInputElement>('#ac-keep')!.checked);
        draw();
      });
    });
    on('#ac-pw', () => {
      const more = acc.querySelector('#ac-more')!;
      more.innerHTML = `<form class="card tight ac-confirm" id="ac-pw-form"><div class="field"><label for="ac-old">Current password</label><input id="ac-old" type="password" autocomplete="current-password" required></div><div class="field"><label for="ac-new1">New password</label><input id="ac-new1" type="password" autocomplete="new-password" minlength="8" required></div><button class="btn sm primary" type="submit">Change it</button> <button class="btn sm ghost" type="button" id="ac-pw-no">Cancel</button><p class="ac-msg" role="alert"></p></form>`;
      const f = more.querySelector('#ac-pw-form')!;
      reveal(f);
      f.querySelector('#ac-pw-no')!.addEventListener('click', () => {
        more.innerHTML = '';
      });
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const n = f.querySelector<HTMLInputElement>('#ac-new1')!.value;
        if (n.length < 8) return say(f, 'At least 8 characters.');
        try {
          await getBackend()!.changePassword(f.querySelector<HTMLInputElement>('#ac-old')!.value, n);
          more.innerHTML = '';
          V.toast('Password changed');
        } catch (e) {
          say(f, why(e));
        }
      });
    });
    // deleting asks twice: the password (or the sign-in button's own window), then the username typed out. The
    // last button opens a sign-in button's pop-up straight from its click, as browsers require.
    const sureDelete = (pw: string | null) => {
      const box = acc.querySelector('#ac-del-sure')!;
      box.innerHTML = `<form class="card tight ac-confirm" id="ac-del-form" novalidate><p><b>Delete @${esc(me!.username)} for good?</b> Everything saved online is deleted, and this can’t be undone.</p>
          <div class="field"><label for="ac-del-type">To be sure, type your username: <b>${esc(me!.username)}</b></label><input id="ac-del-type" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
          <div class="btn-row"><button class="btn sm danger" type="submit" id="ac-del-yes" disabled>Delete my account</button><button class="btn sm ghost" type="button" id="ac-del-no">Cancel</button></div><p class="ac-msg" role="alert"></p></form>`;
      const f = box.querySelector('#ac-del-form')!,
        typed = f.querySelector<HTMLInputElement>('#ac-del-type')!,
        yes = f.querySelector<HTMLButtonElement>('#ac-del-yes')!;
      typed.addEventListener('input', () => {
        yes.disabled = typed.value.trim().replace(/^@/, '').toLowerCase() !== me!.username;
      });
      f.querySelector('#ac-del-no')!.addEventListener('click', () => {
        box.innerHTML = '';
      });
      typed.focus();
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (yes.disabled) return;
        const label = viaLabel(me!.via);
        busy(f, true);
        try {
          await getBackend()!.remove(pw);
          me = null;
          remember();
          keepUser(null);
          setSync('off');
          V.toast('Your account is deleted');
          draw();
        } catch (e) {
          busy(f, false);
          typed.disabled = false;
          say(f, why(e, label));
        }
      });
    };
    on('#ac-del-g', () => sureDelete(null));
    on('#ac-del', () => {
      const pw = acc.querySelector<HTMLInputElement>('#ac-del-pw')!.value;
      if (!pw) {
        V.toast('Type your password first');
        acc.querySelector<HTMLElement>('#ac-del-pw')!.focus();
        return;
      }
      sureDelete(pw);
    });
    // a new username: for an account that logs in with its username, the password too
    on('#ac-name', () => {
      const more = acc.querySelector('#ac-more')!,
        byName = !me!.via && !!me!.email && me!.email.endsWith(domain());
      more.innerHTML = `<form class="card tight ac-confirm" id="ac-name-form" novalidate><div class="field"><label for="ac-name-new">New username</label><input id="ac-name-new" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" value="${esc(me!.username)}"><div class="help">${byName ? 'You log in with your username, so from now on you log in with the new one. All your progress stays.' : `You still log in ${me!.via ? 'with ' + viaLabel(me!.via) : 'with your email'}; only the name changes. All your progress stays.`}</div></div>
          ${byName ? '<div class="field"><label for="ac-name-pw">Your password</label><input id="ac-name-pw" type="password" autocomplete="current-password"></div>' : ''}
          <div class="btn-row"><button class="btn sm primary" type="submit">Change it</button><button class="btn sm ghost" type="button" id="ac-name-no">Cancel</button></div><p class="ac-msg" role="alert"></p></form>`;
      const f = more.querySelector('#ac-name-form')!;
      reveal(f);
      f.querySelector('#ac-name-no')!.addEventListener('click', () => {
        more.innerHTML = '';
      });
      const inp = f.querySelector<HTMLInputElement>('#ac-name-new')!;
      inp.focus();
      inp.select();
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        busy(f, true);
        say(f, byName ? 'Changing your username…' : '', true);
        try {
          const r = await rename(inp.value, byName ? f.querySelector<HTMLInputElement>('#ac-name-pw')!.value : null);
          if (r === 'same') {
            more.innerHTML = '';
            return;
          }
          V.toast(`Your username is now @${me!.username}`);
          draw();
        } catch (e) {
          busy(f, false);
          say(f, (e as Error).message || why(e));
        }
      });
    });
    // a sign-in link by email
    const fLink = acc.querySelector('#ac-link');
    if (fLink)
      fLink.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const email = fLink.querySelector<HTMLInputElement>('#ac-link-email')!.value.trim(),
          gSel = acc.querySelector<HTMLSelectElement>('#ac-grade');
        if (gSel && gSel.value) V.setGrade(gSel.value);
        busy(fLink, true);
        say(fLink, 'Sending…', true);
        try {
          await sendLink(email);
          busy(fLink, false);
          say(
            fLink,
            `We sent a link to ${email}. Open it on this device to sign in. It can take a minute; look in spam or junk too.`,
            true,
          );
        } catch (e) {
          busy(fLink, false);
          say(fLink, why(e));
        }
      });
    const fDone = acc.querySelector('#ac-link-done');
    if (fDone) {
      fDone.querySelector('#ac-link-cancel')!.addEventListener('click', () => {
        linkPending = null;
        try {
          history.replaceState(null, '', location.pathname + '#/profile');
        } catch {
          /* fine */
        }
        draw();
      });
      fDone.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        busy(fDone, true);
        say(fDone, 'Signing in…', true);
        try {
          await finishLink(fDone.querySelector<HTMLInputElement>('#ac-link-email2')!.value.trim(), linkPending!, true);
          draw();
        } catch (e) {
          busy(fDone, false);
          say(fDone, why(e));
        }
      });
    }
  }
  function askMerge(u: SignedIn) {
    const acc = root.querySelector('#account')!;
    let theirs: Learner | null = null;
    try {
      theirs = askDoc && askDoc.state ? S.migrate(JSON.parse(askDoc.state)) : null;
    } catch {
      theirs = null;
    }
    const facts = (st: Learner | null, label: string) => {
      if (!st) return '';
      const q = Object.values(st.days || {}).reduce((x, d) => x + (d.q || 0), 0),
        sk = Object.values(st.skills || {}).filter((k) => k.tries).length,
        last = Object.keys(st.days || {})
          .filter((d) => st.days[d]!.q)
          .sort()
          .pop();
      return `<div class="mg-copy"><b>${label}</b><span>${H.plural(q, 'question')}, ${H.plural(sk, 'skill')} practiced</span><span class="small muted">${last ? 'Last practiced ' + new Date(last + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No practice yet'}${st.profile && st.profile.name ? ` · ${esc(st.profile.name)}` : ''}</span></div>`;
    };
    acc.innerHTML = `<h2>Two sets of progress</h2><p>This computer already has progress that isn’t in <b>@${esc(me!.username)}</b>’s account. What should happen to it?</p>
        <div class="mg-copies">${facts(S.get(), 'On this computer')}${facts(theirs, 'In your account')}</div>
        <div class="btn-row"><button class="btn primary" id="mg-add">Add it to my account</button><button class="btn" id="mg-replace">Use only my account’s progress</button></div>
        <p class="small muted">Adding keeps the most of both: the higher level of every skill, both histories, every badge. Choose “only my account’s” if this computer’s progress is someone else’s: it is then left off this computer and out of your account.</p>
        <details class="ac-how"><summary class="small"><b>Exactly what adding keeps</b></summary>${V.mergeHelp ? V.mergeHelp() : ''}</details>`;
    acc.querySelector('#mg-add')!.addEventListener('click', async () => {
      await arrive(u, { username: me!.username }, 'merge');
      remember();
      V.toast('Added to your account');
      draw();
    });
    acc.querySelector('#mg-replace')!.addEventListener('click', async () => {
      await arrive(u, { username: me!.username }, 'replace');
      remember();
      V.toast(`Welcome back, @${me!.username}.`);
      draw();
    });
  }
  // the "saved online" line follows the sync as it happens
  const off = ACCOUNT.on(() => {
    if (!root.isConnected) {
      off();
      return;
    }
    const line = root.querySelector('#sync-line');
    if (line) {
      line.innerHTML = syncLine();
      line.className = 'sync-line ' + sync.state;
    }
  });
  draw();
  H.tutorCtx(null);
}
/** a calendar file with a daily reminder at hour h (local time), linking to today's practice */
function reminder(h: number) {
  const d = new Date();
  d.setDate(d.getDate() + (d.getHours() >= h ? 1 : 0));
  const day = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  const site = window.MOVE ? MOVE.siteBase() : location.href.split('#')[0];
  const ics =
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Procademy//Daily reminder//EN',
      'BEGIN:VEVENT',
      `UID:procademy-daily-${Date.now()}@procademy`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${String(h).padStart(2, '0')}0000`,
      'DURATION:PT15M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:Procademy: today’s practice (10 minutes)',
      `DESCRIPTION:Open Procademy for today’s practice: ${site}#/daily`,
      `URL:${site}#/daily`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Time for Procademy',
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'procademy-daily-reminder.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  ACCOUNT._lastIcs = ics;
  V.toast('Open the downloaded file to add the reminder');
}
async function logOut(wipe: boolean) {
  if (pending) await push();
  try {
    await getBackend()!.signOut();
  } catch {
    /* signed out locally anyway */
  }
  me = null;
  remember();
  setSync('off');
  if (wipe) {
    S.reset();
    try {
      localStorage.removeItem(SPRINTS);
      localStorage.removeItem('procademy.chats.v1');
      localStorage.removeItem('procademy.topics.v1');
      localStorage.removeItem('procademy.searches.v1');
      localStorage.removeItem('procademy.vs.v1');
      localStorage.removeItem('procademy.balance.v1');
      localStorage.removeItem('procademy.leap.v1');
      localStorage.removeItem('procademy.puzzles.v1');
    } catch {
      /* fine */
    }
    if (window.APP) {
      APP.applyPrefs();
      APP.refreshStats();
    }
  }
  V.toast(wipe ? 'Logged out. This computer’s copy is cleared.' : 'Logged out');
}

const api = Object.assign(ACCOUNT, {
  page,
  push,
  pull,
  logOut,
  avatarHtml,
  avatarButton,
  avatarOf,
  emailFor,
  lock: LOCK,
  reveal,
  lastUser,
  rename,
  sendLink,
  finishLink,
  deviceName,
  deviceId,
  SHAPES,
  FACES,
  LOOKS,
  earned,
  bannerClass,
});
window.ACCOUNT = api;
export { api as ACCOUNT };
