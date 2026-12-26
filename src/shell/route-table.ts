/*
 * Every page's address: react-router's pattern(s) for it, and next to them the regular expression the page was
 * matched with before react-router (the first match in this list won). react-router picks the route; the regular
 * expression then gives the view the same arguments as before, from the raw address (react-router would lower
 * no case, but it ignores trailing slashes, decodes parameters and knows no character classes such as \d+). An
 * address a route's pattern lets through and its expression refuses is not found, as it was.
 *
 * Kept free of the page (no window, no document when it loads), so tests/unit/routes.test.ts runs it in Node.
 * A route's draw function is searched for the global name of a tool (CALC., SHAPES.…) to load its code first
 * (page-flow.ts missingFor), so a route names its tool's global, e.g. `CALC.page(…)`.
 */
import { matchRoutes, type RouteObject } from 'react-router';
import type { Crumb } from './crumbs.tsx';

export type RouteMatch = RegExpMatchArray;

/** the pages drawn by React (src/screens/, listed in router.tsx), by name: the table stays free of components so
    the checks that read it in Node (tests/parity) need no DOM */
export type ScreenName =
  | 'home'
  | 'courses'
  | 'feedback'
  | 'help'
  | 'sitemap'
  | 'tools'
  | 'updates'
  | 'cpmHome'
  | 'cpmBook'
  | 'cpmLesson'
  | 'practice';

export interface LegacyRoute {
  /** react-router patterns (several where the expression has a choice of words) */
  paths: string[];
  re: RegExp;
  /** an old page: drawn into <main> with innerHTML (a React screen's draws nothing) */
  draw(m: RouteMatch, main: HTMLElement): void;
  /** a page React draws, given the expression's match */
  screen?: ScreenName;
  /** a React screen still being finished: the old page it replaces, drawn instead until the screen passes the
      old page's snapshot, journeys and app tests unchanged (or is switched on to preview it: router.tsx) */
  old?: LegacyRoute['draw'];
  title: string | ((m: RouteMatch) => string);
  /** breadcrumbs a React screen supplies directly to the frame */
  crumbs?: (m: RouteMatch) => Crumb[] | undefined;
  /** also tried for addresses no pattern can reach: /search's expression needs no slash after the word */
  prefix?: boolean;
}

export const dec = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const title = (o: { title?: string } | null | undefined): string =>
  o && o.title ? ACADEMY.stripTags(o.title).trim() : 'Not found';

const UNLIMITED_TITLES: Record<string, string> = {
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
};
const PUZZLE_TITLES: Record<string, string> = {
  target: 'Target',
  cages: 'Cages',
  cross: 'Cross-number',
  three: 'Daily three',
};
type PuzzlePage = 'targetPage' | 'cagesPage' | 'crossPage' | 'threePage';

const route = (
  paths: string | string[],
  re: RegExp,
  draw: LegacyRoute['draw'],
  name: LegacyRoute['title'],
  prefix?: boolean,
): LegacyRoute => ({ paths: typeof paths === 'string' ? [paths] : paths, re, draw, title: name, prefix });
const screen = (
  paths: string,
  re: RegExp,
  name: ScreenName,
  title: LegacyRoute['title'],
  crumbs?: LegacyRoute['crumbs'],
  old?: LegacyRoute['old'],
): LegacyRoute => ({
  paths: [paths],
  re,
  draw: old ?? (() => {}),
  screen: name,
  title,
  crumbs,
  old,
});

