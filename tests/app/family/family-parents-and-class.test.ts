// Family and class, for parents and teachers: each learner's week in plain words, the note asking for help, parent
// controls (a time limit, the tutor off, chat titles), tests on the calendar, a next step assigned in one tap,
// flagged questions, a family goal with a second learner, class standings by nickname, a plan by week, class links
// that expire, answer keys, a family link for another parent, a poster, export, the getting-started and privacy
// pages, and choosing an avatar color for a new learner.
import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers.ts';
import { type SamHistory, samUsedProgress, seedSamHistory } from '../progress/seed-sam-history.ts';

const S = STORE;

/** what the page keeps for the tests: the last file saved, the links copied, the printed set */
type Hooks = {
  _assign: string | null;
  _download?: { name: string; text: string };
  _standings?: string;
  _plan?: string;
  _sheet?: { ids: string[]; n: number };
};
const F = FAMILY as typeof FAMILY & Hooks;

let h: SamHistory, me: string, riaId: string;
beforeAll(() => {
  // a saved file is handed to the browser as a blob link: Node's blob URLs can't read a jsdom Blob, so a stand-in
  // link (the page still keeps the file's words for the tests, as it does in a browser)
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:stand-in');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  h = seedSamHistory();
  samUsedProgress(h);
  me = LEARNERS.active();
});
afterAll(() => vi.restoreAllMocks());

/** the first learner's card (Sam, using Procademy now), and its panel for controls and tests */
const card0 = () => main().querySelector<HTMLElement>('.fam-card')!;
const panelForm = () => main().querySelector<HTMLFormElement>(`[data-fam-panel="${me}"] form`)!;
/** the code after #/family/add/ in a link */
const codeOf = (url: string) => url.split('#/family/add/')[1]!;
/** the skill boxes of a picker (each unit also has a box for the whole unit) */
const skillBoxes = (el: HTMLElement) =>
  within(el).getAllByRole('checkbox', { name: (name) => !/The whole unit/.test(name) });
/** the card that shares practice with a class */
const assignCard = () => main().querySelector<HTMLElement>('.fam-assign')!;

describe('each learner’s week, and the note asking for help', () => {
  test('family: each learner’s week in plain words, with next steps and how to help at home', async () => {
    await go('#/family');
    expect(card0().querySelector('.fam-high')).toHaveTextContent(/practiced on \d days?: \d+ questions/);
    expect(card0().querySelectorAll('.fam-steps li').length).toBeGreaterThanOrEqual(2);
    expect(card0().querySelectorAll('.fam-tips li').length).toBeGreaterThanOrEqual(2);
  });

  test('family: the tips fit the skills’ areas', () => {
    expect(FAMILY.helpTips([h.fracSkill], 2)[0]).toContain('quarter cups');
    expect(FAMILY.helpTips([], 2)).toHaveLength(1);
  });

  test('family: the note asking for help, and tutor use as counts', () => {
    expect(card0().querySelector('.fam-helpnote')).toHaveTextContent(/I don’t get this one/);
    expect(card0().querySelector('.fam-tutor')).toHaveTextContent(/2 questions in 1 chat/);
    expect(card0().querySelector('.fam-titles')).not.toBeInTheDocument();
  });

  test('family: a parent marks the note as read', async () => {
    await user.click(within(card0()).getByRole('button', { name: 'Mark as read' }));
    expect(S.get().profile.helpNote!.seen).toBe(true);
    expect(main().querySelector('.fam-helpnote')).not.toBeInTheDocument();
  });
});

