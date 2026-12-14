// The search page (groups with counts, Show more, the learner's level, filters kept for next time, topics for the
// grade with nothing typed) and the header's search box (recent searches cleared, suggestions, Did you mean, voice).
// The arrow keys through the results need layout (only results on screen are stepped through): see
// tests/e2e/scenarios/layout/search-and-going-back.e2e.ts.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { header, seventhGrader } from '../helpers/navigation.ts';

const QS = () => QUICKSEARCH!;

beforeAll(seventhGrader);
afterAll(() => {
  for (const k of ['procademy.searches.v1', 'procademy.ui.searchfilter']) localStorage.removeItem(k);
});

describe('the search page', () => {
  const skills = () => main().querySelector<HTMLElement>('[data-group="skills"]')!;
  const tools = () => main().querySelector<HTMLElement>('[data-group="tools"]')!;
  /** the filter chips: a group named Show */
  const filters = () => within(page().getByRole('group', { name: 'Show' }));

  test('search page: groups with counts, a few of each at first', async () => {
    await go('#/search/fractions');
    expect(skills()).toBeInTheDocument();
    expect(within(skills()).getByRole('heading', { level: 2 })).toHaveTextContent(/Skills \d+/);
    expect(skills().querySelector('[data-more][hidden]')).toBeInTheDocument();
    expect(within(skills()).getByRole('button', { name: /^Show \d+ more$/ })).toBeInTheDocument();
    expect(text(page().getByRole('group', { name: 'Show' }))).toMatch(/All \d+/);
  });

  test('search page: each skill shows the learner’s level', () => {
    expect(text(skills().querySelector('.skills .sub'))).toMatch(
      /(Not started|Attempted|Familiar|Proficient|Mastered) · /,
    );
  });

  test('search page: Show more shows the rest', async () => {
    await user.click(within(skills()).getByRole('button', { name: /^Show \d+ more$/ }));
    expect(skills().querySelector('[data-more][hidden]')).not.toBeInTheDocument();
  });

  test('search page: a filter shows one kind of result', async () => {
    await user.click(filters().getByRole('button', { name: /^Tools \d+/ }));
    expect(skills()).not.toBeVisible();
    expect(tools()).toBeVisible();
  });

  test('search page: the filter chosen is kept for the next search', async () => {
    await go('#/search/area');
    expect(filters().getByRole('button', { name: /^Tools \d+/ })).toHaveClass('on');
    expect(skills()).not.toBeVisible();
    await user.click(filters().getByRole('button', { name: /^All \d+/ }));
  });

  test('search page: with nothing typed, topics for the grade', async () => {
    await go('#/search/');
    expect(text(main())).toMatch(/Popular for 7th grade/);
    expect(page().getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
    localStorage.removeItem('procademy.ui.searchfilter');
  });
});

describe('the search box', () => {
  const box = () => header().getByRole('combobox', { name: 'Search skills, courses and tools' });
  const panel = () => header().getByRole('listbox', { name: 'Search results', hidden: true });
  /** the words of each choice in the panel */
  const choices = () => [...panel().querySelectorAll('.qs-opt b')].map((b) => b.textContent);

  test('search box: recent searches can be cleared', async () => {
    QS().remember('slope');
    await user.click(box());
    await typeInto(box(), '');
    await user.click(within(panel()).getByRole('option', { name: /Clear recent searches/ }));
    expect(QS().recent()).toHaveLength(0);
    expect(text(panel())).not.toMatch(/Recent searches/i);
  });

  test('search box: suggestions while typing, and each skill with its level', async () => {
    await typeInto(box(), 'fra');
    expect(text(panel())).toMatch(/Suggestions/i);
    expect(choices()).toContain('fractions');
    expect(panel().querySelector('.qs-opt .lvl')).toBeInTheDocument();
  });

  test('search box: Did you mean a course', async () => {
    await typeInto(box(), 'precalclus');
    expect(text(panel())).toMatch(/Did you mean/i);
    expect(choices()).toContain('Precalculus');
  });

  test('search box: voice search is offered where the browser can listen', async () => {
    await user.keyboard('{Escape}');
    expect(typeof QS().addMic).toBe('function');
  });
});
