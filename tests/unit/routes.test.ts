/*
 * react-router picks the same page as the regular expressions it replaced (src/shell/route-table.ts): for every
 * address of tests/lib/routes.ts, every course, unit, skill and CPM page in the registry, one address per route, and
 * edge cases of each (a trailing slash, another case, a query or # after it, encoded characters, an extra part),
 * the same view is called with the same arguments and the window gets the same title.
 * The old side is the table app.js had before react-router, copied as it was.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { matchRoutes } from 'react-router';
import {
  legacyRoutes,
  pick,
  routeObjects,
  routeOfId,
  routerPath,
  type ScreenName,
} from '../../src/shell/route-table.ts';
import checks from '../lib/checks.mts';

const A = checks.core();
checks.load(checks.listed('courses'));
checks.load(checks.listed('cpm'));

/* every view and tool as a stand-in that notes what it was called with */
type Call = [string, unknown[]];
let calls: Call[] = [];
const main = { tagName: 'MAIN' };
const FIELDS: Record<string, Record<string, unknown>> = {
  HELP: {
    ARTICLES: [
      ['keyboard', 'Using the keyboard', ''],
      ['access', 'Seeing and hearing', ''],
    ],
  },
  SHAPES: { KINDS: { box: { name: 'Box' }, sides: { name: 'Triangle from sides' }, odd: {} } },
  LAB: {
    LABS: [
      ['density', 'Density'],
      ['circuit', 'Circuits'],
    ],
  },
  CPMVIEWS: { lessonName: (l: { id: string }) => 'Lesson ' + l.id },
};
const stand = (name: string) =>
  new Proxy(
    {},
    {
      get: (_t, key: string) =>
        FIELDS[name]?.[key] ??
        ((...args: unknown[]) => {
          calls.push([name + '.' + key, args.map((a) => (a === main ? '<main>' : a))]);
        }),
    },
  );
const GLOBALS =
  'VIEWS CPMVIEWS TUTORPAGE TUTORCHECK CHALLENGE REPORT ACCOUNT SETUP TILES CHANCE VOCAB TYPING LAB PIANO SCOUTS CALENDAR MOVE SPRINT STEPS PREP CALCULATOR NUMBERS DATA SHAPES PERCENT LEAP BALANCE FRACTIONS INTEGERS CALC GEOMETRY MEASURE WORKSHEET WHATSNEW FAMILY PLACEMENT UNLIMITED HELP PUZZLES TROPHIES'.split(
    ' ',
  );
const G = globalThis as unknown as Record<string, unknown>;
for (const g of GLOBALS) G[g] = stand(g);
G.window = globalThis;

/* ---------- the table as it was in src/shell/app.js before react-router ---------- */
type Match = string[];
type OldRoute = [RegExp, (m: Match) => void, string | ((m: Match) => string)];
const V = VIEWS as unknown as Record<string, (...a: unknown[]) => void>;
const lastCourses = () => 'remembered';
const dec = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const title = (o: { title?: string } | null | undefined) =>
  o && o.title ? ACADEMY.stripTags(o.title).trim() : 'Not found';
