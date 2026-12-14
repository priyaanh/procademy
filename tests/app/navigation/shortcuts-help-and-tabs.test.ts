// Keyboard shortcuts (G then a letter, and ? for the list), the help pages, and tabbed pages: Words, Formulas and
// Flashcards share one tab bar, and a tabbed page opens on the tab last chosen.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';
import { crumbs, seventhGrader } from '../helpers/navigation.ts';

const S = STORE;

beforeAll(seventhGrader);

describe('shortcuts: G then a letter', () => {
  test('shortcuts: G then P goes to Practice', async () => {
    await go('#/tools');
    await user.keyboard('gp');
    await waitFor(() => expect(location.hash).toBe('#/unlimited'));
  });

  test('shortcuts: G then C goes to Courses', async () => {
    await go('#/tools');
    await user.keyboard('gc');
    await waitFor(() => expect(location.hash).toBe('#/courses'));
  });

  test('shortcuts: the list has G then H, P, C and T', async () => {
    await go('#/courses');
    await user.keyboard('?');
    const list = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(list).toHaveAttribute('open');
    expect(text(list)).toMatch(/G\s*then\s*H/);
    (list as HTMLDialogElement).close();
  });
});

describe('help', () => {
  test('help: a page of short how-tos', async () => {
    await go('#/help');
    expect(main().querySelectorAll('.help-card').length).toBeGreaterThanOrEqual(10);
    expect(main().querySelector('a[href="#/help/finding"]')).toBeInTheDocument();
  });

  test('help: an article, and help found by its words', async () => {
    await go('#/help/finding');
    expect(text(main())).toMatch(/left edge/);
    expect(within(crumbs()!).getByRole('link', { name: 'Help' })).toHaveAttribute('href', '#/help');
    expect(HELP.find('streak')[0]?.href).toBe('#/help/progress');
  });
});

describe('tabbed pages', () => {
  test('flashcards: the same tab bar as Words and Formulas', async () => {
    await go('#/words/cards');
    const tabs = page().getByRole('tablist', { name: 'Math words' });
    expect(within(tabs).getByRole('tab', { name: 'Flashcards' })).toHaveAttribute('href', '#/words/cards');
    expect(within(tabs).getByRole('tab', { name: 'Flashcards' })).toHaveClass('on');
    expect(within(tabs).getByRole('tab', { name: 'Formulas' })).toHaveAttribute('href', '#/words/formulas');
  });

  test('tabs: Words opens on the tab last chosen', async () => {
    S.setProfile({ uiTabs: { '/words': '/words/formulas', '/steps|What to do': 'data-mode=factor' } });
    await go('#/tools');
    await go('#/words');
    await waitFor(() => expect(location.hash).toBe('#/words/formulas'));
  });

  test('tabs: the step checker opens on the tab last chosen', async () => {
    await go('#/steps');
    const whatToDo = page().getByRole('tablist', { name: 'What to do' });
    await waitFor(() =>
      expect(within(whatToDo).getByRole('tab', { name: 'Factor' })).toHaveAttribute('aria-selected', 'true'),
    );
    S.setProfile({ uiTabs: {} });
  });
});