describe('parent controls', () => {
  test('controls: a time limit, the tutor off, and chat titles a parent may see', async () => {
    await user.click(within(card0()).getByRole('button', { name: 'Parent controls' }));
    const form = within(panelForm());
    await user.selectOptions(form.getByRole('combobox', { name: /^Daily time limit/ }), '15');
    await user.click(form.getByRole('checkbox', { name: 'The tutor is on' }));
    await user.click(form.getByRole('checkbox', { name: 'Show tutor chat titles' }));
    await user.click(form.getByRole('button', { name: 'Save' }));
    expect(S.get().profile.limit).toBe(15);
    expect(S.get().profile.tutorOff).toBe(true);
    expect(document.documentElement).toHaveClass('tutor-off');
    expect(main().querySelector('.fam-titles')).toHaveTextContent(/Negative fractions/);
  });

  test('controls: with the tutor off, it doesn’t open', () => {
    TUTORUI.open({ ask: 'Help' });
    expect(document.querySelector('.toast')).toHaveTextContent(/turned the tutor off/);
  });

  test('controls: and its page says so', async () => {
    await go('#/tutor');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/The tutor is turned off/);
  });

  test('controls: past the time limit, a gentle note suggests a break, once a day', async () => {
    S.get().days[h.t0] = Object.assign(S.get().days[h.t0]!, { q: 30, sec: 16 * 60 });
    S.save();
    const note = document.getElementById('fam-break')!;
    expect(note).toBeInTheDocument();
    expect(note).toHaveTextContent(/Time for a break/);
    expect(S.get().profile.limitSaid).toBe(h.t0);
    await user.click(within(note).getByRole('button', { name: 'OK' }));
  });

  test('controls: the learner sees a note about them on Progress', async () => {
    await go('#/progress');
    expect(main().querySelector('.pr-private')).toHaveTextContent(/time limit of 15 minutes/);
    expect(main().querySelector('.pr-private')).toHaveTextContent(/tutor chats/);
  });

  test('controls: and back on', async () => {
    await go('#/family');
    await user.click(within(card0()).getByRole('button', { name: 'Parent controls' }));
    const form = within(panelForm());
    await user.selectOptions(form.getByRole('combobox', { name: /^Daily time limit/ }), '0');
    await user.click(form.getByRole('checkbox', { name: 'The tutor is on' }));
    await user.click(form.getByRole('checkbox', { name: 'Show tutor chat titles' }));
    await user.click(form.getByRole('button', { name: 'Save' }));
    expect(S.get().profile.tutorOff).toBeFalsy();
    expect(S.get().profile.limit).toBeFalsy();
    expect(document.documentElement).not.toHaveClass('tutor-off');
  });
});

describe('tests, next steps and flagged questions', () => {
  test('tests: a parent puts a test on the learner’s calendar, and in a calendar file', async () => {
    await user.click(within(card0()).getByRole('button', { name: 'Add a test' }));
    const form = within(panelForm());
    await typeInto(form.getByRole('textbox', { name: 'The test' }), 'Integers quiz');
    // a date box changes when a whole date is chosen
    fireEvent.change(form.getByLabelText('Date'), { target: { value: S.dayShift(h.t0, 4) } });
    await typeInto(form.getByRole('textbox', { name: 'From' }), 'Mom');
    for (const box of skillBoxes(panelForm()).slice(0, 2)) await user.click(box);
    await user.click(form.getByRole('button', { name: 'Add the test' }));
    const tst = S.get().profile.tests![0]!;
    await user.click(within(card0()).getByRole('button', { name: 'Add to calendar' }));
    expect(tst.name).toBe('Integers quiz');
    expect(tst.ids).toHaveLength(2);
    expect(main().querySelector('.fam-tests')).toHaveTextContent(/Integers quiz/);
    expect(F._download!.text).toMatch(/DTSTART;VALUE=DATE:\d{8}/);
  });

  test('tests: Progress shows how ready, with practice for it', async () => {
    await go('#/progress');
    const ready = main().querySelector<HTMLElement>('.pr-ready')!;
    expect(ready).toHaveTextContent(/Integers quiz/);
    expect(ready).toHaveTextContent(/added by Mom/);
    expect(ready.querySelector('a[href^="#/unlimited/set/"]')).toBeInTheDocument();
  });

  test('family: a next step assigns the practice in one tap', async () => {
    await go('#/family');
    const quick = within(card0()).getAllByRole('button', { name: 'Assign it' })[0]!;
    const qsid = JSON.parse(quick.dataset.famQuick!)[1];
    await user.click(quick);
    expect(S.get().profile.assigned![0]!.ids[0]).toBe(qsid);
  });

  test('flagged: a parent can see and clear them on the family card too', async () => {
    const flags = card0().querySelector<HTMLDetailsElement>('.fam-flags')!;
    flags.open = true; // the old suite opened the fold this way
    await user.click(within(flags).getByRole('button', { name: 'Clear' }));
    expect(S.get().profile.flagged).toHaveLength(0);
    expect(document.querySelector('.fam-flags')).not.toBeInTheDocument();
  });
});

