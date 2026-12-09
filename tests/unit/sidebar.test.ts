/*
 * The computer's sidebar drawn by React (src/shell/sidebar.tsx) is what app.js drew as HTML: for every page on
 * screen, saved courses and books or none, recent pages or none (and those the menu or My courses already have),
 * the same lists come out, with the same profile lines, panel button words, menu icons and titles. The old side is
 * app.js's code before React, copied as it was (with Recent's X and Clear, as app.js last drew them).
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  Object.assign(globalThis, { window: globalThis }); // icons.ts puts ICONS on window
});
const { ICONS } = await import('../../src/shell/icons.ts');
const { esc } = await import('../../src/core/math.ts');
const T = await import('../../src/shell/sidebar.tsx');
type Mine = import('../../src/shell/sidebar.tsx').Mine;
type Link = { h: string; t: string };

/* ---------- the old side ---------- */
const oldFavKey = (h: unknown) => String(h || '').replace(/\/+$/, '') || '#';
const courseVar = (c: { hue?: unknown }) =>
  `style="--course-h:${c.hue == null ? 215 : c.hue};--course:hsl(${c.hue == null ? 215 : c.hue} 70% 45%);--course-deep:hsl(${c.hue == null ? 215 : c.hue} 65% 27%)"`;
/** Recent's buttons, as app.js wrote them once a page could be taken off */
const RECENT_CLEAR =
  '<button type="button" class="recent-clear" data-recent-clear aria-label="Clear recent pages">Clear</button>';
const recentX = (x: Link, size: number) =>
  `<button type="button" class="recent-x" data-recent-x="${esc(x.h)}" aria-label="Remove ${esc(x.t)} from Recent" title="Remove from Recent">${ICONS.svg('close', size)}</button>`;
/** drawSide's lists for the page at hash */
function oldSide(mine: Mine[], menu: string[], recent: Link[], hash: string) {
  const hereKey = oldFavKey(hash || '#/');
  const known = new Set(mine.map((x) => oldFavKey(x.h)).concat(menu.map((h) => oldFavKey(h))));
  const rec = recent.filter((r) => !known.has(oldFavKey(r.h))).slice(0, 6);
  const row = (x: Link, badge?: string) =>
    `<a class="sb-link${oldFavKey(x.h) === hereKey ? ' on' : ''}" href="${esc(x.h)}"${oldFavKey(x.h) === hereKey ? ' aria-current="page"' : ''}>${badge || ''}<span>${esc(x.t)}</span></a>`;
  return (
    `<section class="sb-sec" aria-labelledby="sb-h-courses"><h2 class="sb-h" id="sb-h-courses">My courses</h2>${mine.length ? mine.map((x) => row(x, `<span class="sb-badge" ${courseVar(x.c)}>${esc(String(x.c.icon || '').slice(0, 4))}</span>`)).join('') : '<p class="sb-none">Save a course and it shows up here.</p>'}<a class="sb-more" href="#/courses">See all courses</a></section>` +
    (rec.length
      ? `<section class="sb-sec" aria-labelledby="sb-h-recent"><div class="sb-hrow"><h2 class="sb-h" id="sb-h-recent">Recent</h2>${RECENT_CLEAR}</div>${rec.map((x) => `<div class="sb-rec">${row(x)}${recentX(x, 16)}</div>`).join('')}</section>`
      : '')
  );
}
function oldProfile(p: { name?: string; adult?: boolean; grade?: number | null }) {
  const name = (p.name || '').trim();
  return {
    who: name || 'Your profile',
    sub: p.adult
      ? 'Learning for fun'
      : p.grade != null
        ? p.grade === 0
          ? 'Kindergarten'
          : 'Grade ' + p.grade
        : 'Set your grade',
  };
}

/* the two serializers write the same thing differently: attribute order, an empty <path/>, quote entities; and the
   badge's style attribute is written by a ref, which static markup leaves out */
