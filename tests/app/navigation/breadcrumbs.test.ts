// Breadcrumbs: one line, first on every page but Home, from Home through the page's section, with Back to course on
// a skill and Copy link and Full screen on a tool; and the menu lighting the section a page belongs to.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main } from '../helpers/index.ts';
import { crumbs, seventhGrader } from '../helpers/navigation.ts';

beforeAll(seventhGrader);

describe('breadcrumbs', () => {
  test('breadcrumbs: first on the page, from Home through Courses, with Back to course', async () => {
    await go('#/skill/math7.add-negatives');
    const line = crumbs()!;
    expect(line).toBeInTheDocument();
    expect(main().firstElementChild).toBe(line);
    expect(line.textContent?.trim()).toMatch(/^Home/);
    expect(within(line).getByRole('link', { name: 'Courses' })).toHaveAttribute('href', '#/courses');
    expect(within(line).getByRole('link', { name: /Back to course/ })).toHaveAttribute('href', '#/course/math-7');
    expect(line.querySelector('[aria-current="page"]')).toBeInTheDocument();
  });

  test('breadcrumbs: a tool goes back through Tools, with Copy link and Full screen', async () => {
    await go('#/calc');
    const line = crumbs()!;
    expect(line).toBeInTheDocument();
    expect(within(line).getByRole('link', { name: 'Tools' })).toHaveAttribute('href', '#/tools');
    expect(within(line).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(within(line).getByRole('button', { name: 'Full screen' })).toBeInTheDocument();
  });

  test('breadcrumbs: a page’s own trail becomes the one line, through its section', async () => {
    await go('#/mastered');
    const line = crumbs()!;
    expect(line).toBeInTheDocument();
    expect(within(line).getByRole('link', { name: 'Progress' })).toHaveAttribute('href', '#/progress');
    expect(main().querySelectorAll('.crumbs')).toHaveLength(1);
  });

  test('breadcrumbs: none on Home', async () => {
    await go('#/');
    expect(crumbs()).not.toBeInTheDocument();
  });

  test('breadcrumbs: a page drawing itself again gets its line back; All pages lists tools by subject', async () => {
    await go('#/sitemap');
    await go('#/sitemap'); // the same address: the page draws itself again
    const line = crumbs()!;
    expect(line).toBeInTheDocument();
    expect(main().firstElementChild).toBe(line);
    expect(main().querySelector('.sm-tools .sm-group')).toBeInTheDocument();
  });
});

describe('the section lit for pages inside it', () => {
  /** the menu's link to a section (the header's menu, and the phone's tab bar) */
  const lit = (bar: string, nav: string) => document.querySelector(`${bar} a.active[data-nav="${nav}"]`);

  test('menu: the report lights Progress (and More on a phone)', async () => {
    await go('#/report');
    expect(lit('.nav', 'progress')).toBeInTheDocument();
    expect(document.getElementById('tab-more')).toHaveClass('active');
  });

  test('tab bar: a unit lights Courses; CPM practice, the warm-up and Updates belong to their sections', async () => {
    await go('#/unit/math-7/negatives-add');
    expect(lit('.tabbar', 'courses')).toBeInTheDocument();
    expect(APP.sectionOf?.('/cpm-practice/cc2/3.1.2')).toBe('cpm');
    expect(APP.sectionOf?.('/warmup')).toBe('unlimited');
    expect(APP.sectionOf?.('/new')).toBe('settings');
  });
});
