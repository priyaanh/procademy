/*
 * The tab bar and the More sheet drawn by React (src/shell/tabbar.tsx) are what app.js drew as HTML: for every
 * choice of tabs, phone and computer, each section lit, favorites and recent pages or none, with and without the
 * site's page groups, and Choose the tabs with each count ticked, the same markup comes out. The old side is
 * app.js's code before React, copied as it was (with what its listeners then changed: the section lit, the boxes
 * that can't be ticked; and with Recent's X and Clear, as app.js last drew them). Favorites and recent pages keep
 * their lists as before, and a page can be taken off Recent.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  Object.assign(globalThis, { window: globalThis }); // icons.ts puts ICONS on window
});
const { ICONS } = await import('../../src/shell/icons.ts');
const { favKey, linksIn, toggledFavs, withoutRecent, withRecent } = await import('../../src/shell/favorites.ts');
const T = await import('../../src/shell/tabbar.tsx');
type PageKey = import('../../src/shell/tabbar.tsx').PageKey;
type SiteGroups = import('../../src/shell/tabbar.tsx').SiteGroups;
type Section = import('../../src/shell/sections.ts').Section;

/* ---------- the old side ---------- */
const PAGES: Record<string, [string, string, string, string]> = {
  unlimited: ['#/unlimited', 'Practice', 'unlimited', 'Any skill or topic, as long as you like'],
  courses: ['#/courses', 'Courses', 'book', 'Every grade, and the CPM books'],
  tutor: ['#/tutor', 'Tutor', 'sparkle', 'Ask about any question'],
  cpm: ['#/cpm', 'CPM books', 'bookmark', 'Your class book, lesson by lesson'],
  tools: ['#/tools', 'Tools', 'calc', 'Calculators, labs and puzzles'],
  progress: ['#/progress', 'Progress', 'trophy', 'Your skills, streak and badges'],
  family: ['#/family', 'Family and class', 'school', 'Progress for everyone you help'],
  profile: ['#/profile', 'Profile', 'person', 'Your account, and who is learning'],
  settings: ['#/settings', 'Settings', 'settings', 'Theme, text size and more'],
  help: ['#/help', 'Help', 'info', 'Short how-tos for every part'],
  sitemap: ['#/sitemap', 'All pages', 'globe', 'Everything in Procademy, in one place'],
};
const CHOOSABLE = ['unlimited', 'courses', 'tutor', 'cpm', 'tools', 'progress'],
  DEFAULT_TABS = ['unlimited', 'courses', 'tutor'];
const tabsChosen = (t: unknown) =>
  Array.isArray(t) && t.length === 3 && t.every((k) => CHOOSABLE.includes(k)) ? (t as string[]) : DEFAULT_TABS;
const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const oldFavKey = (h: unknown) => String(h || '').replace(/\/+$/, '') || '#';
const STAR = (on: boolean) =>
  `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z"/></svg>`;
type Link = { h: string; t: string };

