import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook, CpmChapter, CpmLesson } from '../core/types.ts';
import { COACH } from '../practice/coach.ts';
import { WORDS } from '../practice/words.ts';

export const CPM_EBOOK = 'https://ebooks.cpm.org/';
export const bookHref = (book: CpmBook) => `#/cpm/${book.id}`;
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
