import { ICONS } from '../shell/icons.ts';

/* the breadcrumbs' line icons (src/shell/crumbs.tsx), which ICONS has no name for */
const LINE: Record<string, string> = {
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
};

/** every name Icon draws */
export const ICON_NAMES: readonly string[] = [...ICONS.names, ...Object.keys(LINE)];

/** the paths inside the <svg>, or '' for a name with no icon */
const drawing = (name: string): string =>
  Object.hasOwn(LINE, name)
    ? LINE[name]!
    : ICONS.names.includes(name)
      ? ICONS.svg(name)
          .replace(/^<svg[^>]*>/, '')
          .replace(/<\/svg>$/, '')
      : '';

export interface IconProps {
  /** a name from src/shell/icons.ts, or back, full or link */
  name?: string;
  /** instead of a name: the paths of a picture of its own (the tools with no icon in the shared set, views.js
      TOOL_PICS), drawn in the same <svg> */
  drawing?: string;
  /** width and height in pixels (20, as ICONS.svg) */
  size?: number;
  /** filled with the text color (the favorite star when on) */
  filled?: boolean;
  className?: string;
}

/** One of the app's line icons, the same <svg class="ic"> ICONS.svg writes, hidden from screen readers. */
export function Icon({ name = '', drawing: own, size = 20, filled = false, className }: IconProps) {
  const inner = own ?? drawing(name);
  if (!inner) return null;
  return (
    <svg
      className={className ? `ic ${className}` : 'ic'}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      // fixed drawings from this file, src/shell/icons.ts and views.js, never page or saved text
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