/** drawTabs, then settled lighting sec */
function oldTabs(saved: unknown, sec: string | null) {
  const tabs = tabsChosen(saved);
  const html =
    [['home', '#/', 'Home', 'home']]
      .concat(tabs.map((k) => [k, PAGES[k]![0], PAGES[k]![1], PAGES[k]![2]]))
      .map(
        ([k, href, name, ic]) =>
          `<a href="${href}" data-nav="${k}"${k === sec ? ' class="active" aria-current="page"' : ''}><span class="tab-ic">${ICONS.svg(ic!, 22)}</span>${name}</a>`,
      )
      .join('') +
    `<button type="button" id="tab-more" aria-expanded="false" aria-controls="more-sheet"${sec && sec !== 'home' && !tabs.includes(sec) ? ' class="active"' : ''}><span class="tab-ic">${ICONS.svg('more', 22)}</span>More</button>`;
  return html;
}
/** drawMore, as it drew the sheet for the page at hash */
function oldMore(
  phone: boolean,
  saved: unknown,
  hash: string,
  sec: string | null,
  fav: Link[],
  recent: Link[],
  g: SiteGroups | null,
) {
  const tabs = tabsChosen(saved),
    hereKey = oldFavKey(hash || '#/');
  const keys = (
    phone
      ? ['cpm', 'tools', 'progress', 'unlimited', 'courses', 'tutor', 'family', 'profile', 'settings'].filter(
          (k) => !tabs.includes(k),
        )
      : ['family', 'profile', 'settings']
  ).concat('help', 'sitemap');
  const chips = (list: [string, string, boolean?][]) =>
    `<ul class="more-links">${list.map(([h, t, star]) => `<li><a href="${esc(h)}"${oldFavKey(h) === hereKey ? ' aria-current="page"' : ''}>${star ? `<span class="more-star">${STAR(true)}</span>` : ''}${esc(t)}</a></li>`).join('')}</ul>`;
  const sec2 = (name: string, body: string, cls?: string) =>
    `<section class="more-sec${cls ? ' ' + cls : ''}"><h3 class="more-h">${esc(name)}</h3>${body}</section>`;
  const RECENT_CLEAR =
    '<button type="button" class="recent-clear" data-recent-clear aria-label="Clear recent pages">Clear</button>';
  const recentX = (x: Link, size: number) =>
    `<button type="button" class="recent-x" data-recent-x="${esc(x.h)}" aria-label="Remove ${esc(x.t)} from Recent" title="Remove from Recent">${ICONS.svg('close', size)}</button>`;
  const rec = recent
    .filter((r) => oldFavKey(r.h) !== hereKey && !fav.some((f) => oldFavKey(f.h) === oldFavKey(r.h)))
    .slice(0, 4);
  const shown = new Set(
    keys
      .map((k) => PAGES[k]![0])
      .concat(
        tabs.map((k) => PAGES[k]![0]),
        '#/',
      ),
  );
  const rest = (list: [string, string][]) => list.filter(([h]) => !shown.has(h));
  const a =
    `<div class="more-pages">${keys.map((k) => `<a class="more-page${k === sec ? ' active' : ''}" href="${PAGES[k]![0]}" data-nav="${k}"${k === sec ? ' aria-current="page"' : ''}><span class="more-ic">${ICONS.svg(PAGES[k]![2], 20)}</span><span><b>${PAGES[k]![1]}</b><small>${PAGES[k]![3]}</small></span></a>`).join('')}</div>` +
    (fav.length ? sec2('Favorites', chips(fav.map((x) => [x.h, x.t, true]))) : '') +
    (rec.length
      ? `<section class="more-sec more-recent" aria-labelledby="more-h-recent"><div class="more-hrow"><h3 class="more-h" id="more-h-recent">Recent</h3>${RECENT_CLEAR}</div><ul class="more-links">${rec.map((x) => `<li class="more-rec"><a href="${esc(x.h)}">${esc(x.t)}</a>${recentX(x, 15)}</li>`).join('')}</ul></section>`
      : '') +
    (g ? [g.day, g.practice].map(([n, list]) => sec2(n, chips(rest(list)))).join('') : '');
  const b = g
    ? sec2(
        'Tools by subject',
        g.tools.map(([n, list]) => `<h4 class="more-sub">${esc(n)}</h4>${chips(list)}`).join(''),
        'more-tools',
      ) + [g.help, g.you, g.courses].map(([n, list]) => (rest(list).length ? sec2(n, chips(rest(list))) : '')).join('')
    : '';
  return `<div class="more-a">${a}</div><div class="more-b">${b}</div>${phone ? '<div class="more-foot"><button type="button" class="btn sm ghost more-choose" id="tabs-choose" aria-expanded="false">Choose the tabs at the bottom</button><div class="tab-pick" id="tab-pick" hidden></div></div>' : ''}`;
}
/** chooseTabs' box, after sync() */
function oldPick(on: string[]) {
  const n = on.length;
  return `<p class="small muted" style="margin:0 0 6px">Choose three. Home and More always stay.</p>${CHOOSABLE.map((k) => `<label class="tab-opt"><input type="checkbox" value="${k}" ${on.includes(k) ? 'checked' : ''}${!on.includes(k) && n >= 3 ? ' disabled' : ''}> ${PAGES[k]![1]}</label>`).join('')}
      <div class="btn-row" style="margin-top:8px"><button type="button" class="btn sm primary" id="tabs-save"${n !== 3 ? ' disabled' : ''}>Save</button></div>`;
}

/* the two serializers write the same thing differently: attribute order, boolean attributes, an empty <path/>,
   quote entities; and the two style attributes are written by a ref, which static markup leaves out */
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

/* ---------- the cases ---------- */
const SAVED: unknown[] = [undefined, null, 'tools', [], ['tools', 'cpm'], ['tools', 'cpm', 'nope'], ['x', 'y', 'z']];
for (let a = 0; a < 6; a++)
  for (let b = a + 1; b < 6; b++)
    for (let c = b + 1; c < 6; c++) SAVED.push([CHOOSABLE[a], CHOOSABLE[b], CHOOSABLE[c]]);
