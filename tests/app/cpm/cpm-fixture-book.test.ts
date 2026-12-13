// CPM pages with a small book of the test's own, so the checks don't depend on the real data: the books page and
// its search, a book's chapters, lessons and filters, a lesson page and the class lesson, lesson and chapter
// practice, search, and a book that isn't there.
import { beforeAll, describe, expect, test } from 'vitest';
import { answerCurrent, sessionOf } from '../practice/answer-question.ts';
import { go, main, page, text, typeInto, user } from '../helpers.ts';

const A = ACADEMY,
  S = STORE;

/** a lesson's row on a book page */
const row = (id: string) => main().querySelector<HTMLElement>(`li[data-lesson="${id}"]`)!;

beforeAll(() => {
  S.reset();
  A.cpmBook({
    id: 'zz',
    title: 'Test Book',
    short: 'Test',
    band: 'Middle school',
    grade: 7,
    icon: 'TB',
    hue: 100,
    homework: 'https://homework.cpm.org/category/CC/textbook/zz',
    chapters: [
      {
        n: 1,
        title: 'Integers',
        lessons: [
          {
            id: '1.1.1',
            title: 'Adding Integers',
            topic: 'Adding positive and negative numbers on a number line.',
            skills: ['math7.add-negatives', 'math7.sub-negatives'],
          },
          {
            id: '1.1.2',
            title: null,
            topic: 'Distance between numbers using absolute value.',
            skills: ['math7.abs-distance', 'no.such-skill'],
          },
          {
            id: '1.2.1',
            title: 'Investigating Shapes',
            topic: 'An investigation with no Procademy practice yet.',
            skills: [],
          },
        ],
      },
      {
        n: 2,
        title: 'Circles',
        lessons: [
          {
            id: '2.1.1',
            title: 'Circle Measures',
            topic: 'Area and circumference of circles using 3.14.',
            skills: ['math7.circles'],
          },
        ],
      },
    ],
  });
});

describe('the books page', () => {
  test('cpm: the books page lists a book', async () => {
    const m = await go('#/cpm');
    expect(text(m)).toContain('Test Book');
    expect(m.querySelector('.course-card')).not.toBeNull();
  });

  test('cpm: searching across books finds the lesson by topic', async () => {
    await typeInto(page().getByRole('searchbox', { name: 'Find a lesson' }), 'circumference');
    const hits = [...main().querySelectorAll('#cpm-results li[data-lesson]')];
    expect(hits.some((li) => text(li).includes('Circle Measures'))).toBe(true);
    expect(main().querySelector('#cpm-books')).toHaveAttribute('hidden');
  });
});

describe('a book page', () => {
  test('cpm: a book shows its chapters and lessons', async () => {
    const m = await go('#/cpm/zz');
    expect(m.querySelectorAll('details.chapter')).toHaveLength(2);
    expect(m.querySelectorAll('li[data-lesson]')).toHaveLength(4);
  });

  test('cpm: an untitled lesson shows its number; unknown skills are ignored', () => {
    expect(row('1.1.2')).toHaveTextContent('Lesson 1.1.2');
    expect(row('1.1.2').querySelector('.cpm-levels')!.children).toHaveLength(1);
  });

  test('cpm: a lesson without practice still offers the tutor', () => {
    expect(row('1.2.1').querySelector('a.btn.primary')).toBeNull();
    expect(row('1.2.1').querySelector('.tutor-ask')).not.toBeNull();
  });

  test('cpm: each lesson links to its CPM homework help', () => {
    expect(
      row('1.1.1').querySelector('a[href="https://homework.cpm.org/category/CC/textbook/zz/chapter/1/lesson/1.1.1"]'),
    ).not.toBeNull();
  });

  test('cpm: "only lessons with practice" filters live', async () => {
    await user.click(page().getByRole('checkbox', { name: 'Only lessons with practice' }));
    expect(row('1.2.1').hidden).toBe(true);
    expect(row('1.1.1').hidden).toBe(false);
  });

  test('cpm: the lesson filter matches topics', async () => {
    await typeInto(page().getByRole('searchbox', { name: 'Filter lessons' }), 'absolute');
    expect(row('1.1.2').hidden).toBe(false);
    expect(row('1.1.1').hidden).toBe(true);
  });
});

describe('a lesson page and the class lesson', () => {
  test('cpm: a lesson page lists its skills', async () => {
    const m = await go('#/cpm/zz/1.1.1');
    expect(text(m)).toContain('Adding Integers');
    expect(m.querySelectorAll('.skills li')).toHaveLength(2);
  });

  test('cpm: "I’m on this lesson" is saved', async () => {
    await user.click(page().getByRole('button', { name: 'Mark as my class lesson' }));
    expect(S.get().profile.cpm).toBeTruthy();
    expect(S.get().profile.cpm!.lesson).toBe('1.1.1');
    expect(main().querySelector('#in-class')).toHaveTextContent('In class now');
  });

  test('cpm: the home page shows the class lesson', async () => {
    const m = await go('#/');
    expect(text(m)).toContain('In class now');
    expect(text(m)).toContain('Adding Integers');
  });

  test('cpm: the book marks the class lesson and offers a jump to it', async () => {
    const m = await go('#/cpm/zz');
    expect(m.querySelector('li.here[data-lesson="1.1.1"]')).not.toBeNull();
    expect(page().getByRole('button', { name: /^Go to my lesson/ })).toBeInTheDocument();
  });
});

describe('lesson and chapter practice', () => {
  test('cpm: lesson practice mixes only that lesson’s skills', async () => {
    const m = await go('#/cpm-practice/zz/1.1.1');
    const s = sessionOf(m);
    expect(s.kind).toBe('mix');
    for (const it of s.items) expect(['math7.add-negatives', 'math7.sub-negatives']).toContain(it.skillId);
    expect(s.items).toHaveLength(7);
  });

  test('cpm: a perfect lesson set lifts its skills to Familiar', async () => {
    for (let i = 0; i < 7; i++) {
      await answerCurrent(main(), true);
      await user.click(page().getByRole('button', { name: /^(Next question|Finish)$/ }));
    }
    expect(text(main().querySelector('.summary .score'))).toBe('7 / 7');
    expect(S.skill('math7.add-negatives').level).toBe(2);
    expect(S.skill('math7.sub-negatives').level).toBe(2);
  });

  test('cpm: the summary offers the next lesson', () => {
    expect(text(main()), text(main().querySelector('.summary .btn-row'))).toContain('Next: Lesson 1.1.2');
  });

  test('cpm: chapter practice uses the chapter’s skills', async () => {
    const m = await go('#/cpm-practice/zz/ch/2');
    for (const it of sessionOf(m).items) expect(it.skillId).toBe('math7.circles');
  });

  test('cpm: practising a lesson with no skills goes to the lesson page', async () => {
    location.hash = '#/cpm-practice/zz/1.2.1';
    await expect.poll(() => location.hash).toBe('#/cpm/zz/1.2.1');
  });
});

describe('search and a book that is not there', () => {
  test('search: finds CPM lessons too', async () => {
    const m = await go('#/search/circumference');
    expect(text(m)).toContain('CPM lessons');
    expect(text(m)).toContain('Circle Measures');
  });

  test('cpm: an unknown book is a friendly not-found', async () => {
    const m = await go('#/cpm/nope');
    expect(text(m)).toContain('Not here');
  });
});
