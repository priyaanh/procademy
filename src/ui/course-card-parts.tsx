import { useSyncExternalStore } from 'react';
import { courseArtPaths } from '../core/course-art.ts';
import { setSavedCourse } from '../core/course-data.ts';
import { STORE } from '../core/store.ts';
import { cx } from './button.tsx';
import { toast } from './toast.tsx';

export interface SavedCardOptions {
  reorder: boolean;
  onSaved(): void;
}

export function CourseDragHandle({ title }: { title: string }) {
  return (
    <button
      type="button"
      className="drag-handle"
      data-drag=""
      aria-label={`Move ${title}: drag, or use the arrow keys`}
      title="Drag to move"
    >
      ⠿
    </button>
  );
}

export function CourseBadge({ icon = '', large = false }: { icon?: string; large?: boolean }) {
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

export function CourseArt({ id }: { id: string }) {
  const art = courseArtPaths(id);
  return art ? (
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
  ) : null;
}

export function SaveCourseButton({
  id,
  title,
  large = false,
  onSaved,
}: {
  id: string;
  title: string;
  large?: boolean;
  onSaved?: () => void;
}) {
  const saved = useSyncExternalStore(STORE.onChange, () => STORE.get().profile.enrolled.includes(id));
  const label = saved ? 'Saved' : 'Save';
  const translated = window.LANG?.tr(label);
  return (
    <button
      type="button"
      className={cx('save-btn', large && 'big', saved && 'on')}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from your home page` : `Save ${title} to your home page`}
      lang={translated ? LANG.get() : undefined}
      onClick={() => {
        setSavedCourse(id, !saved);
        toast(saved ? 'Removed from your home page' : 'Saved to your home page');
        onSaved?.();
      }}
    >
      {translated ?? label}
    </button>
  );
}
