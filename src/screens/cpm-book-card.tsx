import { useState, useSyncExternalStore } from 'react';
import { courseArtPaths } from '../core/course-art.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook } from '../core/types.ts';
import { bookHref, bookSaveId, bookSearchText, bookStats } from '../cpm/book-data.ts';
import { cx } from '../ui/button.tsx';
import { courseStyle } from '../ui/card.tsx';
import { Chip, toast } from '../ui/index.ts';

export function BookBadge({ icon = '', large = false }: { icon?: string; large?: boolean }) {
  const stack = /^([A-Z]{2,})(\d)$/.exec(icon);
  return (
    <span className={cx(large ? 'icon-big' : 'icon', 'mono', stack && 'stack')} aria-hidden="true">
      {stack ? (
        <>
          <span className="mono-top">{stack[1]}</span>
          <span className="mono-num">{stack[2]}</span>
        </>
      ) : (
        icon
      )}
    </span>
  );
}

export function SaveBookButton({ book, large = false }: { book: CpmBook; large?: boolean }) {
  const id = bookSaveId(book);
  const saved = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.enrolled.includes(id));
  const label = saved ? 'Saved' : 'Save';
  const translated = window.LANG?.tr(label);
  return (
    <button
      type="button"
      className={cx('save-btn', large && 'big', saved && 'on')}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${book.title} from your home page` : `Save ${book.title} to your home page`}
      lang={translated ? LANG.get() : undefined}
      onClick={() => {
        VIEWS._h.setSavedCourse(id, !saved);
        toast(saved ? 'Removed from your home page' : 'Saved to your home page');
      }}
    >
      {translated ?? label}
    </button>
  );
}

export function CpmBookCard({ book, hidden }: { book: CpmBook; hidden?: boolean }) {
  const { plural } = VIEWS._h;
  const [stats] = useState(() => bookStats(book));
  const classBook = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.cpm?.book);
  const art = courseArtPaths(book.id);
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
          <BookBadge icon={book.icon} />
          {art ? (
            <svg
              className="course-art"
              viewBox="0 0 64 40"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: art }}
            />
          ) : null}
        </span>
        <span className="card-tools">
          <SaveBookButton book={book} />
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