const OLD: OldRoute[] = [
  [/^\/?$/, () => V.home(main), 'Home'],
  [/^\/courses\/?$/, () => V.courses(main, lastCourses()), 'Courses'],
  [/^\/courses\/([^/]+)$/, (m) => V.courses(main, dec(m[1])), 'Courses'],
  [/^\/course\/([^/]+)$/, (m) => V.course(main, m[1]), (m) => title(ACADEMY.courseById(m[1]))],
  [/^\/unit\/([^/]+)\/([^/]+)$/, (m) => V.unit(main, m[1], m[2]), (m) => title(ACADEMY.unitById(m[1], m[2]))],
  [/^\/skill\/([^/]+)$/, (m) => V.skill(main, dec(m[1])), (m) => title(ACADEMY.skills[dec(m[1])])],
  [/^\/practice\/([^/]+)$/, (m) => V.practice(main, dec(m[1])), (m) => 'Practice: ' + title(ACADEMY.skills[dec(m[1])])],
  [
    /^\/test\/([^/]+)\/([^/]+)$/,
    (m) => V.unitTest(main, m[1], m[2]),
    (m) => 'Unit test: ' + title(ACADEMY.unitById(m[1], m[2])),
  ],
  [
    /^\/challenge\/([^/]+)$/,
    (m) => V.challenge(main, m[1]),
    (m) => 'Course challenge: ' + title(ACADEMY.courseById(m[1])),
  ],
  [
    /^\/mastery\/([^/]+)$/,
    (m) => V.masteryChallenge(main, m[1]),
    (m) => 'Mastery challenge: ' + title(ACADEMY.courseById(m[1])),
  ],
  [/^\/cpm\/?$/, () => CPMVIEWS.cpmHome(main), 'CPM books'],
  [/^\/cpm\/([^/]+)$/, (m) => CPMVIEWS.cpmBook(main, m[1]), (m) => title(ACADEMY.cpmById(m[1]))],
  [
    /^\/cpm\/([^/]+)\/([^/]+)$/,
    (m) => CPMVIEWS.cpmLesson(main, m[1], dec(m[2])),
    (m) => {
      const f = ACADEMY.cpmLesson(m[1], dec(m[2]));
      return f ? f.book.short + ' ' + CPMVIEWS.lessonName(f.lesson) : 'Not found';
    },
  ],
  [
    /^\/cpm-practice\/([^/]+)\/ch\/(\d+)$/,
    (m) => CPMVIEWS.cpmChapterPractice(main, m[1], m[2]),
    () => 'Chapter practice',
  ],
  [
    /^\/cpm-practice\/([^/]+)\/([^/]+)$/,
    (m) => CPMVIEWS.cpmPractice(main, m[1], dec(m[2])),
    (m) => 'Lesson practice ' + dec(m[2]),
  ],
  // tutor: a chat shared by link (read-only), then the tutor's own page
  [/^\/tutor\/shared\/([A-Za-z0-9_-]+)$/, (m) => TUTORPAGE.shared(main, m[1]), 'A shared chat'],
  [/^\/tutor\/?$/, () => TUTORPAGE.tutorPage(main, null), 'Tutor'],
  [/^\/tutor\/check$/, () => TUTORCHECK.page(main), 'Check the tutor'],
  [/^\/tutor\/([^/]+)$/, (m) => TUTORPAGE.tutorPage(main, dec(m[1])), 'Tutor'],
  [/^\/daily$/, () => V.daily(main), 'Today’s practice'],
  [/^\/vs\/(.+)$/, (m) => CHALLENGE.page(main, m[1]), 'A challenge'],
  [/^\/report$/, () => REPORT.page(main), 'Progress report'],
  [/^\/profile$/, () => ACCOUNT.page(main), 'Your profile'],
  [/^\/setup\/?$/, () => SETUP.page(main), 'Word problems → equations'],
  [/^\/tiles\/?$/, () => TILES.page(main, 'solve'), 'Algebra tiles'],
  [/^\/tiles\/compare$/, () => TILES.page(main, 'compare'), 'Algebra tiles: comparison mat'],
  [/^\/tiles\/(eq|cmp)\/(.+)$/, (m) => TILES.page(main, m[1] === 'cmp' ? 'compare' : 'solve', m[2]), 'Algebra tiles'],
  [/^\/chance\/?$/, () => CHANCE.page(main), 'Probability simulator'],
  [/^\/chance\/([a-z0-9]+)$/, (m) => CHANCE.page(main, m[1]), 'Probability simulator'],
  [/^\/words\/?$/, () => VOCAB.page(main, null), 'Math words'],
  [/^\/words\/cards$/, () => VOCAB.cards(main), 'Flashcards'],
  [/^\/words\/([a-z0-9-]+)$/, (m) => VOCAB.page(main, m[1]), (m) => (m[1] === 'formulas' ? 'Formulas' : 'Math words')],
  // languages: Hindi flashcards, and typing practice with math words
  [/^\/words\/cards\/hindi$/, () => VOCAB.cards(main, 'hindi'), 'Hindi flashcards'],
  [/^\/typing\/?$/, () => TYPING.page(main), 'Typing practice'],
  // music, science, family
  [/^\/lab\/?$/, () => LAB.page(main, null), 'Science lab'],
  [
    /^\/lab\/([a-z]+)$/,
    (m) => LAB.page(main, m[1]),
    (m) => ((window.LAB && LAB.LABS.find((l) => l[0] === m[1])) || [0, 'Science lab'])[1],
  ],
  [/^\/piano\/?$/, () => PIANO.page(main), 'Piano practice log'],
  [/^\/piano\/cards$/, () => PIANO.cards(main), 'Note flashcards'],
  [/^\/metronome\/?$/, () => PIANO.metronome(main), 'Metronome'],
  [/^\/scouts\/?$/, () => SCOUTS.page(main, null), 'Merit badge tracker'],
  [/^\/scouts\/([a-z0-9]+)$/, (m) => SCOUTS.page(main, m[1]), 'Merit badge tracker'],
  [/^\/calendar\/?$/, () => CALENDAR.page(main, null), 'Family calendar'],
  [/^\/calendar\/(\d{4}-\d{2})$/, (m) => CALENDAR.page(main, m[1]), 'Family calendar'],
  [/^\/move\/(.+)$/, (m) => MOVE.page(main, m[1]), 'Move progress'],
  [/^\/sprint\/?$/, () => SPRINT.home(main), 'Speed sprints'],
  [/^\/sprint\/([^/]+)$/, (m) => SPRINT.play(main, m[1]), 'Speed sprint'],
  [/^\/steps\/?$/, () => STEPS.page(main, null), 'Step checker'],
  [/^\/steps\/(.+)$/, (m) => STEPS.page(main, m[1]), 'Step checker'],
  [/^\/prep\/([^/]+)\/(\d+)$/, (m) => PREP.page(main, m[1], m[2]), 'Test prep'],
  [/^\/prep\/([^/]+)\/(\d+)\/(prep|test|warmup)$/, (m) => PREP.task(main, m[1], m[2], m[3]), 'Test prep'],
  [/^\/tools\/?$/, () => V.tools(main), 'Tools'],
  [/^\/calc\/?$/, () => CALCULATOR.page(main, null), 'Calculator'],
  [/^\/calc\/(.+)$/, (m) => CALCULATOR.page(main, dec(m[1])), 'Calculator'],
  [/^\/numbers\/?$/, () => NUMBERS.page(main, null), 'Number explorer'],
  [/^\/numbers\/([\d-]+)$/, (m) => NUMBERS.page(main, m[1]), (m) => 'Number explorer: ' + m[1].split('-').join(', ')],
  [/^\/data\/?$/, () => DATA.page(main, null), 'Data and statistics'],
  [/^\/data\/(.+)$/, (m) => DATA.page(main, m[1]), 'Data and statistics'],
  [/^\/shapes\/?$/, () => SHAPES.page(main, null, null), 'Shapes and space'],
  [
    /^\/shapes\/([a-z]+)(?:\/([\w.-]+))?\/?$/,
    (m) => SHAPES.page(main, m[1], m[2] || null),
    (m) => 'Shapes: ' + ((SHAPES.KINDS[m[1]] || {}).name || 'shapes'),
  ],
  [/^\/percent\/?$/, () => PERCENT.page(main, null, null), 'Percents and money'],
  [/^\/percent\/([a-z]+)(?:\/([\w.-]+))?\/?$/, (m) => PERCENT.page(main, m[1], m[2] || null), 'Percents and money'],
  [/^\/leap\/?$/, () => LEAP.page(main, null), 'Leap'],
  [/^\/leap\/(daily|\d+)$/, (m) => LEAP.page(main, m[1]), 'Leap'],
  [/^\/balance\/?$/, () => BALANCE.page(main, null), 'Balance'],
  [/^\/balance\/(daily|\d+)$/, (m) => BALANCE.page(main, m[1]), 'Balance'],
  [/^\/fractions\/?$/, () => FRACTIONS.page(main, null, null), 'Fraction lab'],
  [/^\/integers\/?$/, () => INTEGERS.page(main, null, null), 'Integer tiles'],
  [/^\/integers\/([a-z]+)(?:\/([\w.-]+))?\/?$/, (m) => INTEGERS.page(main, m[1], m[2] || null), 'Integer tiles'],
  [/^\/fractions\/([a-z]+)(?:\/([\w.-]+))?\/?$/, (m) => FRACTIONS.page(main, m[1], m[2] || null), 'Fraction lab'],
  [/^\/graph\/?$/, () => CALC.page(main, null), 'Graphing calculator'],
  [/^\/graph\/(.+)$/, (m) => CALC.page(main, m[1]), 'Graphing calculator'],
  // tools
  [/^\/tiles\/factor(?:\/(.+))?$/, (m) => TILES.page(main, 'factor', m[1] || null), 'Algebra tiles: factoring'],
  [/^\/ratios(?:\/(.+))?\/?$/, (m) => PERCENT.ratios(main, m[1] || null), 'Ratio table'],
  [/^\/money\/?$/, () => PERCENT.money(main), 'Counting money'],
  [/^\/numbers\/blocks(?:\/(\d{1,4}))?$/, (m) => NUMBERS.blocks(main, m[1] || null), 'Place value blocks'],
  [/^\/numbers\/table$/, () => NUMBERS.times(main), 'Multiplication table'],
  [/^\/geometry\/?$/, () => GEOMETRY.page(main, null), 'Geometry lab'],
  [/^\/geometry\/([a-z]+)$/, (m) => GEOMETRY.page(main, m[1]), 'Geometry lab'],
  [/^\/measure\/?$/, () => MEASURE.page(main, null), 'Units and scale'],
  [/^\/measure\/([a-z]+)$/, (m) => MEASURE.page(main, m[1]), 'Units and scale'],
  [/^\/worksheet\/skill\/([^/]+)$/, (m) => WORKSHEET.page(main, 'skill', dec(m[1])), 'Worksheet'],
  [/^\/worksheet\/unit\/([^/]+)\/([^/]+)$/, (m) => WORKSHEET.page(main, 'unit', m[1], m[2]), 'Worksheet'],
  [/^\/worksheet\/lesson\/([^/]+)\/([^/]+)$/, (m) => WORKSHEET.page(main, 'lesson', m[1], dec(m[2])), 'Worksheet'],
  [/^\/review$/, () => V.review(main), 'Review'],
  [/^\/review\/five$/, () => V.quickFive(main, '#/'), 'Review'], // a quick round of five mistakes, from Home
  [/^\/progress$/, () => V.progress(main), 'Progress'],
  [/^\/settings$/, () => V.settings(main), 'Settings'],
  [/^\/new\/?$/, () => WHATSNEW.page(main), 'Updates'],
  [/^\/notes\/?$/, () => V.notes(main), 'My notes'],
  [/^\/family\/?$/, () => FAMILY.page(main), 'Family and class'],
  [/^\/family\/start$/, () => FAMILY.page(main, 'guide'), 'Family and class'],
  [/^\/family\/privacy$/, () => FAMILY.page(main, 'privacy'), 'Family and class'],
  [/^\/family\/add\/(.+)$/, (m) => FAMILY.addPage(main, m[1]), 'Family and class'],
  [/^\/placement\/([^/]+)$/, (m) => PLACEMENT.page(main, m[1]), 'Find your starting point'],
  [/^\/unlimited\/?$/, () => UNLIMITED.page(main), 'Unlimited practice'],
  [
    /^\/unlimited\/([a-z]+)(?:\/([^/]+))?(?:\/([^/]+))?$/,
    (m) => UNLIMITED.play(main, m[1], dec(m[2] || ''), dec(m[3] || '')),
    (m) =>
      ({
        picture: 'Questions like a picture',
        pictures: 'Questions like a picture',
        day: 'Problem of the day',
        quick: 'Five minutes of practice',
        weak: 'Mix my weak skills',
        exam: 'Practice like the test',
        vs: 'A friend’s challenge',
        round: 'Challenge a friend',
        mix: 'Mixed practice',
        set: 'A practice set',
        courses: 'Practice a course',
        topics: 'Practice a topic',
      })[m[1]] || 'Unlimited practice',
  ],
  [/^\/search\/?(.*)$/, (m) => V.search(main, dec(m[1])), 'Search'],
  [/^\/mastered\/?$/, () => V.mastered(main), 'Mastered skills'],
  [/^\/sitemap\/?$/, () => V.sitemap(main), 'All pages'],
  // added after react-router: Send feedback, a page React draws from the start (src/screens/feedback.tsx)
  [/^\/feedback\/?$/, () => calls.push(['FeedbackScreen', []]), 'Send feedback'],
  // help: short how-to articles (src/shell/help.ts)
  [/^\/help\/?$/, () => HELP.page(main, null), 'Help'],
  [
    /^\/help\/([a-z-]+)$/,
    (m) => HELP.page(main, m[1]),
    (m) => {
      const a = HELP.ARTICLES.find((x) => x[0] === m[1]);
      return a ? a[1] : 'Not found';
    },
  ],
  [/^\/timer\/?$/, () => PREP.timer(main), 'Study timer'],
  // practice: a timed quiz, beat your best, boss levels, the weekly challenge, a warm-up, a summer plan, ready for high school
  [/^\/quiz\/([^/]+)\/([^/]+)$/, (m) => V.quiz(main, m[1], m[2]), 'Timed quiz'],
  [/^\/boss\/([^/]+)\/([^/]+)$/, (m) => V.boss(main, m[1], m[2]), 'Boss level'],
  [/^\/speed\/([^/]+)$/, (m) => V.speed(main, dec(m[1])), 'Beat your best'],
  [/^\/weekly\/?$/, () => V.weekly(main), 'This week’s challenge'],
  [/^\/warmup\/?$/, () => V.warmup(main), 'Mental math warm-up'],
  [/^\/summer\/?$/, () => V.summer(main), 'Summer review'],
  [/^\/ready\/?$/, () => V.ready(main), 'Ready for high school'],
  // puzzles: every puzzle of the day and past days, Leap's other number lines, a game for two, a fact race (src/tools/puzzles.ts);
  // the trophy room, certificates, the treasure map and family leagues (src/practice/trophies.ts)
  [/^\/puzzles\/?$/, () => PUZZLES.hub(main), 'Puzzles'],
  [/^\/puzzles\/archive$/, () => PUZZLES.archive(main), 'Past puzzles'],
  [
    /^\/puzzles\/(target|cages|cross|three)(?:\/(\d{4}-\d\d-\d\d))?$/,
    (m) => PUZZLES[m[1] + 'Page'](main, m[2] || null),
    (m) => ({ target: 'Target', cages: 'Cages', cross: 'Cross-number', three: 'Daily three' })[m[1]],
  ],
  [/^\/puzzles\/duel$/, () => PUZZLES.duelPage(main), 'Factor grab'],
  [
    /^\/leap\/(negatives|fractions|decimals)(?:\/(\d+))?$/,
    (m) => LEAP.page(main, m[2] || null, { pack: m[1] }),
    'Leap',
  ],
  [/^\/leap\/day\/(\d{4}-\d\d-\d\d)$/, (m) => LEAP.page(main, 'daily', { date: m[1] }), 'Leap'],
  [/^\/balance\/day\/(\d{4}-\d\d-\d\d)$/, (m) => BALANCE.page(main, 'daily', { date: m[1] }), 'Balance'],
  [/^\/sprint\/([^/]+)\/race$/, (m) => SPRINT.race(main, m[1]), 'Race the computer'],
  [/^\/trophies\/?$/, () => TROPHIES.page(main), 'Trophy room'],
  [
    /^\/certificate\/(unit|course)\/([^/]+)(?:\/([^/]+))?$/,
    (m) => TROPHIES.certificate(main, m[1], m[2], m[3] || null),
    'Certificate',
  ],
  [/^\/map(?:\/([^/]+))?\/?$/, (m) => TROPHIES.map(main, m[1] || null), 'Treasure map'],
  [/^\/league\/?$/, () => TROPHIES.league(main, null), 'Family league'],
  [/^\/league\/(.+)$/, (m) => TROPHIES.league(main, m[1]), 'Family league'],
];

