import { type Ref, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ACADEMY } from '../core/content.ts';
import { ENGINE } from '../core/engine.ts';
import { STORE } from '../core/store.ts';
import type { CpmBook, CpmChapter } from '../core/types.ts';
import {
  advanceClassLesson,
  allLessons,
  bookStats,
  chapterPracticeHref,
  chapterWords,
  CPM_EBOOK,
  hasPractice,
  matches,
  practiced,
} from '../cpm/book-data.ts';
import { cx } from '../ui/button.tsx';
import { courseStyle } from '../ui/card.tsx';
import { Button, ButtonRow, ChipButton, SearchBox, toast } from '../ui/index.ts';
import { LessonRow } from './cpm-lesson-row.tsx';
import { NotFound } from './not-found.tsx';

function MasteryBar({
  mastery,
  skillCount,
  thin,
}: {
  mastery: ReturnType<typeof ENGINE.mastery>;
  skillCount: number;
  thin?: boolean;
}) {
  return (
    <div
      className={thin ? 'mbar thin' : 'mbar'}
      role="img"
      aria-label={`${mastery.points} of ${mastery.possible} mastery points`}
    >
      {[4, 3, 2, 1].map((level) => {
        const count = mastery.counts[level];
        return count ? (
          <span key={level} className={`m${level}`} style={{ width: `${(count / skillCount) * 100}%` }} />
        ) : null;
      })}
    </div>
  );
}

function BookBadge({ icon = '' }: { icon?: string }) {
  const stack = /^([A-Z]{2,})(\d)$/.exec(icon);
  return (
    <span className={cx('icon-big', 'mono', stack && 'stack')} aria-hidden="true">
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

function SaveBook({ book }: { book: CpmBook }) {
  const id = `cpm:${book.id}`;
  const saved = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.enrolled.includes(id));
  return (
    <button
      type="button"
      className={saved ? 'save-btn big on' : 'save-btn big'}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${book.title} from your home page` : `Save ${book.title} to your home page`}
      onClick={() => {
        STORE.enroll(id, !saved);
        toast(saved ? 'Removed from your home page' : 'Saved to your home page');
      }}
    >
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}

function BookHero({ book, lesson, onJump }: { book: CpmBook; lesson: string | null; onJump: () => void }) {
  const { fmt, plural } = VIEWS._h;
  const [stats] = useState(() => bookStats(book));
  return (
    <div className="hero" style={courseStyle(book.hue ?? 215)}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="row">
          <BookBadge icon={book.icon} />
          <div>
            <h1 style={{ margin: 0 }}>{book.title}</h1>
            <div className="muted">
              {`${plural(book.chapters.length, 'chapter')} · ${plural(stats.lessons, 'lesson')} · Procademy practice for ${stats.linked}`}
            </div>
          </div>
        </div>
        <SaveBook book={book} />
      </div>
      <div className="row between" style={{ marginTop: 12 }}>
        <b>{`Book mastery: ${stats.m.pct}%`}</b>
        <span className="muted small">
          {`${fmt(stats.m.points)} of ${fmt(stats.m.possible)} mastery points across ${plural(stats.ids.length, 'skill')}`}
        </span>
      </div>
      <MasteryBar mastery={stats.m} skillCount={stats.ids.length} />
      <ButtonRow>
        {lesson ? (
          <Button id="jump" size="sm" variant="primary" onClick={onJump}>
            {`Go to my lesson (${lesson})`}
          </Button>
        ) : null}
        <Button size="sm" href={book.homework} external>
          CPM homework help ↗
        </Button>
        <Button size="sm" href={CPM_EBOOK} external>
          Open the eBook ↗
        </Button>
      </ButtonRow>
    </div>
  );
}

interface ChapterProps {
  book: CpmBook;
  chapter: CpmChapter;
  classLesson: string | null;
  currentRow: Ref<HTMLLIElement>;
  open: boolean;
  visible: Set<string> | null;
  onToggle: (chapter: number, open: boolean) => void;
}

function Chapter({ book, chapter, classLesson, currentRow, open, visible, onToggle }: ChapterProps) {
  const { plural } = VIEWS._h;
  const [{ ids, mastery, total, done, words }] = useState(() => {
    const ids = ACADEMY.cpmSkills(chapter.lessons);
    const linked = chapter.lessons.filter(hasPractice);
    return {
      ids,
      mastery: ENGINE.mastery(ids),
      total: linked.length,
      done: linked.filter(practiced).length,
      words: chapterWords(chapter),
    };
  });
  const { n, title, lessons } = chapter;
  const summary =
    plural(lessons.length, 'lesson') +
    (total ? ` · ${done} of ${total} practiced` : '') +
    (ids.length ? ` · ${mastery.pct}%` : '');
  return (
    <details
      className="card chapter"
      open={open}
      hidden={visible !== null && !lessons.some(({ id }) => visible.has(id))}
      style={{ marginTop: 12 }}
      onToggle={(event) => {
        if (event.target === event.currentTarget && event.currentTarget.open !== open)
          onToggle(n, event.currentTarget.open);
      }}
    >
      <summary>
        <span className="ch-n">{`Chapter ${n}`}</span>
        <span className="ch-title">{title}</span>
        <span className="ch-meta small muted">{summary}</span>
      </summary>
      {ids.length ? (
        <div style={{ margin: '10px 0 4px' }}>
          <MasteryBar mastery={mastery} skillCount={ids.length} thin />
        </div>
      ) : null}
      <ul className="cpm-lessons">
        {lessons.map((lesson) => (
          <LessonRow
            key={lesson.id}
            book={book}
            lesson={lesson}
            current={classLesson === lesson.id}
            ref={classLesson === lesson.id ? currentRow : undefined}
            hidden={visible !== null && !visible.has(lesson.id)}
          />
        ))}
      </ul>
      {words.length ? (
        <details className="ch-words">
          <summary>
            {`Math words in chapter ${n} `}
            <span className="muted small">{`(${words.length})`}</span>
          </summary>
          <div className="ch-word-list">
            {words.map((word) => (
              <ChipButton key={word.id} href={`#/words/${word.id}`} title={word.def}>
                {word.term}
              </ChipButton>
            ))}
          </div>
        </details>
      ) : null}
      {ids.length ? (
        <ButtonRow>
          <Button size="sm" href={chapterPracticeHref(book, chapter)}>
            {`Practice all of chapter ${n}`}
          </Button>
          <Button size="sm" variant="ghost" href={`#/prep/${book.id}/${n}`}>
            Plan for the chapter test
          </Button>
          <span className="small muted">
            {`${plural(Math.min(10, Math.max(ids.length, 7)), 'question')} from ${plural(ids.length, 'skill')}`}
          </span>
        </ButtonRow>
      ) : null}
    </details>
  );
}

