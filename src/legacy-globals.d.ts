/*
 * The parts of the app still written in plain JavaScript, as the typed files see them on window: only the members
 * a typed file uses, typed from their source. When a part becomes TypeScript, its entry here is removed and
 * src/core/globals.ts takes its real type (`typeof import(…)`).
 */
import type { Finished, Session } from './core/engine.ts';
import type { Course, CpmLesson, Unit } from './core/types.ts';

interface LegacyExerciseOpts {
  back?: string;
  backLabel?: string;
  again?: () => void;
  againLabel?: string;
  banner?: string;
  challengeLabel?: string;
  minutes?: number;
  next?: { href: string; label: string };
  relaxed?: boolean;
  resumed?: boolean;
  onFinish?(s: Session, f: Finished): void;
  /** a page with its own result screen (the placement check) */
  result?(s: Session, f: Finished): void;
  summaryExtra?(s: Session, f: Finished): string;
}

interface LegacyHelpers {
  esc(s: unknown): string;
  /** HTML as plain text */
  plain(html: unknown): string;
  plural(k: number, one: string, many?: string): string;
  /** a number with thousands separators: 1,250 */
  fmt(k: number): string;
  skillHref(sid: string): string;
  tutorCtx(c: Record<string, unknown> | null): void;
  courseHref(c: { id: string }): string;
  unitHref(c: { id: string }, u: { id: string }): string;
  /** a course's style="…" attribute: its hue */
  courseVar(c: { hue?: number | null }): string;
  /** a course's or book's short label in a badge */
  mono(icon: string | undefined, cls: string): string;
  /** one choice from a few: radio buttons in the .seg track; opts are [value, label, extra attributes] */
  choice(o: {
    id?: string;
    label?: string;
    labelledBy?: string;
    opts: [string | number, string, string?][];
    cur: unknown;
    attr?: string;
    cls?: string;
    attrs?: string;
  }): string;
  /** the level dots for a skill's level */
  lvl(level: number, big?: boolean): string;
  practiceHref(sid: string): string;
  /** the exercise player: runs a set in root */
  exercise(root: HTMLElement, s: Session, opts?: LegacyExerciseOpts): void;
  /** a Settings row with a choice: its name, a line of help, then the choice; opts are [value, label, lang, aria-label] */
  setSeg(
    id: string,
    label: string,
    help: string,
    opts: [string | number, string, string?, string?][],
    cur: unknown,
    keys?: string,
  ): string;
  searchBox(o: {
    id: string;
    label: string;
    placeholder?: string;
    value?: string;
    labelled?: boolean;
    landmark?: boolean;
    cls?: string;
  }): string;
}

/** what the main search finds for a query (VIEWS.find) */
interface LegacySearch {
  q: string;
  rest: string;
  grade: number | null;
  numbered: boolean;
  /** a course or CPM book the query may have meant */
  guess: { id: string; title: string; icon?: string; hue?: number | null; chapters?: unknown } | null;
  /** [id, href, title, description, icon] */
  tools: [string, string, string, string, string][];
  courses: Course[];
  units: { c: Course; u: Unit }[];
  skills: string[];
  cpm: { href: string; title: string; where: string }[];
  words: { id: string; term: string; def: string }[];
  /** [id, name, formula html] */
  formulas: [string, string, string][];
  help: { href: string; title: string; line: string }[];
  chats: { id: string; title: string; snip: string }[];
}

interface LegacyViews {
  _h: LegacyHelpers;
  toast(msg: string): void;
  /** up to five skills to practice next, each with why */
  nextUp?(): { id: string; why: string }[];
  /** '0' to '12', 'adult', or '' for not set */
  setGrade(v: string | null | undefined): void;
  meTabs?(on: 'profile' | 'settings'): string;
  mergeHelp(): string;
  /** the tools page; how(key) is a tool's folded how-to (views.js toolHow), empty for a tool without one */
  tools?: { how?(id: string): string };
  notFound(root: HTMLElement): void;
  find(raw: string): LegacySearch;
  /** a test for text that has every word of q */
  matcher(q: string, opts?: { whole?: boolean }): (text: string) => boolean;
  /** Procademy's own skills for a topic (none when it is another subject) */
  mathTopic(q: string): string[];
  /** skills that match a search, at most 40: those nearest the grade (opts.grade, else the learner's) first */
  findSkills(q: string, opts?: { whole?: boolean; grade?: number | null }): string[];
  suggest?(q: string, n: number): string[];
  popular?(): { list: string[]; grade: string | null };
  /** the streak and points pills in the header */
  stats?(): string;
}

/** a calculator value: an exact fraction (q) or a decimal (v) */
type LegacyCalcValue = { q: true; n: bigint; d: bigint } | { q: false; v: number };

interface LegacyCalcResult {
  value?: LegacyCalcValue;
  answer?: { text: string; html: string };
  error?: string;
}

interface LegacyBadge {
  id: string;
  name: string;
  at: number | null;
}

interface LegacyTest {
  id: string;
  name: string;
  date: string;
  ids?: string[];
}

interface LegacyFlag {
  skill: string;
  seed: string | number;
  why: string;
  note?: string;
}

declare global {
  var VIEWS: LegacyViews;
  var APP: {
    applyPrefs(): void;
    refreshStats(): void;
    render(): void;
    /** a message that stays until it's put away */
    notice(
      text: string,
      opts?: {
        id?: string;
        icon?: string;
        ok?: string;
        actions?: [string, (bar: HTMLElement) => void][];
        quiet?: boolean;
      },
    ): HTMLElement;
  };
  var CPMVIEWS: { lessonName(l: CpmLesson): string };
  var CALCULATOR: { calc(src: string, ctx?: { deg?: boolean; vars?: boolean }): LegacyCalcResult } | undefined;
  /** the site owner's Firebase project (src/account/firebase-config.ts); null keeps profiles on each device */
  var PROCADEMY_FIREBASE: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
    signIn?: ('google' | 'github' | 'facebook' | 'emailLink')[];
    /** the made-up domain a username signs in under (default: the project's firebaseapp.com address) */
    usernameDomain?: string;
  } | null;
  /** set by the one-file offline build */
  var PROCADEMY_OFFLINE: boolean | undefined;
  /** set by the one-file offline build: the tutor worker's source text */
  var PROCADEMY_WORKER: string | undefined;
  /** the daily puzzles (src/tools/puzzles.js), loaded with the puzzles page */
  var PUZZLES: {
    /** what is kept: the daily puzzles solved, by day then kind (stars) */
    load(): { done: Record<string, Record<string, number> | undefined>; three: Record<string, unknown> };
    /** the daily puzzles solved on a day, by kind */
    doneOn(date: string): Record<string, number>;
    /** days with a daily puzzle solved (any kind), newest first */
    solvedDays(): string[];
    season(iso?: string): 'fall' | 'winter' | 'spring' | 'summer';
    /** a drawn picture for the season: 'fall', 'winter', 'spring' or 'summer' */
    seasonArt(sea: string, size?: number): string;
  };
}

export type { LegacyBadge, LegacyCalcResult, LegacyFlag, LegacyTest };