/** what an address drew before react-router: the first expression that matches */
function before(path: string) {
  calls = [];
  for (const [re, fn, name] of OLD) {
    const m = path.match(re);
    if (m) {
      fn(m);
      return { calls, title: typeof name === 'function' ? name(m) : name };
    }
  }
  return { calls: [['VIEWS.notFound', ['<main>']]], title: 'Not found' };
}

const ROUTES = legacyRoutes();
/** each page React draws now (router.tsx's SCREENS), as the old view it replaced, called with the same arguments */
const SCREEN_WAS: Record<ScreenName, (m: RegExpMatchArray) => Call> = {
  home: () => ['VIEWS.home', ['<main>']],
  courses: (m) => ['VIEWS.courses', ['<main>', m[1] === undefined ? lastCourses() : dec(m[1])]],
  help: (m) => ['HELP.page', ['<main>', m[1] ?? null]],
  feedback: () => ['FeedbackScreen', []],
  updates: () => ['WHATSNEW.page', ['<main>']],
  sitemap: () => ['VIEWS.sitemap', ['<main>']],
  tools: () => ['VIEWS.tools', ['<main>']],
  cpmHome: () => ['CPMVIEWS.cpmHome', ['<main>']],
  cpmBook: (m) => ['CPMVIEWS.cpmBook', ['<main>', m[1]]],
  cpmLesson: (m) => ['CPMVIEWS.cpmLesson', ['<main>', m[1], dec(m[2]!)]],
  practice: (m) => ['VIEWS.practice', ['<main>', dec(m[1]!)]],
};
const OBJECTS = routeObjects(ROUTES);
/** what it draws now: react-router's pick, its arguments from the route's expression */
function now(path: string) {
  calls = [];
  const p = pick(ROUTES, OBJECTS, path);
  if (!p) return { calls: [['VIEWS.notFound', ['<main>']]], title: 'Not found' };
  if (p.route.screen) calls.push(SCREEN_WAS[p.route.screen](p.m));
  else p.route.draw(p.m, main as unknown as HTMLElement);
  return { calls, title: typeof p.route.title === 'function' ? p.route.title(p.m) : p.route.title };
}