describe('a second learner and the family goal', () => {
  test('family: a family goal of minutes together, and each learner with an avatar and a switch', async () => {
    riaId = await LEARNERS.add('Ria', { hue: 140 }, null);
    S.get().days[S.today()] = { q: 10, right: 8, pts: 0, sec: 600 };
    S.save();
    await LEARNERS.switchTo(me);
    await go('#/family');
    await user.selectOptions(page().getByRole('combobox', { name: /^Goal/ }), '60');
    expect(main().querySelector('.fam-goal-now')).toHaveTextContent(/of 60 minutes/);
    expect(main().querySelectorAll('.fam-stack > span')).toHaveLength(2);
    expect(page().getByRole('button', { name: 'Switch to Ria' })).toHaveAttribute('data-fam-switch', riaId);
    expect(main().querySelectorAll('.fam-av')).toHaveLength(2);
  });

  test('family: the goal shows on each learner’s Progress', async () => {
    await go('#/progress');
    expect(main().querySelector('.pr-family')).toHaveTextContent(/Family goal: \d+ of 60 minutes together/);
  });
});

describe('standings by nickname, for those who opted in', () => {
  let mine: NonNullable<ReturnType<typeof FAMILY.read>>;

  test('standings: a progress link carries a nickname only when the learner opts in with a good one', () => {
    S.setProfile({ standing: { on: true, nick: 'Fox' } });
    mine = FAMILY.read(codeOf(FAMILY.link()))!;
    S.setProfile({ standing: { on: true, nick: 'x' } });
    expect(mine.nick).toBe('Fox');
    expect(mine.rank).toBe(1);
    expect(FAMILY.summarize(S.get()).rank).toBeFalsy();
  });

  test('standings: the class ranked by nickname, only those who opted in', async () => {
    FAMILY.add(mine);
    FAMILY.add(Object.assign({}, mine, { id: 'owl12345', nick: 'Owl', week: { days: 3, q: 99, right: 90 } }));
    FAMILY.add(Object.assign({}, mine, { id: 'quiet123', nick: undefined, rank: undefined }));
    await go('#/family');
    const rows = main().querySelectorAll('.fam-st-list li');
    expect(rows).toHaveLength(2);
    expect(text(rows[0])).toMatch(/^1\s*Owl/);
  });

  test('standings: the class opens them by link, nicknames only', async () => {
    await user.click(page().getByRole('button', { name: 'Copy the standings link' }));
    await go('#/family/add/' + codeOf(F._standings!));
    expect(text(main())).toMatch(/Owl/);
    expect(text(main())).toMatch(/Fox/);
    expect(main().querySelector('.fam-st-list')).not.toHaveTextContent(/Sam/);
  });
});

describe('class links: a plan by week, links that expire, a fresh link, answer keys', () => {
  test('plan: a teacher’s plan by week opens on this week’s practice', async () => {
    await go('#/family');
    main().querySelector<HTMLDetailsElement>('.fam-plan')!.open = true;
    await user.click(page().getByRole('button', { name: 'Copy the plan link' }));
    await go('#/family/add/' + codeOf(F._plan!));
    const weeks = main().querySelectorAll<HTMLElement>('.fam-plan-view li');
    const now = [...weeks].find((li) => li.classList.contains('on'))!;
    expect(within(now).getByRole('link', { name: 'Start this week’s practice' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^#\/unlimited\/unit\/math-7\//),
    );
    expect(within(now).getByRole('link', { name: 'Start this week’s practice' })).toHaveClass('btn', 'primary');
    expect(weeks).toHaveLength(4);
  });

  test('class links: a link that stops working after a week', async () => {
    await go('#/family');
    await user.selectOptions(within(assignCard()).getByRole('combobox', { name: /^Links work for/ }), '7');
    await user.click(within(assignCard()).getByRole('button', { name: 'Copy the practice link' }));
    expect(F._assign).toContain('#/family/add/');
    const links: { kind: string; exp?: number }[] = JSON.parse(localStorage.getItem('procademy.family.v1')!).links;
    expect(links.some((l) => l.kind === 'go' && l.exp)).toBe(true);
  });

  test('class links: before then it opens the practice', async () => {
    await go('#/family/add/' + codeOf(F._assign!));
    await waitFor(() => expect(location.hash).toBe('#/unlimited/course/math-7'));
  });

  test('class links: after it, the link says it has expired', async () => {
    const link = {
      v: 1,
      k: 'go',
      t: Date.now() - 20 * 864e5,
      exp: Date.now() - 864e5,
      to: '#/unlimited/course/math-7',
    };
    await go('#/family/add/' + DRAW.encode(JSON.stringify(link)));
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/has expired/);
  });

  test('class links: a link to anywhere else is refused', async () => {
    await go(
      '#/family/add/' + DRAW.encode(JSON.stringify({ v: 1, k: 'go', t: Date.now(), to: 'https://example.com/' })),
    );
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/doesn’t work/);
    expect(location.hash.startsWith('#/family/add/')).toBe(true);
  });

  test('class links: a fresh link, any time', async () => {
    await go('#/family');
    const before = F._assign;
    const yours = main().querySelector<HTMLElement>('.fam-links')!;
    await user.click(within(yours).getAllByRole('button', { name: 'Make a fresh link' })[0]!);
    expect(F._assign).not.toBe(before);
    expect(F._assign).toContain('#/family/add/');
  });

  test('answer keys: a teacher prints a chosen set with its answer key', async () => {
    await user.selectOptions(within(assignCard()).getByRole('combobox', { name: /^Links work for/ }), '0');
    const pickset = main().querySelector<HTMLDetailsElement>('.fam-pickset')!;
    pickset.open = true;
    for (const box of skillBoxes(pickset).slice(0, 3)) await user.click(box);
    await user.click(within(pickset).getByRole('button', { name: 'Print with an answer key' }));
    const qs = main().querySelectorAll('.ws-q');
    expect(qs.length).toBeGreaterThanOrEqual(10);
    expect(main().querySelectorAll('.ws-key .ws-answers li')).toHaveLength(qs.length);
    expect(F._sheet!.ids).toHaveLength(3);
  });

  test('answer keys: and goes back to Family and class', async () => {
    await user.click(within(main().querySelector<HTMLElement>('.ws-controls')!).getAllByRole('link')[0]!);
    await waitFor(() => expect(main().querySelector('.fam-card')).toBeInTheDocument());
  });
});

