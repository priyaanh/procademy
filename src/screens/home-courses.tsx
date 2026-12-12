import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACADEMY } from '../core/content.ts';
import { courseHref } from '../core/course-data.ts';
import { STORE } from '../core/store.ts';
import type { Course, CpmBook } from '../core/types.ts';
import { cx } from '../ui/button.tsx';
import { courseStyle } from '../ui/card.tsx';
import { SaveCourseButton } from '../ui/course-card-parts.tsx';
import { toast } from '../ui/toast.tsx';
import { CourseCard } from './course-card.tsx';
import { CpmBookCard } from './cpm-book-card.tsx';
import { bindCourseOrder } from './home-course-order.ts';

type Saved = { id: string } & ({ course: Course } | { book: CpmBook });

function savedCards(ids: string[]): Saved[] {
  return [...new Set(ids)].flatMap<Saved>((id) => {
    if (id.startsWith('cpm:')) {
      const book = ACADEMY.cpmById(id.slice(4));
      return book ? [{ id, book }] : [];
    }
    const course = ACADEMY.courseById(id);
    return course ? [{ id, course }] : [];
  });
}

function NewInCourses({ courses }: { courses: Course[] }) {
  const profile = STORE.get().profile;
  const [seen, setSeen] = useState<Record<string, string[]>>(
    () => (profile.courseSeen || {}) as Record<string, string[]>,
  );
  useLayoutEffect(() => {
    const current = (STORE.get().profile.courseSeen || {}) as Record<string, string[]>;
    const newCourses = courses.filter((course) => !Array.isArray(current[course.id]));
    if (!newCourses.length) return;
    STORE.setProfile({
      courseSeen: {
        ...current,
        ...Object.fromEntries(newCourses.map((course) => [course.id, ACADEMY.courseSkills(course)])),
      },
    });
  }, [courses]);
  const updates = courses
    .map((course) => ({
      course,
      ids: Array.isArray(seen[course.id])
        ? ACADEMY.courseSkills(course).filter((id) => ACADEMY.skills[id] && !seen[course.id]!.includes(id))
        : [],
    }))
    .find(({ ids }) => ids.length);
  if (!updates) return null;
  const { course, ids } = updates;
  return (
    <div className="new-in small" id="new-in">
      <span>
        <b>{`New in ${course.title}:`}</b>{' '}
        {ids.slice(0, 3).map((id, i) => (
          <span key={id}>
            {i ? ', ' : ''}
            <a href={VIEWS._h.skillHref(id)} dangerouslySetInnerHTML={{ __html: ACADEMY.skills[id]!.title }} />
          </span>
        ))}
        {ids.length > 3 ? `, and ${ids.length - 3} more` : ''}
      </span>
      <button
        type="button"
        className="btn sm ghost"
        id="new-in-x"
        onClick={() => {
          const all = { ...seen, ...Object.fromEntries(courses.map((c) => [c.id, ACADEMY.courseSkills(c)])) };
          STORE.setProfile({ courseSeen: all });
          flushSync(() => setSeen(all));
        }}
      >
        Got it
      </button>
    </div>
  );
}

function EmptySaved({ practised, refresh }: { practised: Course[]; refresh(): void }) {
  const gradeSelect = useRef<HTMLSelectElement>(null);
  const profile = STORE.get().profile;
  const course = ACADEMY.courseById(profile.adult ? 'math-6' : (VIEWS._h.courseFor[profile.grade ?? -1] ?? ''));
  const saved = () => {
    toast('Saved. Today’s practice now comes from it.');
    refresh();
  };
  return (
    <div className="card empty-saved">
      <p>
        <b>No saved courses yet.</b>{' '}
        {course ? (
          <>
            Start with <b>{course.title}</b>: save it here in one tap, and today’s practice comes from it.
          </>
        ) : (
          'Choose your grade and its course is saved here, so today’s practice comes from it. Or find your class’s CPM book.'
        )}
      </p>
      <div className="btn-row">
        {course ? (
          <button
            type="button"
            className="btn primary"
            id="save-mine"
            data-course={course.id}
            onClick={() => {
              STORE.enroll(course.id, true);
              saved();
            }}
          >{`Save ${course.title}`}</button>
        ) : (
          <>
            <label className="visually-hidden" htmlFor="pick-grade">
              Your grade
            </label>
            <select id="pick-grade" className="set-input pick-grade" ref={gradeSelect} defaultValue="">
              <option value="">Your grade</option>
              {Array.from({ length: 13 }, (_, grade) => (
                <option key={grade} value={grade}>
                  {VIEWS.ordinal(grade)}
                </option>
              ))}
              <option value="adult">Adult learner</option>
            </select>
            <button
              type="button"
              className="btn primary"
              id="save-grade"
              onClick={() => {
                const input = gradeSelect.current;
                if (!input?.value) {
                  input?.focus();
                  return;
                }
                VIEWS.setGrade(input.value);
                saved();
              }}
            >
              Save my grade’s course
            </button>
          </>
        )}
        <a className="btn" href="#/courses">
          Browse courses
        </a>
        <a className="btn" href="#/courses/cpm">
          CPM books
        </a>
      </div>
      {practised.length ? (
        <>
          <p className="small muted" style={{ margin: '14px 0 6px' }}>
            You have practiced in:
          </p>
          <div className="chips">
            {practised.map((course) => (
              <span key={course.id} className="grade-chip" style={courseStyle(course.hue ?? 215)}>
                <span className="mono-sm" aria-hidden="true">
                  {course.icon}
                </span>
                <a href={courseHref(course)}>{course.title}</a>
                <SaveCourseButton id={course.id} title={course.title} onSaved={refresh} />
              </span>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function HomeCourses({
  courses,
  practised,
  refresh,
}: {
  courses: Course[];
  practised: Course[];
  refresh(): void;
}) {
  const [items, setItems] = useState(() => savedCards(STORE.get().profile.enrolled));
  const grid = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const reorder = items.length > 1;
  useLayoutEffect(() => {
    if (!reorder || !grid.current || !live.current) return;
    return bindCourseOrder(grid.current, live.current, (id, before) => {
      flushSync(() =>
        setItems((current) => {
          const item = current.find((value) => value.id === id);
          if (!item) return current;
          const next = current.filter((value) => value.id !== id);
          const index = next.findIndex((value) => value.id === before);
          next.splice(index < 0 ? next.length : index, 0, item);
          return next;
        }),
      );
    });
  }, [reorder]);
  const saved = { reorder, onSaved: refresh };
  return (
    <>
      <div className="section-title">
        <h2>My courses</h2>
        {reorder ? <span className="small muted reorder-hint">Drag a course to move it</span> : null}
        <a href="#/courses">Browse courses →</a>
      </div>
      <NewInCourses courses={courses} />
      {items.length ? (
        <>
          <div
            className={cx('grid fit my-courses', items.length > 2 && 'compact', items.length === 1 && 'one')}
            id="my-courses"
            ref={grid}
          >
            {items.map((item) =>
              'book' in item ? (
                <CpmBookCard key={item.id} book={item.book} saved={saved} />
              ) : (
                <CourseCard key={item.id} course={item.course} saved={saved} />
              ),
            )}
          </div>
          <p className="visually-hidden" aria-live="polite" id="my-courses-live" ref={live} />
        </>
      ) : (
        <EmptySaved practised={practised} refresh={refresh} />
      )}
    </>
  );
}
