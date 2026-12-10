/*
 * The parts of the app still written in plain JavaScript, as the typed files see them on window: only the members
 * a typed file uses, typed from their source. When a part becomes TypeScript, its entry here is removed and
 * src/core/globals.ts takes its real type (`typeof import(…)`).
 */
import type { Learner } from './core/store.ts';
import type { Question } from './core/types.ts';

interface LegacyHelpers {
  esc(s: unknown): string;
  /** HTML as plain text */
  plain(html: unknown): string;
  plural(k: number, one: string, many?: string): string;
  skillHref(sid: string): string;
  tutorCtx(c: Record<string, unknown> | null): void;
}

interface LegacyViews {
  _h: LegacyHelpers;
  toast(msg: string): void;
  /** '0' to '12', 'adult', or '' for not set */
  setGrade(v: string | null | undefined): void;
  meTabs?(on: 'profile' | 'settings'): string;
  mergeHelp(): string;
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

interface LegacyTutorOpen {
  ask?: string;
}

declare global {
  var VIEWS: LegacyViews;
  var APP: { applyPrefs(): void; refreshStats(): void; render(): void };
  var BADGES: { all(): LegacyBadge[]; check(quiet?: boolean): LegacyBadge[] };
  var ICONS: { svg(name: string, size?: number): string };
  var TROPHIES: { longest(st?: Learner): number };
  var COACH: { TIPS: Record<string, string> };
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
  var TUTORUI: {
    open(opts?: LegacyTutorOpen): void;
    reset(): void;
    setContext(c: Record<string, unknown> | null): void;
  };
  var TUTORPAGE: { tutorPage(el: HTMLElement, id?: string): void };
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
}

export type { LegacyBadge, LegacyFlag, LegacyTest };