const same = (html: string) =>
  html
    .replace(/ style="[^"]*"/g, '')
    .replace(/<path ([^>]*?)\/>/g, '<path $1></path>')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/<([a-z0-9]+)((?:\s+[a-zA-Z-]+(?:="[^"]*")?)*)\s*\/?>/g, (_, tag: string, attrs: string) => {
      const list = (attrs.match(/[a-zA-Z-]+(?:="[^"]*")?/g) ?? []).map((a) => (a.includes('=') ? a : a + '=""')).sort();
      return '<' + tag + (list.length ? ' ' + list.join(' ') : '') + '>';
    });
const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => same(renderToStaticMarkup(el));

/* ---------- the cases ---------- */
const MENU = ['#/', '#/courses', '#/unlimited', '#/cpm', '#/tutor', '#/tools', '#/progress'];
const course = (id: string, title: string, hue?: unknown, icon?: unknown): Mine => ({
  h: '#/course/' + id,
  t: title,
  c: { hue, icon },
});
const MINES: Mine[][] = [
  [],
  [course('math-7', 'Math 7', 210, '7')],
  [
    course('algebra-1', 'Algebra 1 & "more"', 0, 'ALG1x'),
    { h: '#/cpm/cc2', t: 'Core Connections <2>', c: { icon: 'CC2' } },
    course('geo', 'Geometry', null, undefined),
    course('k', "Kindergarten's", 45.5, ''),
    course('int1', 'Integrated 1', 300, 'INT1'),
    course('calc', 'Calculus', 12, 'CALC'),
  ],
];
const RECENTS: Link[][] = [
  [],
  [{ h: '#/calc', t: 'Calculator' }],
  [
    { h: '#/calc/', t: 'Calculator' },
    { h: '#/courses', t: 'Courses' },
    { h: '#/course/math-7', t: 'Math 7' },
    { h: '#/search/a%20b', t: 'Search: a b' },
    { h: '#/graph', t: 'Graphing <calculator>' },
    { h: '#/help', t: 'Help' },
    { h: '#/geometry/construct', t: 'Constructions' },
    { h: '#/data', t: "Data & stats '" },
    { h: '#/new', t: 'What’s new' },
  ],
  [
    { h: '#/', t: 'Home' },
    { h: '#/progress/', t: 'Progress' },
  ],
];
const HASHES = ['', '#/', '#/calc', '#/calc/', '#/course/math-7', '#/cpm/cc2/', '#/help', '#/data', '#/x//'];
const MENUS = [MENU, [], ['#/calc']];

describe('the lists under the menu', () => {
  test('the same markup for every page, saved courses and recent pages', () => {
    let n = 0;
    for (const mine of MINES)
      for (const recent of RECENTS)
        for (const hash of HASHES)
          for (const menu of MENUS) {
            const data = T.sideData({ mine, menu, recent, hereKey: oldFavKey(hash || '#/') });
            expect(render(createElement(T.SideLists, { data })), JSON.stringify({ hash, menu })).toBe(
              same(oldSide(mine, menu, recent, hash)),
            );
            n++;
          }
    expect(n).toBeGreaterThan(300);
  });
  test('a badge keeps the course colors as VIEWS writes them', () => {
    for (const hue of [undefined, null, 0, 210, 45.5, '7'])
      expect(
        `style="${T.courseStyle(T.sideData({ mine: [course('x', 'X', hue)], menu: [], recent: [], hereKey: '#' }).mine[0]!.badge!.hue)}"`,
      ).toBe(courseVar({ hue }));
  });
  test('saved courses and books that still exist, six at most', () => {
    const courses: Record<string, { id: string; title: string; units: [] }> = {};
    for (let i = 0; i < 9; i++) courses['c' + i] = { id: 'c' + i, title: 'C' + i, units: [] };
    const find = {
      course: (id: string) => courses[id] ?? null,
      book: (id: string) => (id === 'cc1' ? { id: 'cc1', title: 'CC1', chapters: [] } : null),
      courseHref: (c: { id: string }) => '#/course/' + c.id,
    };
    expect(T.myCourses(['cpm:cc1', 'cpm:nope', 'gone', 'c0', 'c1'], find).map((x) => x.h)).toEqual([
      '#/cpm/cc1',
      '#/course/c0',
      '#/course/c1',
    ]);
    expect(T.myCourses(Object.keys(courses), find)).toHaveLength(6);
    expect(T.myCourses([], find)).toEqual([]);
  });
});

describe('the profile, the panel button and the menu', () => {
  test('the profile button says who and what grade', () => {
    for (const name of [undefined, '', '  ', ' Ada ', 'Sam <b>'])
      for (const adult of [undefined, false, true])
        for (const grade of [undefined, null, 0, 1, 7, 12]) {
          const p = { name, adult, grade };
          expect(T.profileLine(p)).toEqual(oldProfile(p));
        }
  });
  test('the panel button says what it does, folded or not', () => {
    expect(T.railLabels(true)).toEqual({
      label: 'Expand the sidebar',
      title: 'Show the menu with its names',
      expanded: 'false',
    });
    expect(T.railLabels(false)).toEqual({
      label: 'Collapse the sidebar',
      title: 'Fold the menu to icons',
      expanded: 'true',
    });
  });
  test('the slide time comes from --side-slide', () => {
    const old = (v: string) => (/ms$/.test(v) ? parseFloat(v) : (parseFloat(v) || 0.45) * 1000);
    for (const v of ['', '0', '0s', '.3s', '0.45s', '450ms', '0ms', 'x', '1.2s']) expect(T.slideMs(v)).toBe(old(v));
  });
  test('each menu item: its icon, name and title', () => {
    const NAV_IC: Record<string, string> = {
      home: 'home',
      courses: 'book',
      unlimited: 'unlimited',
      cpm: 'bookmark',
      tutor: 'sparkle',
      tools: 'calc',
      progress: 'trophy',
    };
    for (const nav of [...Object.keys(NAV_IC), 'family', 'nope', undefined])
      for (const label of ['Home', '', 'Práctica', '✦ Tutor', 'a <b>']) {
        expect(render(createElement(T.NavLabel, { nav, label }))).toBe(
          same(
            `<span class="nav-ic" aria-hidden="true">${ICONS.svg((nav && NAV_IC[nav]) || 'more', 18)}</span><span class="nav-tx">${esc(label)}</span>`,
          ),
        );
      }
    expect(T.navTitle('home')).toBe('Today’s plan, your streak and your courses');
    expect(T.navTitle('tools')).toBe('Calculators, labs and puzzles');
    expect(T.navTitle('nope')).toBeNull();
    expect(T.navTitle(undefined)).toBeNull();
    expect(T.navTitle('toString')).toBeNull();
  });
  test('what this device keeps is read safely', () => {
    expect(T.deviceSaved(null)).toEqual({});
    expect(T.deviceSaved('x')).toEqual({});
    expect(T.deviceSaved('3')).toEqual({});
    expect(T.deviceSaved('{"side":"right","sideRail":true}')).toEqual({ side: 'right', sideRail: true });
    expect(T.deviceSaved('[1]')).toEqual([1]); // kept as it is, as before
  });
});
