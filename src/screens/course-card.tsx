import { useState } from 'react';
import { courseCardDetails, courseCardProgress, courseCatalogFields, courseHref } from '../core/course-data.ts';
import type { Course } from '../core/types.ts';
import { courseStyle } from '../ui/card.tsx';
import { CourseArt, CourseBadge, SaveCourseButton } from '../ui/course-card-parts.tsx';

export function CourseCard({ course, archived, hidden }: { course: Course; archived: boolean; hidden: boolean }) {
  const { id, icon, title, blurb, hue } = course;
  const { area, band, search } = courseCatalogFields(course);
  const [{ counts, pct, grade, fit, fresh, time }] = useState(() => ({
    ...courseCardProgress(course),
    ...courseCardDetails(course),
  }));
  return (
    <div
      className="card course-card"
      style={courseStyle(hue ?? 215)}
      data-area={area}
      data-band={band}
      data-filter={search}
      hidden={hidden}
    >
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="course-head">
          <CourseBadge icon={icon} />
          <CourseArt id={id} />
        </span>
        <span className="card-tools">
          <SaveCourseButton id={id} title={title} />
        </span>
      </div>
      <h3>
        <a className="card-link" href={courseHref(course)}>
          {title}
        </a>
      </h3>
      <div className="course-meta">
        {fresh ? <span className="chip new-chip">New</span> : null}
        <span className="chip">{grade}</span>
        {fit ? <span className={`chip fit-${fit.kind}`}>{fit.label}</span> : null}
        {archived ? <span className="chip">Archived</span> : null}
      </div>
      <p>{blurb || ''}</p>
      <div className="row between small muted">
        <span>
          {`${counts} · `}
          <span className="nowrap">{time}</span>
        </span>
        <span>{`${pct}% mastered`}</span>
      </div>
      <div className="pbar">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
