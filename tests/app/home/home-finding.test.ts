// Home, finding things and the Practice page: Home's Continue button, the week's days and the Today card, the
// problem of the day, how long a session lasts, search, All pages, the remembered Courses filter, choosing the tab
// bar's tabs, the study timer, test prep, and a new learner's welcome. (Reading a worksheet from a picture needs a
// real canvas, and the tour finds its stops by layout: tests/e2e/scenarios/home/practice-from-a-picture.e2e.ts and
// site-tour.e2e.ts.)
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';
import { answerCurrent, hasSession, next, session } from '../helpers/player.ts';

const S = STORE;
const ULLEN = 'procademy.ullen.v1';

describe('Home for a learner who has practiced', () => {
  beforeAll(async () => {
    S.reset();
    S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12', enrolled: ['math-7'] });
    S.setSkill('math7.add-negatives', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
    S.touchRecent('math7.add-negatives');
    S.get().days[S.dayShift(S.today(), -1)] = { q: 9, right: 7, pts: 90 };
    await go('#/');
  });
  const today = () => page().getByRole('region', { name: 'Today' });

  test('home: one Continue button picks up the last skill', () => {
    const cont = main().querySelector('#home-go');
    expect(cont).toHaveTextContent(/Continue/);
    expect(cont).toHaveAttribute('href', '#/practice/math7.add-negatives');
  });

  test('home: a day of the week, tapped, says what was done', async () => {
    const days = within(page().getByRole('list', { name: 'The last 7 days' })).getAllByRole('button');
    await user.click(days[5]!); // yesterday
    const detail = document.getElementById(days[5]!.getAttribute('aria-controls')!);
    expect(detail).toBeVisible();
    expect(detail).toHaveTextContent(/9 questions, 7 right/);
  });

  test('home: What is this? explains the streak', async () => {
    const what = within(today()).getAllByRole('button', { name: 'What is this?' })[0]!;
    expect(what).toHaveAttribute('data-whatis', 'streak');
    await user.click(what);
    const said = document.getElementById(what.getAttribute('aria-controls')!);
    expect(said).toBeVisible();
    expect(said).toHaveTextContent(/streak saver/);
  });

  test('home: the problem of the day, five minutes, something new, the mastered tile and the minutes left', () => {
    expect(main().querySelectorAll('.today-list li')).toHaveLength(3);
    expect(within(today()).getByRole('link', { name: '5 minutes' })).toHaveAttribute('href', '#/unlimited/quick');
    expect(within(main().querySelector<HTMLElement>('.today-new')!).getByRole('link')).toBeInTheDocument();
    expect(page().getByRole('link', { name: /skills mastered/ })).toHaveAttribute('href', '#/mastered');
    expect(page().getByRole('button', { name: /^Daily goal/ })).toHaveTextContent(/about \d+ min left/);
  });
});

describe('the problem of the day', () => {
  beforeAll(() => go('#/unlimited/day'));

  test('problem of the day: one question at your level, the same all day', () => {
    expect(session().seed).toBe('pod:' + S.today());
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Problem of the day/);
  });

  test('problem of the day: answering it marks it done', async () => {
    await answerCurrent(true);
    await waitFor(() => expect(S.get().profile.pod).toBe(S.today()));
  });

  test('problem of the day: after one question it ends with the summary', async () => {
    await next();
    await waitFor(() => expect(document.querySelector('.summary')).toBeInTheDocument());
  });
});

describe('how long a session lasts, and the Practice page', () => {
  test('session length: a limit of 10 questions shows what is left', async () => {
    localStorage.setItem(ULLEN, 'q10');
    await go('#/unlimited/skill/math7.circles');
    await waitFor(() => expect(main().querySelector('.ul-limit')).toBeInTheDocument());
    expect(main().querySelector('.ul-limit')).toHaveTextContent(/0 of 10/);
    localStorage.removeItem(ULLEN);
  });

  const length = () => within(page().getByRole('radiogroup', { name: 'How long do you want to practice?' }));

  test('practice page: five minutes, weak skills, a session length and today’s count', async () => {
    await go('#/unlimited');
    expect(length().getByRole('radio', { name: '5 minutes' })).toHaveAttribute('data-v', 'm5');
    expect(page().getByRole('link', { name: /^Five minutes/ })).toHaveAttribute('href', '#/unlimited/quick');
    expect(page().getAllByRole('link', { name: /^Mix my weak skills/ })[0]).toHaveAttribute('href', '#/unlimited/weak');
    expect(page().getByTitle('Questions answered today, in every kind of practice')).toBeInTheDocument();
  });

  test('session length: chosen once, it is kept', async () => {
    await user.click(length().getByRole('radio', { name: '5 minutes' }));
    expect(localStorage.getItem(ULLEN)).toBe('m5');
    localStorage.removeItem(ULLEN);
  });

  test('worksheet: numbered questions are split one by one', () => {
    expect(UNLIMITED.splitQuestions('Homework\n1. -7 + 4\n2. 2x + 5 = 17\n3) 3/4 + 1/6')).toHaveLength(3);
  });
});

