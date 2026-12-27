/* Every page of Procademy, as concrete addresses: home, courses, units, skills, CPM books and lessons, every
   tool and its pages, worksheets. Built from what the app has registered, so call it once the app and every
   tool have loaded. The phone-width sweep (tests/e2e/sweep) visits them all; the page snapshot (tests/parity) looks
   at one of each kind. */
'use strict';
// biome-ignore lint/correctness/noUnusedVariables: this file is a plain script, so the interface adds to the global Window
interface Window {
  PROCADEMY_ROUTES(): string[];
}
window.PROCADEMY_ROUTES = function () {
  const A = ACADEMY;
  const routes = [
    '#/geometry/sketch',
    '#/geometry/construct',
    '#/geometry/transform',
    '#/measure/units',
    '#/measure/scale',
    '#/chance/draw2',
    '#/chance/coindie',
    '#/',
    '#/courses',
    '#/courses/Elementary',
    '#/courses/Middle%20school',
    '#/courses/High%20school',
    '#/courses/cpm',
    '#/courses/saved',
    '#/progress',
    '#/settings',
    '#/new',
    '#/unlimited',
    '#/unlimited/all',
    '#/unlimited/course/math-7',
    '#/unlimited/chapter/cc2/3',
    '#/unlimited/mine',
    '#/search/fraction',
    '#/review',
    '#/cpm',
    '#/tutor',
    '#/tutor/new',
    '#/tutor/check',
  ];
  A.courses.forEach((c) => {
    routes.push('#/course/' + c.id);
    c.units.forEach((u) => routes.push('#/unit/' + c.id + '/' + u.id));
  });
  Object.keys(A.skills).forEach((id) => routes.push('#/skill/' + encodeURIComponent(id)));
  A.cpm.forEach((b) => {
    routes.push('#/cpm/' + b.id);
    b.chapters.forEach((ch) => ch.lessons.forEach((l) => routes.push('#/cpm/' + b.id + '/' + l.id)));
  });
  // the newer pages: today's practice, the graphing calculator (with sliders), and a worksheet for every unit and some lessons
  routes.push(
    '#/setup',
    '#/tiles',
    '#/tiles/compare',
    '#/tiles/eq/' + DRAW.encode('3x - 2 = x + 6'),
    '#/chance',
    '#/chance/dice',
    '#/chance/bag',
    '#/chance/coins2',
    '#/words',
    '#/words/cards',
    '#/words/absolute-value',
    '#/profile',
    '#/report',
    '#/vs/' +
      DRAW.encode(
        JSON.stringify({ k: 'p', id: 'math7.add-negatives', seed: 'abc12', score: 6, total: 7, name: 'Sam' }),
      ),
    '#/vs/' + DRAW.encode(JSON.stringify({ k: 's', id: 'times', secs: 60, seed: 'q9', score: 31 })),
    '#/vs/broken',
  );
  routes.push(
    '#/sprint',
    '#/steps',
    '#/steps/' + DRAW.encode('3(x - 4) = 2x + 5\n3x - 12 = 2x + 5\nx = 17\n-2x + 5 > 11\nx > -3'),
    '#/prep/cc2/3',
    '#/prep/int1/2',
  );
  SPRINT.DECKS.forEach((d) => routes.push('#/sprint/' + d.id));
  routes.push(
    '#/tools',
    '#/calc',
    '#/calc/' + encodeURIComponent('2 + 3 × (4 − 1)² − 1/3 + 1/7'),
    '#/calc/' + encodeURIComponent('100!'),
    '#/numbers',
    '#/numbers/84',
    '#/numbers/97',
    '#/numbers/360',
    '#/numbers/999999999989',
    '#/numbers/1048576',
    '#/numbers/12-18',
    '#/numbers/24-36-60',
    '#/numbers/1',
    '#/data',
    '#/data/' + DRAW.encode(JSON.stringify(DATA.EXAMPLES[1]![1])),
    '#/data/' + DRAW.encode(JSON.stringify(DATA.EXAMPLES[2]![1])),
    '#/data/' + DRAW.encode(JSON.stringify(DATA.EXAMPLES[3]![1])),
    '#/data/' + DRAW.encode(JSON.stringify(DATA.EXAMPLES[4]![1])), // pairs: a scatter plot and the line of best fit
  );
  routes.push(
    '#/puzzles',
    '#/puzzles/archive',
    '#/puzzles/target',
    '#/puzzles/cages',
    '#/puzzles/cross',
    '#/puzzles/three',
    '#/puzzles/duel',
    '#/leap/negatives',
    '#/leap/fractions',
    '#/leap/decimals',
    '#/sprint/add/race',
    '#/trophies',
    '#/map',
    '#/map/math-7',
    '#/league',
    '#/certificate/unit/math-7/negatives-add',
    '#/lab',
    '#/lab/density',
    '#/lab/circuit',
    '#/lab/motion',
    '#/lab/forces',
    '#/lab/energy',
    '#/lab/genetics',
    '#/lab/heating',
    '#/piano',
    '#/piano/cards',
    '#/metronome',
    '#/scouts',
    '#/calendar',
    '#/help/keyboard',
    '#/help/access',
    '#/help/trouble',
    '#/unlimited/courses',
    '#/unlimited/topics',
    '#/unlimited/pictures',
  ); // pages added in November's last rounds
  Object.keys(SHAPES.KINDS).forEach((k) => routes.push('#/shapes/' + k));
  routes.push(
    '#/shapes',
    '#/shapes/box/12_10_8_cm',
    '#/shapes/sides/3_4_8',
    '#/shapes/sides/2_2_2',
    '#/shapes/angle/250',
    '#/shapes/tri/9_4_140_ft',
    '#/shapes/cyl/0.5_1000',
    '#/shapes/frame/5_5_6_2',
  );
  Object.keys(PERCENT.MODES).forEach((k) => routes.push('#/percent/' + k));
  routes.push(
    '#/percent',
    '#/percent/interest/250000_7.5_40',
    '#/percent/of/250_1234.5',
    '#/percent/change/80_20',
    '#/percent/bill/1234.56_20_9.5_7',
    '#/leap',
    '#/leap/daily',
    '#/leap/25',
    '#/balance',
    '#/balance/daily',
    '#/balance/30',
  );
  Object.keys(FRACTIONS.OPS).forEach((k) => routes.push('#/fractions/' + k));
  routes.push(
    '#/fractions',
    '#/fractions/add/999-1000_1-999',
    '#/fractions/sub/1-8_7-8',
    '#/fractions/mul/1000_1000',
    '#/fractions/mul/7-13_11-12',
    '#/fractions/div/12_1-8',
    '#/fractions/div/0_1-2',
    '#/fractions/div/1-1000_1000',
    '#/fractions/compare/3-1-2_3.5',
    '#/fractions/simplify/0-5',
    '#/fractions/simplify/1-7',
    '#/fractions/add/bad_1-0',
  );
  Object.keys(INTEGERS.OPS).forEach((k) => routes.push('#/integers/' + k));
  routes.push(
    '#/integers',
    '#/integers/build',
    '#/integers/build/7',
    '#/integers/sub/-20_20',
    '#/integers/mul/-12_5',
    '#/integers/mul/-20_-3',
    '#/integers/div/-60_-1',
    '#/integers/div/7_-2',
    '#/integers/div/0_5',
    '#/integers/div/4_0',
    '#/integers/add/250_-1000',
    '#/integers/add/0_0',
    '#/integers/sub/1.5_2',
    '#/integers/nope/1_2',
  );
  A.courses.forEach((c) => routes.push('#/placement/' + c.id));
  routes.push('#/unlimited/find/fractions', '#/unlimited/find/slope', '#/notes', '#/family', '#/family/add/broken');
  routes.push(
    '#/daily',
    '#/graph',
    '#/graph/' + DRAW.encode('y = a(x - h)^2 + k\na = 1\nh = 2\nk = -3\nx^2 + y^2 < 16\ntriangle A(1,1) B(4,1) C(1,3)'),
  );
  // each worksheet with its own set code: a new sheet's code comes from Math.random once the worksheet has loaded,
  // and whatever else draws a random number while it loads would give a different sheet from run to run
  const SET = '?set=parity';
  A.courses.forEach((c) => c.units.forEach((u) => routes.push('#/worksheet/unit/' + c.id + '/' + u.id + SET)));
  A.cpm.forEach((b) =>
    b.chapters.slice(0, 2).forEach((ch) =>
      ch.lessons.slice(0, 2).forEach((l) => {
        if (l.skills.some((id) => A.skills[id]))
          routes.push('#/worksheet/lesson/' + b.id + '/' + encodeURIComponent(l.id) + SET);
      }),
    ),
  );
  // the pages a learner reaches from a skill, unit, course or book: the practice player, tests, challenges, timed
  // quizzes, boss levels, mixed practice for a CPM chapter or lesson (one or two of each kind, not every skill)
  A.courses.forEach((c) => {
    const u = c.units[0]!,
      first = c.units.flatMap((x) => x.skills).find((id) => A.skills[id])!;
    routes.push(
      '#/practice/' + encodeURIComponent(first),
      '#/test/' + c.id + '/' + u.id,
      '#/challenge/' + c.id,
      '#/mastery/' + c.id,
    );
  });
  ['math-7', 'algebra-1'].forEach((cid) => {
    const c = A.courseById(cid)!;
    routes.push('#/quiz/' + cid + '/' + c.units[0]!.id, '#/boss/' + cid + '/' + c.units[0]!.id);
  });
  routes.push(
    '#/speed/math7.add-negatives',
    '#/worksheet/skill/math7.add-negatives' + SET,
    '#/worksheet/skill/g3.equal-groups' + SET,
  );
  A.cpm.forEach((b) => {
    const ch = b.chapters[0]!,
      l = b.chapters.flatMap((x) => x.lessons).find((x) => x.skills.some((id) => A.skills[id]));
    routes.push('#/cpm-practice/' + b.id + '/ch/' + ch.n);
    if (l) routes.push('#/cpm-practice/' + b.id + '/' + encodeURIComponent(l.id));
  });
  routes.push('#/prep/cc2/3/prep', '#/prep/cc2/3/test', '#/prep/cc2/3/warmup');
  // tools and pages no list above reaches
  routes.push(
    '#/words/cards/hindi',
    '#/typing',
    '#/calendar/2026-10',
    '#/tiles/factor',
    '#/ratios',
    '#/money',
    '#/numbers/blocks',
    '#/numbers/blocks/347',
    '#/numbers/table',
    '#/geometry',
    '#/measure',
    '#/family/start',
    '#/family/privacy',
    '#/mastered',
    '#/sitemap',
    '#/feedback',
    '#/help',
    '#/timer',
    '#/weekly',
    '#/warmup',
    '#/summer',
    '#/ready',
    '#/leap/day/2026-10-14',
    '#/balance/day/2026-10-14',
    '#/league/not-a-real-code',
    '#/tutor/shared/not-a-real-code',
  );
  if (window.SCOUTS) routes.push('#/scouts/' + (SCOUTS.badges().length ? SCOUTS.badges()[0]!.id : 'r0')); // badge ids are r0, r1…
  return routes;
};
