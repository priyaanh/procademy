// The Courses page by subject: a chip for each subject that has courses, test prep and contests together, a New
// chip for a week, a drawing on the newest courses, and about how long each course takes.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { courseLearner, forget } from '../helpers/courses.ts';
import { go, page, text, user } from '../helpers/index.ts';

const A = ACADEMY;
const sat = A.courseById('sat-act')!,
  wasAdded = sat.added;

/** the course cards on screen, and the ones the filter has not hidden */
const cards = () => [...document.querySelectorAll<HTMLElement>('#main .course-card')];
const shownCards = () => cards().filter((c) => !c.hidden);
/** the row of subject chips, and one chip by its name */
const subjects = () => within(page().getByRole('group', { name: 'Subject' }));
const subject = (name: string) => subjects().getByRole('button', { name });

beforeAll(() => {
  courseLearner();
  sat.added = STORE.today();
});

afterAll(() => {
  sat.added = wasAdded;
  forget('procademy.ui.subject');
});

describe('the subject chips', () => {
  test('courses: a subject filter with only the subjects that have courses', async () => {
    await go('#/courses');
    const ids = subjects()
      .getAllByRole('button')
      .map((b) => b.dataset.subject);
    expect(ids.join()).toBe('all,math,prep,money,coding,science,music,languages');
  });

  test('courses: the algebra and integrated courses stay together, with Hindi in Languages', async () => {
    const titles = shownCards().map((card) => text(card.querySelector('h3')));
    const algebra = titles.indexOf('Algebra 1');
    expect(titles.slice(algebra, algebra + 5)).toEqual([
      'Algebra 1',
      'Algebra 2',
      'Integrated Math 1',
      'Integrated Math 2',
      'Integrated Math 3',
    ]);
    expect(within(shownCards()[algebra + 1]!).getByText('Grade 10')).toBeVisible();
    await user.click(subject('Languages'));
    expect(shownCards().map((card) => text(card.querySelector('h3')))).toEqual(['Hindi for beginners']);
  });

  test('courses: choosing a subject shows just its courses', async () => {
    await user.click(subject('Coding and logic'));
    expect(shownCards().map((c) => text(c.querySelector('h3')))).toEqual(['Coding and logic']);
    expect(localStorage.getItem('procademy.ui.subject')).toBe('coding');
    expect(document.getElementById('rec-course')).toHaveAttribute('hidden');
  });

  test('courses: test prep and contests are grouped together', async () => {
    await user.click(subject('Test prep and contests'));
    for (const c of shownCards()) expect(c.dataset.area).toBe('prep');
    expect(document.querySelector('#main .band-section[data-band="area-prep"]')).toBeVisible();
  });
});

describe('the New chip', () => {
  test('courses: a course added this week wears a New chip', async () => {
    await user.click(subject('All subjects'));
    const satCard = cards().find((c) => c.dataset.area === 'prep' && /SAT/.test(text(c)));
    expect(satCard).toBeTruthy();
    expect(within(satCard!).getByText('New')).toHaveClass('new-chip');
    // one New chip, never two
    expect(document.querySelector('#main .course-card .new-chip ~ .chip + .chip.new-chip')).toBeNull();
  });

  test('courses: after a week the New chip goes', async () => {
    sat.added = '2020-01-01';
    await go('#/courses/all');
    expect(cards().some((c) => c.querySelector('.new-chip') && /SAT/.test(text(c)))).toBe(false);
    sat.added = wasAdded;
  });
});

describe('what each card shows', () => {
  test('courses: the four newest courses have drawings', () => {
    const art = (VIEWS._h as unknown as { courseArt(id: string): string }).courseArt;
    for (const id of ['sat-act', 'competition-math', 'personal-finance', 'coding-logic'])
      expect(art(id), id).toMatch(/<svg class="course-art"/);
  });

  test('courses: each card says about how long the course takes', () => {
    const courseCards = cards().filter((c) => c.dataset.area);
    expect(courseCards.length).toBeGreaterThan(0);
    for (const c of courseCards)
      expect(text(c.querySelector('.row.between.small')), text(c.querySelector('h3'))).toMatch(
        /about \d+ (minutes|hours?)|all done/,
      );
  });

  test('courses: #/courses/coding opens on a subject', async () => {
    await go('#/courses/coding');
    expect(shownCards()).toHaveLength(1);
    expect(subject('Coding and logic')).toHaveAttribute('aria-pressed', 'true');
    await user.click(subject('All subjects'));
    forget('procademy.ui.subject');
  });
});

describe('finding and resuming courses', () => {
  const search = () => page().getByRole('searchbox', { name: 'Find a course' });
  const titles = () => shownCards().map((card) => text(card.querySelector('h3')));

  test('exact grade uses the course grade and composes with subject and search', async () => {
    await go('#/courses/High%20school');
    const grade = page().getByRole('combobox', { name: 'Grade' });
    await user.selectOptions(grade, '10');
    expect(titles()).toContain('Algebra 2');
    expect(titles()).not.toContain('Algebra 1');
    await user.click(subject('Math'));
    await user.type(search(), 'algebra');
    expect(titles()).toContain('Algebra 2');
    for (const card of shownCards()) expect(within(card).getByText('Grade 10')).toBeVisible();
    await user.selectOptions(grade, '0');
    expect(shownCards()).toHaveLength(0);
    await user.click(subject('All subjects'));
    await user.click(page().getByRole('button', { name: 'Show all grades' }));
    expect(titles()).toContain('Algebra 1');
  });

  test('the classroom abbreviations return the same courses as the full name', async () => {
    await go('#/courses/all');
    for (const n of [1, 2, 3]) {
      await user.clear(search());
      await user.type(search(), `Integrated Math ${n}`);
      const full = titles();
      expect(full).toContain(`Integrated Math ${n}`);
      for (const query of [`IM${n}`, `im ${n}`]) {
        await user.clear(search());
        await user.type(search(), query);
        expect(titles()).toEqual(full);
      }
    }
  });

  test('a learner can broaden a subject search without retyping it', async () => {
    await go('#/courses/math');
    await user.type(search(), 'Hindi');
    expect(shownCards()).toHaveLength(0);
    await user.click(page().getByRole('button', { name: 'Search all subjects for “Hindi”' }));
    expect(search()).toHaveValue('Hindi');
    expect(titles()).toContain('Hindi for beginners');
  });

  test('Continue opens the next skill in the last practiced course ahead of a saved course', async () => {
    const course = A.courseById('algebra-2')!;
    const [first, second] = ENGINE.courseOrder(course);
    STORE.setSkill(first!, { level: 3 });
    STORE.get().log.unshift({ kind: 'practice', course: course.id, skill: first, t: Date.now(), total: 6, right: 6 });
    await go('#/courses/all');
    const rec = within(document.getElementById('rec-course')!);
    expect(rec.getByRole('heading')).toHaveTextContent('Algebra 2');
    expect(rec.getByText(/next:/)).toHaveTextContent(VIEWS._h.plain(A.skills[second!]!.title));
    expect(rec.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', VIEWS._h.practiceHref(second!));
  });
});
