// What the site looks like: one page for every route the app has (src/shell/app.js), on a phone and a computer,
// light and dark, compared pixel by pixel with a baseline taken before a change. The pictures stay on this
// computer (.parity/, not in git):
//   bun run test:baseline                         take the baseline from the code as it is now
//   PARITY_REF=5028a1a bun run test:baseline      or from any commit (served from a git worktree)
//   bun run test:parity                           compare; differences go to .parity/report.html
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, test } from 'vitest';
import * as server from './server.mts';
import * as site from './site.mts';

const OUT = path.join(server.ROOT, '.parity', 'screens');
const BASELINE = !!process.env.PARITY_BASELINE;
const RUN = BASELINE ? 'baseline' : 'current';
const VARIANTS = [
  { name: 'phone-light', width: 390, height: 844, dark: false },
  { name: 'phone-dark', width: 390, height: 844, dark: true },
  { name: 'desktop-light', width: 1280, height: 900, dark: false },
  { name: 'desktop-dark', width: 1280, height: 900, dark: true },
];
// a pixel counts as changed when a color channel moves by more than this; a picture fails past 0.1% changed
const CHANNEL = 24,
  SHARE = 0.001;

/** the route patterns, read from the router's table in src/shell/app.js */
function patterns(): RegExp[] {
  const src = fs.readFileSync(path.join(server.ROOT, 'src', 'shell', 'app.js'), 'utf8');
  // the route's pattern may sit on the line after its "[" (Prettier wraps a long route that way)
  return [...src.matchAll(/^\s+\[\s*\/(\^.*?\$)\/([a-z]*),\s/gm)].map((m) => new RegExp(m[1]!, m[2]));
}
const slug = (route: string) =>
  (
    route
      .replace(/^#\/?/, '')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '') || 'home'
  ).slice(0, 90);

let srv: { url: string; stop(): void };
let tree: { dir: string; sha: string; remove(): void } | null = null;
const picks: string[] = [];

beforeAll(async () => {
  if (BASELINE && process.env.PARITY_REF) tree = server.worktree(process.env.PARITY_REF);
  srv = await server.start(tree ? tree.dir : undefined);
  const b = await site.open(srv.url);
  try {
    const all = await site.routesOf(b);
    for (const re of patterns()) {
      const hit = all.find((r) => re.test(r.replace(/^#/, '') || '/'));
      if (hit && !picks.includes(hit)) picks.push(hit);
    }
  } finally {
    await b.close();
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT, `${RUN}-routes.json`),
    JSON.stringify({ from: tree ? tree.sha : 'working tree', routes: picks }, null, 2),
  );
});
const results: Record<string, { route: string; why: string; file: string; diff?: string }[]> = {};
afterAll(() => {
  if (!BASELINE && Object.keys(results).length) report(results);
  srv?.stop();
  tree?.remove();
});

const COMPARE = (a: string, b: string) => `
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + src; });
  const [x, y] = await Promise.all([load(${JSON.stringify(a)}), load(${JSON.stringify(b)})]);
  if (x.width !== y.width || x.height !== y.height) return { size: [x.width, x.height, y.width, y.height] };
  const c = document.createElement('canvas'); c.width = x.width; c.height = x.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(x, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data;
  g.drawImage(y, 0, 0); const q = g.getImageData(0, 0, c.width, c.height);
  let changed = 0;
  for (let i = 0; i < p.length; i += 4) {
    const off = Math.abs(p[i] - q.data[i]) > ${CHANNEL} || Math.abs(p[i + 1] - q.data[i + 1]) > ${CHANNEL} || Math.abs(p[i + 2] - q.data[i + 2]) > ${CHANNEL};
    if (off) { changed++; q.data[i] = 255; q.data[i + 1] = 0; q.data[i + 2] = 80; q.data[i + 3] = 255; }
    else { q.data[i + 3] = 60; }
  }
  g.putImageData(q, 0, 0);
  return { changed, total: p.length / 4, diff: changed ? c.toDataURL('image/png').split(',')[1] : null };`;

// the four variants at the same time, each in its own browser
test.concurrent.for(VARIANTS)('$name: every route looks as it did', async (variant, { expect }) => {
  const dir = path.join(OUT, RUN, variant.name),
    base = path.join(OUT, 'baseline', variant.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  if (!BASELINE && !fs.existsSync(base)) {
    console.warn(`no baseline for ${variant.name}: run bun run test:baseline first`);
    return;
  }
  const b = await site.open(srv.url, variant);
  const failed: { route: string; why: string; file: string; diff?: string }[] = [];
  try {
    const take = async (route: string, file: string) => {
      await site.visit(b, route);
      await site.still(b);
      const png = await b.shot();
      fs.writeFileSync(path.join(dir, file), png);
      return png;
    };
    const differs = async (route: string, file: string, png: Buffer) => {
      const r = await b.js<{ size?: [number, number, number, number]; changed: number; total: number; diff: string }>(
        COMPARE(fs.readFileSync(path.join(base, file)).toString('base64'), png.toString('base64')),
        120000,
      );
      if (r.size) return { route, why: `size ${r.size[0]}×${r.size[1]} → ${r.size[2]}×${r.size[3]}`, file };
      if (r.changed / r.total <= SHARE) return null;
      const diff = slug(route) + '.diff.png';
      fs.writeFileSync(path.join(dir, diff), Buffer.from(r.diff, 'base64'));
      return { route, why: `${((100 * r.changed) / r.total).toFixed(2)}% of pixels changed`, file, diff };
    };
    for (const route of picks) {
      const file = slug(route) + '.png';
      const png = await take(route, file);
      if (BASELINE) continue;
      if (!fs.existsSync(path.join(base, file))) {
        failed.push({ route, why: 'no baseline picture', file });
        continue;
      }
      // a busy computer can catch a long page before it has finished drawing: a real change differs on a second
      // visit too
      const first = await differs(route, file, png);
      const again = first && (await differs(route, file, await take(route, file)));
      if (again) failed.push(again);
      else if (first) fs.rmSync(path.join(dir, slug(route) + '.diff.png'), { force: true });
    }
  } finally {
    await b.close();
  }
  results[variant.name] = failed;
  expect(failed.map((f) => `${f.route}: ${f.why}`)).toEqual([]);
});

/** .parity/report.html: before, after and the changed pixels, side by side, for every variant that changed */
function report(all: typeof results) {
  const file = path.join(server.ROOT, '.parity', 'report.html');
  const esc = (t: string) =>
    t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const parts = VARIANTS.filter((v) => all[v.name]).map(
    ({ name: variant }) =>
      `<h2>${esc(variant)}</h2>` +
      (all[variant]!.length
        ? all[variant]!.map(
            (f) => `<section><h3>${esc(f.route)}: ${esc(f.why)}</h3><div class="row">
    <figure><figcaption>before</figcaption><img src="screens/baseline/${variant}/${f.file}"></figure>
    <figure><figcaption>after</figcaption><img src="screens/current/${variant}/${f.file}"></figure>
    ${f.diff ? `<figure><figcaption>changed</figcaption><img src="screens/current/${variant}/${f.diff}"></figure>` : ''}</div></section>`,
          ).join('\n')
        : '<p>No differences.</p>'),
  );
  fs.writeFileSync(
    file,
    `<!doctype html><meta charset="utf-8"><title>Parity report</title>
<style>body{font:14px system-ui;margin:24px}h2{margin-top:32px}.row{display:flex;gap:12px;align-items:flex-start}figure{margin:0;flex:1}img{width:100%;border:1px solid #ccc}</style>
<h1>What changed on screen</h1>${parts.join('\n')}`,
  );
}
