// Home and Courses are separate pages: Courses lists every course and CPM book, filters them, and saves them;
// saved ones show on Home, where un-saving takes them off.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, returningLearner, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;

/** the main menu's link to a page (the header's menu: jsdom has no CSS to hide the phone's tab bar) */
const navLink = (name: string) =>
  within(
    within(document.querySelector<HTMLElement>('header.top')!).getByRole('navigation', { name: 'Main' }),
  ).getByRole('link', { name: new RegExp(`^${name}`) });

/** the course cards on screen, and the ones a filter has not hidden */
const cards = () => [...document.querySelectorAll<HTMLElement>('#main .course-card')];
const shownCards = () => cards().filter((c) => !c.hidden);
const cardFor = (title: string) => cards().find((c) => text(c).includes(title))!;

beforeAll(() => {
  returningLearner();
  S.get().profile.enrolled = [];
  S.save();
});

describe('with nothing saved', () => {
  test('home: with nothing saved, it says how to save courses', async () => {
    await go('#/');
    expect(main()).toHaveTextContent(/No saved courses yet/);
    expect(cards()).toHaveLength(0);
  });

  test('nav: Home is its own page', () => {
    expect(navLink('Home')).toHaveAttribute('aria-current', 'page');
    expect(navLink('Courses')).not.toHaveAttribute('aria-current');
  });
});

describe('the Courses page', () => {
  test('courses: the Courses page lists every course and CPM book', async () => {
    await go('#/courses');
    expect(navLink('Courses')).toHaveAttribute('aria-current', 'page');
    expect(cards()).toHaveLength(A.courses.length + A.cpm.length);
  });

  test('courses: ☆ Save on a card saves it without opening the course', async () => {
    await user.click(within(cardFor('7th grade math')).getByRole('button', { name: /^Save 7th grade math/ }));
    expect(S.get().profile.enrolled).toContain('math-7');
    expect(within(cardFor('7th grade math')).getByRole('button', { name: /^Remove 7th grade math/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(location.hash).toBe('#/courses');
  });

  test('courses: a CPM book can be saved too', async () => {
    await user.click(page().getByRole('button', { name: 'Save Core Connections, Course 2 to your home page' }));
    expect(S.get().profile.enrolled).toContain('cpm:cc2');
  });

  test('courses: the search box filters as you type', async () => {
    await typeInto(page().getByRole('searchbox', { name: 'Find a course' }), 'algebra');
    const titles = shownCards().map((c) => text(c.querySelector('h3')));
    expect(titles.length).toBeGreaterThanOrEqual(2);
    for (const t of titles) expect(t).toMatch(/algebra/i);
  });

  test('courses: the Elementary tab shows only elementary courses', async () => {
    await go('#/courses/Elementary');
    expect(page().getByRole('tab', { name: 'Elementary' })).toHaveAttribute('aria-selected', 'true');
    for (const c of shownCards()) expect(c.dataset.band).toBe('Elementary');
  });

  test('courses: the Saved tab shows the saved course and book', async () => {
    await go('#/courses/saved');
    expect(shownCards()).toHaveLength(2);
  });
});

describe('saved courses on Home', () => {
  test('home: saved courses show with a Continue button', async () => {
    await go('#/');
    expect(cards()).toHaveLength(2);
    for (const title of ['7th grade math', 'Core Connections, Course 2']) {
      expect(cardFor(title)).toBeTruthy();
      expect(within(cardFor(title)).getByRole('link', { name: /^Continue/ })).toBeInTheDocument();
    }
  });

  test('home: un-saving takes it off the home page', async () => {
    await user.click(
      within(cardFor('Core Connections, Course 2')).getByRole('button', {
        name: 'Remove Core Connections, Course 2 from your home page',
      }),
    );
    await expect.poll(() => cards().length).toBe(1);
    expect(S.get().profile.enrolled).not.toContain('cpm:cc2');
  });
});