function Book({ book }: { book: CpmBook }) {
  const classLesson = useSyncExternalStore(STORE.onChange, () => {
    const cpm = STORE.get().profile.cpm;
    return cpm?.book === book.id ? cpm.lesson : null;
  });
  const classChapter = book.chapters.find((chapter) => chapter.lessons.some(({ id }) => id === classLesson));
  const [opened, setOpened] = useState<Set<number> | null>(null);
  const firstOpen = (classChapter ?? book.chapters[0])?.n;
  const openChapters = opened ?? new Set(firstOpen === undefined ? [] : [firstOpen]);
  const [allOpen, setAllOpen] = useState(false);
  const [visible, setVisible] = useState<Set<string> | null>(null);
  const [onlyPractice, setOnlyPractice] = useState(false);
  const find = useRef<HTMLInputElement>(null);
  const currentRow = useRef<HTMLLIElement>(null);

  useLayoutEffect(advanceClassLesson, []);
  // The shell clears the previous page's tutor context during its layout effect.
  useEffect(() => VIEWS._h.tutorCtx({ course: book.title }), [book]);

  function filter(query: string, practice: boolean) {
    const hits = matches(book, query.trim());
    const candidates = hits?.map(({ l }) => l) ?? allLessons(book);
    const filtered =
      hits || practice
        ? new Set(candidates.filter((lesson) => !practice || hasPractice(lesson)).map(({ id }) => id))
        : null;
    setOnlyPractice(practice);
    setVisible(filtered);
    if (filtered) {
      const shown = book.chapters.filter((chapter) => chapter.lessons.some(({ id }) => filtered.has(id)));
      setOpened(new Set(shown.map(({ n }) => n)));
    }
  }

  function toggleChapter(n: number, open: boolean) {
    setOpened((previous) => {
      const next = new Set(previous ?? openChapters);
      if (open) next.add(n);
      else next.delete(n);
      return next;
    });
  }

  return (
    <>
      <BookHero
        book={book}
        lesson={classChapter ? classLesson : null}
        onJump={() => {
          if (!classChapter) return;
          toggleChapter(classChapter.n, true);
          requestAnimationFrame(() => currentRow.current?.scrollIntoView({ block: 'center' }));
        }}
      />
      <div className="card tight cpm-tools" style={{ marginTop: 16 }}>
        <SearchBox
          id="lesson-find"
          label="Filter lessons"
          placeholder={`Filter lessons in ${book.short}…`}
          ref={find}
          onInput={(event) => filter(event.currentTarget.value, onlyPractice)}
        />
        <label className="small">
          <input
            id="only-practice"
            type="checkbox"
            checked={onlyPractice}
            onChange={(event) => filter(find.current?.value ?? '', event.currentTarget.checked)}
          />
          {' Only lessons with practice'}
        </label>
        <Button
          id="expand"
          size="sm"
          variant="ghost"
          onClick={() => {
            const open = book.chapters.some(({ n }) => !openChapters.has(n));
            setOpened(new Set(open ? book.chapters.map(({ n }) => n) : []));
            setAllOpen(open);
          }}
        >
          {allOpen ? 'Close all chapters' : 'Open all chapters'}
        </Button>
      </div>
      <div id="chapters">
        {book.chapters.map((chapter) => (
          <Chapter
            key={chapter.n}
            book={book}
            chapter={chapter}
            classLesson={classLesson}
            currentRow={currentRow}
            open={openChapters.has(chapter.n)}
            visible={visible}
            onToggle={toggleChapter}
          />
        ))}
      </div>
      <p className="small muted" style={{ marginTop: 16 }}>
        {
          'Titles come from CPM’s published tables of contents; a lesson without one shows its number. Each topic line is Procademy’s own summary.'
        }
      </p>
    </>
  );
}

export function CpmBookScreen({ id }: { id: string }) {
  const book = ACADEMY.cpmById(id);
  return book ? <Book key={book.id} book={book} /> : <NotFound />;
}
