// Look and finish: the tools that load when first opened, the blue shades, high contrast and the reading font in
// Settings, real prerequisites, CPM extras, Home's picks for the grade, the shortcuts list, the header's search
// button and the translated menus. The colors and fonts themselves need real CSS: they are checked in
// tests/e2e/scenarios/settings/look-and-finish.e2e.ts.
import { screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const html = document.documentElement;
/** a Settings control (its section starts closed, so found as the old suite pressed it) */
const option = (group: string, name: string) =>
  within(page().getByRole('radiogroup', { name: group, hidden: true })).getByRole('radio', { name, hidden: true });
const lookSwitch = (name: RegExp) => page().getByRole('checkbox', { name, hidden: true });

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, enrolled: ['math-7'] });
});

test('look: the tools that load when first opened are listed, and the suite has them all', () => {
  const lazy = APP.LAZY!;
  const globals = window as unknown as Record<string, unknown>;
  expect(Object.keys(lazy).length).toBeGreaterThanOrEqual(10);
  for (const g of Object.keys(lazy)) expect(globals[g], g).toBeTruthy();
  for (const [g, list] of Object.entries(lazy)) {
    expect(list.length, g).toBeGreaterThan(0);
    for (const get of list) expect(typeof get, g).toBe('function');
  }
  expect(lazy.CALC).toHaveLength(2);
  expect(String(lazy.CALC![0])).toMatch(/calc\.[jt]s/);
  expect(String(lazy.CALC![1])).toMatch(/calculator\.[jt]s/);
});

describe('one blue, four shades, high contrast', () => {
  test('look: and back', () => {
    S.setProfile({ blue: 'classic', contrast: 'high' });
    APP.applyPrefs();
    S.setProfile({ contrast: null });
    APP.applyPrefs();
    expect(html).not.toHaveAttribute('data-contrast');
  });

  test('look: Settings has the blue shades and high contrast; the reading font shows only with easier-to-read text', async () => {
    await go('#/settings');
    expect(option('Blue', 'Ocean')).toBeInTheDocument();
    expect(lookSwitch(/^High contrast/)).toBeInTheDocument();
    expect(page().queryByRole('radiogroup', { name: 'Reading font', hidden: true })).not.toBeInTheDocument();
  });

  test('look: choosing a shade in Settings applies it', async () => {
    await user.click(option('Blue', 'Sky'));
    expect(S.get().profile.blue).toBe('sky');
    expect(html).toHaveAttribute('data-blue', 'sky');
  });

  test('look: Reset to defaults puts the shade and font back too', async () => {
    // easier-to-read text with OpenDyslexic (the font itself is checked in the browser)
    await user.click(lookSwitch(/^Easier-to-read text/));
    await user.click(option('Reading font', 'OpenDyslexic'));
    expect(html).toHaveAttribute('data-font', 'dyslexic');
    await user.click(page().getByRole('button', { name: 'Reset to defaults', hidden: true }));
    expect(html).not.toHaveAttribute('data-font');
    expect(html).not.toHaveAttribute('data-blue');
    expect(S.get().profile.easyRead).toBeFalsy();
  });
});

describe('what to learn first', () => {
  test('prerequisites: every skill in the map exists, and each builds only on skills from the same grade or earlier', () => {
    const unknown = Object.entries(PREREQ.map).filter(
      ([id, pre]) =>
        !A.skills[id] || pre.some((p) => !A.skills[p] || A.whereIs(p)!.course.grade! > A.whereIs(id)!.course.grade!),
    );
    expect(Object.keys(PREREQ.map).length).toBeGreaterThan(100);
    expect(unknown.map((x) => x[0])).toEqual([]);
  });

  test('prerequisites: Good to know first lists what the skill really builds on', async () => {
    await go('#/skill/math7.two-step-equations');
    const pres = [...main().querySelectorAll('.before-this a')].map((a) => decodeURIComponent(a.getAttribute('href')!));
    expect(pres).toHaveLength(2);
    expect(pres.some((h) => /g6\.one-step-equations/.test(h))).toBe(true);
    expect(pres.some((h) => /math7\.add-negatives/.test(h))).toBe(true);
  });

  test('prerequisites: most direct first, and nothing for a skill not in the map', () => {
    expect(PREREQ.of('math7.two-step-equations')[0]).toBe('g6.one-step-equations');
    expect(PREREQ.of('not.a-skill')).toHaveLength(0);
  });
});

describe('CPM: practiced or not, the chapter’s words, homework hints, a printable summary', () => {
  test('cpm: each chapter says how many lessons were practiced, marks each lesson, and lists its math words', async () => {
    await go('#/cpm/cc2');
    expect(main().querySelector('.ch-meta')).toHaveTextContent(/of \d+ practiced/);
    expect(main().querySelector('.lesson-todo')).toBeInTheDocument();
    expect(main().querySelector('.ch-words .ch-word-list a[href^="#/words/"]')).toBeInTheDocument();
  });

  test('cpm: a lesson has homework hints from Procademy’s own examples, and a one-page summary to print', async () => {
    await go('#/cpm/cc2/3.1.2');
    expect(main().querySelectorAll('.hw-hint').length).toBeGreaterThanOrEqual(2);
    expect(main().querySelector('.hw-hint .hw-ex')).toBeInTheDocument();
    expect(main().querySelector('#lesson-print')).toBeInTheDocument();
  });
});

test('home: three picks for the learner’s grade', async () => {
  await go('#/');
  const picks = main().querySelector<HTMLElement>('.today-grade')!;
  expect(picks).toHaveTextContent(/For 7th grade:/);
  expect(
    within(picks)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href')),
  ).toContain('#/integers');
});

describe('the shortcuts panel and the phone search button', () => {
  test('shortcuts: ? opens the list of keyboard shortcuts', async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard('?');
    const kd = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(kd).toHaveAttribute('open');
    expect(kd).toHaveTextContent(/Keyboard shortcuts/);
    (kd as HTMLDialogElement).close();
  });

  test('header: the search button puts the cursor in search', async () => {
    const header = within(document.querySelector<HTMLElement>('header.top')!);
    await user.click(header.getByRole('button', { name: 'Search' }));
    expect(document.getElementById('search-input')).toHaveFocus();
    document.getElementById('search-input')!.blur();
  });
});

test('language: tools, the streak and chapters are translated', () => {
  expect(LANG.tr('Graphing calculator', 'es')).toBe('Calculadora gráfica');
  expect(LANG.tr('Streak 3', 'hi')).toBe('लगातार 3');
  expect(LANG.tr('Chapter 4', 'es')).toBe('Capítulo 4');
});
