// Every page of the site keeps what it offers: its title, headings, every control a person can reach (named, with
// where each link goes) and the text a person reads (as a fingerprint), with the made-up learner of
// tests/fixtures/learner.json saved, so old progress and old links (moving progress, a challenge, a graph, worked
// steps) are read too. A change to any page shows here as a snapshot difference: review it, and accept it on
// purpose with `bun run test:parity -u`.
import { afterAll, beforeAll, test } from 'vitest';
import * as server from './server.mts';
import * as site from './site.mts';

// The pages are split into PARTS, each checked by its own browser at the same time; a page always falls in the same
// part (by its address), so adding a route doesn't move the others.
const PARTS = 4;
const partOf = (route: string) => {
  let h = 2166136261;
  for (let i = 0; i < route.length; i++) {
    h ^= route.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % PARTS;
};

let srv: { url: string; stop(): void };
// PARITY_REF=<commit> records from that commit (served from a git worktree), to see what later code changed
let tree: { dir: string; sha: string; remove(): void } | null = null;
let routes: string[] = [];

beforeAll(async () => {
  if (process.env.PARITY_REF) tree = server.worktree(process.env.PARITY_REF);
  srv = await server.start(tree ? tree.dir : undefined);
  const b = await site.open(srv.url);
  try {
    routes = await site.routesOf(b);
  } finally {
    await b.close();
  }
});
afterAll(() => {
  srv?.stop();
  tree?.remove();
});

// in its own browser, with the learner's settings as saved (some pages change them, such as turning the tutor off)
test.concurrent('the frame every page shares (header, menu, footer)', async ({ expect }) => {
  const b = await site.open(srv.url);
  try {
    for (const route of [
      '#/',
      '#/courses',
      '#/course/math-7',
      '#/skill/math7.add-negatives',
      '#/practice/math7.add-negatives',
      '#/progress',
      '#/tools',
      '#/tutor',
    ]) {
      await site.visit(b, route);
      await site.quiet(b); // the sidebar's lists redraw a moment after a visit
      expect.soft(await site.record(b, 'frame')).toMatchSnapshot('frame ' + route);
    }
  } finally {
    await b.close();
  }
});

for (let part = 0; part < PARTS; part++) {
  test.concurrent(
    `every page keeps its headings, controls and text (part ${part + 1} of ${PARTS})`,
    async ({ expect }) => {
      expect(routes.length).toBeGreaterThan(2000);
      const mine = routes.filter((r) => partOf(r) === part);
      const b = await site.open(srv.url);
      const broken: string[] = [];
      try {
        for (const route of mine) {
          const before = b.errors.length;
          await site.visit(b, route);
          if (b.errors.length > before) broken.push(`${route}: ${b.errors[before]}`);
          expect.soft(await site.record(b)).toMatchSnapshot(route);
        }
      } finally {
        await b.close();
      }
      expect(broken).toEqual([]);
    },
  );
}
