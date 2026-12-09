/*
 * Recent's own buttons, in the computer's sidebar (sidebar.tsx) and in More (tabbar.tsx): an X at the end of each
 * page takes it off the list, and Clear beside the heading empties it (favorites.ts forgetRecent). The sidebar shows
 * a row's X when the row is pointed at or reached with the keyboard, and always on a touch screen (app.css
 * .recent-x, .recent-clear).
 */
import { Icon } from '../ui/icon.tsx';
import { forgetRecent, type PageLink } from './favorites.ts';

/** a page's X (its address in data-recent-x) */
export function RecentX({ page, size, onClick }: { page: PageLink; size: number; onClick?: () => void }) {
  return (
    <button
      type="button"
      className="recent-x"
      data-recent-x={page.h}
      aria-label={`Remove ${page.t} from Recent`}
      title="Remove from Recent"
      onClick={onClick}
    >
      <Icon name="close" size={size} />
    </button>
  );
}

export function RecentClear({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      className="recent-clear"
      data-recent-clear=""
      aria-label="Clear recent pages"
      onClick={onClick}
    >
      Clear
    </button>
  );
}

/** what a list does with its X (the page's address, and where its row is) and its Clear (null) */
export type OnRecent = (h: string | null, at: number) => void;

/** take the page off Recent (null: every page), then keep the keyboard in the list it was in (box): on the next
    page's X, else the one before; once the list is gone, on what is beside it (See all courses in the sidebar,
    the first page in More) */
export function removeRecent(box: HTMLElement, h: string | null, at: number) {
  forgetRecent(h); // the sidebar and More are drawn again before this returns
  const left = [...box.querySelectorAll<HTMLElement>('[data-recent-x]')];
  const to = h === null ? undefined : left[Math.min(at, left.length - 1)];
  (to ?? box.querySelector<HTMLElement>('.sb-more') ?? box.querySelector<HTMLElement>('a'))?.focus({
    preventScroll: true,
  });
  if (h === null) VIEWS.toast('Recent pages cleared.');
}
