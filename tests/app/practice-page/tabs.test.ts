// The Practice page's tabs: For you, Courses, Topics and Pictures, all drawn and one shown, the address following
// the tab; and Back from a unit goes to the tab it was chosen on.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';
import { seventhGrader } from '../helpers/practice-page.ts';

/** the tab strip, a tab, and the panel a tab controls (jsdom names no hidden panel, so it is found from its tab) */
const tabs = () => within(page().getByRole('tablist', { name: 'Ways to practice' }));
const tab = (name: string) => tabs().getByRole('tab', { name });
const panel = (name: string) => document.getElementById(tab(name).getAttribute('aria-controls')!)!;

beforeAll(() => seventhGrader());

describe('the tabs', () => {
  test('practice tabs: For you, Courses, Topics and Pictures, one shown at a time', async () => {
    await go('#/unlimited');
    expect(tabs().getAllByRole('tab').map(text)).toEqual(['For you', 'Courses', 'Topics', 'Pictures']);
    expect(panel('For you')).toBeVisible();
    expect(panel('Courses')).not.toBeVisible();
    expect(
      within(panel('Courses')).getAllByRole('link', { name: 'Practice the whole course', hidden: true }).length,
    ).toBe(ACADEMY.courses.length);
    expect(
      within(panel('Pictures')).getByRole('region', { name: 'Questions like yours', hidden: true }),
    ).toBeInTheDocument();
    expect(within(panel('Topics')).getByRole('textbox', { name: 'Topic', hidden: true })).toBeInTheDocument();
  });

  test('practice tabs: a tab shows in place, and the address follows it', async () => {
    const drawn = main().querySelector('.unlimited');
    await user.click(tab('Courses'));
    expect(location.hash).toBe('#/unlimited/courses');
    expect(panel('Courses')).toBeVisible();
    expect(panel('For you')).not.toBeVisible();
    expect(tab('Courses')).toHaveAttribute('aria-selected', 'true');
    expect(main().querySelector('.unlimited')).toBe(drawn); // the same page, not drawn again
  });

  test('practice tabs: the arrow keys move between them', async () => {
    tab('Courses').focus();
    await user.keyboard('{ArrowRight}');
    expect(location.hash).toBe('#/unlimited/topics');
    expect(tab('Topics')).toHaveFocus();
  });

  test('practice tabs: a link opens on its tab', async () => {
    await go('#/unlimited/pictures');
    expect(panel('Pictures')).toBeVisible();
    expect(tab('Pictures')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Pictures')).toHaveClass('on');
  });

  test('practice tabs: Back from a unit goes to the Courses tab', async () => {
    await go(`#/unlimited/unit/math-7/${ACADEMY.courseById('math-7')!.units[0]!.id}`);
    expect(page().getByRole('link', { name: /Unlimited practice/ })).toHaveAttribute('href', '#/unlimited/courses');
  });
});
