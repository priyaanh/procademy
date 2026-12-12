import { useState } from 'react';
import { ACADEMY } from '../core/content.ts';
import {
  courseCardDetails,
  courseCardProgress,
  courseCatalogFields,
  courseHref,
  nextInCourse,
} from '../core/course-data.ts';
import type { Course } from '../core/types.ts';
import { courseStyle } from '../ui/card.tsx';
import {
  CourseArt,
  CourseBadge,
  CourseDragHandle,
  SaveCourseButton,
  type SavedCardOptions,
} from '../ui/course-card-parts.tsx';

export function CourseCard({
  course,
  archived,
  hidden,
  saved,
}: {
  course: Course;
  archived?: boolean;
  hidden?: boolean;
  saved?: SavedCardOptions;
}) {
  const { id, icon, title, blurb, hue } = course;
  const { area, band, search } = courseCatalogFields(course);
  const [{ counts, pct, details, next }] = useState(() => ({
    ...courseCardProgress(course),
    details: saved ? null : courseCardDetails(course),
    next: saved ? nextInCourse(course) : undefined,
  }));
  return (
    <div
      className="card course-card"
      style={courseStyle(hue ?? 215)}
      data-area={area}
      data-band={band}
      data-filter={search}
      data-id={saved?.reorder ? id : undefined}
      hidden={hidden}
    >
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="course-head">
          <CourseBadge icon={icon} />
          <CourseArt id={id} />
        </span>
        <span className="card-tools">
          {saved?.reorder ? <CourseDragHandle title={title} /> : null}
          <SaveCourseButton id={id} title={title} onSaved={saved?.onSaved} />
        </span>
      </div>
      <h3>
        <a className="card-link" href={courseHref(course)}>
          {title}
        </a>
      </h3>
      {details ? (
        <>
          <div className="course-meta">
            {details.fresh ? <span className="chip new-chip">New</span> : null}
            <span className="chip">{details.grade}</span>
            {details.fit ? <span className={`chip fit-${details.fit.kind}`}>{details.fit.label}</span> : null}
            {archived ? <span className="chip">Archived</span> : null}
          </div>
          <p>{blurb || ''}</p>
        </>
      ) : null}
      <div className="row between small muted">
        <span>
          {details ? (
            <>
              {`${counts} · `}
              <span className="nowrap">{details.time}</span>
            </>
          ) : (
            counts
          )}
        </span>
        <span>{`${pct}% mastered`}</span>
      </div>
      <div className="pbar">
        <span style={{ width: `${pct}%` }} />
      </div>
      {next ? (
        <a
          className="btn primary sm continue"
          href={VIEWS._h.practiceHref(next)}
          dangerouslySetInnerHTML={{ __html: `Continue: ${ACADEMY.skills[next]!.title}` }}
        />
      ) : null}
    </div>
  );
}
