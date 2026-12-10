/*
 * The breadcrumbs drawn by React (src/shell/crumbs.tsx) are the line app.js drew as HTML: for pages of every
 * section, with and without a trail of their own, a title or not, Back to course, the tool buttons and the star,
 * the same items come out and the same markup. The old side is app.js's code before React, copied as it was.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { type Crumb, CrumbsLine, crumbsFor } from '../../src/shell/crumbs.tsx';
import { sectionOf } from '../../src/shell/sections.ts';

/* ---------- the old side ---------- */
const TOOLS_RE =
  /^\/(tools|calc|graph|numbers|data|shapes|geometry|measure|ratios|money|typing|percent|leap|balance|fractions|integers|chance|tiles|setup|steps|sprint|words|timer|puzzles|lab|piano|metronome|scouts|calendar)(\/|$)/;
function oldSectionOf(path: string) {
  if (path === '/' || path === '' || path === '/daily') return 'home';
  if (/^\/(cpm|cpm-practice|prep)(\/|$)/.test(path) || /^\/worksheet\/lesson\//.test(path)) return 'cpm';
  if (
    /^\/(courses|course|unit|skill|practice|test|challenge|mastery|quiz|boss|speed|placement|worksheet)(\/|$)/.test(
      path,
    )
  )
    return 'courses';
  if (/^\/(unlimited|warmup|weekly|summer|ready)(\/|$)/.test(path)) return 'unlimited';
  if (/^\/tutor(\/|$)/.test(path)) return 'tutor';
  if (TOOLS_RE.test(path)) return 'tools';
  if (/^\/(progress|notes|report|review|mastered|trophies|map|league|certificate)(\/|$)/.test(path)) return 'progress';
  if (/^\/family(\/|$)/.test(path)) return 'family';
  if (/^\/(profile|move)(\/|$)/.test(path)) return 'profile';
  if (/^\/(settings|new)(\/|$)/.test(path)) return 'settings';
  if (/^\/help(\/|$)/.test(path)) return 'help';
  if (/^\/sitemap\/?$/.test(path)) return 'sitemap';
  return null;
}
const SECTION_HOME: Record<string, [string, string]> = {
  courses: ['#/courses', 'Courses'],
  unlimited: ['#/unlimited', 'Practice'],
  cpm: ['#/cpm', 'CPM books'],
  tutor: ['#/tutor', 'Tutor'],
  tools: ['#/tools', 'Tools'],
  progress: ['#/progress', 'Progress'],
  family: ['#/family', 'Family and class'],
  profile: ['#/profile', 'Profile'],
  settings: ['#/settings', 'Settings'],
  help: ['#/help', 'Help'],
  sitemap: ['#/sitemap', 'All pages'],
};
const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const STAR = (on: boolean) =>
  `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z"/></svg>`;
const LINE_IC = (d: string) =>
  `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const FULL_IC = LINE_IC('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');
const BACK_IC = LINE_IC('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  LINK_IC = LINE_IC(
    '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  );
interface Case {
  path: string;
  title: string;
  own: Crumb[] | null;
  course: { id: string; title: string } | null;
  fav: boolean;
}
/** placeCrumbs as it was: the items, and the nav's inner HTML (null: no line) */
function oldLine({ path, title, own, course, fav }: Case): { items: Crumb[]; html: string } | null {
  let items: Crumb[];
  if (own) {
    items = own.slice();
    if (!items.length || items[0]!.href !== '#/') items.unshift({ href: '#/', text: 'Home' });
    const top = SECTION_HOME[oldSectionOf(path) as string];
    if (top && !items.some((x) => x.href === top[0]) && '#' + path !== top[0])
      items.splice(1, 0, { href: top[0], text: top[1] });
  } else {
    const top = SECTION_HOME[oldSectionOf(path) as string],
      t = title || '';
    items = [{ href: '#/', text: 'Home' }];
    if (top && top[1] !== t && '#' + path !== top[0] && '#' + path + '/' !== top[0])
      items.push({ href: top[0], text: top[1] });
    if (t) items.push({ href: null, text: t });
  }
  if (items.length < 2) return null;
  const last = items.length - 1;
  const li = (x: Crumb, k: number) =>
    `<li class="${k === last ? 'cr-cur' : k > 0 && k < last - 1 ? 'cr-mid' : 'cr-up'}">${x.href && k < last ? `<a href="${esc(x.href)}">${esc(x.text)}</a>` : `<span${k === last ? ' aria-current="page"' : ''}>${esc(x.text)}</span>`}</li>`;
  const html = `<ol>${items.map((x, k) => (k === 1 && last > 2 ? '<li class="cr-gap" aria-hidden="true">…</li>' : '') + li(x, k)).join('')}</ol>
      <span class="crumb-acts">${course ? `<a class="crumb-btn crumb-back" href="${`#/course/${course.id}`}" title="${esc(course.title)}">${BACK_IC}<span class="cb-long">Back to course</span><span class="cb-short">Course</span></a>` : ''}${oldSectionOf(path) === 'tools' && path !== '/tools' ? `<button type="button" class="crumb-btn crumb-share" title="Copy a link that opens this tool as it is now">${LINK_IC}<span>Copy link</span></button><button type="button" class="crumb-btn crumb-full" title="Use the whole screen for this tool">${FULL_IC}<span>Full screen</span></button>` : ''}<button type="button" class="crumb-btn crumb-fav${fav ? ' on' : ''}" aria-pressed="${fav}" aria-label="Favorite" title="${fav ? 'Remove from favorites' : 'Add to favorites (they’re listed under More)'}">${STAR(fav)}</button></span>`;
  return { items, html };
}

/* the two serializers differ only in how they write the same thing: an empty <path/>, and which quote entities */
const same = (html: string) =>
  html
    .replace(/<path ([^>]*?)\/>/g, '<path $1></path>')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"');

const PATHS = [
  '/',
  '/daily',
  '/courses',
  '/courses/',
  '/courses/Elementary',
  '/course/math-7',
  '/unit/math-7/u1',
  '/skill/math7.add-negatives',
  '/practice/math7.add-negatives',
  '/cpm',
  '/cpm/cc2/3',
  '/worksheet/lesson/cc2/1.1.1',
  '/prep/sat',
  '/unlimited',
  '/unlimited/course/math-7',
  '/warmup',
  '/tutor',
  '/tutor/check',
  '/tools',
  '/tools/',
  '/calc',
  '/geometry/construct',
  '/numbers/blocks',
  '/words/cards',
  '/progress',
  '/mastered',
  '/review',
  '/family',
  '/profile',
  '/move',
  '/settings',
  '/new',
  '/help',
  '/help/progress',
  '/sitemap',
  '/sitemap/',
  '/search/fraction',
  '/vs/abc',
  '/challenge/abc',
  '/nothing-here',
];
const TITLES = ['', 'Courses', 'Tools', 'Practice', 'A & B <i> "quoted" it\'s', 'Units and scale'];
const OWNS: (Crumb[] | null)[] = [
  null,
  [],
  [{ href: null, text: 'Mastered skills' }],
  [
    { href: '#/', text: 'Home' },
    { href: null, text: 'Mastered skills' },
  ],
  [
    { href: '#/courses', text: 'Courses' },
    { href: null, text: 'Math 7' },
  ],
  [
    { href: '#/course/math-7', text: 'Math 7' },
    { href: '#/unit/math-7/u1', text: 'Integers & <more>' },
    { href: null, text: 'Skill 2 of 5' },
  ],
  [
    { href: '#/', text: 'Home' },
    { href: '#/tools', text: 'Tools' },
    { href: '#/numbers', text: 'Number explorer' },
    { href: null, text: 'Place value blocks' },
  ],
  [
    { href: '', text: 'No address' },
    { href: '#/progress', text: 'Progress' },
  ],
];
const COURSES = [null, { id: 'math-7', title: 'Math 7 & "more"' }];

const cases: Case[] = [];
for (const path of PATHS)
  for (const title of TITLES)
    for (const own of OWNS)
      for (const course of COURSES) for (const fav of [false, true]) cases.push({ path, title, own, course, fav });

test('every page is in the section it was in', () => {
  for (const p of PATHS) expect(sectionOf(p)).toBe(oldSectionOf(p));
});

describe('the breadcrumbs', () => {
  test(`the same items and markup for ${cases.length} pages`, () => {
    let lines = 0;
    for (const c of cases) {
      const was = oldLine(c);
      const trail = crumbsFor({
        path: c.path,
        title: c.title,
        own: c.own,
        back: c.course ? { href: `#/course/${c.course.id}`, title: c.course.title } : null,
        fav: c.fav,
      });
      if (!was) {
        expect(trail, JSON.stringify(c)).toBeNull();
        continue;
      }
      expect(trail, JSON.stringify(c)).not.toBeNull();
      expect(trail!.items).toEqual(was.items);
      expect(same(renderToStaticMarkup(createElement(CrumbsLine, { trail: trail! }))), JSON.stringify(c)).toBe(
        same(was.html),
      );
      lines++;
    }
    expect(lines).toBeGreaterThan(cases.length / 2);
  });

  test('a page alone has none; a long trail folds its middle', () => {
    expect(crumbsFor({ path: '/', title: '', own: null, back: null, fav: false })).toBeNull();
    expect(crumbsFor({ path: '/x', title: '', own: [], back: null, fav: false })).toBeNull();
    const t = crumbsFor({
      path: '/skill/a',
      title: 'Skill',
      own: [
        { href: '#/course/c', text: 'Course' },
        { href: '#/unit/c/u', text: 'Unit' },
        { href: null, text: 'Skill 1 of 3' },
      ],
      back: null,
      fav: false,
    })!;
    expect(t.items.map((x) => x.text)).toEqual(['Home', 'Courses', 'Course', 'Unit', 'Skill 1 of 3']);
    const html = renderToStaticMarkup(createElement(CrumbsLine, { trail: t }));
    expect(html).toContain('<li class="cr-gap" aria-hidden="true">…</li><li class="cr-mid"><a href="#/courses">');
    expect(html).toContain('<span aria-current="page">Skill 1 of 3</span>');
  });
});
