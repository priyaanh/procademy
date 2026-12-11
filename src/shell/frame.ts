/*
 * What the parts of the page frame share (src/shell/shell setup fills it in as it starts, in order): the page's
 * <main>, the page on screen, the menus and the breadcrumbs. A part reads it when it acts, never when it loads,
 * since each piece is set only once the frame has made it.
 */
import type { PackedSession, Session } from '../core/engine.ts';
import type { crumbsLine } from './crumbs.tsx';
import type { Here } from './page-flow.ts';
import type { Sidebar } from './sidebar.tsx';
import type { TabsAndMore } from './tabbar.tsx';

/** a practice set left halfway, for the note on the next page that offers to go back to it */
export interface LeftSet {
  /** the set's address, with its # */
  key: string;
  packed: PackedSession;
  title: string;
  /** the question it was on, and how many there are */
  i: number;
  n: number;
}

export interface Frame {
  /** the exercise player keeps the practice set it runs on it */
  main: HTMLElement & { __session?: Session };
  /** the page on screen */
  here: Here;
  /** draws the page on screen again */
  render: () => void;
  tabs: TabsAndMore;
  side: Sidebar;
  crumbs: ReturnType<typeof crumbsLine>;
  /** less motion: the learner's setting (data-motion) or the device's */
  calm: () => boolean;
  /** a tool on the whole screen, or back */
  toolFull: (on: boolean) => void;
  /** set as a practice set is left halfway, cleared as any other page is left */
  leftSet: LeftSet | null;
}

export const frame = { here: { path: '', title: '' }, leftSet: null } as unknown as Frame;

/** the line icon several of the frame's bars close with */
export const CLOSE_IC =
  '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
