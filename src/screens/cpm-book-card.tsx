import { useState, useSyncExternalStore } from 'react';
import { STORE } from '../core/store.ts';
import type { CpmBook } from '../core/types.ts';
import { bookHref, bookSaveId, bookSearchText, bookStats } from '../cpm/book-data.ts';
import { courseStyle } from '../ui/card.tsx';
import { CourseArt, CourseBadge, SaveCourseButton } from '../ui/course-card-parts.tsx';
import { Chip } from '../ui/index.ts';

export function CpmBookCard({ book, hidden }: { book: CpmBook; hidden?: boolean }) {
  const { plural } = VIEWS._h;
  const [stats] = useState(() => bookStats(book));
  const classBook = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.cpm?.book);
  return (
    <div
      className="card course-card"
      style={courseStyle(book.hue ?? 215)}
      data-band="cpm"
      data-filter={bookSearchText(book)}
      hidden={hidden}
    >
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="course-head">
          <CourseBadge icon={book.icon} />
          <CourseArt id={book.id} />
        </span>
        <span className="card-tools">
          <SaveCourseButton id={bookSaveId(book)} title={book.title} />
        </span>
      </div>
      <h3>
        <a className="card-link" href={bookHref(book)}>
          {book.title}
        </a>
        {classBook === book.id ? (
          <>
            {' '}
            <Chip tone="up">In class</Chip>
          </>
        ) : null}
      </h3>
      <p>
        {`${plural(book.chapters.length, 'chapter')} · ${plural(stats.lessons, 'lesson')} · practice for ${stats.linked} of them`}
      </p>
      <div className="row between small muted">
        <span>{`${stats.ids.length} skills`}</span>
        <span>{`${stats.m.pct}% mastered`}</span>
      </div>
      <div className="pbar">
        <span style={{ width: `${stats.m.pct}%` }} />
      </div>
    </div>
  );
}
