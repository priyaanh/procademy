import type { Ref } from 'react';
import { ACADEMY } from '../core/content.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook, CpmLesson } from '../core/types.ts';
import { homeworkHref, lessonHref, lessonName, lessonPracticeHref, practiced } from '../cpm/book-data.ts';
import { Button, Chip, Level } from '../ui/index.ts';

interface LessonRowProps {
  book: CpmBook;
  lesson: CpmLesson;
  current?: boolean;
  showBook?: boolean;
  hidden?: boolean;
  ref?: Ref<HTMLLIElement>;
}

/** A lesson in a chapter or in the CPM search results. */
export function LessonRow({ book, lesson, current, showBook, hidden, ref }: LessonRowProps) {
  const href = lessonHref(book, lesson);
  const skills = lesson.skills.filter((id) => ACADEMY.skills[id]);
  const done = practiced(lesson);
  const ask = `Explain CPM lesson ${lessonName(lesson)}: ${lesson.topic}`;
  return (
    <li className={current ? 'here' : ''} data-lesson={lesson.id} hidden={hidden} ref={ref}>
      <a className="cpm-num" href={href}>
        {lesson.id}
      </a>
      <div className="cpm-what">
        <a href={href}>
          <b>{lesson.title || `Lesson ${lesson.id}`}</b>
        </a>
        {current ? (
          <>
            {' '}
            <Chip tone="up">In class</Chip>
          </>
        ) : null}
        {showBook ? (
          <>
            {' '}
            <Chip>{book.short}</Chip>
          </>
        ) : skills.length ? (
          <>
            {' '}
            <span className={done ? 'chip lesson-done' : 'chip lesson-todo'}>
              {done ? 'Practiced' : 'Not practiced yet'}
            </span>
          </>
        ) : null}
        <div className="small muted">{lesson.topic}</div>
      </div>
      <div className="cpm-levels" role="img" aria-label="Skill levels">
        {skills.map((id) => (
          <Level key={id} level={STORE.get().skills[id]?.level ?? 0} />
        ))}
      </div>
      <div className="actions">
        {skills.length ? (
          <Button size="sm" variant="primary" href={lessonPracticeHref(book, lesson)}>
            Practice
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          className="tutor-ask"
          data-ask={ask}
          label={`Explain lesson ${lesson.id} with the tutor`}
          onClick={() => window.TUTORUI?.open({ ask })}
        >
          Explain
        </Button>
        <Button
          size="sm"
          variant="ghost"
          href={homeworkHref(book, lesson)}
          external
          label={`CPM homework help for lesson ${lesson.id}`}
        >
          Help ↗
        </Button>
      </div>
    </li>
  );
}