/** the table, in the order it was matched in before react-router */
export function legacyRoutes(): LegacyRoute[] {
  const V = VIEWS;
  return [
    screen('/', /^\/?$/, 'home', 'Home'),
    screen('/courses', /^\/courses\/?$/, 'courses', 'Courses'),
    screen('/courses/:filter', /^\/courses\/([^/]+)$/, 'courses', 'Courses'),
    route(
      '/course/:id',
      /^\/course\/([^/]+)$/,
      (m, main) => V.course(main, m[1]!),
      (m) => title(ACADEMY.courseById(m[1]!)),
    ),
    route(
      '/unit/:course/:unit',
      /^\/unit\/([^/]+)\/([^/]+)$/,
      (m, main) => V.unit(main, m[1]!, m[2]!),
      (m) => title(ACADEMY.unitById(m[1]!, m[2]!)),
    ),
    route(
      '/skill/:id',
      /^\/skill\/([^/]+)$/,
      (m, main) => V.skill(main, dec(m[1]!)),
      (m) => title(ACADEMY.skills[dec(m[1]!)]),
    ),
    // the React practice screen is still being finished (it lacks much of the shared player): the old player draws
    // this page until it passes everything the old one does
    screen(
      '/practice/:id',
      /^\/practice\/([^/]+)$/,
      'practice',
      (m) => 'Practice: ' + title(ACADEMY.skills[dec(m[1]!)]),
      undefined,
      (m, main) => V.practice(main, dec(m[1]!)),
    ),
    route(
      '/test/:course/:unit',
      /^\/test\/([^/]+)\/([^/]+)$/,
      (m, main) => V.unitTest(main, m[1]!, m[2]!),
      (m) => 'Unit test: ' + title(ACADEMY.unitById(m[1]!, m[2]!)),
    ),
    route(
      '/challenge/:course',
      /^\/challenge\/([^/]+)$/,
      (m, main) => V.challenge(main, m[1]!),
      (m) => 'Course challenge: ' + title(ACADEMY.courseById(m[1]!)),
    ),
    route(
      '/mastery/:course',
      /^\/mastery\/([^/]+)$/,
      (m, main) => V.masteryChallenge(main, m[1]!),
      (m) => 'Mastery challenge: ' + title(ACADEMY.courseById(m[1]!)),
    ),
    screen('/cpm', /^\/cpm\/?$/, 'cpmHome', 'CPM books'),
    screen(
      '/cpm/:book',
      /^\/cpm\/([^/]+)$/,
      'cpmBook',
      (m) => title(ACADEMY.cpmById(m[1]!)),
      (m) => {
        const book = ACADEMY.cpmById(m[1]!);
        if (book)
          return [
            { href: '#/cpm', text: 'CPM books' },
            { href: null, text: book.short },
          ];
      },
    ),
    screen(
      '/cpm/:book/:lesson',
      /^\/cpm\/([^/]+)\/([^/]+)$/,
      'cpmLesson',
      (m) => {
        const f = ACADEMY.cpmLesson(m[1]!, dec(m[2]!));
        return f ? f.book.short + ' ' + CPMVIEWS.lessonName(f.lesson) : 'Not found';
      },
      (m) => {
        const f = ACADEMY.cpmLesson(m[1]!, dec(m[2]!));
        if (f)
          return [
            { href: '#/cpm', text: 'CPM books' },
            { href: `#/cpm/${f.book.id}`, text: f.book.short },
            { href: null, text: `Chapter ${f.chapter.n}: ${f.chapter.title ?? ''}` },
          ];
      },
    ),
    route(
      '/cpm-practice/:book/ch/:n',
      /^\/cpm-practice\/([^/]+)\/ch\/(\d+)$/,
      (m, main) => CPMVIEWS.cpmChapterPractice(main, m[1]!, m[2]!),
      () => 'Chapter practice',
    ),
    route(
      '/cpm-practice/:book/:lesson',
      /^\/cpm-practice\/([^/]+)\/([^/]+)$/,
      (m, main) => CPMVIEWS.cpmPractice(main, m[1]!, dec(m[2]!)),
      (m) => 'Lesson practice ' + dec(m[2]!),
    ),
    // tutor: a chat shared by link (read-only), then the tutor's own page
    route(
      '/tutor/shared/:id',
      /^\/tutor\/shared\/([A-Za-z0-9_-]+)$/,
      (m, main) => TUTORPAGE.shared(main, m[1]!),
      'A shared chat',
    ),
    route('/tutor', /^\/tutor\/?$/, (_m, main) => TUTORPAGE.tutorPage(main, null), 'Tutor'),
    route('/tutor/check', /^\/tutor\/check$/, (_m, main) => TUTORCHECK.page(main), 'Check the tutor'),
    route('/tutor/:chat', /^\/tutor\/([^/]+)$/, (m, main) => TUTORPAGE.tutorPage(main, dec(m[1]!)), 'Tutor'),
    route('/daily', /^\/daily$/, (_m, main) => V.daily(main), 'Today’s practice'),
    route('/vs/*', /^\/vs\/(.+)$/, (m, main) => CHALLENGE.page(main, m[1]!), 'A challenge'),
    route('/report', /^\/report$/, (_m, main) => REPORT.page(main), 'Progress report'),
    route('/profile', /^\/profile$/, (_m, main) => ACCOUNT.page(main), 'Your profile'),
    route('/setup', /^\/setup\/?$/, (_m, main) => SETUP.page(main), 'Word problems → equations'),
    route('/tiles', /^\/tiles\/?$/, (_m, main) => TILES.page(main, 'solve'), 'Algebra tiles'),
    route(
      '/tiles/compare',
      /^\/tiles\/compare$/,
      (_m, main) => TILES.page(main, 'compare'),
      'Algebra tiles: comparison mat',
    ),
    route(
      ['/tiles/eq/*', '/tiles/cmp/*'],
      /^\/tiles\/(eq|cmp)\/(.+)$/,
      (m, main) => TILES.page(main, m[1] === 'cmp' ? 'compare' : 'solve', m[2]!),
      'Algebra tiles',
    ),
    route('/chance', /^\/chance\/?$/, (_m, main) => CHANCE.page(main), 'Probability simulator'),
    route('/chance/:sim', /^\/chance\/([a-z0-9]+)$/, (m, main) => CHANCE.page(main, m[1]!), 'Probability simulator'),
    route('/words', /^\/words\/?$/, (_m, main) => VOCAB.page(main, null), 'Math words'),
    route('/words/cards', /^\/words\/cards$/, (_m, main) => VOCAB.cards(main), 'Flashcards'),
    route(
      '/words/:word',
      /^\/words\/([a-z0-9-]+)$/,
      (m, main) => VOCAB.page(main, m[1]!),
      (m) => (m[1] === 'formulas' ? 'Formulas' : 'Math words'),
    ),
    // languages: Hindi flashcards, and typing practice with math words
    route(
      '/words/cards/hindi',
      /^\/words\/cards\/hindi$/,
      (_m, main) => VOCAB.cards(main, 'hindi'),
      'Hindi flashcards',
    ),
    route('/typing', /^\/typing\/?$/, (_m, main) => TYPING.page(main), 'Typing practice'),
    // music, science, family
    route('/lab', /^\/lab\/?$/, (_m, main) => LAB.page(main, null), 'Science lab'),
    route(
      '/lab/:lab',
      /^\/lab\/([a-z]+)$/,
      (m, main) => LAB.page(main, m[1]!),
      (m) => ((window.LAB && LAB.LABS.find((l) => l[0] === m[1])) || [0, 'Science lab'])[1],
    ),
    route('/piano', /^\/piano\/?$/, (_m, main) => PIANO.page(main), 'Piano practice log'),
    route('/piano/cards', /^\/piano\/cards$/, (_m, main) => PIANO.cards(main), 'Note flashcards'),
    route('/metronome', /^\/metronome\/?$/, (_m, main) => PIANO.metronome(main), 'Metronome'),
    route('/scouts', /^\/scouts\/?$/, (_m, main) => SCOUTS.page(main, null), 'Merit badge tracker'),
    route('/scouts/:badge', /^\/scouts\/([a-z0-9]+)$/, (m, main) => SCOUTS.page(main, m[1]!), 'Merit badge tracker'),
    route('/calendar', /^\/calendar\/?$/, (_m, main) => CALENDAR.page(main, null), 'Family calendar'),
    route(
      '/calendar/:month',
      /^\/calendar\/(\d{4}-\d{2})$/,
      (m, main) => CALENDAR.page(main, m[1]!),
      'Family calendar',
    ),
    route('/move/*', /^\/move\/(.+)$/, (m, main) => MOVE.page(main, m[1]!), 'Move progress'),
    route('/sprint', /^\/sprint\/?$/, (_m, main) => SPRINT.home(main), 'Speed sprints'),
    route('/sprint/:deck', /^\/sprint\/([^/]+)$/, (m, main) => SPRINT.play(main, m[1]!), 'Speed sprint'),
    route('/steps', /^\/steps\/?$/, (_m, main) => STEPS.page(main, null), 'Step checker'),
    route('/steps/*', /^\/steps\/(.+)$/, (m, main) => STEPS.page(main, m[1]!), 'Step checker'),
    route('/prep/:book/:ch', /^\/prep\/([^/]+)\/(\d+)$/, (m, main) => PREP.page(main, m[1]!, m[2]!), 'Test prep'),
    route(
      ['/prep/:book/:ch/prep', '/prep/:book/:ch/test', '/prep/:book/:ch/warmup'],
      /^\/prep\/([^/]+)\/(\d+)\/(prep|test|warmup)$/,
      (m, main) => PREP.task(main, m[1]!, m[2]!, m[3]!),
      'Test prep',
    ),
    screen('/tools', /^\/tools\/?$/, 'tools', 'Tools'),
    route('/calc', /^\/calc\/?$/, (_m, main) => CALCULATOR.page(main, null), 'Calculator'),
    route('/calc/*', /^\/calc\/(.+)$/, (m, main) => CALCULATOR.page(main, dec(m[1]!)), 'Calculator'),
    route('/numbers', /^\/numbers\/?$/, (_m, main) => NUMBERS.page(main, null), 'Number explorer'),
    route(
      '/numbers/:n',
      /^\/numbers\/([\d-]+)$/,
      (m, main) => NUMBERS.page(main, m[1]!),
      (m) => 'Number explorer: ' + m[1]!.split('-').join(', '),
    ),
    route('/data', /^\/data\/?$/, (_m, main) => DATA.page(main, null), 'Data and statistics'),
    route('/data/*', /^\/data\/(.+)$/, (m, main) => DATA.page(main, m[1]!), 'Data and statistics'),
    route('/shapes', /^\/shapes\/?$/, (_m, main) => SHAPES.page(main, null, null), 'Shapes and space'),
    route(
      '/shapes/:kind/:size?',
      /^\/shapes\/([a-z]+)(?:\/([\w.-]+))?\/?$/,
      (m, main) => SHAPES.page(main, m[1]!, m[2] || null),
      (m) => 'Shapes: ' + (((SHAPES.KINDS as Record<string, { name?: string }>)[m[1]!] || {}).name || 'shapes'),
    ),
    route('/percent', /^\/percent\/?$/, (_m, main) => PERCENT.page(main, null, null), 'Percents and money'),
    route(
      '/percent/:mode/:values?',
      /^\/percent\/([a-z]+)(?:\/([\w.-]+))?\/?$/,
      (m, main) => PERCENT.page(main, m[1]!, m[2] || null),
      'Percents and money',
    ),
    route('/leap', /^\/leap\/?$/, (_m, main) => LEAP.page(main, null), 'Leap'),
    route('/leap/:level', /^\/leap\/(daily|\d+)$/, (m, main) => LEAP.page(main, m[1]!), 'Leap'),
    route('/balance', /^\/balance\/?$/, (_m, main) => BALANCE.page(main, null), 'Balance'),
    route('/balance/:level', /^\/balance\/(daily|\d+)$/, (m, main) => BALANCE.page(main, m[1]!), 'Balance'),
    route('/fractions', /^\/fractions\/?$/, (_m, main) => FRACTIONS.page(main, null, null), 'Fraction lab'),
    route('/integers', /^\/integers\/?$/, (_m, main) => INTEGERS.page(main, null, null), 'Integer tiles'),
    route(
      '/integers/:op/:values?',
      /^\/integers\/([a-z]+)(?:\/([\w.-]+))?\/?$/,
      (m, main) => INTEGERS.page(main, m[1]!, m[2] || null),
      'Integer tiles',
    ),
    route(
      '/fractions/:op/:values?',
      /^\/fractions\/([a-z]+)(?:\/([\w.-]+))?\/?$/,
      (m, main) => FRACTIONS.page(main, m[1]!, m[2] || null),
      'Fraction lab',
    ),
    route('/graph', /^\/graph\/?$/, (_m, main) => CALC.page(main, null), 'Graphing calculator'),
    route('/graph/*', /^\/graph\/(.+)$/, (m, main) => CALC.page(main, m[1]!), 'Graphing calculator'),
    // tools
    route(
      '/tiles/factor/*',
      /^\/tiles\/factor(?:\/(.+))?$/,
      (m, main) => TILES.page(main, 'factor', m[1] || null),
      'Algebra tiles: factoring',
    ),
    route('/ratios/*', /^\/ratios(?:\/(.+))?\/?$/, (m, main) => PERCENT.ratios(main, m[1] || null), 'Ratio table'),
    route('/money', /^\/money\/?$/, (_m, main) => PERCENT.money(main), 'Counting money'),
    route(
      '/numbers/blocks/:n?',
      /^\/numbers\/blocks(?:\/(\d{1,4}))?$/,
      (m, main) => NUMBERS.blocks(main, m[1] || null),
      'Place value blocks',
    ),
    route('/numbers/table', /^\/numbers\/table$/, (_m, main) => NUMBERS.times(main), 'Multiplication table'),
    route('/geometry', /^\/geometry\/?$/, (_m, main) => GEOMETRY.page(main, null), 'Geometry lab'),
    route('/geometry/:tab', /^\/geometry\/([a-z]+)$/, (m, main) => GEOMETRY.page(main, m[1]!), 'Geometry lab'),
    route('/measure', /^\/measure\/?$/, (_m, main) => MEASURE.page(main, null), 'Units and scale'),
    route('/measure/:tab', /^\/measure\/([a-z]+)$/, (m, main) => MEASURE.page(main, m[1]!), 'Units and scale'),
    route(
      '/worksheet/skill/:id',
      /^\/worksheet\/skill\/([^/]+)$/,
      (m, main) => WORKSHEET.page(main, 'skill', dec(m[1]!)),
      'Worksheet',
    ),
    route(
      '/worksheet/unit/:course/:unit',
      /^\/worksheet\/unit\/([^/]+)\/([^/]+)$/,
      (m, main) => WORKSHEET.page(main, 'unit', m[1]!, m[2]!),
      'Worksheet',
    ),
    route(
      '/worksheet/lesson/:book/:lesson',
      /^\/worksheet\/lesson\/([^/]+)\/([^/]+)$/,
      (m, main) => WORKSHEET.page(main, 'lesson', m[1]!, dec(m[2]!)),
      'Worksheet',
    ),
    route('/review', /^\/review$/, (_m, main) => V.review(main), 'Review'),
    route('/review/five', /^\/review\/five$/, (_m, main) => V.quickFive(main, '#/'), 'Review'), // a quick round of five mistakes, from Home
    route('/progress', /^\/progress$/, (_m, main) => V.progress(main), 'Progress'),
    route('/settings', /^\/settings$/, (_m, main) => V.settings(main), 'Settings'),
    screen('/new', /^\/new\/?$/, 'updates', 'Updates'),
    route('/notes', /^\/notes\/?$/, (_m, main) => V.notes(main), 'My notes'),
    route('/family', /^\/family\/?$/, (_m, main) => FAMILY.page(main), 'Family and class'),
    route('/family/start', /^\/family\/start$/, (_m, main) => FAMILY.page(main, 'guide'), 'Family and class'),
    route('/family/privacy', /^\/family\/privacy$/, (_m, main) => FAMILY.page(main, 'privacy'), 'Family and class'),
    route('/family/add/*', /^\/family\/add\/(.+)$/, (m, main) => FAMILY.addPage(main, m[1]!), 'Family and class'),
    route(
      '/placement/:course',
      /^\/placement\/([^/]+)$/,
      (m, main) => PLACEMENT.page(main, m[1]!),
      'Find your starting point',
    ),
    route('/unlimited', /^\/unlimited\/?$/, (_m, main) => UNLIMITED.page(main), 'Unlimited practice'),
    route(
      '/unlimited/:mode/:a?/:b?',
      /^\/unlimited\/([a-z]+)(?:\/([^/]+))?(?:\/([^/]+))?$/,
      (m, main) => UNLIMITED.play(main, m[1]!, dec(m[2] || ''), dec(m[3] || '')),
      (m) => UNLIMITED_TITLES[m[1]!] || 'Unlimited practice',
    ),
    route('/search/*', /^\/search\/?(.*)$/, (m, main) => V.search(main, dec(m[1]!)), 'Search', true),
    route('/mastered', /^\/mastered\/?$/, (_m, main) => V.mastered(main), 'Mastered skills'),
    screen('/sitemap', /^\/sitemap\/?$/, 'sitemap', 'All pages'),
    // help: short how-to articles (src/shell/help.ts)
    screen('/feedback', /^\/feedback\/?$/, 'feedback', 'Send feedback'),
    screen('/help', /^\/help\/?$/, 'help', 'Help'),
    screen('/help/:article', /^\/help\/([a-z-]+)$/, 'help', (m) => {
      const a = HELP.ARTICLES.find((x) => x[0] === m[1]);
      return a ? a[1] : 'Not found';
    }),
    route('/timer', /^\/timer\/?$/, (_m, main) => PREP.timer(main), 'Study timer'),
    // practice: a timed quiz, beat your best, boss levels, the weekly challenge, a warm-up, a summer plan, ready for high school
    route('/quiz/:course/:unit', /^\/quiz\/([^/]+)\/([^/]+)$/, (m, main) => V.quiz(main, m[1]!, m[2]!), 'Timed quiz'),
    route('/boss/:course/:unit', /^\/boss\/([^/]+)\/([^/]+)$/, (m, main) => V.boss(main, m[1]!, m[2]!), 'Boss level'),
    route('/speed/:id', /^\/speed\/([^/]+)$/, (m, main) => V.speed(main, dec(m[1]!)), 'Beat your best'),
    route('/weekly', /^\/weekly\/?$/, (_m, main) => V.weekly(main), 'This week’s challenge'),
    route('/warmup', /^\/warmup\/?$/, (_m, main) => V.warmup(main), 'Mental math warm-up'),
    route('/summer', /^\/summer\/?$/, (_m, main) => V.summer(main), 'Summer review'),
    route('/ready', /^\/ready\/?$/, (_m, main) => V.ready(main), 'Ready for high school'),
    // puzzles: every puzzle of the day and past days, Leap's other number lines, a game for two, a fact race (src/tools/puzzles.ts);
    // the trophy room, certificates, the treasure map and family leagues (src/practice/trophies.ts)
    route('/puzzles', /^\/puzzles\/?$/, (_m, main) => PUZZLES.hub(main), 'Puzzles'),
    route('/puzzles/archive', /^\/puzzles\/archive$/, (_m, main) => PUZZLES.archive(main), 'Past puzzles'),
    route(
      ['/puzzles/target/:day?', '/puzzles/cages/:day?', '/puzzles/cross/:day?', '/puzzles/three/:day?'],
      /^\/puzzles\/(target|cages|cross|three)(?:\/(\d{4}-\d\d-\d\d))?$/,
      (m, main) => PUZZLES[(m[1] + 'Page') as PuzzlePage](main, m[2] || null),
      (m) => PUZZLE_TITLES[m[1]!]!,
    ),
    route('/puzzles/duel', /^\/puzzles\/duel$/, (_m, main) => PUZZLES.duelPage(main), 'Factor grab'),
    route(
      ['/leap/negatives/:level?', '/leap/fractions/:level?', '/leap/decimals/:level?'],
      /^\/leap\/(negatives|fractions|decimals)(?:\/(\d+))?$/,
      (m, main) => LEAP.page(main, m[2] || null, { pack: m[1]! }),
      'Leap',
    ),
    route(
      '/leap/day/:date',
      /^\/leap\/day\/(\d{4}-\d\d-\d\d)$/,
      (m, main) => LEAP.page(main, 'daily', { date: m[1]! }),
      'Leap',
    ),
    route(
      '/balance/day/:date',
      /^\/balance\/day\/(\d{4}-\d\d-\d\d)$/,
      (m, main) => BALANCE.page(main, 'daily', { date: m[1]! }),
      'Balance',
    ),
    route(
      '/sprint/:deck/race',
      /^\/sprint\/([^/]+)\/race$/,
      (m, main) => SPRINT.race(main, m[1]!),
      'Race the computer',
    ),
    route('/trophies', /^\/trophies\/?$/, (_m, main) => TROPHIES.page(main), 'Trophy room'),
    route(
      ['/certificate/unit/:course/:unit?', '/certificate/course/:course/:unit?'],
      /^\/certificate\/(unit|course)\/([^/]+)(?:\/([^/]+))?$/,
      (m, main) => TROPHIES.certificate(main, m[1]!, m[2]!, m[3] || null),
      'Certificate',
    ),
    route('/map/:course?', /^\/map(?:\/([^/]+))?\/?$/, (m, main) => TROPHIES.map(main, m[1] || null), 'Treasure map'),
    route('/league', /^\/league\/?$/, (_m, main) => TROPHIES.league(main, null), 'Family league'),
    route('/league/*', /^\/league\/(.+)$/, (m, main) => TROPHIES.league(main, m[1]!), 'Family league'),
  ];
}