SAVED.push(['progress', 'tools', 'cpm'], ['tools', 'tools', 'tools']);
const SECTIONS: (Section | null)[] = [
  null,
  'home',
  'courses',
  'unlimited',
  'cpm',
  'tutor',
  'tools',
  'progress',
  'family',
  'profile',
  'settings',
  'help',
  'sitemap',
];
const HASHES = [
  '',
  '#/',
  '#/geometry/construct',
  '#/geometry/construct/',
  '#/courses',
  '#/help',
  '#/search/a%20%26%20b',
];
const FAVS: Link[][] = [
  [],
  [{ h: '#/geometry/construct', t: 'Constructions' }],
  [
    { h: '#/search/a%20%26%20b', t: 'Search: a & b' },
    { h: '#/courses/', t: 'Courses <all> "quoted" it\'s' },
    { h: '#/help', t: 'Help' },
  ],
];
const RECENT: Link[][] = [
  [],
  [
    { h: '#/geometry/construct/', t: 'Constructions' },
    { h: '#/calc', t: 'Calculator' },
    { h: '#/progress', t: 'Progress' },
    { h: '#/', t: 'Home' },
    { h: '#/help', t: 'Help' },
    { h: '#/words', t: 'Math words' },
    { h: '#/notes', t: 'My notes' },
  ],
];
const group = (name: string, list: [string, string][]): [string, [string, string][]] => [name, list];
const GROUPS: (SiteGroups | null)[] = [
  null,
  {
    day: group('Every day', [
      ['#/', 'Home'],
      ['#/daily', 'Today’s practice'],
      ['#/review', 'Your mistakes'],
    ]),
    practice: group('Practice', [
      ['#/unlimited', 'Unlimited practice'],
      ['#/warmup', 'Mental math warm-up'],
    ]),
    courses: group('Courses', [
      ['#/courses', 'All courses'],
      ['#/courses/cpm', 'CPM books'],
      ['#/course/math-7', 'Math 7 & "more"'],
    ]),
    tools: [
      group('Numbers', [
        ['#/calc', 'Calculator'],
        ['#/numbers', 'Number explorer'],
      ]),
      group('Shapes <and> space', [['#/geometry/construct', 'Constructions']]),
      group('Empty', []),
    ],
    help: group('Help', [
      ['#/help', 'Help and how-tos'],
      ['#/tutor', 'Tutor'],
      ['#/search/', 'Search'],
    ]),
    you: group('You', [
      ['#/progress', 'Progress'],
      ['#/family', 'Family and class'],
      ['#/profile', 'Profile'],
      ['#/settings', 'Settings'],
    ]),
  },
  {
    day: group('Every day', [['#/', 'Home']]),
    practice: group('Practice', [['#/unlimited', 'Unlimited practice']]),
    courses: group('Courses', [['#/courses', 'All courses']]),
    tools: [],
    help: group('Help', [['#/help', 'Help']]),
    you: group('You', [['#/family', 'Family and class']]),
  },
];

const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => same(renderToStaticMarkup(el));

describe('the tab bar', () => {
  test(`the same markup for ${SAVED.length * SECTIONS.length} choices of tabs and sections`, () => {
    for (const saved of SAVED)
      for (const sec of SECTIONS) {
        const tabs = T.chosenTabs(saved);
        expect(tabs).toEqual(tabsChosen(saved));
        const moreOn = !!sec && sec !== 'home' && !tabs.includes(sec as PageKey);
        const bar = { tabs, sec, lit: sec ? [sec] : [], moreOn, moreLit: moreOn, expanded: false };
        expect(render(createElement(T.TabBar, { bar })), JSON.stringify({ saved, sec })).toBe(
          same(oldTabs(saved, sec)),
        );
      }
  });

  test('a tab lit before keeps an empty class, as classList left it; More open from the bar says so', () => {
    const bar = {
      tabs: T.chosenTabs(null),
      sec: 'tools' as const,
      lit: ['courses'],
      moreOn: true,
      moreLit: true,
      expanded: true,
    };
    const html = renderToStaticMarkup(createElement(T.TabBar, { bar }));
    expect(html).toContain('<a href="#/courses" data-nav="courses" class="">');
    expect(html).toContain('<a href="#/" data-nav="home">');
    expect(html).toContain('id="tab-more" class="active" aria-expanded="true"');
  });
});

