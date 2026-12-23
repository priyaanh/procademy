/* Courses (#/courses, #/courses/<filter>): math by school level, then each other subject, then the CPM books,
   narrowed by level (the tabs), by subject (the chips; #/courses/coding opens on one) and by the words typed. Saved
   lists archived courses last. */
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import {
  archivedIds,
  areaOf,
  COURSE_AREAS,
  courseCatalogFields,
  courseHref,
  nextInCourse,
} from '../core/course-data.ts';
import type { Course, CpmBook } from '../core/types.ts';
import { advanceClassLesson, bookSaveId, bookSearchText } from '../cpm/book-data.ts';
import { Button, ButtonLink, ButtonRow, Card, ChipButton, Field, Level, SearchBox, Tabs } from '../ui/index.ts';
import { CourseCard } from './course-card.tsx';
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
  grade?: number;
  band: string;
  area: string;
  search: string;
  saveId: string;
}

type CatalogCard = CardFilter & ({ course: Course } | { book: CpmBook });
const catalogCourse = (course: Course): CatalogCard => ({
  course,
  grade: course.grade,
  ...courseCatalogFields(course),
});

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

/** Resume recent practice, then fall back to a saved course or a grade recommendation. */
function recommended(savedOnly: boolean): Rec | null {
  const H = VIEWS._h,
    A = ACADEMY,
    p = STORE.get().profile;
  const saved = p.enrolled.map((id) => A.courseById(id)).filter((c) => c !== null)[0];
  const learner = STORE.get();
  const archived = new Set(archivedIds());
  const eligible = (course: Course | null | undefined) =>
    course && !archived.has(course.id) && (!savedOnly || p.enrolled.includes(course.id));
  let recent: Course | null = null;
  for (const entry of learner.log) {
    const course = (entry.course && A.courseById(entry.course)) || (entry.skill && A.whereIs(entry.skill)?.course);
    if (course && eligible(course)) {
      recent = course;
      break;
    }
  }
  if (!recent) {
    for (const skill of learner.recent) {
      const course = A.whereIs(skill)?.course;
      if (course && eligible(course)) {
        recent = course;
        break;
      }
    }
  }
  const c =
    recent ??
    saved ??
    (p.grade != null && !p.adult ? A.courseById(H.courseFor[p.grade] ?? '') : p.adult ? A.courseById('math-6') : null);
  if (!c) return null;
  const next = nextInCourse(c) || null;
  return {
    c,
    why: recent
      ? 'last practiced'
      : saved
        ? 'your saved course'
        : p.adult
          ? 'a good place to start'
          : `for ${VIEWS.ordinal(p.grade ?? 0)}`,
    pct: ENGINE.mastery(A.courseSkills(c)).pct,
    next,
  };
}