/** what an address draws: its route and the expression's match, or null for a page not found */
export interface Picked {
  route: LegacyRoute;
  m: RouteMatch;
}

/** react-router's routes for the table: case-sensitive, in table order, each with the index of its route as id;
    a last catch-all (id "none") takes every other address */
export function routeObjects(table: LegacyRoute[], element?: (r: LegacyRoute | null) => RouteObject['element']) {
  const objects: RouteObject[] = table.flatMap((r, i) =>
    r.paths.map((path) => ({ id: i + ':' + path, path, caseSensitive: true, element: element?.(r) })),
  );
  objects.push({ id: 'none', path: '*', caseSensitive: true, element: element?.(null) });
  return objects;
}

/** the route a react-router match stands for (the id routeObjects gave it), or null for the catch-all */
export function routeOfId(table: LegacyRoute[], id: string | undefined): LegacyRoute | null {
  const i = id && id !== 'none' ? Number(id.slice(0, id.indexOf(':'))) : NaN;
  return table[i] ?? null;
}

/** the path react-router matches: the address as it is (the whole hash, query and all), from a slash. An address
    without one (#main) has no route; its expression, run on the raw address, says so. One react-router can't
    decode it matches as it is, as react-router would, without its warning in the console */
export function routerPath(path: string): string {
  const p = path.startsWith('/') ? path : '/' + path;
  try {
    decodeURIComponent(p);
    return p;
  } catch {
    return p.replaceAll('%', '%25');
  }
}

/** react-router's best match for an address among routes (null: only the catch-all matched) */
const best = (table: LegacyRoute[], objects: RouteObject[], path: string) =>
  routeOfId(table, matchRoutes(objects, { pathname: routerPath(path) })?.at(-1)?.route.id);

/** react-router's choice (route), checked with its expression on the raw address. A route whose expression
    refuses the address hands it to react-router's next best (/steps// is the step checker's /steps/(.+), not
    /steps/?, as before); after the catch-all, the prefix routes are tried */
export function settle(
  table: LegacyRoute[],
  objects: RouteObject[],
  route: LegacyRoute | null,
  path: string,
): Picked | null {
  let left = objects;
  while (route) {
    const m = path.match(route.re);
    if (m) return { route, m };
    const refused = route;
    left = left.filter((o) => routeOfId(table, o.id) !== refused);
    route = best(table, left, path);
  }
  for (const r of table) {
    if (!r.prefix) continue;
    const m = path.match(r.re);
    if (m) return { route: r, m };
  }
  return null;
}

/** react-router's match for an address, settled */
export function pick(table: LegacyRoute[], objects: RouteObject[], path: string): Picked | null {
  return settle(table, objects, best(table, objects, path), path);
}