/* ---------- the addresses ---------- */
const listed = [
  ...fs
    .readFileSync(path.join(checks.ROOT, 'tests', 'lib', 'routes.ts'), 'utf8')
    .matchAll(/'(#\/[^']*)'/g)
    .map((x) => x[1]!),
];
const registry: string[] = [];
for (const c of A.courses) {
  registry.push('#/course/' + c.id, '#/challenge/' + c.id, '#/mastery/' + c.id, '#/placement/' + c.id, '#/map/' + c.id);
  for (const u of c.units)
    registry.push(
      ...['unit', 'test', 'quiz', 'boss', 'worksheet/unit'].map((k) => `#/${k}/${c.id}/${u.id}`),
      `#/certificate/unit/${c.id}/${u.id}`,
      '#/worksheet/unit/' + c.id + '/' + u.id + '?set=parity',
    );
}
for (const id of Object.keys(A.skills))
  for (const k of ['skill', 'practice', 'speed', 'worksheet/skill']) registry.push(`#/${k}/${encodeURIComponent(id)}`);
for (const b of A.cpm) {
  registry.push('#/cpm/' + b.id, '#/prep/' + b.id + '/1', '#/prep/' + b.id + '/2/test');
  for (const ch of b.chapters) {
    registry.push('#/cpm-practice/' + b.id + '/ch/' + ch.n);
    for (const l of ch.lessons)
      registry.push(
        '#/cpm/' + b.id + '/' + l.id,
        '#/cpm/' + b.id + '/' + encodeURIComponent(l.id),
        '#/cpm-practice/' + b.id + '/' + encodeURIComponent(l.id),
        '#/worksheet/lesson/' + b.id + '/' + encodeURIComponent(l.id),
      );
  }
}
/** one address for each react-router pattern, its parameters filled in a few ways */
const fill = (p: string, word: string, rest: string) =>
  '#' +
  p
    .replace(/\/:[\w-]+\?/g, '/' + word)
    .replace(/:[\w-]+/g, word)
    .replace(/\*$/, rest);
