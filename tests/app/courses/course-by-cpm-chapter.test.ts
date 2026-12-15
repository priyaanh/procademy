// A course that follows a CPM book (Integrated Math 1, 2 and 3) shows its skill map by unit or by CPM chapter, with
// each lesson numbered as in class (1.1.1, 1.1.2…). The choice is kept for each course, and a learner whose class
// uses the book sees the chapters first.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { CPM_BOOK_FOR } from '../../../src/core/course-data.ts';
import { go, main, page, returningLearner, user } from '../helpers/index.ts';

const S = STORE;
/** the course page drawn afresh, as a learner coming back to it */
const reopen = async (hash: string) => {
  await go('#/settings');
  return go(hash);
};
const choice = () => page().getByRole('radiogroup', { name: 'Show the course' });
const byChapter = () => main().querySelector<HTMLElement>('.sm-by-cpm')!;
const byUnit = () => main().querySelector<HTMLElement>('.sm-by-unit')!;

describe('a course by CPM chapter', () => {
  beforeAll(() => {
    S.reset();
    returningLearner();
    try {
      localStorage.removeItem('procademy.courseview.v1');
    } catch {
      /* none kept */
    }
  });

  test('every course that follows a book, and the book, exist', () => {
    for (const [course, book] of Object.entries(CPM_BOOK_FOR)) {
      expect(ACADEMY.courseById(course), course).toBeTruthy();
      expect(ACADEMY.cpmById(book), book).toBeTruthy();
    }
  });

  test('by unit at first; By CPM chapter shows the chapters, each lesson numbered as in class', async () => {
    await reopen('#/course/int-2');
    expect(within(choice()).getByRole('radio', { name: 'By unit' })).toHaveAttribute('aria-checked', 'true');
    expect(byChapter()).not.toBeVisible();
    await user.click(within(choice()).getByRole('radio', { name: 'By CPM chapter' }));
    expect(byUnit()).not.toBeVisible();
    expect(within(byChapter()).getByText('Exploring Algebraic and Geometric Relationships')).toBeVisible();
    const first = within(byChapter()).getAllByRole('link', { name: '1.1.1' })[0]!;
    expect(first).toHaveAttribute('href', '#/cpm/int2/1.1.1');
    expect(within(byChapter()).getByRole('link', { name: 'Practice all of chapter 1' })).toHaveAttribute(
      'href',
      '#/cpm-practice/int2/ch/1',
    );
  });

  test('the choice is kept for that course, and the arrow keys switch it back', async () => {
    await reopen('#/course/int-2');
    const chapter = within(choice()).getByRole('radio', { name: 'By CPM chapter' });
    expect(chapter).toHaveAttribute('aria-checked', 'true');
    chapter.focus();
    await user.keyboard('{ArrowLeft}');
    expect(within(choice()).getByRole('radio', { name: 'By unit' })).toHaveFocus();
    expect(byChapter()).not.toBeVisible();
    await reopen('#/course/int-2');
    expect(within(choice()).getByRole('radio', { name: 'By unit' })).toHaveAttribute('aria-checked', 'true');
  });

  test('a learner whose class uses the book sees its chapters first on a course not chosen yet', async () => {
    S.setProfile({ enrolled: ['cpm:int3'] });
    await reopen('#/course/int-3');
    expect(within(choice()).getByRole('radio', { name: 'By CPM chapter' })).toHaveAttribute('aria-checked', 'true');
  });

  test('a course that follows no book has no choice', async () => {
    await reopen('#/course/algebra-1');
    expect(page().queryByRole('radiogroup', { name: 'Show the course' })).not.toBeInTheDocument();
  });
});
