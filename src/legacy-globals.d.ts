/*
 * The parts of the app still written in plain JavaScript, as the typed files see them on window: only the members
 * a typed file uses, typed from their source. When a part becomes TypeScript, its entry here is removed and
 * src/core/globals.ts takes its real type (`typeof import(…)`).
 */
import type { Finished, Session } from './core/engine.ts';
import type { Course, CpmBook, CpmChapter, CpmLesson, Unit } from './core/types.ts';
import type { SiteGroups } from './shell/tabbar.tsx';
import type { ChatMessage, TutorContext } from './tutor/tutor.ts';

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

/** one tool: [key, href, name, line, icon (a name in src/shell/icons.ts, or the paths of its own drawing), hue] */
type LegacyTool = [key: string, href: string, name: string, line: string, icon: string, hue: number];

interface LegacyHelpers {
  /** a Settings switch row, as HTML (keys: the shortcut shown beside it) */
  setToggle(id: string, label: string, help: string, on: boolean, keys?: string): string;
  esc(s: unknown): string;
  /** every tool (views.js toolList) */
  toolList(): LegacyTool[];
  /** a one-line example for a tool, opening it ready to go: [what, where] */
  toolTry(key: string): [what: string, href: string] | null;
  /** hands-on tools for a skill or a lesson's topic */
  toolSuggestions(id: string, text: string): [href: string, label: string][];
  /** up to four tools that fit what the learner is studying: [key, why] */
  studyTools(): [key: string, why: string][];
  /** the tools opened lately on this device, newest first */
  usedTools(): string[];
  /** the tools in Practice and play, in the order that suits the learner's grade */
  playKeys(): string[];
  /** HTML as plain text */
  plain(html: unknown): string;
  plural(k: number, one: string, many?: string): string;
  /** a number with thousands separators: 1,250 */
  fmt(k: number): string;
  skillHref(sid: string): string;
  skillRow(sid: string, opts?: { where?: string }): string;
  testSoon(): { ids: Set<string>; when: string; name: string } | null;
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
  /** the document's one listener for every Save button ([data-save]) */
  wireSaving(): void;
  searchBox(o: {
    id: string;
    label: string;
    placeholder?: string;
    value?: string;
    labelled?: boolean;
    landmark?: boolean;
    cls?: string;
  }): string;
  isSaved(id: string): boolean;
  /** the course for each grade, Kindergarten (0) to 12 */
  courseFor: string[];
  /** the skills saved to study later, newest first */
  laterIds(): string[];
  home: {
    prepare(): void;
    isNew(): boolean;
    greeting(): string;
    goodRun(): number;
    dayTip(): string;
    bestNext(): { href: string; label: string; after: string } | null;
    continueTarget(): {
      href: string;
      label: string;
      sub: string;
      resume?: string;
      course?: Course;
      pct?: number;
    } | null;
    resumeSet(key: string): void;
    nowList(): { icon: string; what: string; why: string; href: string; go?: string }[];
    welcomeCard(): string;
    wireWelcome(root: HTMLElement, refresh: () => void): void;
    todayCard(): string;
    wireToday(root: HTMLElement, refresh: () => void): void;
    wireWhatIs(root: HTMLElement): void;
    dayDetail(iso: string): string;
    weekRecap(): string;
    notes(): string;
    wireNotes(root: HTMLElement): void;
  };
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

/** the pages views.js draws into a root (the router's routes) */
interface LegacyPages {
  course(root: HTMLElement, cid: string): void;
  unit(root: HTMLElement, cid: string, uid: string): void;
  skill(root: HTMLElement, sid: string): void;
  practice(root: HTMLElement, sid: string): void;
  unitTest(root: HTMLElement, cid: string, uid: string): void;
  challenge(root: HTMLElement, cid: string): void;
  masteryChallenge(root: HTMLElement, cid: string): void;
  quiz(root: HTMLElement, cid: string, uid: string): void;
  boss(root: HTMLElement, cid: string, uid: string): void;
  speed(root: HTMLElement, sid: string): void;
  daily(root: HTMLElement): void;
  weekly(root: HTMLElement): void;
  warmup(root: HTMLElement): void;
  summer(root: HTMLElement): void;
  ready(root: HTMLElement): void;
  review(root: HTMLElement): void;
  /** a quick round of five mistakes; back is where its Back goes */
  quickFive(root: HTMLElement, back: string): void;
  progress(root: HTMLElement): void;
  settings(root: HTMLElement): void;
  notes(root: HTMLElement): void;
  search(root: HTMLElement, q: string): void;
  mastered(root: HTMLElement): void;
  /** the site's pages in groups, as All pages and More list them */
  pageGroups(): SiteGroups;
  /** the site's name as the learner set it */
  brand(): string;
}

interface LegacyViews extends LegacyPages {
  _h: LegacyHelpers;
  bigIdea(sid: string): string;
  toast(msg: string): void;
  /** up to five skills to practice next, each with why */
  nextUp?(): { id: string; why: string }[];
  /** '0' to '12', 'adult', or '' for not set */
  setGrade(v: string | null | undefined): void;
  meTabs?(on: 'profile' | 'settings'): string;
  mergeHelp(): string;
  /** what the tool pages share; how(key) is a tool's folded how-to (views.js toolHow), empty for a tool without one */
  tools: {
    how?(id: string): string;
    /** a tool's remembered choices (views.js toolPref): read them, or merge patch in and save */
    pref?(tool: string, patch?: Record<string, unknown>): Record<string, unknown>;
  };
  notFound(root: HTMLElement): void;
  /** the grade's name: Kindergarten, 7th grade */
  ordinal(g: number): string;
  /** a grid of cards with no half-empty last row (sets --cols, again as it is resized); call what it gives after
      cards are hidden or shown */
  balance(grid: HTMLElement, minW: number): () => void;
  find(raw: string): LegacySearch;
  /** a test for text that has every word of q */
  matcher(q: string, opts?: { whole?: boolean }): (text: string) => boolean;
  /** Procademy's own skills for a topic (none when it is another subject) */
  mathTopic(q: string): string[];
  /** skills that match a search, at most 40: those nearest the grade (opts.grade, else the learner's) first */
  findSkills(q: string, opts?: { whole?: boolean; grade?: number | null }): string[];
  suggest?(q: string, n: number): string[];
  popular?(): { list: string[]; grade: string | null };
}
interface LegacyBadge {
  id: string;
  name: string;
  at: number | null;
}

declare global {
  /* what the site reads of the browser beyond the standard DOM types: an iPhone's home-screen app (standalone),
     the phone's Save-Data and connection, and its memory */
  interface Navigator {
    standalone?: boolean;
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  }
  var VIEWS: LegacyViews;
  var APP: {
    applyPrefs(): void;
    refreshStats(): void;
    /** folds the computer's menu to a rail of icons, or opens it */
    railSide?(on: boolean): void;
    render(): void;
    /* set by the parts of the page frame as they start (src/shell/) */
    LAZY?: Record<string, (() => Promise<unknown>)[]>;
    sectionOf?(path: string): string;
    toolFull?(on: boolean): void;
    sideAt?(): 'left' | 'right';
    placeSide?(at: string): void;
    /** the 30-second tour */
    tour?(): void;
    /** back a page, or up the breadcrumbs */
    goBack?(): void;
    /** a phone's share sheet for a link; false when there is none (it is copied instead) */
    shareSheet?(url: string, title?: string): boolean;
    /** Home drawn afresh, with what other devices saved */
    refreshHome?(): Promise<void>;
    /** said to screen readers; urgent interrupts */
    announce?(text: string, urgent?: boolean): void;
    /** kept in the problem log on this device */
    logProblem?(kind: string, msg: string, where?: string): void;
    problemText?(): string;
    speedText?(): string;
    /** a practice set is on screen and under way */
    inSet?(): boolean;
    /** runs fn now, or once the practice set on screen ends */
    whenFree?(fn: () => void): void;
    /** a page's code fetched ahead */
    fetchAhead?(href: string): void;
    /* for the test suite: the read-aloud caption, the last file saved, and the tutor's kept answers */
    _caption?(): string;
    _lastFile?: { name: string; text: string } | null;
    _tutorKept?: {
      key(history: ChatMessage[], ctx: TutorContext | null | undefined): string | null;
      put(k: string, a: unknown): void;
      name(): string;
    };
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
  var CPMVIEWS: {
    lessonName(l: CpmLesson): string;
    /** the class lesson the learner set, moved on by its pace */
    current(): { book: string; lesson: string } | null;
    /** the class lesson's card (In class now) */
    classNow(): {
      title: string;
      short: string;
      chapter: number;
      name: string;
      topic: string;
      hue: number;
      left: string;
      /** the level dots, as HTML */
      levels: string;
      ask: string;
      bookHref: string;
      lessonHref: string;
      practiceHref: string | null;
      homeworkHref: string;
      prep: { href: string; n: number } | null;
    } | null;
    /** lessons in every book that match a search, at most n */
    lessonHits(q: string, n: number): { b: CpmBook; ch: CpmChapter; l: CpmLesson }[];
    cpmPractice(root: HTMLElement, bookId: string, lessonId: string): void;
    cpmChapterPractice(root: HTMLElement, bookId: string, n: string): void;
  };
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
}

export type { LegacyBadge, LegacyTool };