/** what the page holds, worked out once each time it is drawn (as the old page's markup was) */
function contents(asked: string) {
  const H = VIEWS._h,
    A = ACADEMY;
  const areas = COURSE_AREAS.filter(([id]) => A.courses.some((c) => areaOf(c) === id));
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
  const books = A.cpm;
  const algebraAndIntegrated = ['algebra-1', 'algebra-2', 'int-1', 'int-2', 'int-3'];
  const mathCourses = [
    ...algebraAndIntegrated.map((id) => A.courseById(id)).filter((c) => c !== null),
    ...A.courses.filter((c) => areaOf(c) === 'math' && !algebraAndIntegrated.includes(c.id)),
  ];
  const bands = A.subjects()
    .map((band) => ({
      id: band,
      label: band,
      list: mathCourses.filter((c) => c.subject === band),
    }))
    .concat(
      areas
        .filter(([id]) => id !== 'math')
        .map(([id, label]) => ({ id: 'area-' + id, label, list: A.courses.filter((c) => areaOf(c) === id) })),
    )
    .filter((x) => x.list.length);
  const rec = (tab === 'all' || tab === 'saved') && subject === 'all' ? { course: recommended(tab === 'saved') } : null;
  const later = H.laterIds();
  const sections: Section[] = bands.map(({ id, label, list }) => ({
    id,
    label,
    cards: list.map(catalogCourse),
  }));
  if (books.length)
    sections.push({
      id: 'cpm',
      label: 'CPM books',
      aside: 'cpm',
      cards: books.map((book) => ({
        book,
        grade: book.grade,
        band: 'cpm',
        area: 'math',
        search: bookSearchText(book),
        saveId: bookSaveId(book),
      })),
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
          <a href={courseHref(c)}>{c.title}</a>
        </h2>
        <p className="small muted">{`${pct}% mastered${next ? ` · next: ${H.plain(ACADEMY.skills[next]!.title)}` : ''}`}</p>
      </div>
      <ButtonRow>
        {next ? (
          <Button variant="primary" href={H.practiceHref(next)}>
            Continue
          </Button>
        ) : null}
        <Button href={courseHref(c)}>Open course</Button>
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
  const [page] = useState(() => contents(filter ?? remembered()));
  const { tab, areas, rec, later } = page;
  const [restored] = useState(
    () => history.state?.courseCatalog as { query: string; grade: string; subject: string; scroll: number } | undefined,
  );
  const [subject, setSubject] = useState(restored?.subject ?? page.subject);
  const [query, setQuery] = useState(restored?.query ?? '');
  const [grade, setGrade] = useState(restored?.grade ?? '');
  const [filtered, setFiltered] = useState(false);
  const enrolled = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.enrolled);
  const archive = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.archived);
  const archived = new Set(archivedIds(archive));
  const gone = [...archived].map((id) => ACADEMY.courseById(id)).filter((course) => course !== null);
  const sections: Section[] = gone.length
    ? [...page.sections, { id: 'archived', label: 'Archived', aside: 'archived', cards: gone.map(catalogCourse) }]
    : page.sections;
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
    advanceClassLesson();
    // on the box itself, as before: a script's input event (which doesn't bubble) filters too
    const box = find.current!,
      cards = list.current!,
      typed = () => flushSync(() => setQuery(box.value));
    box.value = restored?.query ?? '';
    const scrollFrame = restored ? requestAnimationFrame(() => window.scrollTo(0, restored.scroll)) : 0;
    box.addEventListener('input', typed);
    // each grid's columns are first fitted to all its cards, as the old page did, then the filter hides some (in
    // the same commit, before the page is painted)
    fits.current = [...cards.querySelectorAll<HTMLElement>('.grid.balanced')].map((g) => VIEWS.balance(g, 250));
    setFiltered(true);
    return () => {
      cancelAnimationFrame(scrollFrame);
      box.removeEventListener('input', typed);
    };
  }, []);
  useLayoutEffect(() => fits.current.forEach((f) => f()));

  const words = ACADEMY.normText(query)
    .replace(/\bim\s*([1-3])\b/g, 'integrated math $1')
    .split(' ')
    .filter(Boolean);
  const fitsFilter = ({ band, area, grade: cardGrade, search, saveId }: CardFilter, archived: boolean) => {
    const saved = enrolled.includes(saveId);
    const bandOk = archived ? tab === 'saved' && !saved : tab === 'all' || (tab === 'saved' ? saved : band === tab);
    return (
      bandOk &&
      (!grade || grade === String(cardGrade)) &&
      (subject === 'all' || area === subject) &&
      words.every((word) => search.includes(word))
    );
  };
  const shown = sections.map((s) => s.cards.map((card) => !filtered || fitsFilter(card, s.id === 'archived')));
  const count = shown.flat().filter(Boolean).length;

  return (
    <>
      <header className="page-heading">
        <h1>Courses</h1>
        <p className="muted">
          {
            'Math for every grade, from Kindergarten to Calculus, plus test prep, AMC and competition math, money, coding, science and music, and the CPM books chapter by chapter. Select '
          }
          <b>Save</b>
          {' on a course to keep it on your home page.'}
        </p>
      </header>
      <Card variant="tight" className="course-tools">
        <Tabs
          role="tablist"
          label="Show"
          tabs={TABS.map(([id, label]) => ({ href: tabHref(id), label }))}
          current={tabHref(tab)}
        />
        <SearchBox ref={find} id="course-find" label="Find a course" placeholder="Find a course or grade" />
        <Field
          kind="select"
          id="course-grade"
          label="Grade"
          value={grade}
          onChange={(event) => setGrade(event.target.value)}
        >
          <option value="">All grades</option>
          {Array.from({ length: 13 }, (_, n) => (
            <option key={n} value={n}>
              {n === 0 ? 'Kindergarten' : `Grade ${n}`}
            </option>
          ))}
        </Field>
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
      {rec ? <RecCard rec={rec.course} hidden={subject !== 'all' || Boolean(grade) || words.length > 0} /> : null}
      <StudyLater ids={later} />
      <div
        id="course-list"
        ref={list}
        onClickCapture={(event) => {
          if (event.target instanceof Element && event.target.closest('a[href^="#/"]')) {
            history.replaceState(
              { ...history.state, courseCatalog: { query, grade, subject, scroll: window.scrollY } },
              '',
            );
          }
        }}
      >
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
                  <CourseCard
                    key={card.saveId}
                    course={card.course}
                    archived={archived.has(card.saveId)}
                    hidden={!shown[i]![k]}
                  />
                ),
              )}
            </div>
          </section>
        ))}
      </div>
      <Card variant="empty" id="course-none" hidden={count > 0}>
        {!count && tab === 'saved' && !grade && !words.length && subject === 'all' ? (
          <>
            {'You haven’t saved any courses yet. Select '}
            <b>Save</b>
            {' on a course to show it here and on your home page.'}
          </>
        ) : subject !== 'all' ? (
          <>
            {`No courses match in ${areas.find(([id]) => id === subject)?.[1]}. `}
            <ButtonLink data-subject="all" onClick={() => pickSubject('all')}>
              {words.length ? `Search all subjects for “${query.trim()}”` : 'Show all subjects'}
            </ButtonLink>
          </>
        ) : grade ? (
          <>
            {grade === '0' ? 'No courses match in Kindergarten. ' : `No courses match in Grade ${grade}. `}
            <ButtonLink onClick={() => setGrade('')}>Show all grades</ButtonLink>
          </>
        ) : (
          'No courses match. Try a shorter word, such as “grade” or “algebra”.'
        )}
      </Card>
    </>
  );
}
