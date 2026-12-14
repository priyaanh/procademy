// Every page at phone width: each address of tests/lib/routes.ts (every course, unit, skill, CPM book and lesson, tool and
// worksheet) is visited in the built site, and none may throw a script error, show leaked "undefined", "NaN" or
// "[object Object]" text, or be wider than the screen. Not a journey: one generic check on every page, so it is a
// Playwright project of its own (sweep). The addresses are dealt into parts, one test each, so the workers share them,
// and a failure lists every address that has a problem.
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { PageHelper } from '../helpers/PageHelper.ts';

/** tests/lib/routes.ts, a plain script once its types are stripped: it lists the addresses from what the app registered */
const ROUTES_JS = stripTypeScriptTypes(fs.readFileSync(path.join(__dirname, '..', '..', 'lib', 'routes.ts'), 'utf8'));
/** how many parts the addresses are dealt into (one test each) */
const PARTS = 8;

/** in the page: go to each address in turn and say what is wrong on it (runs inside the browser, so it stands alone) */
async function visit(routes: string[]): Promise<string[]> {
  const main = document.getElementById('main')!;
  const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  let errors: string[] = [];
  addEventListener('error', (e) => errors.push(String(e.message)));
  // wait for the page to change (a fixed pause reads the previous page on a busy computer); a repeated address has
  // no change to wait for
  const arrive = (h: string) =>
    new Promise<void>((res) => {
      const t = setTimeout(res, 1000);
      addEventListener(
        'hashchange',
        () => {
          clearTimeout(t);
          res();
        },
        { once: true },
      );
      location.hash = h;
    });
  const problems: string[] = [];
  for (const r of routes) {
    errors = [];
    await arrive(r);
    await tick(5);
    if (errors.length) problems.push(`${r} :: script error :: ${errors[0]}`);
    // biome-ignore lint/performance/useDomNodeTextContent: the words on screen, as a learner sees them (hidden text left out)
    const t = main.innerText || '';
    // "tangent is undefined" is math
    const bad = t
      .replace(/\b(is|are|be|and) undefined\b/g, '')
      .match(/\bundefined\b|\bNaN\b|\[object Object\]|Something went wrong/);
    if (bad) {
      const at = t.indexOf(bad[0]);
      problems.push(`${r} :: leaked text :: ${t.slice(Math.max(0, at - 60), at + 40).replace(/\s+/g, ' ')}`);
    }
    const vw = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > vw + 1) {
      let worst: { r: number; el: Element } | null = null;
      for (const el of main.querySelectorAll('*')) {
        const b = el.getBoundingClientRect();
        if (b.right > vw + 1 && (!worst || b.right > worst.r)) worst = { r: b.right, el };
      }
      // biome-ignore lint/performance/useDomNodeTextContent: the words on screen, as a learner sees them
      const words = ((worst?.el as HTMLElement | undefined)?.innerText || '').slice(0, 40).replace(/\s+/g, ' ');
      const what = worst ? `${worst.el.tagName.toLowerCase()}.${worst.el.className} "${words}"` : '?';
      problems.push(`${r} :: wider than the screen :: ${document.documentElement.scrollWidth}px :: ${what}`);
    }
  }
  return problems;
}

// a new learner with nothing outside this computer, as in the journeys, but on the real clock: under the journeys'
// stopped clock (Playwright's fake timers) an error thrown in a timer reaches neither the page nor Playwright
test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => !['127.0.0.1', 'localhost'].includes(url.hostname),
    (route) => route.abort(),
  );
});

for (let part = 0; part < PARTS; part++) {
  test(`every page at phone width, part ${part + 1} of ${PARTS}`, async ({ page }) => {
    const pageHelper = new PageHelper(page);
    await pageHelper.goto('#/');
    // every tool loaded up front, as each would be on first use, so the list can name every tool's pages
    await page.evaluate(async () => {
      for (const list of Object.values(APP.LAZY ?? {})) for (const get of list) await get();
    });
    const all = await page.evaluate<string[]>(`(() => { ${ROUTES_JS}; return PROCADEMY_ROUTES(); })()`);
    // a list this short means tests/lib/routes.ts couldn't read what the app registered
    expect(all.length).toBeGreaterThan(1000);
    const mine = all.filter((_, i) => i % PARTS === part);
    expect(await page.evaluate(visit, mine)).toEqual([]);
    console.log(`SWEPT part ${part + 1}: ${mine.length}`); // tests/run.sh adds these up
  });
}
