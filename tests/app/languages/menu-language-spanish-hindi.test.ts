// Menus and buttons in Spanish or Hindi, while lessons, questions and a learner's own notes stay as written.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, returningLearner } from '../helpers/index.ts';

const S = STORE;
/** the phone's tab bar (jsdom has no CSS, so it is in the page beside the header's menu) */
const tabbar = () => within(document.querySelector<HTMLElement>('nav.tabbar')!);

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ grade: 7, enrolled: ['math-7'] });
});
afterAll(() => {
  S.setProfile({ lang: 'en' });
  LANG.set('en');
});

test('language: interface words and phrases with numbers are translated; anything else is left alone', () => {
  expect(LANG.tr('Home', 'es')).toBe('Inicio');
  expect(LANG.tr('Home', 'hi')).toBe('होम');
  expect(LANG.tr('Unit 3', 'es')).toBe('Unidad 3');
  expect(LANG.tr('This week: 2 of 5 days', 'hi')).toBe('इस सप्ताह: 5 में से 2 दिन');
  expect(LANG.tr('Adding negative numbers', 'es')).toBeNull();
});

describe('in Spanish', () => {
  beforeAll(() => {
    S.setNote('math7.add-negatives', 'Start');
    S.setProfile({ lang: 'es' });
    LANG.set('es');
  });

  test('language: Spanish menus, tab bar and buttons', async () => {
    await go('#/skill/math7.add-negatives');
    expect(tabbar().getByRole('link', { name: 'Inicio' })).toHaveAttribute('data-nav', 'home');
    expect(tabbar().getByRole('button', { name: 'Más' })).toHaveAttribute('id', 'tab-more');
    expect(main()).toHaveTextContent(/Practicar · 7 preguntas/);
    expect(main()).toHaveTextContent(/Más formas de practicar/);
  });

  test('language: the lesson, its title and a learner’s own note stay exactly as written', () => {
    expect(main().querySelector('#note')).toHaveValue('Start');
    expect(page().getByRole('heading', { level: 1 })).toHaveTextContent(/Adding negative numbers/);
    const lesson = main().querySelector('.learn');
    expect(lesson).toBeInTheDocument();
    expect(lesson!.querySelector('[lang="es"]')).toBeNull();
  });

  test('language: the player’s buttons, marked with their language for screen readers', async () => {
    await go('#/practice/math7.add-negatives');
    expect(page().getByRole('button', { name: 'Comprobar' })).toHaveAttribute('lang', 'es');
  });
});

test('language: Hindi works the same way', async () => {
  S.setProfile({ lang: 'hi' });
  LANG.set('hi');
  await go('#/');
  expect(main().querySelector('.today-card h2')).toHaveTextContent(/आज/);
});
