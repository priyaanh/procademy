/* The real site (index.html on a dev server) in the repeatable Chrome of chrome.js, holding the made-up learner of
   tests/fixtures/learner.json, with every tool loaded so every route can be visited. Shared by the page snapshots
   and the screenshots. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { legacyRoutes, pick, routeObjects } from '../../src/shell/route-table.ts';
import { type Browser, launch } from './chrome.mts';
import { ROOT } from './server.mts';

export const fixture: { storage: Record<string, string>; links: Record<string, string> } = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'learner.json'), 'utf8'),
);
// a plain script once its types are stripped: it is run inside the page as it is
const ROUTES_JS = stripTypeScriptTypes(fs.readFileSync(path.join(ROOT, 'tests', 'routes.ts'), 'utf8'));

/** every concrete address (tests/routes.ts) and the links the fixture made, in a fixed order */
export async function routesOf(b: Browser) {
  const list = await b.js<string[]>(`${ROUTES_JS}; return PROCADEMY_ROUTES();`);
  return [...new Set(list.concat(Object.values(fixture.links)))];
}

/** one address of each kind (each route of the router's table, src/shell/route-table.ts), and every link the
    fixture made: the pages the checks look at on each run (tests/sweep.html visits every address) */
export function sample(all: string[]): string[] {
  // the table names the page's views (VIEWS) when it is made, and only calls them when a page is drawn: here, in
  // Node, nothing is drawn
  const G = globalThis as { VIEWS?: unknown };
  G.VIEWS ??= {};
  const table = legacyRoutes({ lastCourses: () => '' }),
    objects = routeObjects(table),
    links = new Set(Object.values(fixture.links)),
    seen = new Set<unknown>();
  const out = all.filter((r) => {
    if (links.has(r)) return true;
    const kind = pick(table, objects, r.replace(/^#/, '') || '/')?.route ?? null;
    if (seen.has(kind)) return false;
    seen.add(kind);
    return true;
  });
  // the routes moved once (app.js to route-table.ts) and a check that read them from the old file quietly looked at
  // nothing: a sample this small means the table can't be read
  if (out.length < 100) throw new Error(`only ${out.length} kinds of page found: is src/shell/route-table.ts read?`);
  return out;
}

export async function open(
  url: string,
  { width = 1280, height = 900, dark = false }: { width?: number; height?: number; dark?: boolean } = {},
) {
  const b = await launch({ width, height, dark, data: fixture.storage });
  await b.go(url);
  await b.js(
    `
    for (let i = 0; i < 400 && !(window.APP && APP.LAZY); i++) await new Promise(r => setTimeout(r, 25));
    if (!window.APP) throw new Error('the app did not start');
    for (const list of Object.values(APP.LAZY)) for (const get of list) await get();
    return true;`,
    60000,
  );
  return b;
}

/** go to a route and wait until the page stops changing (tools and links can render a moment later) */
export async function visit(b: Browser, route: string) {
  await b.js(
    `
    const main = document.getElementById('main');
    const changed = new Promise(r => { const t = setTimeout(r, 1000); addEventListener('hashchange', () => { clearTimeout(t); r(); }, { once: true }); });
    if (location.hash === ${JSON.stringify(route)}) { location.hash = '#/__parity'; await new Promise(r => setTimeout(r, 20)); }
    // seeded straight before the router draws the page (a capturing listener runs before the app's own), so a
    // timer left by the last page can't draw a number in between
    addEventListener('hashchange', () => __parity.reseed(${JSON.stringify(route)}), { capture: true, once: true });
    location.hash = ${JSON.stringify(route)};
    await changed;
    let last = '', same = 0;
    for (let i = 0; i < 60 && same < 3; i++) {
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 15)));
      const now = main.innerHTML.length + ':' + document.body.innerHTML.length;
      if (now === last && !main.querySelector('.boot-wait')) same++; else { same = 0; last = now; }
    }
    return true;`,
    30000,
  );
}

/** wait until nothing on the page has changed for `ms` (some parts redraw a moment later: the sidebar's lists wait
    250 ms after saved data changes, so a quick look could catch them before or after) */
export async function quiet(b: Browser, ms = 400) {
  await b.js(
    `
    await new Promise(done => {
      let t = setTimeout(finish, ${ms});
      const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(finish, ${ms}); });
      const stop = setTimeout(finish, 6000);
      function finish() { mo.disconnect(); clearTimeout(t); clearTimeout(stop); done(); }
      mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    });
    return true;`,
    15000,
  );
}

/** a page at rest for a picture: every animation run to its end, and two frames drawn after that. Overlays that
    come and go on a real timer or float over the page wherever it is scrolled (a toast, the tutor button, back to
    top, network and update notes) are left out of pictures; the snapshots still check the tutor button. */
const PICTURE_CSS = '.toast, .tutor-fab, .to-top, .net-note, .update-bar { visibility: hidden !important; }';
export async function still(b: Browser) {
  await b.js(`
    if (!document.getElementById('parity-still')) { const st = document.createElement('style'); st.id = 'parity-still'; st.textContent = ${JSON.stringify(PICTURE_CSS)}; document.head.appendChild(st); }
    for (let i = 0; i < 3; i++) {
      for (const a of document.getAnimations()) { try { a.finish(); } catch (e) { a.cancel(); } }
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    return true;`);
}

/** what a page offers: its title, headings, every control a person can reach (with its name and where a link
    goes), and a fingerprint of the text a person reads */
const RECORD = (scope: string) => `
  const clean = s => String(s || '').replace(/\\s+/g, ' ').trim().slice(0, 120);
  // the tutor button slides away while the page scrolls (.away) and comes back: it still counts
  const seen = el => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : !!el.offsetParent) || el.matches('.tutor-fab.away');
  const label = el => {
    const by = (el.getAttribute('aria-labelledby') || '').split(/\\s+/).map(id => document.getElementById(id)).filter(Boolean).map(e => e.innerText).join(' ');
    return clean(el.getAttribute('aria-label') || by || (el.labels && el.labels[0] && el.labels[0].innerText) || el.innerText || el.title || el.placeholder || el.alt || el.value || el.name);
  };
  const scope = [...document.querySelectorAll(${JSON.stringify(scope)})];
  const within = sel => scope.flatMap(s => (s.matches(sel) ? [s] : []).concat([...s.querySelectorAll(sel)])).filter((el, i, all) => all.indexOf(el) === i && seen(el));
  const headings = within('h1, h2, h3, h4, [role="heading"]').map(h => (h.tagName.match(/\\d/) || [h.getAttribute('aria-level') || '?'])[0] + ' ' + clean(h.innerText));
  const controls = within('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="slider"]').map(el => {
    const tag = el.tagName.toLowerCase(), role = el.getAttribute('role');
    if (tag === 'a') {
      const href = el.getAttribute('href'), own = href.startsWith(location.origin) ? href.slice(location.origin.length) : href;
      return 'link ' + label(el) + ' -> ' + (own.startsWith('#') || own.startsWith('/') ? own : own.replace(/^https?:\\/\\/(www\\.)?/, '').slice(0, 80));
    }
    if (tag === 'input') return 'input[' + (el.type || 'text') + '] ' + label(el);
    if (tag === 'select') return 'select ' + label(el) + ' (' + el.options.length + ' options)';
    return (role || tag) + ' ' + label(el);
  });
  // the tutor button's words are in its control above; its own text comes and goes with .away, so it stays out
  // the words of every element that is shown, read from the page itself rather than from what is drawn: innerText
  // leaves out items the browser skips drawing while they are off screen (content-visibility: auto), so it would
  // change with the window's size
  const textOf = root => { const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) { const p = t.parentElement; if (p && !p.closest('script, style') && p.checkVisibility({ visibilityProperty: true })) out.push(t.nodeValue); }
    return out.join(' '); };
  const text = scope.filter(s => !s.matches('.tutor-fab')).map(textOf).join(' ').replace(/\\s+/g, ' ').trim();
  return { title: document.title, headings, controls, text };
`;

// a page's own content, and the frame every page shares (checked on a few pages, not repeated on all of them)
const PAGE = 'main, [role="dialog"]:not([hidden]), dialog[open]';
const FRAME = 'body > header, body > nav, body > footer, .tabbar, #tutor-fab';

const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16) + ` (${s.length} chars)`;

export async function record(b: Browser, part = 'page') {
  const r = await b.js<{ title: string; headings: string[]; controls: string[]; text: string }>(
    RECORD(part === 'frame' ? FRAME : PAGE),
  );
  return { title: r.title, headings: r.headings, controls: r.controls, text: hash(r.text) };
}
