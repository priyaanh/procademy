/* CPM books (#/cpm): the class lesson (or a picker to set it), a search across every book, and the books by band.
   The book cards and lesson rows are still drawn by src/views/cpm-views.js, which the book pages, Courses, Home and
   the site search share. */
import { type MouseEvent, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CpmBook } from '../core/types.ts';
import { Button, ButtonRow, Card, Field, toast } from '../ui/index.ts';

const EBOOK = 'https://ebooks.cpm.org/';
const PARENT_GUIDES = 'https://pdfs.cpm.org/CoreConnections/ParentGuide/';

type ClassLesson = { book: string; lesson: string };

/** a click on a lesson row's Explain, drawn as HTML, opens the tutor with its question */
function explainFrom(ev: MouseEvent<HTMLElement>) {
  const b = (ev.target as Element).closest<HTMLElement>('.tutor-ask');
  if (b && window.TUTORUI) TUTORUI.open({ ask: b.dataset.ask });
}

function ClassNow() {
  const now = CPMVIEWS.classNow();
  if (!now) return null;
  return (
    <>
      <div className="section-title">
        <h2>In class now</h2>
        <a href={now.bookHref}>{`${now.short} →`}</a>
      </div>
      <Card className="cpm-now" courseHue={now.hue}>
        <div className="row between">
          <div style={{ minWidth: 0 }}>
            <div className="small muted">{`${now.title} · Chapter ${now.chapter}`}</div>
            <h3 style={{ margin: '2px 0 4px' }}>
              <a href={now.lessonHref}>{now.name}</a>
            </h3>
            <div className="small">{now.topic}</div>
            <div className="small muted cpm-left">{now.left}</div>
          </div>
          {/* the level dots views.js draws */}
          <div className="cpm-levels" dangerouslySetInnerHTML={{ __html: now.levels }} />
        </div>
        <ButtonRow>
          {now.practiceHref ? (
            <Button variant="primary" size="sm" href={now.practiceHref}>
              Today’s homework
            </Button>
          ) : null}
          <Button
            variant="ghost"
            className="tutor-ask"
            data-ask={now.ask}
            onClick={() => window.TUTORUI && TUTORUI.open({ ask: now.ask })}
          >
            Explain this lesson
          </Button>
          <Button size="sm" href={now.homeworkHref} external>
            Homework help ↗
          </Button>
          {now.prep ? (
            <Button size="sm" variant="ghost" href={now.prep.href}>
              {`Prepare for the chapter ${now.prep.n} test`}
            </Button>
          ) : null}
        </ButtonRow>
      </Card>
    </>
  );
}

/** choosing the class lesson from lists: the book, then the lesson */
function ClassPicker({ c, focus, onSaved }: { c: ClassLesson | null; focus: boolean; onSaved: () => void }) {
  const A = ACADEMY;
  const [book, setBook] = useState<CpmBook>(() => (c && A.cpmById(c.book)) || A.cpm[0]!);
  useLayoutEffect(() => {
    if (focus) document.getElementById('cpm-pick-lesson')?.focus();
  }, [focus]);
  // on the form and the book's list themselves, as the old page listened: a change or submit a script sends
  // doesn't bubble up to where React listens
  const saved = useRef(onSaved);
  saved.current = onSaved;
  useLayoutEffect(() => {
    const form = document.getElementById('cpm-pick') as HTMLFormElement | null,
      bookList = document.getElementById('cpm-pick-book') as HTMLSelectElement | null;
    if (!form || !bookList) return;
    const pick = (id: string) => (form.elements.namedItem(id) as HTMLSelectElement).value;
    const save = (ev: Event) => {
      ev.preventDefault();
      const lesson = pick('cpm-pick-lesson');
      STORE.setProfile({ cpm: { book: pick('cpm-pick-book'), lesson } });
      toast(`Lesson ${lesson} is now your class lesson.`);
      saved.current();
    };
    const choose = () => {
      const next = ACADEMY.cpmById(bookList.value);
      if (next) flushSync(() => setBook(next));
    };
    form.addEventListener('submit', save);
    bookList.addEventListener('change', choose);
    return () => {
      form.removeEventListener('submit', save);
      bookList.removeEventListener('change', choose);
    };
  }, []);
  return (
    <Card as="form" className="cpm-pick" id="cpm-pick">
      <h2>{c ? 'Change your class lesson' : 'Which lesson is your class on?'}</h2>
      <p className="small muted">Pick it once. Home then shows it, with practice and help for it.</p>
      <div className="cpm-pick-row">
        <Field wrapped kind="select" id="cpm-pick-book" label="Book" defaultValue={book.id}>
          {A.cpm.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </Field>
        <Field
          wrapped
          kind="select"
          id="cpm-pick-lesson"
          label="Lesson"
          defaultValue={c && c.book === book.id ? c.lesson : undefined}
        >
          {/* another book's lessons are all new options, none chosen, so the list starts at its first lesson */}
          {book.chapters.map((ch) => (
            <optgroup key={`${book.id}:${ch.n}`} label={`Chapter ${ch.n}: ${ch.title}`}>
              {ch.lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {CPMVIEWS.lessonName(l)}
                </option>
              ))}
            </optgroup>
          ))}
        </Field>
      </div>
      <ButtonRow flush>
        <Button variant="primary" size="sm" type="submit">
          Save my class lesson
        </Button>
      </ButtonRow>
    </Card>
  );
}