const patterned = ROUTES.flatMap((r) =>
  r.paths.flatMap((p) => [
    fill(p, 'abc', 'a/b'),
    fill(p, '12', '7'),
    fill(p, '2026-10', 'x y'),
    fill(p, '2026-10-14', '%E2%88%9A2'),
    fill(p, 'a-b', 'a?b=c'),
    '#' + p.replace(/\/:[\w-]+\?/g, '').replace(/\/\*$/, ''),
  ]),
);
const odd = [
  '',
  '#',
  '#/',
  '#//',
  '#main',
  '#settings',
  '#?x=1',
  '#/?x=1',
  '#/#x',
  '#/searchfraction',
  '#/search?q=1',
  '#/search',
  '#/search/',
  '#/search/a/b',
  '#/search/%',
  '#/search/%E0%A4%A',
  '#/skill/%',
  '#/skill/a%2Fb',
  '#/skill/math7.add-negatives%3Fx',
  '#/courses/Middle%20school',
  '#/courses/a%2Fb',
  '#/tutor/?x',
  '#/tutor/shared/bad!',
  '#/tutor/shared/',
  '#/tiles/eq',
  '#/tiles/eq/',
  '#/tiles/cmp/x',
  '#/tiles/factor',
  '#/tiles/factor/',
  '#/ratiosx',
  '#/ratios/',
  '#/ratios/1/2/',
  '#/numbers/12-18/',
  '#/numbers/blocks/12345',
  '#/numbers/abc',
  '#/leap/day',
  '#/leap/negatives/x',
  '#/puzzles/target/2026-1-1',
  '#/unlimited/x/y/z/',
  '#/unlimited/X',
  '#/map//',
  '#/league/',
  '#/league//',
  '#/vs/',
  '#/nope',
  '#/a/b/c',
  '#/%73ettings',
  '#/SETTINGS',
  '#/Settings',
  '#/settings/',
  '#/settings#top',
  '#/settings?x',
  '#/review/five/',
  '#/words/cards/',
  '#/words/Formulas',
  '#/lab/Density',
  '#/help/keyboard/',
  '#/certificate/course/math-7',
  '#/certificate/unit/math-7/x/y',
];
const variants = (h: string) => {
  const p = h.replace(/^#/, '');
  return [
    h,
    h + '/',
    h + '//',
    h + '?x=1',
    h + '#top',
    h + '/extra',
    h + 'x',
    h + '%20',
    h + '%',
    '#' + p.toUpperCase(),
    '#' + p.replace(/^\/(\w)/, (_s, c: string) => '/' + c.toUpperCase()),
    '#' + p.replace(/\/[^/]*$/, ''),
    '#' + p.replace(/\//g, '//'),
  ];
};
const addresses = [
  ...new Set(
    [...listed, ...patterned, ...odd].flatMap(variants).concat(registry, registry.slice(0, 400).flatMap(variants)),
  ),
];

test('react-router draws every address as the old table did: the same view, arguments and title', () => {
  const differ: string[] = [];
  for (const hash of addresses) {
    const path = hash.replace(/^#/, '') || '/'; // as location.hash is read
    const a = before(path),
      b = now(path);
    if (JSON.stringify(a) !== JSON.stringify(b))
      differ.push(`${hash}\n  before: ${JSON.stringify(a)}\n  now:    ${JSON.stringify(b)}`);
  }
  expect(addresses.length).toBeGreaterThan(15_000);
  expect(differ).toEqual([]);
}, 120_000); // ~18,000 addresses: about 12 s alone, past the 30 s default when the browser checks run beside it

test('every route is reached, and the address list covers them all', () => {
  const reached = new Set(addresses.map((h) => pick(ROUTES, OBJECTS, h.replace(/^#/, '') || '/')?.route));
  expect(ROUTES.filter((r) => !reached.has(r)).map((r) => r.paths[0])).toEqual([]);
  expect(ROUTES.length).toBe(OLD.length);
  expect(ROUTES.map((r) => String(r.re))).toEqual(OLD.map(([re]) => String(re)));
});

test('react-router decides: case-sensitive patterns, and its first choice stands for every real address', () => {
  expect(OBJECTS.every((o) => o.caseSensitive)).toBe(true);
  // a route's expression hands an address on to react-router's next choice only for odd ones (/steps//), never
  // for an address the app makes
  const first = (path: string) =>
    routeOfId(ROUTES, matchRoutes(OBJECTS, { pathname: routerPath(path) })?.at(-1)?.route.id);
  const handedOn = [...listed, ...registry].filter((h) => {
    const path = h.replace(/^#/, '') || '/',
      p = pick(ROUTES, OBJECTS, path);
    return p && first(path) !== p.route;
  });
  expect(handedOn).toEqual([]);
});