describe('several parents, one view; a poster; every learner’s data saved', () => {
  test('family link: another parent sees everyone on this device', async () => {
    const famUrl = FAMILY.familyLink();
    localStorage.removeItem('procademy.family.v1');
    await go('#/family/add/' + codeOf(famUrl));
    expect(main().querySelectorAll('.fam-card')).toHaveLength(2);
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Add this family/);
  });

  test('family link: and adds them all', async () => {
    await user.click(page().getByRole('button', { name: 'Add all 2 to Family and class' }));
    expect(FAMILY.shared()).toHaveLength(2);
    expect(FAMILY.shared().some((x) => x.name === 'Ria')).toBe(true);
  });

  test('poster: everyone’s week on one printable page', async () => {
    await go('#/family');
    await user.click(page().getByRole('button', { name: 'Make the poster' }));
    expect(main().querySelectorAll('.fam-poster .fpo-tile')).toHaveLength(4);
    expect(
      within(main().querySelector<HTMLElement>('.fam-poster')!).getByRole('heading', { level: 1 }),
    ).toHaveTextContent(/Our practice this week/);
  });

  test('export: every learner’s data in one file, and a spreadsheet', async () => {
    await user.click(page().getByRole('button', { name: '← Family and class' }));
    await user.click(page().getByRole('button', { name: 'Save as a file' }));
    const ex = JSON.parse(F._download!.text);
    await user.click(page().getByRole('button', { name: 'Spreadsheet' }));
    expect(ex.app).toBe('procademy-family');
    expect(ex.learners).toHaveLength(2);
    expect(ex.learners.find((l: { id: string }) => l.id === me).data.profile.name).toBe('Sam');
    expect(ex.shared).toHaveLength(2);
    expect(F._download!.text).toMatch(/^Learner,Where,Grade/);
  });
});

describe('for parents: getting started, privacy, and learners with avatars', () => {
  const tabs = () => within(page().getByRole('navigation', { name: 'Family and class' }));

  test('parents: a getting-started page, with what’s done', async () => {
    await user.click(tabs().getByRole('button', { name: 'Getting started' }));
    expect(main().querySelectorAll('.fam-gstep')).toHaveLength(5);
    expect(main().querySelector('.fam-gstep.done')).toBeInTheDocument();
  });

  test('parents: a privacy explainer', async () => {
    await user.click(tabs().getByRole('button', { name: 'Privacy' }));
    expect(main().querySelectorAll('.fam-privacy section')).toHaveLength(6);
    expect(main().querySelector('a[href="privacy.html"]')).toBeInTheDocument();
    expect(main().querySelector('.pr-private')).toBeInTheDocument();
  });

  test('learners: an avatar color to choose, and how each learner is doing', async () => {
    LEARNERS.remove(riaId);
    await go('#/profile');
    await user.click(page().getByRole('button', { name: 'Add a learner' }));
    const hues = within(page().getByRole('group', { name: 'Avatar color' })).getAllByRole('radio');
    expect(hues).toHaveLength(8);
    expect(hues.some((r) => (r as HTMLInputElement).checked)).toBe(true);
    expect(main().querySelector('.learner.on')).toHaveTextContent(/current · practiced today/);
  });
});