/** the books in their bands (Middle school, High school), drawn once, as the page first drew them */
function Books() {
  const [bands] = useState(() =>
    [...new Set(ACADEMY.cpm.map((b) => String(b.band)))].map((band) => ({
      band,
      cards: ACADEMY.cpm
        .filter((b) => String(b.band) === band)
        .map((b) => CPMVIEWS.bookCard(b))
        .join(''),
    })),
  );
  if (!bands.length) return <Card variant="empty">The CPM books aren’t available yet.</Card>;
  return bands.map(({ band, cards }) => <Band key={band} band={band} cards={cards} />);
}

function Band({ band, cards }: { band: string; cards: string }) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (grid.current) VIEWS.balance(grid.current, 250);
  }, []);
  return (
    <>
      <div className="section-title">
        <h2>{band}</h2>
      </div>
      {/* the cards views.js draws (their Save buttons answer to its one listener) */}
      <div className="grid balanced" ref={grid} dangerouslySetInnerHTML={{ __html: cards }} />
    </>
  );
}

function Results({ q }: { q: string }) {
  if (!q) return null;
  const hits = CPMVIEWS.lessonHits(q, 60);
  if (!hits.length) return <Card variant="empty">{`No lessons match “${q}”. Try a shorter search.`}</Card>;
  return (
    <>
      <div className="section-title">
        <h2>{VIEWS._h.plural(hits.length, 'lesson')}</h2>
      </div>
      <Card>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: the clicks are its Explain buttons' own, which keys press too */}
        <ul
          className="cpm-lessons"
          onClick={explainFrom}
          dangerouslySetInnerHTML={{ __html: hits.map((h) => CPMVIEWS.lessonRow(h.b, h.l, { book: true })).join('') }}
        />
      </Card>
    </>
  );
}

function CpmHome({ onSaved }: { onSaved: () => void }) {
  const [c] = useState(() => CPMVIEWS.current());
  const [changing, setChanging] = useState(false);
  const [q, setQ] = useState('');
  const find = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => VIEWS._h.wireSaving(), []);
  // a native listener, so the results are on the page as soon as the input event has been handled
  useLayoutEffect(() => {
    const input = find.current!;
    const look = () => flushSync(() => setQ(input.value.trim()));
    input.addEventListener('input', look);
    return () => input.removeEventListener('input', look);
  }, []);
  return (
    <>
      <h1>CPM books</h1>
      <p className="muted">
        {
          'Follow your class book chapter by chapter. Every lesson links to Procademy practice, to the free tutor that explains it, and to CPM’s own homework help.'
        }
      </p>
      {c ? (
        <>
          <ClassNow />
          <div className="cpm-change">
            <Button
              size="sm"
              variant="ghost"
              id="cpm-change"
              hidden={changing}
              onClick={() => flushSync(() => setChanging(true))}
            >
              Change my class lesson
            </Button>
          </div>
          <div id="cpm-pick-slot">{changing ? <ClassPicker c={c} focus onSaved={onSaved} /> : null}</div>
        </>
      ) : (
        <ClassPicker c={null} focus={false} onSaved={onSaved} />
      )}
      <Card variant="tight" className="cpm-find">
        <label className="visually-hidden" htmlFor="cpm-find">
          Find a lesson
        </label>
        <input
          ref={find}
          id="cpm-find"
          type="search"
          placeholder="Find a lesson or topic in any book: “slope”, “5.2.1”, “similar triangles”…"
          autoComplete="off"
        />
      </Card>
      <div id="cpm-results">
        <Results q={q} />
      </div>
      <div id="cpm-books" hidden={!!q}>
        <Books />
      </div>
      <p className="small muted" style={{ marginTop: 20 }}>
        {'The books belong to CPM Educational Program; nothing from them is copied here. Lessons open CPM’s '}
        <a href={EBOOK} target="_blank" rel="noopener">
          eBook
        </a>
        {', its free homework help, and its '}
        <a href={PARENT_GUIDES} target="_blank" rel="noopener">
          parent guides
        </a>
        {' on cpm.org.'}
      </p>
    </>
  );
}

/** the CPM books page; saving a class lesson draws it afresh, as the old page did */
export function CpmHomeScreen() {
  const [round, again] = useReducer((n: number) => n + 1, 0);
  return <CpmHome key={round} onSaved={() => flushSync(again)} />;
}
