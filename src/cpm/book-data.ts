import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook, CpmChapter, CpmLesson } from '../core/types.ts';
import { COACH } from '../practice/coach.ts';
import { WORDS } from '../practice/words.ts';

export const CPM_EBOOK = 'https://ebooks.cpm.org/';
export const bookHref = (book: CpmBook) => `#/cpm/${book.id}`;
export const bookSaveId = (book: CpmBook) => `cpm:${book.id}`;
export const bookSearchText = (book: CpmBook) => ACADEMY.normText(`${book.title} ${book.short} cpm ${book.band}`);
export const lessonHref = (book: CpmBook, lesson: CpmLesson) => `${bookHref(book)}/${lesson.id}`;
export const lessonPracticeHref = (book: CpmBook, lesson: CpmLesson) => `#/cpm-practice/${book.id}/${lesson.id}`;
export const chapterPracticeHref = (book: CpmBook, chapter: CpmChapter) => `#/cpm-practice/${book.id}/ch/${chapter.n}`;
export const homeworkHref = (book: CpmBook, lesson: CpmLesson) =>
  `${book.homework}/chapter/${lesson.chapter}/lesson/${lesson.id}`;
export const lessonName = (lesson: CpmLesson) =>
  lesson.title ? `${lesson.id} ${lesson.title}` : `Lesson ${lesson.id}`;
export const allLessons = (book: CpmBook) => book.chapters.flatMap((chapter) => chapter.lessons);
export const hasPractice = (lesson: CpmLesson) => lesson.skills.some((id) => ACADEMY.skills[id]);
export const practiced = (lesson: CpmLesson) =>
  lesson.skills.some((id) => ACADEMY.skills[id] && (STORE.get().skills[id]?.tries ?? 0) > 0);

/** Match a section or lesson number across books, with the learner's grade first. */
export function numberedLessons(query: string, grade: number | null) {
  const number = query
    .toLowerCase()
    .replace(/lesson|les\.?/g, '')
    .trim()
    .replace(/[\s,-]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  if (!/^\d+(\.\d+){1,2}$/.test(number)) return [];
  const section = number.split('.').length === 2;
  return ACADEMY.cpm
    .flatMap((book) =>
      allLessons(book)
        .filter((lesson) => lesson.id === number || (section && lesson.id.startsWith(`${number}.`)))
        .map((lesson) => ({ book, lesson })),
    )
    .sort((a, b) => Number(b.book.grade === grade) - Number(a.book.grade === grade))
    .slice(0, 8);
}

export function nextBookLesson(book: CpmBook, classLesson: string | undefined) {
  const lessons = allLessons(book);
  const current = lessons.find((lesson) => lesson.id === classLesson);
  return (
    current ??
    lessons.find((lesson) => lesson.skills.some((id) => ACADEMY.skills[id] && STORE.skill(id).level < 3)) ??
    lessons[0]
  );
}

export function neighbours(book: CpmBook, lesson: CpmLesson) {
  const lessons = allLessons(book);
  const index = lessons.indexOf(lesson);
  return { prev: lessons[index - 1], next: lessons[index + 1] };
}

/** Advance from the chosen starting lesson at the learner's pace, counting only weekdays. */
export function advanceClassLesson() {
  const current = STORE.get().profile.cpm;
  if (!current?.pace || !current.since || !current.from) return;
  const book = ACADEMY.cpmById(current.book);
  if (!book) return;
  const lessons = allLessons(book);
  const start = lessons.findIndex((lesson) => lesson.id === current.from);
  if (start < 0) return;

  let days = 0;
  for (
    let day = STORE.dayShift(current.since, 1), count = 0;
    day <= STORE.today() && count < 400;
    day = STORE.dayShift(day, 1), count++
  ) {
    const weekday = new Date(day + 'T12:00').getDay();
    if (weekday > 0 && weekday < 6) days++;
  }
  const next = lessons[Math.min(lessons.length - 1, start + Math.floor(days * current.pace))];
  if (next && next.id !== current.lesson) STORE.setProfile({ cpm: { ...current, lesson: next.id } });
}

export function leftInChapter(book: CpmBook, chapter: CpmChapter, lesson: CpmLesson) {
  const left = chapter.lessons.length - 1 - chapter.lessons.indexOf(lesson);
  const prep = STORE.get().profile.prep;
  const date =
    prep && prep.book === book.id && Number(prep.ch) === chapter.n && prep.date && prep.date >= STORE.today()
      ? new Date(prep.date + 'T12:00').toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      : '';
  const suffix = date ? ` (${date})` : '';
  return left > 0
    ? `${left} ${left === 1 ? 'lesson' : 'lessons'} left in chapter ${chapter.n}, then the chapter test${suffix}`
    : `The last lesson of chapter ${chapter.n}: the chapter test is next${suffix}`;
}

export function bookStats(book: CpmBook) {
  const lessons = allLessons(book);
  const ids = ACADEMY.cpmSkills(lessons);
  return { lessons: lessons.length, linked: lessons.filter(hasPractice).length, ids, m: ENGINE.mastery(ids) };
}

/** Match every word, including words from the chapter and from linked skills. */
export function matches(book: CpmBook, query: string) {
  const words = ACADEMY.normText(query).split(' ').filter(Boolean);
  if (!words.length) return null;
  const hits: { ch: CpmChapter; l: CpmLesson }[] = [];
  for (const ch of book.chapters) {
    for (const l of ch.lessons) {
      const hay = ACADEMY.normText(
        [l.id, l.title, l.topic, ch.title, ...l.skills.map((id) => COACH.text(ACADEMY.skills[id]?.title))].join(' '),
      );
      if (words.every((word) => hay.includes(word))) hits.push({ ch, l });
    }
  }
  return hits;
}

export function chapterWords(chapter: CpmChapter) {
  const text =
    ' ' +
    ACADEMY.normText(
      chapter.lessons
        .flatMap((lesson) => [
          lesson.title,
          lesson.topic,
          ...lesson.skills.map((id) => {
            const skill = ACADEMY.skills[id];
            return skill ? COACH.text(skill.title) + ' ' + COACH.text(skill.learn) : '';
          }),
        ])
        .join(' '),
    ) +
    ' ';
  return WORDS.LIST.filter((word) =>
    [word.term, ...word.also].some((name) => {
      const key = ACADEMY.normText(name);
      return key.length > 2 && text.includes(' ' + key + ' ');
    }),
  )
    .sort((a, b) => a.term.localeCompare(b.term))
    .slice(0, 30);
}
