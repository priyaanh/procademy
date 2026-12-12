import { useState, useSyncExternalStore } from 'react';
import { STORE } from '../core/store.ts';
import type { CpmBook } from '../core/types.ts';
import {
  bookHref,
  bookSaveId,
  bookSearchText,
  bookStats,
  lessonHref,
  lessonName,
  nextBookLesson,
} from '../cpm/book-data.ts';
import { courseStyle } from '../ui/card.tsx';
import {
  CourseArt,
  CourseBadge,
  CourseDragHandle,
  SaveCourseButton,
  type SavedCardOptions,
} from '../ui/course-card-parts.tsx';
import { Chip } from '../ui/index.ts';

export function CpmBookCard({ book, hidden, saved }: { book: CpmBook; hidden?: boolean; saved?: SavedCardOptions }) {
  const { plural } = VIEWS._h;
  const [stats] = useState(() => bookStats(book));
  const current = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.cpm);
  const classLesson = current?.book === book.id ? current.lesson : undefined;
  const next = saved ? nextBookLesson(book, classLesson) : undefined;
  const id = bookSaveId(book);
  return (
    <div
      className="card course-card"
      style={courseStyle(book.hue ?? 215)}
      data-band="cpm"
      data-filter={bookSearchText(book)}
      data-id={saved?.reorder ? id : undefined}
      hidden={hidden}
    >
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="course-head">
          <CourseBadge icon={book.icon} />
          <CourseArt id={book.id} />
        </span>
        <span className="card-tools">
          {saved?.reorder ? <CourseDragHandle title={book.title} /> : null}
          <SaveCourseButton id={id} title={book.title} onSaved={saved?.onSaved} />
        </span>
      </div>
      <h3>
        <a className="card-link" href={bookHref(book)}>
          {book.title}
        </a>
        {current?.book === book.id ? (
          <>
            {' '}
            <Chip tone="up">In class</Chip>
          </>
        ) : null}
      </h3>
      {saved ? null : (
        <p>
          {`${plural(book.chapters.length, 'chapter')} · ${plural(stats.lessons, 'lesson')} · practice for ${stats.linked} of them`}
        </p>
      )}
      <div className="row between small muted">
        <span>{saved ? plural(stats.lessons, 'lesson') : `${stats.ids.length} skills`}</span>
        <span>{`${stats.m.pct}% mastered`}</span>
      </div>
      <div className="pbar">
        <span style={{ width: `${stats.m.pct}%` }} />
      </div>
      {next ? (
        <a className="btn primary sm continue" href={lessonHref(book, next)}>{`Continue: ${lessonName(next)}`}</a>
      ) : null}
    </div>
  );
}
