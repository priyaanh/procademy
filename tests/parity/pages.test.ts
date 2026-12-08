// Every page of the site keeps what it offers: its title, headings, every control a person can reach (named, with
// where each link goes) and the text a person reads (as a fingerprint), with the made-up learner of
// tests/fixtures/learner.json saved, so old progress and old links (moving progress, a challenge, a graph, worked
// steps) are read too. A change to any page shows here as a snapshot difference: review it, and accept it on
// purpose with `bun run test:parity -u`.
import { afterAll, beforeAll, expect, test } from 'vitest';
import server from './server.js';
import site from './site.js';

let srv: { url: string; stop(): void };
// PARITY_REF=<commit> records from that commit (served from a git worktree), to see what later code changed
let tree: { dir: string; sha: string; remove(): void } | null = null;
let b: Awaited<ReturnType<typeof site.open>>;
let routes: string[] = [];

beforeAll(async () => {
  if (process.env.PARITY_REF) tree = server.worktree(process.env.PARITY_REF);
  srv = await server.start(tree ? tree.dir : undefined);
  b = await site.open(srv.url);
  routes = await site.routesOf(b);
});
afterAll(() => { b?.close(); srv?.stop(); tree?.remove(); });

// first, while the learner's settings are as saved (some pages change them, such as turning the tutor off)
test('the frame every page shares (header, menu, footer)', async () => {
  for (const route of ['#/', '#/courses', '#/course/math-7', '#/skill/math7.add-negatives', '#/practice/math7.add-negatives', '#/progress', '#/tools', '#/tutor']) {
    await site.visit(b, route);
    await site.quiet(b);          // the sidebar's lists redraw a moment after a visit
    expect.soft(await site.record(b, 'frame')).toMatchSnapshot('frame ' + route);
  }
});

test('every page keeps its headings, controls and text', async () => {
  expect(routes.length).toBeGreaterThan(2000);
  const broken: string[] = [];
  for (const route of routes) {
    const before = b.errors.length;
    await site.visit(b, route);
    if (b.errors.length > before) broken.push(`${route}: ${b.errors[before]}`);
    expect.soft(await site.record(b)).toMatchSnapshot(route);
  }
  expect(broken).toEqual([]);
});