describe('the More sheet', () => {
  test('the same markup for phones and computers, every page, favorites, recent pages and page groups', () => {
    let n = 0;
    for (const phone of [true, false])
      for (const saved of SAVED)
        for (const hash of HASHES)
          for (const fav of FAVS)
            for (const recent of RECENT)
              for (const groups of GROUPS)
                for (const sec of saved === SAVED[9] || saved === undefined ? SECTIONS : [null, 'tools' as const]) {
                  const data = T.moreData({
                    phone,
                    tabs: T.chosenTabs(saved),
                    hereKey: favKey(hash || '#/'),
                    favs: fav,
                    recent,
                    groups,
                  });
                  expect(
                    render(createElement(T.MoreBody, { data, sec, pick: null })),
                    JSON.stringify({ phone, saved, hash, sec }),
                  ).toBe(same(oldMore(phone, saved, hash, sec, fav, recent, groups)));
                  n++;
                }
    expect(n).toBeGreaterThan(10_000);
  }, 120_000); // over 10,000 cases: well under the 30 s default alone, past it when the browser checks run beside it

  test('Choose the tabs: the boxes and Save for each count ticked', () => {
    const data = T.moreData({
      phone: true,
      tabs: T.chosenTabs(null),
      hereKey: '#',
      favs: [],
      recent: [],
      groups: null,
    });
    const subsets: PageKey[][] = [[]];
    for (const k of T.CHOOSABLE) for (const s of [...subsets]) subsets.push([...s, k]);
    for (const on of subsets) {
      const html = render(createElement(T.MoreBody, { data, sec: null, pick: { gen: 1, open: true, on } }));
      const box = /<div class="tab-pick" id="tab-pick">(.*)<\/div><\/div>$/s.exec(html);
      expect(box?.[1], on.join()).toBe(same(oldPick(on)));
      expect(html).toContain('aria-expanded="true" class="btn sm ghost more-choose" id="tabs-choose"');
    }
    // closed again: the box keeps what it held, hidden
    const shut = render(createElement(T.MoreBody, { data, sec: null, pick: { gen: 1, open: false, on: ['tools'] } }));
    expect(shut).toContain('<div class="tab-pick" hidden="" id="tab-pick"><p class="small muted">');
  });
});

describe('favorites and recent pages', () => {
  test('the same page whatever slashes end its address', () => {
    for (const h of ['', '#', '#/', '#//', '#/a', '#/a/', '#/a//', null, undefined])
      expect(favKey(h)).toBe(oldFavKey(h));
  });
  test('only well-formed links are read', () => {
    expect(linksIn([{ h: '#/a', t: 'A' }, null, { h: 1, t: 'x' }, { h: '#/b' }, 'x', { h: '#/c', t: '' }])).toEqual([
      { h: '#/a', t: 'A' },
      { h: '#/c', t: '' },
    ]);
    expect(linksIn({ h: '#/a', t: 'A' })).toEqual([]);
  });
  test('a page goes to the top of Recent once, eight at most', () => {
    const list = Array.from({ length: 9 }, (_, i) => ({ h: `#/p${i}`, t: `P${i}` }));
    expect(withRecent(list, { h: '#/p3/', t: 'Three' }).map((x) => x.h)).toEqual([
      '#/p3/',
      '#/p0',
      '#/p1',
      '#/p2',
      '#/p4',
      '#/p5',
      '#/p6',
      '#/p7',
    ]);
  });
  test('an X takes one page off Recent, whatever slashes end its address; Clear takes them all', () => {
    const list = [
      { h: '#/calc', t: 'Calculator' },
      { h: '#/help/', t: 'Help' },
      { h: '#/words', t: 'Math words' },
    ];
    expect(withoutRecent(list, '#/help').map((x) => x.h)).toEqual(['#/calc', '#/words']);
    expect(withoutRecent(list, '#/calc/').map((x) => x.h)).toEqual(['#/help/', '#/words']);
    expect(withoutRecent(list, '#/nope')).toEqual(list);
    expect(withoutRecent(list, null)).toEqual([]);
  });
  test('the star puts a page first (twelve at most) or takes it out', () => {
    const list = Array.from({ length: 12 }, (_, i) => ({ h: `#/p${i}`, t: `P${i}` }));
    const added = toggledFavs(list, { h: '#/new', t: 'New' }, false);
    expect(added).toHaveLength(12);
    expect(added[0]).toEqual({ h: '#/new', t: 'New' });
    expect(toggledFavs(list, { h: '#/p4/', t: 'P4' }, true).map((x) => x.h)).not.toContain('#/p4');
  });
});
