/*
 * The parts of the app still written in plain JavaScript, as the typed files see them on window: only the members
 * a typed file uses, typed from their source. When a part becomes TypeScript, its entry here is removed and
 * src/core/globals.ts takes its real type (`typeof import(…)`).
 */
import type { Learner } from './core/store.ts';
import type { Course, CpmLesson, Question, Unit } from './core/types.ts';

interface LegacyHelpers {
  esc(s: unknown): string;
  /** HTML as plain text */
  plain(html: unknown): string;
  plural(k: number, one: string, many?: string): string;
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
  /** '0' to '12', 'adult', or '' for not set */
  setGrade(v: string | null | undefined): void;
  meTabs?(on: 'profile' | 'settings'): string;
  mergeHelp(): string;
  notFound(root: HTMLElement): void;
  find(raw: string): LegacySearch;
  /** a test for text that has every word of q */
  matcher(q: string, opts?: { whole?: boolean }): (text: string) => boolean;
  /** Procademy's own skills for a topic (none when it is another subject) */
  mathTopic(q: string): string[];
  suggest?(q: string, n: number): string[];
  popular?(): { list: string[]; grade: string | null };
}

/** a calculator value: an exact fraction (q) or a decimal (v) */
type LegacyCalcValue = { q: true; n: bigint; d: bigint } | { q: false; v: number };

interface LegacyCalcResult {
  value?: LegacyCalcValue;
  answer?: { text: string; html: string };
  error?: string;
}

interface LegacyWord {
  id: string;
  term: string;
  grade: number;
  def: string;
  ex: string;
  also: string[];
  link: boolean;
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
  var APP: { applyPrefs(): void; refreshStats(): void; render(): void };
  var BADGES: { all(): LegacyBadge[]; check(quiet?: boolean): LegacyBadge[]; flag(k: string): void };
  var TOPICS: { href(topic: string, grade: unknown): string; clip(s: unknown): string };
  var TROPHIES: { longest(st?: Learner): number };
  var COACH: { TIPS: Record<string, string>; canSpeak(): boolean; say(html: string, onEnd?: () => void): boolean };
  var REPORT: {
    areaOf(sid: string): string;
    FLAG_WHY: Record<string, string>;
    flaggedText(f: LegacyFlag): string;
    plannedReady(st: Learner, t: LegacyTest): number;
    privateNote(kind: string): string;
    tutorUse(
      raw: string | null,
      since: number,
      until?: number,
    ): { chats: number; asked: number; all: number; titles: { title: string; t: number }[] };
  };
  var CPMVIEWS: { lessonName(l: CpmLesson): string };
  /** the math glossary (src/practice/words.js) */
  var WORDS: { LIST: LegacyWord[]; byId: Record<string, LegacyWord>; slug(t: string): string };
  var VOCAB: { linkify(el: HTMLElement, opts?: { topic?: string }): number };
  var STEPS: { fromQuestion(q: { prompt: string }): string | null };
  var CALCULATOR: { calc(src: string, ctx?: { deg?: boolean; vars?: boolean }): LegacyCalcResult } | undefined;
  var WORKSHEET: {
    build(src: { skills: string[] }, n: number, seed: string): { sid: string; q: Question }[];
    sheet(
      root: HTMLElement,
      src: { title: string; sub?: string; items: { sid?: string; q: Question }[]; back: string; backLabel?: string },
    ): void;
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

export type { LegacyBadge, LegacyCalcResult, LegacyFlag, LegacyTest };
