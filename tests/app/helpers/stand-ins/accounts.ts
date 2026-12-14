/* A stand-in for the sign-in service and its storage, as the old browser suite had: the same interface as the
   Firebase backend (src/account/account.ts), keeping its users, saved documents and emailed links in memory. One
   service is shared by every device made from it, so a second device sees what the first saved. */

type Backend = NonNullable<Parameters<typeof ACCOUNT.useBackend>[0]>;
interface User {
  uid: string;
  pw: string | null;
  email: string;
  name?: string;
  verified?: boolean;
}

/** the service: its accounts by email, saved documents by uid, and the emails a sign-in link went to */
export function standInService() {
  const srv = {
    users: {} as Record<string, User>,
    docs: {} as Record<string, { username: string; state: string } & Record<string, unknown>>,
    n: 0,
    links: [] as string[],
  };
  const err = (code: string) => Object.assign(new Error(code), { code });
  const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

  /** a device signing in to the service; linkOn: the owner has switched on sign-in links by email */
  function device(linkOn: boolean): Backend {
    let cur: User | null = null;
    const b = {
      ready: Promise.resolve(),
      status: () => 'ready' as const,
      providers: [] as string[],
      linkOn,
      onChange() {},
      current: () =>
        cur && { uid: cur.uid, email: cur.email, via: null, verified: !!cur.verified, name: cur.name || '' },
      async signUp(email: string, pw: string, name: string) {
        if (srv.users[email]) throw err('auth/email-already-in-use');
        const uid = 'c' + ++srv.n;
        srv.users[email] = { uid, pw, email, name };
        cur = srv.users[email]!;
        return { uid, email, verified: false, name };
      },
      async signIn(email: string, pw: string) {
        const u = srv.users[email];
        if (!u || u.pw !== pw) throw err('auth/invalid-credential');
        cur = u;
        return { uid: u.uid, email, verified: true, name: u.name || '' };
      },
      async sendLink(email: string) {
        srv.links.push(email);
      },
      async finishLink(email: string, href: string) {
        if (!/oobCode=good/.test(href)) throw err('auth/invalid-action-code');
        srv.users[email] ??= { uid: 'c' + ++srv.n, pw: null, email, verified: true };
        const u = srv.users[email]!;
        cur = u;
        return { uid: u.uid, email, verified: true, via: 'link', name: u.name || '' };
      },
      async setName(n: string) {
        cur!.name = n;
      },
      async signOut() {
        cur = null;
      },
      async load(uid: string) {
        if (!cur || cur.uid !== uid) throw err('permission-denied');
        return srv.docs[uid] ? copy(srv.docs[uid]) : null;
      },
      async save(uid: string, data: unknown) {
        if (!cur || cur.uid !== uid) throw err('permission-denied');
        srv.docs[uid] = copy(data) as (typeof srv.docs)[string];
      },
      async reauth(pw: string) {
        if (!cur || cur.pw !== pw) throw err('auth/invalid-credential');
      },
      async remove(pw: string | null) {
        if (cur!.pw && cur!.pw !== pw) throw err('auth/invalid-credential');
        delete srv.docs[cur!.uid];
        delete srv.users[cur!.email];
        cur = null;
      },
    };
    // what the old suite's stand-in left out (verifying an email, the sign-in buttons…) these checks never reach
    return b as unknown as Backend;
  }

  return { srv, device };
}
