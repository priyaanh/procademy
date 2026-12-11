import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook, CpmChapter, CpmLesson } from '../core/types.ts';
import {
  advanceClassLesson,
  homeworkHref,
  leftInChapter,
  lessonHref,
  lessonName,
  lessonPracticeHref,
  neighbours,
} from '../cpm/book-data.ts';
import { courseStyle } from '../ui/card.tsx';
import { Button, ButtonRow, Segmented, toast } from '../ui/index.ts';
import { LessonNotes, LessonPractice, type LessonSkill, lessonSkills } from './cpm-lesson-content.tsx';
import { LessonPrintButton } from './cpm-lesson-print.tsx';
import { NotFound } from './not-found.tsx';

interface LessonLocation {
  book: CpmBook;
  chapter: CpmChapter;
  lesson: CpmLesson;
}

const PACE_OPTIONS = [
  { value: '0', label: 'Off' },
  { value: '1', label: 'Every school day' },
  { value: '0.5', label: 'Every other school day' },
];

function ClassPace({ book, chapter, lesson, pace }: LessonLocation & { pace: number }) {
  return (
    <div className="cpm-pace">
      <span className="small muted">{`${leftInChapter(book, chapter, lesson)}. Move ahead by itself:`}</span>
      <Segmented
        label="Move the class lesson ahead by itself"
        options={PACE_OPTIONS}
        value={String(pace)}
        onChange={(value) => {
          const pace = Number(value);
          const selection = { book: book.id, lesson: lesson.id };
          STORE.setProfile({
            cpm: pace ? { ...selection, pace, from: lesson.id, since: STORE.today() } : selection,
          });
          toast(pace ? 'Your class lesson will move ahead by itself.' : 'Your class lesson stays where it is.');
        }}
      />
    </div>
  );
}

function LessonHero({ book, chapter, lesson, skills }: LessonLocation & { skills: LessonSkill[] }) {
  const selected = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.cpm);
  const current = selected?.book === book.id && selected.lesson === lesson.id;
  const classLabel = current ? 'In class now' : 'Mark as my class lesson';
  const localizedClassLabel = window.LANG?.tr(classLabel);
  const ask = `Explain CPM lesson ${lessonName(lesson)} to me step by step: ${lesson.topic}`;
  const tools = VIEWS._h.toolSuggestions('', `${lesson.title ?? ''} ${lesson.topic}`);
  return (
    <div className="hero" style={courseStyle(book.hue ?? 215)}>
      <div className="small muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em' }}>
        {`Lesson ${lesson.id} · ${book.short}`}
      </div>
      <h1>{lesson.title || `Lesson ${lesson.id}`}</h1>
      <p>{lesson.topic}</p>
      <ButtonRow>
        {skills.length ? (
          <Button variant="primary" href={lessonPracticeHref(book, lesson)}>
            {`Practice this lesson · ${ENGINE.PRACTICE_N} questions`}
          </Button>
        ) : null}
        <Button variant="ghost" className="tutor-ask" data-ask={ask} onClick={() => window.TUTORUI?.open({ ask })}>
          Explain this lesson
        </Button>
        <Button href={homeworkHref(book, lesson)} external>
          CPM homework help ↗
        </Button>
        {skills.length ? (
          <>
            <Button variant="ghost" href={`#/worksheet/lesson/${book.id}/${encodeURIComponent(lesson.id)}`}>
              Print a worksheet
            </Button>
            <LessonPrintButton book={book} chapter={chapter} lesson={lesson} skills={skills} />
          </>
        ) : null}
        {tools.map(([href, label]) => (
          <Button key={href} variant="ghost" href={href}>
            {label}
          </Button>
        ))}
        <Button
          id="in-class"
          variant={current ? 'default' : 'ghost'}
          onClick={() => {
            STORE.setProfile({ cpm: current ? null : { book: book.id, lesson: lesson.id } });
            toast(current ? 'Your class lesson was cleared.' : `Lesson ${lesson.id} is now shown on your home page.`);
          }}
        >
          {localizedClassLabel ? <span lang={LANG.get()}>{localizedClassLabel}</span> : classLabel}
        </Button>
      </ButtonRow>
      {current ? <ClassPace book={book} chapter={chapter} lesson={lesson} pace={Number(selected.pace || 0)} /> : null}
    </div>
  );
}

function Lesson({ book, chapter, lesson }: LessonLocation) {
  const [skills] = useState(() => lessonSkills(lesson));
  const { prev, next } = neighbours(book, lesson);
  useLayoutEffect(advanceClassLesson, []);
  // The frame clears tutor context as it changes pages, before this effect runs.
  useEffect(() => {
    const titles = skills.map(({ skill }) => VIEWS._h.plain(skill.title));
    const practice = titles.length ? ` Skills practiced: ${titles.join(', ')}.` : '';
    VIEWS._h.tutorCtx({
      course: book.title,
      lesson: lessonName(lesson),
      notes: `${lesson.topic} Chapter ${chapter.n}: ${chapter.title}.${practice}`,
    });
  }, [book, chapter, lesson, skills]);
  return (
    <>
      <LessonHero book={book} chapter={chapter} lesson={lesson} skills={skills} />
      <LessonNotes lesson={lesson} skills={skills} />
      <LessonPractice skills={skills} />
      <div className="row between" style={{ marginTop: 16 }}>
        {prev ? (
          <Button size="sm" href={lessonHref(book, prev)}>
            {`← ${lessonName(prev)}`}
          </Button>
        ) : (
          <span />
        )}
        {next ? (
          <Button size="sm" href={lessonHref(book, next)}>
            {`${lessonName(next)} →`}
          </Button>
        ) : null}
      </div>
    </>
  );
}

export function CpmLessonScreen({ bookId, lessonId }: { bookId: string; lessonId: string }) {
  const found = ACADEMY.cpmLesson(bookId, lessonId);
  return found ? <Lesson key={`${bookId}/${lessonId}`} {...found} /> : <NotFound />;
}