describe('search', () => {
  test('search: a question finds its skills', async () => {
    await go('#/search/' + encodeURIComponent('how do I find the slope?'));
    expect(main().querySelector('.skills')).toHaveTextContent(/Slope/);
  });

  test('search: a typo is corrected', async () => {
    await go('#/search/fracions');
    expect(main()).toHaveTextContent(/Showing results for/);
    expect(main().querySelectorAll('.skills li').length).toBeGreaterThan(3);
  });

  test('search: a word still being typed is left alone', () => {
    const views = VIEWS as typeof VIEWS & { fixQuery(q: string): { q: string } };
    expect(views.fixQuery('fract').q).toBe('fract');
  });
});

describe('pages: all pages, mastered skills, breadcrumbs, the remembered Courses filter', () => {
  test('all pages: every page in one place', async () => {
    await go('#/sitemap');
    expect(main().querySelectorAll('.sm-group').length).toBeGreaterThanOrEqual(5);
    expect(main().querySelector('a[href="#/timer"]')).toBeInTheDocument();
  });

  test('mastered skills: a page of their own', async () => {
    await go('#/mastered');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Mastered skills/);
  });

  test('breadcrumbs: a tool shows the way back to Tools', async () => {
    await go('#/calc');
    expect(page().getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent(/Tools/);
  });

  test('courses: the last filter chosen is remembered', async () => {
    await go('#/courses/Elementary');
    await go('#/');
    await go('#/courses');
    expect(page().getByRole('tab', { selected: true })).toHaveTextContent(/Elementary/);
  });

  test('courses: choosing All on the page shows all', async () => {
    await go('#/courses/High%20school');
    await go('#/courses');
    expect(page().getByRole('tab', { selected: true })).toHaveTextContent(/All/);
    localStorage.removeItem('procademy.ui.courses');
  });
});

describe('the tab bar’s middle three can be chosen', () => {
  const tabbar = () => document.querySelector<HTMLElement>('nav.tabbar')!;
  const sheet = () => within(document.getElementById('more-sheet')!);
  async function pickTabs(off: string, on: string) {
    // More stays open after Save, so it is opened only when it is shut
    if (document.getElementById('more-sheet')!.hidden)
      await user.click(within(tabbar()).getByRole('button', { name: 'More' }));
    await user.click(sheet().getByRole('button', { name: 'Choose the tabs at the bottom' }));
    await user.click(sheet().getByRole('checkbox', { name: off }));
    await user.click(sheet().getByRole('checkbox', { name: on }));
    await user.click(sheet().getByRole('button', { name: 'Save' }));
  }
  const tabs = () => [...tabbar().querySelectorAll<HTMLElement>('a')].map((a) => a.dataset.nav).join();

  test('tabs: the three middle tabs can be chosen, and the rest move to More', async () => {
    await pickTabs('Courses', 'Tools');
    expect(tabs()).toBe('home,unlimited,tutor,tools');
    expect(document.querySelector('#more-sheet a[href="#/courses"]')).toBeInTheDocument();
  });

  test('tabs: and changed back', async () => {
    await pickTabs('Tools', 'Courses');
    expect(tabs()).toBe('home,unlimited,courses,tutor');
  });
});

describe('the study timer', () => {
  const chip = () => document.getElementById('timer-chip')!;

  test('timer: while it runs, the time left shows at the top', async () => {
    await go('#/timer');
    await user.click(page().getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(chip()).not.toHaveAttribute('hidden'), { timeout: 3000 });
    expect(chip()).toHaveTextContent(/Focus 2[45]:\d\d/);
  });

  test('timer: reset puts it away', async () => {
    await user.click(page().getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(chip()).toHaveAttribute('hidden'), { timeout: 3000 });
    localStorage.removeItem('procademy.timer.v1');
  });
});

describe('the test checklist, and practice for the test', () => {
  beforeAll(async () => {
    S.setProfile({ prep: { book: 'cc2', ch: 3, date: S.dayShift(S.today(), 4), done: {}, tests: [] } });
    await go('#/prep/cc2/3');
  });

  test('test prep: a checklist for before the test', () => {
    expect(main().querySelectorAll('.prep-check li')).toHaveLength(7);
  });

  test('test prep: a ticked item is kept', async () => {
    await user.click(page().getByRole('checkbox', { name: /Pack a pencil/ }));
    expect((S.get().profile.prep as { check?: Record<string, boolean> }).check?.bag).toBe(true);
    // counted among the checklist's own items only, not the plan's topic choices in the edit form
    expect(main().querySelector('#check-count')).toHaveTextContent(/ of 7$/);
  });

  test('practice for my test: the chapter’s skills', async () => {
    await go('#/unlimited/test');
    expect((session().cpm as { chapter?: number } | undefined)?.chapter).toBe(3);
  });
});

// the tour that follows finds its stops by where they are on screen: tests/e2e/scenarios/home/site-tour.e2e.ts
describe('a new learner: the plan as soon as a grade is chosen, one question to try', () => {
  beforeAll(async () => {
    S.reset();
    await go('#/');
    await user.click(page().getByRole('button', { name: 'Set up Procademy' }));
  });

  test('welcome: the plan for the week shows as soon as a grade is chosen', async () => {
    await user.click(page().getByRole('radio', { name: '7th grade' }));
    const plan = main().querySelector('#wl-plan');
    expect(plan).toBeVisible();
    expect(plan).toHaveTextContent(/7th grade math/);
  });

  test('welcome: one question to try', async () => {
    await user.click(page().getByRole('button', { name: 'Try one question' }));
    await waitFor(() => expect(location.hash).toMatch(/^#\/unlimited\/sample\//));
    await waitFor(() => expect(hasSession()).toBe(true));
  });
});
