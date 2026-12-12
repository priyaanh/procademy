/* Courses (#/courses, #/courses/<filter>): math by school level, then each other subject, then the CPM books,
   narrowed by level (the tabs), by subject (the chips; #/courses/coding opens on one) and by the words typed. Saved
   lists archived courses last. Course cards still share markup with legacy Home. */
import { type CSSProperties, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import type { Course, CpmBook } from '../core/types.ts';
import { advanceClassLesson, bookSaveId, bookSearchText } from '../cpm/book-data.ts';
import { Button, ButtonLink, ButtonRow, Card, ChipButton, Level, SearchBox, Tabs } from '../ui/index.ts';
import { CpmBookCard } from './cpm-book-card.tsx';

const TABS = [
  ['all', 'All'],
  ['Elementary', 'Elementary'],
  ['Middle school', 'Middle school'],
  ['High school', 'High school'],
  ['cpm', 'CPM books'],
  ['saved', 'Saved'],
] as const;
const SUBJECT_KEY = 'procademy.ui.subject';
const tabHref = (id: string) => `#/courses${id === 'all' ? '' : '/' + encodeURIComponent(id)}`;

interface CardFilter {
  band: string;
  area: string;
  search: string;
  saveId: string;
}

/** course cards still share generated markup with Home */
interface LegacyCard extends CardFilter {
  className: string;
  style: CSSProperties;
  data: Record<`data-${string}`, string>;
  content: { __html: string };
}
type CatalogCard = LegacyCard | (CardFilter & { book: CpmBook });

function sharedCard(html: string): LegacyCard {
  const t = document.createElement('template');
  t.innerHTML = html;
  const el = t.content.firstElementChild as HTMLElement;
  const style: Record<string, string> = {};
  for (const name of Array.from(el.style)) style[name] = el.style.getPropertyValue(name);
  const data = Object.fromEntries(
    [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => [a.name, a.value]),
  ) as LegacyCard['data'];
  return {
    className: el.className,
    style,
    data,
    band: data['data-band'] ?? '',
    area: data['data-area'] || 'math',
    search: data['data-filter'] ?? '',
    content: { __html: el.innerHTML },
    saveId: el.querySelector<HTMLElement>('[data-save]')?.dataset.save ?? '',
  };
}

interface Section {
  id: string;
  label: string;
  /** beside the heading: a link, or a line */
  aside?: 'cpm' | 'archived';
  cards: CatalogCard[];
}

interface Rec {
  c: Course;
  why: string;
  pct: number;
  next: string | null;
}

/** the course to suggest first: a saved course, else the one for the learner's grade (null: no grade chosen) */
function recommended(): Rec | null {
  const H = VIEWS._h,
    A = ACADEMY,
    p = STORE.get().profile;
  const saved = p.enrolled.map((id) => A.courseById(id)).filter((c) => c !== null)[0];
  const c =
    saved ??
    (p.grade != null && !p.adult ? A.courseById(H.courseFor[p.grade] ?? '') : p.adult ? A.courseById('math-6') : null);
  if (!c) return null;
  const next = H.nextInCourse(c) || null;
  return {
    c,
    why: saved ? 'your saved course' : p.adult ? 'a good place to start' : `for ${VIEWS.ordinal(p.grade ?? 0)}`,
    pct: ENGINE.mastery(A.courseSkills(c)).pct,
    next,
  };
}

/** what the page holds, worked out once each time it is drawn (as the old page's markup was) */
function contents(asked: string) {
  const H = VIEWS._h,
    A = ACADEMY;
  const areas = H.areas.filter(([id]) => A.courses.some((c) => H.areaOf(c) === id));
  let tab = asked,
    subject = 'all';
  if (areas.some((a) => a[0] === tab)) {
    subject = tab;
    tab = 'all';
  } else {
    try {
      const k = localStorage.getItem(SUBJECT_KEY);
      if (k && areas.some((a) => a[0] === k)) subject = k;
    } catch {
      /* All subjects */
    }
  }
  if (!TABS.some((t) => t[0] === tab)) tab = 'all';
  const books = A.cpm,
    gone = H.archivedIds()
      .map((id) => A.courseById(id))
      .filter((c) => c !== null);
  const bands = A.subjects()
    .map((band) => ({
      id: band,
      label: band,
      list: A.courses.filter((c) => c.subject === band && H.areaOf(c) === 'math'),
    }))
    .concat(
      areas
        .filter(([id]) => id !== 'math')
        .map(([id, label]) => ({ id: 'area-' + id, label, list: A.courses.filter((c) => H.areaOf(c) === id) })),
    )
    .filter((x) => x.list.length);
  const rec = (tab === 'all' || tab === 'saved') && subject === 'all' ? { course: recommended() } : null;
  const later = H.laterIds();
  const sections: Section[] = bands.map(({ id, label, list }) => ({
    id,
    label,
    cards: list.map((c) => sharedCard(H.courseCard(c))),
  }));
  if (books.length)
    sections.push({
      id: 'cpm',
      label: 'CPM books',
      aside: 'cpm',
      cards: books.map((book) => ({
        book,
        band: 'cpm',
        area: 'math',
        search: bookSearchText(book),
        saveId: bookSaveId(book),
      })),
    });
  if (gone.length)
    sections.push({
      id: 'archived',
      label: 'Archived',
      aside: 'archived',
      cards: gone.map((c) => sharedCard(H.courseCard(c))),
    });
  return { tab, subject, areas, rec, later, sections };
}

function RecCard({ rec, hidden }: { rec: Rec | null; hidden: boolean }) {
  const H = VIEWS._h;
  if (!rec)
    return (
      <Card className="rec-course none" hidden={hidden}>
        <div className="rec-text">
          <h2>Not sure where to start?</h2>
          <p className="small muted">Choose your grade, and Procademy recommends a course.</p>
        </div>
        <Button variant="primary" href="#/settings">
          Choose my grade
        </Button>
      </Card>
    );
  const { c, why, pct, next } = rec;
  return (
    <Card className="rec-course" id="rec-course" hidden={hidden}>
      <div className="rec-text">
        <span className="small muted rec-why">{`Recommended for you · ${why}`}</span>
        <h2>
          <a href={H.courseHref(c)}>{c.title}</a>
        </h2>
        <p className="small muted">{`${pct}% mastered${next ? ` · next: ${H.plain(ACADEMY.skills[next]!.title)}` : ''}`}</p>
      </div>
      <ButtonRow>
        {next ? (
          <Button variant="primary" href={H.practiceHref(next)}>
            Continue
          </Button>
        ) : null}
        <Button href={H.courseHref(c)}>Open course</Button>
      </ButtonRow>
    </Card>
  );
}

/** the skills saved to study later, as a short row (all of them are on My notes) */
function StudyLater({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <Card variant="tight" className="study-later">
      <div className="row between">
        <h2>Study later</h2>
        <a className="small" href="#/notes">
          See them all
        </a>
      </div>
      <div className="sl-chips">
        {ids.slice(0, 8).map((id) => (
          <ChipButton key={id} href={VIEWS._h.skillHref(id)}>
            <Level level={STORE.skill(id).level} />
            {` ${ACADEMY.skills[id]!.title}`}
          </ChipButton>
        ))}
        {ids.length > 8 ? (
          <a className="small" href="#/notes">
            {`and ${ids.length - 8} more`}
          </a>
        ) : null}
      </div>
    </Card>
  );
}

export interface CoursesProps {
  /** the tab or subject in the address (#/courses/<filter>), or none */
  filter: string | undefined;
  /** the filter to open on when the address has none: the one last chosen here */
  remembered(): string;
}

/** the Courses page */
export function CoursesScreen({ filter, remembered }: CoursesProps) {
  const H = VIEWS._h;
  const [page] = useState(() => contents(filter ?? remembered()));
  const { tab, areas, rec, later, sections } = page;
  const [subject, setSubject] = useState(page.subject);
  const [query, setQuery] = useState('');
  const [filtered, setFiltered] = useState(false);
  const enrolled = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.enrolled);
  const find = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null),
    fits = useRef<(() => void)[]>([]);

  // filtering keeps the old page's timing: the list is right as soon as the box's input event or the click is over
  const pickSubject = (id: string) => {
    try {
      localStorage.setItem(SUBJECT_KEY, id);
    } catch {
      /* this visit only */
    }
    flushSync(() => setSubject(id));
  };
  useLayoutEffect(() => {
    VIEWS._h.wireSaving();
    advanceClassLesson();
    // on the box itself, as before: a script's input event (which doesn't bubble) filters too
    const box = find.current!,
      cards = list.current!,
      typed = () => flushSync(() => setQuery(box.value));
    box.addEventListener('input', typed);
    // each grid's columns are first fitted to all its cards, as the old page did, then the filter hides some (in
    // the same commit, before the page is painted)
    fits.current = [...cards.querySelectorAll<HTMLElement>('.grid.balanced')].map((g) => VIEWS.balance(g, 250));
    setFiltered(true);
    return () => {
      box.removeEventListener('input', typed);
    };
  }, []);
  useLayoutEffect(() => fits.current.forEach((f) => f()));

  const words = ACADEMY.normText(query).split(' ').filter(Boolean);
  const fitsFilter = ({ band, area, search, saveId }: CardFilter, archived: boolean) => {
    const saved = enrolled.includes(saveId);
    const bandOk = archived ? tab === 'saved' && !saved : tab === 'all' || (tab === 'saved' ? saved : band === tab);
    return bandOk && (subject === 'all' || area === subject) && words.every((word) => search.includes(word));
  };
  const shown = sections.map((s) => s.cards.map((card) => !filtered || fitsFilter(card, s.id === 'archived')));
  const count = shown.flat().filter(Boolean).length;

  return (
    <>
      <h1>Courses</h1>
      <p className="muted">
        {
          'Math for every grade, from Kindergarten to Calculus, plus test prep, competition math, money, coding, science and music, and the CPM books chapter by chapter. Select '
        }
        <b>Save</b>
        {' on a course to keep it on your home page.'}
      </p>
      <Card variant="tight" className="course-tools">
        <Tabs
          role="tablist"
          label="Show"
          tabs={TABS.map(([id, label]) => ({ href: tabHref(id), label }))}
          current={tabHref(tab)}
        />
        <SearchBox
          ref={find}
          id="course-find"
          label="Find a course"
          placeholder="Find a course: “7th”, “algebra”, “geometry”…"
        />
        {areas.length > 1 ? (
          // biome-ignore lint/a11y/useSemanticElements: the row of chips app.css lays out (.subject-row), not a form's fieldset
          <div className="subject-row" role="group" aria-label="Subject">
            <span className="small muted">Subject</span>
            {[['all', 'All subjects'] as const, ...areas].map(([id, label]) => (
              <ChipButton key={id} data-subject={id} pressed={id === subject} onClick={() => pickSubject(id)}>
                {label}
              </ChipButton>
            ))}
          </div>
        ) : null}
      </Card>
      {rec ? <RecCard rec={rec.course} hidden={subject !== 'all'} /> : null}
      <StudyLater ids={later} />
      <div id="course-list" ref={list}>
        {sections.map((s, i) => (
          <section key={s.id} className="band-section" data-band={s.id} hidden={!shown[i]!.some(Boolean)}>
            <div className="section-title">
              <h2>{s.label}</h2>
              {s.aside === 'cpm' ? <a href="#/cpm">CPM page →</a> : null}
              {s.aside === 'archived' ? (
                <span className="small muted">Progress kept. Select Save to bring one back to your home page.</span>
              ) : null}
            </div>
            <div className="grid balanced">
              {s.cards.map((card, k) =>
                'book' in card ? (
                  <CpmBookCard key={card.saveId} book={card.book} hidden={!shown[i]![k]} />
                ) : (
                  <div
                    key={card.saveId || k}
                    className={card.className}
                    style={card.style}
                    {...card.data}
                    hidden={!shown[i]![k]}
                    dangerouslySetInnerHTML={card.content}
                  />
                ),
              )}
            </div>
          </section>
        ))}
      </div>
      <Card variant="empty" id="course-none" hidden={count > 0}>
        {!count && tab === 'saved' && !words.length && subject === 'all' ? (
          <>
            {'You haven’t saved any courses yet. Select '}
            <b>Save</b>
            {' on a course to show it here and on your home page.'}
          </>
        ) : subject !== 'all' ? (
          <>
            {`No courses match in ${H.areas.find((a) => a[0] === subject)?.[1]}. `}
            <ButtonLink data-subject="all" onClick={() => pickSubject('all')}>
              Show all subjects
            </ButtonLink>
          </>
        ) : (
          'No courses match. Try a shorter word, such as “grade” or “algebra”.'
        )}
      </Card>
    </>
  );
}
