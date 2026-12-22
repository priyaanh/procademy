/* Everything the site remembers lives in one localStorage key. Nothing is sent anywhere. */

import type { Change, PackedSession } from './engine.ts';

/** one day's practice: questions, right answers, points, and (since November 2026) about how many seconds */
export interface DayLog {
  q: number;
  right: number;
  pts: number;
  sec?: number;
  /** how many rounds of today's practice were done */
  daily?: number;
  [extra: string]: unknown;
}

export interface SkillProgress {
  level: number;
  tries: number;
  right: number;
  sets: number;
  last: number;
  ivl?: number;
  /** 'YYYY-MM-DD' of the next review */
  due?: string;
  [extra: string]: unknown;
}

export interface MissedQuestion {
  skill: string;
  seed: string | number;
  t: number;
  /** the kind of mistake the coach saw in it (sign, flip, …) */
  slip?: string;
  /** right answers since it was missed (it leaves Review after ENGINE.WINS_TO_CLEAR) */
  wins?: number;
  /** when it was last missed */
  last?: number;
  /** the set it was missed in */
  set?: string;
  /** what the learner answered */
  said?: string;
  /** when it moved to the archive (profile.oldMistakes) */
  archived?: number;
}

/** a learner's own note and tag on a mistake (why: 'careless' or 'unknown') */
export interface JournalEntry {
  skill: string;
  seed: string | number;
  note?: string;
  why?: string;
  said?: string;
  t: number;
  fixed?: number;
  [extra: string]: unknown;
}

/** a finished set with misses, kept so it can be tried again */
export interface MissedSet {
  seed: string;
  kind: string;
  title: string;
  skillId: string | null;
  n: number;
  miss: number;
  t: number;
  items: [string, string | number][];
}

export interface Mistake {
  n: number;
  skills: Record<string, number>;
}

export interface WordProgress {
  ivl?: number;
  due?: string;
  seen?: number;
  right?: number;
  [extra: string]: unknown;
}

export interface LessonNote {
  text: string;
  t: number;
}

/** streak savers: how many are held, the streak length last rewarded, days a saver kept */
export interface Savers {
  n: number;
  mark: number;
  used: Record<string, boolean>;
}

/** the learner's avatar: a color (hue) and the looks chosen on the Profile page */
export interface Avatar {
  hue?: number;
  /** the picture avatar of older saves */
  emoji?: string;
  shape?: string;
  face?: string;
  pattern?: string;
  frame?: string;
  shade?: string | null;
}

/** device id → when it last saved to the account */
export type Devices = Record<string, { name?: string; at?: number } | null>;

export interface NoteReply {
  text: string;
  t: number;
}

/** a learner's note asking a parent for help (Progress page) */
export interface HelpNote {
  text: string;
  skill?: string | null;
  t?: number;
  seen?: boolean;
  reply?: NoteReply;
}

/** a parent's note for the learner's Home page (Family and class) */
export interface ParentNote {
  text: string;
  by: string;
  t: number;
  seen: boolean;
  reply?: NoteReply;
}

/** practice a parent assigned */
export interface Assignment {
  id: string;
  title: string;
  ids: string[];
  t: number;
}

/** a test a parent put on the calendar */
export interface PlannedTest {
  id: string;
  name: string;
  date: string;
  ids?: string[];
  by?: string;
  t?: number;
}

/** a question the learner flagged in practice, for a grown-up to check */
export interface FlaggedQuestion {
  skill: string;
  seed: string | number;
  why: string;
  note?: string;
  t?: number;
}

/** one change of the daily or weekly goal (profile.goalLog) */
export interface GoalChange {
  t: number;
  goal: number;
  week: number;
}

/** a practice test for a CPM chapter: right of total, and [right, total] for each lesson */
export interface PrepTest {
  t: number;
  right: number;
  total: number;
  byLesson: Record<string, [number, number]>;
}

/** the plan for a CPM chapter test (profile.prep) */
export interface PrepPlan {
  weekdays?: number[];
  lessons?: string[];
  book: string;
  ch: number;
  date: string;
  done?: Record<string, boolean>;
  tests?: PrepTest[];
  check?: Record<string, boolean>;
}

/** the learner's tutor choices (profile.tutor) */
export interface TutorPref {
  ratings?: { t: number; v: string; why: string }[];
  memory?: boolean;
  memoryFrom?: number;
  length?: string | null;
  textSize?: number;
  lang?: string;
  voice?: boolean;
  cloudOff?: string[];
  engine?: string;
  enabled?: boolean;
  unlimited?: boolean;
}

/** the practice player's choices (profile.player) */
export interface PlayerPref {
  len?: number;
  sound?: boolean;
  vol?: string;
  buzz?: boolean;
  timer?: boolean;
  auto?: boolean;
  focus?: boolean;
  why?: boolean;
  hintStyle?: string;
  /** the language of the feedback after an answer */
  fbLang?: string;
  /** questions in Spanish */
  es?: boolean;
}

/** one member's week in a family league */
export interface LeagueRow {
  m: string;
  n: string;
  w: string;
  p: number;
  d: number;
  q: number;
  z: number;
  s: Record<string, number>;
  t: number;
}

/** the family league the learner is in (profile.league) */
export interface League {
  id: string;
  name: string;
  me: string;
  myName?: string;
  week?: string;
  rows?: Record<string, LeagueRow>;
  last?: { week: string; rows: LeagueRow[] } | null;
  remind?: boolean;
  joined?: number;
}

/** profile.typing: the best words per minute for each kind */
export interface TypingSave {
  best?: Record<string, number>;
}

export interface ScoutReq {
  id: string;
  label: string;
  level: number;
  text: string;
  /** the day it was done, or '' */
  done?: string;
  note?: string;
}

/** a merit badge as profile.scouts keeps it; a removed one is { gone, t } */
export interface ScoutBadgeSaved {
  id?: string;
  name?: string;
  counselor?: string;
  started?: string;
  done?: string;
  notes?: string;
  reqs?: ScoutReq[];
  t?: number;
  gone?: boolean;
}

export interface ScoutsSave {
  badges?: Record<string, ScoutBadgeSaved>;
}

/** a day in the piano practice log; an empty one records a removal */
export interface PianoLogEntry {
  min: number;
  pieces: string[];
  note: string;
  t?: number;
}

/** a note-reading flashcard's box and counts */
export interface PianoCard {
  box: number;
  right: number;
  miss: number;
  t?: number;
}

export interface PianoSave {
  log?: Record<string, PianoLogEntry>;
  cards?: Record<string, PianoCard>;
  goal?: number;
}

/** an entry on the family calendar; a removed one is kept as { gone, t } */
export interface CalendarEntry {
  title: string;
  kind: string;
  date: string;
  time: string;
  dur: number;
  repeat: string;
  days: number[];
  until: string;
  skip: string[];
  who: string;
  notes: string;
  t: number;
  gone?: boolean;
}

export interface CalendarSave {
  events?: Record<string, Partial<CalendarEntry>>;
}

/** a set of skills the learner made in Practice and play */
export interface SavedSet {
  id: string;
  name: string;
  ids: string[];
  t: number;
}

/** what was left of a session's limit: questions, or milliseconds */
export interface SessionLeft {
  questions?: number;
  ms?: number;
}

/** a Practice and play session left before its end, to pick up later (profile.ulLast) */
export interface PracticeStop {
  href: string;
  title: string;
  n: number;
  right: number;
  left?: SessionLeft | null;
  t: number;
}

export type WelcomeMode = 'practice' | 'tutor' | 'cpm' | 'parent';

/** Drafts from older builds may be partial or store a grade as a number. */
export interface WelcomeDraft {
  mode?: WelcomeMode;
  level?: string | number | null;
  goal?: number;
  name?: string;
  hue?: number;
  tried?: boolean;
  t?: number;
}

export interface HomeworkPlan {
  due: string;
  what?: string;
  book?: string;
  lesson?: string;
}

/** Home also stores its layout and the skills seen in each course. */
export interface Profile {
  name: string;
  theme: string;
  textSize: string;
  enrolled: string[];
  /** the weekly rest day, 0 Sunday to 6 Saturday, or null */
  restDay?: number | string | null;
  /** quiet hours: no sounds and no nudges */
  quiet?: { from?: number | null; to?: number | null };
  /** null: as each practice sets it */
  timeLimits?: 'more' | 'double' | 'off' | string | null;
  /** the 30-second tour: taken, or to start on the next visit to Home */
  toured?: boolean;
  tourNext?: boolean;
  /** the newest update the learner has seen (What's new) */
  seenUpdate?: string;
  /** each tool's first-visit tip: when it was shown */
  tipsSeen?: Record<string, number>;
  /** the tab last chosen on a tabbed page (src/shell/page-frame.ts) */
  uiTabs?: Record<string, string>;
  /** the class lesson in a CPM book */
  cpm?: { book: string; lesson: string; pace?: number; from?: string; since?: string } | null;
  /** course id → where a placement check said to start */
  placed?: Record<string, { start?: string | null; known?: (string | undefined)[]; at?: number }>;
  /** 'course/unit' → when its boss level was beaten */
  bosses?: Record<string, number>;
  /** skill id → the best Beat your best run */
  best?: Record<string, { right: number; total: number; ms: number; at: number }>;
  /** week → this week's challenge solved */
  weekly?: Record<string, { first: boolean; at: number }>;
  /** [when, skill, seed] of each mistake fixed, newest first */
  fixedLog?: [number, string, string | number][];
  mjournal?: Record<string, JournalEntry>;
  missedSets?: MissedSet[];
  oldMistakes?: MissedQuestion[];
  avatar?: Avatar;
  /** the banner chosen on the Profile page */
  banner?: string;
  favSubject?: string | null;
  /** 0 (Kindergarten) to 12, or null when not set or an adult */
  grade?: number | null;
  adult?: boolean;
  devices?: Devices;
  /** course id → when it was started over */
  resets?: Record<string, number>;
  /** the daily goal, in questions */
  goal?: number;
  /** the original daily goal to restore after a busy day */
  busy?: { day: string; goal: number } | null;
  /** the weekly goal, in days */
  weekGoal?: number;
  goalLog?: GoalChange[];
  /** the day the welcome-back boost was given */
  backBoost?: string;
  /** the Monday of the last week whose goal was met */
  weekMet?: string;
  helpNote?: HelpNote | null;
  /** shown in the class standings under a nickname */
  standing?: { on: boolean; nick: string };
  shareId?: string | null;
  parentNote?: ParentNote;
  assigned?: Assignment[];
  tests?: PlannedTest[];
  flagged?: FlaggedQuestion[];
  /** a parent's daily limit, in minutes */
  limit?: number | null;
  tutorOff?: boolean;
  chatTitlesShared?: boolean;
  /** the day the limit was last told */
  limitSaid?: string;
  /** when a parent set the site up in the welcome */
  parentSetup?: number;
  homework?: HomeworkPlan | null;
  firstWeekDone?: boolean;
  levelsSeen?: boolean;
  seenNews?: string | null;
  /** the Monday of the weekly recap last put away */
  recapSeen?: string;
  prep?: PrepPlan | null;
  tutor?: TutorPref;
  player?: PlayerPref;
  lang?: string;
  langAsked?: boolean;
  /** the page Procademy opens on, or null for Home */
  startPage?: string | null;
  starredWords?: string[];
  league?: League | null;
  typing?: TypingSave;
  scouts?: ScoutsSave;
  piano?: PianoSave;
  calendar?: CalendarSave;
  sets?: SavedSet[];
  ulLast?: PracticeStop | null;
  /** the day the puzzle of the day was done */
  pod?: string;
  savedQuestions?: { skill: string; seed: string | number; spot?: boolean; note: string }[];
  /** set key → a set paused on purpose */
  paused?: Record<string, PackedSession>;
  /** a set left halfway, for Home's Continue */
  lastSet?: { key: string; packed: PackedSession };
  welcomed?: boolean;
  wlDraft?: WelcomeDraft | null;
  [extra: string]: unknown;
}

export interface LogEvent {
  t: number;
  kind: string;
  skill?: string | null;
  course?: string | null;
  unit?: string | null;
  title?: string;
  right: number;
  total: number;
  pts?: number;
  changes?: Change[];
  [extra: string]: unknown;
}

/** the whole of what's saved under procademy.v1 */
export interface Learner {
  v: number;
  profile: Profile;
  points: number;
  skills: Record<string, SkillProgress>;
  days: Record<string, DayLog>;
  /** newest first, capped */
  log: LogEvent[];
  /** capped */
  missed: MissedQuestion[];
  /** skill ids, most recent first */
  recent: string[];
  /** kind of slip → counts (see COACH.diagnose) */
  mistakes: Record<string, Mistake>;
  /** badge id → when it was earned (see BADGES) */
  badges: Record<string, number>;
  /** moments some badges need: steps, grapher, tutor, challenge → when */
  flags: Record<string, number>;
  /** math word id → flashcard progress (see VOCAB) */
  words: Record<string, WordProgress>;
  /** skill id → the learner's own note on a lesson */
  notes: Record<string, LessonNote>;
  savers: Savers;
  saved?: number;
  [extra: string]: unknown;
}

interface Copy {
  t: number;
  data: string;
}

type Listener = (state: Learner) => void;

const KEY = 'procademy.v1';
const SECRET: string[] = []; // profile fields that must never enter a backup (none yet)
const blank = (): Learner => ({
  v: 1,
  profile: { name: '', theme: 'system', textSize: 'normal', enrolled: [] },
  points: 0,
  skills: {},
  days: {},
  log: [],
  missed: [],
  recent: [],
  mistakes: {},
  badges: {},
  flags: {},
  words: {},
  notes: {},
  savers: { n: 0, mark: 0, used: {} },
});

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

let state: Learner | null = null;
let memory: Map<string, string> | null = null; // in tests: a fake storage so real data is untouched
let memLimit = 0; // tests: how many characters the fake storage holds before it's full (0: no limit)
let lastAnswer = 0; // when the last answer was counted, for the time spent
const BACKUPS = 'procademy.backup.v1',
  WEEK = 7 * 864e5;
const DAMAGED = 'procademy.damaged.v1'; // progress that couldn't be read, kept as it was in case it can be mended

/** this device's storage, or the tests' stand-in for it; set() throws when there's no room, as localStorage does */
const raw = {
  get(k: string): string | null {
    try {
      return memory ? (memory.get(k) ?? null) : localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string): void {
    if (!memory) {
      localStorage.setItem(k, v);
      return;
    }
    if (
      memLimit &&
      [...memory].reduce((n, [x, y]) => n + (x === k ? 0 : x.length + y.length), 0) + k.length + v.length > memLimit
    ) {
      const e = new Error('The storage is full');
      e.name = 'QuotaExceededError';
      throw e;
    }
    memory.set(k, v);
  },
  remove(k: string): void {
    try {
      if (memory) memory.delete(k);
      else localStorage.removeItem(k);
    } catch {
      /* fine */
    }
  },
  keys(): string[] {
    try {
      return memory ? [...memory.keys()] : Object.keys(localStorage);
    } catch {
      return [];
    }
  },
};

/* ---------- a full storage: room is made from what can be rebuilt, then from the older copies, and the page is
   told (STORE.onFull) so it can say so; progress carries on in memory meanwhile ---------- */
const fullFns = new Set<(full: boolean) => void>();
let fullSince = 0; // when saving last failed for lack of room (0: saving works)
const tellFull = (on: boolean) =>
  fullFns.forEach((fn) => {
    try {
      fn(on);
    } catch {
      /* a listener's problem stays its own */
    }
  });
/** what Procademy can do without (it rebuilds them, or they only help find a problem) */
const SPARE = [
  DAMAGED,
  'procademy.problems.v1',
  'procademy.tutorcache.v1',
  'procademy.speed.v1',
  'procademy.recentpages.v1',
];
const isSpare = (k: string) => SPARE.some((s) => k === s || k.startsWith(s + '.'));
const spareKeys = () => raw.keys().filter(isSpare);
const storage = {
  get() {
    return raw.get(KEY);
  },
  /** keep the progress; false when there was no room even after making some */
  set(v: string): boolean {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        raw.set(KEY, v);
        if (fullSince) {
          fullSince = 0;
          tellFull(false);
        }
        return true;
      } catch {
        if (attempt === 0)
          spareKeys().forEach(raw.remove); // first what can be rebuilt,
        else if (attempt === 1)
          bset(bget().slice(0, 1)); // then the older copy,
        else if (attempt === 2) raw.remove(BACKUPS); // and last the newest copy: today's progress matters more
      }
    }
    if (!fullSince) {
      fullSince = Date.now();
      tellFull(true);
    }
    return false;
  },
};

/* ---------- progress that can't be read (a save cut short, a damaged browser profile): Procademy goes back to the
   newest copy kept on this device, and keeps the damaged text aside ---------- */
let recovered: { from: number; at: number } | null = null; // from: when the copy used was made (0: there was none)
function recover(text: string | null): Record<string, unknown> | null {
  try {
    raw.set(DAMAGED, JSON.stringify({ t: Date.now(), text: String(text).slice(0, 3e6) }));
  } catch {
    /* no room for it */
  }
  for (const b of bget()) {
    try {
      const d: unknown = JSON.parse(b.data);
      if (isRecord(d)) {
        recovered = { from: b.t, at: Date.now() };
        return d;
      }
    } catch {
      /* that copy is damaged too */
    }
  }
  recovered = { from: 0, at: Date.now() };
  return null;
}

function load(): Learner {
  if (state) return state;
  const text = storage.get();
  let parsed: unknown = null,
    damaged = false;
  if (text != null && text !== '' && text !== 'null') {
    try {
      parsed = JSON.parse(text);
    } catch {
      damaged = true;
    }
    if (!damaged && !isRecord(parsed)) damaged = true;
  }
  if (damaged) parsed = recover(text);
  state = migrate(parsed);
  if (damaged) {
    quiet = true;
    try {
      save();
    } finally {
      quiet = false;
    }
  } // the mended progress is the one kept from now on
  return state;
}

const RECORD_FIELDS = ['skills', 'days', 'mistakes', 'badges', 'flags', 'words', 'notes'] as const;
const LIST_FIELDS = ['log', 'missed', 'recent'] as const;

function migrate(s: unknown): Learner {
  const b = blank();
  if (!s || typeof s !== 'object') return b;
  const given = s as Partial<Learner>;
  const out: Learner = Object.assign(b, given);
  out.profile = Object.assign(b.profile, given.profile || {});
  delete out.profile.pin; // a PIN lock was tried for a day (2026-11-08) and taken out
  const loose = out as Record<string, unknown>;
  for (const k of RECORD_FIELDS) if (!isRecord(loose[k])) loose[k] = {};
  for (const k of LIST_FIELDS) if (!Array.isArray(loose[k])) loose[k] = [];
  if (!Array.isArray(out.profile.enrolled)) out.profile.enrolled = [];
  if (typeof out.points !== 'number') out.points = 0;
  const sv: Record<string, unknown> = out.savers && typeof out.savers === 'object' ? { ...out.savers } : {};
  out.savers = {
    n: Math.max(0, Math.min(2, Number(sv.n) || 0)),
    mark: Math.max(0, Number(sv.mark) || 0),
    used: isRecord(sv.used) ? (sv.used as Savers['used']) : {},
  };
  return out;
}
/** listeners told after every save (the account sync pushes changes with them) */
const listeners = new Set<Listener>();
let quiet = false;
function save(): void {
  const st = load();
  st.saved = Date.now();
  const text = JSON.stringify(st);
  storage.set(text);
  weekly(st, text);
  if (!quiet)
    listeners.forEach((fn) => {
      try {
        fn(st);
      } catch {
        /* a listener's problem stays its own */
      }
    });
}

/* ---------- copies kept on this device: one a week, the newest two, to go back to if something goes wrong ---------- */
const bget = (): Copy[] => {
  try {
    const v: unknown = JSON.parse(raw.get(BACKUPS) || '[]');
    return Array.isArray(v) ? v.filter((b): b is Copy => b && b.t && typeof b.data === 'string') : [];
  } catch {
    return [];
  }
};
const bset = (list: Copy[]): boolean => {
  try {
    raw.set(BACKUPS, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};
let newestCopy: number | null = null; // when the newest copy was made (read once)
function weekly(st: Learner, text: string): void {
  if (newestCopy == null) newestCopy = bget()[0]?.t ?? 0;
  if (Date.now() - newestCopy < WEEK || !Object.values(st.days).some((d) => d.q) || fullSince) return;
  copyNow(text);
}
function copyNow(text?: string): void {
  const list = [{ t: Date.now(), data: text || JSON.stringify(load()) }].concat(bget()).slice(0, 2);
  if (!bset(list)) bset(list.slice(0, 1)); // storage nearly full: keep the newest only
  newestCopy = list[0]!.t;
}

/** the learner's weekly rest day (profile.restDay, 0 Sunday to 6 Saturday): a day without practice that doesn't
    break the streak, nor count toward it */
const restOf = (s: Learner): ((day: string) => boolean) => {
  const r = s.profile.restDay;
  return r == null || r === '' || Number.isNaN(Number(r))
    ? () => false
    : (d) => new Date(d + 'T12:00').getDay() === Number(r);
};
const today = (d?: Date): string => {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const dayShift = (iso: string, delta: number): string => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return today(new Date(y, m - 1, d + delta));
};
const todayLog = (s: Learner): DayLog => s.days[today()] || (s.days[today()] = { q: 0, right: 0, pts: 0 });

function skill(id: string): SkillProgress {
  return load().skills[id] || { level: 0, tries: 0, right: 0, sets: 0, last: 0 };
}

/** days practiced in a row, up to today (or yesterday, before today's practice); a day a streak saver kept
    doesn't count, but doesn't break the streak either */
function streak(): { days: number; today: boolean } {
  const s = load(),
    used = s.savers.used,
    did = (d: string) => !!s.days[d]?.q,
    rest = restOf(s);
  let day = today(),
    count = 0;
  if (!did(day)) {
    day = dayShift(day, -1);
    if (!did(day) && !used[day] && !rest(day)) return { days: 0, today: false };
  }
  while (did(day) || used[day] || rest(day)) {
    if (did(day)) count++;
    day = dayShift(day, -1);
  }
  return { days: count, today: did(today()) };
}

const USAGE_KINDS: [(k: string) => boolean, string][] = [
  [(k) => k === KEY, 'Your progress'],
  [(k) => k === BACKUPS, 'Copies kept on this device'],
  [(k) => k === 'procademy.chats.v1' || k.startsWith('procademy.chats.v1.'), 'Tutor chats'],
  [(k) => k.startsWith('procademy.learner.') || k === 'procademy.learners.v1', 'Other learners on this device'],
  [(k) => k.startsWith('procademy.drawings.v1'), 'Your drawings'],
  [isSpare, 'Things Procademy can rebuild'],
];

export const STORE = {
  KEY,
  today,
  dayShift,
  get(): Learner {
    return load();
  },
  save,
  skill,
  setSkill(id: string, data: Partial<SkillProgress>): void {
    const s = load();
    s.skills[id] = Object.assign(skill(id), data);
    save();
  },
  addPoints(k: number): void {
    const s = load();
    s.points += k;
    todayLog(s).pts += k;
    save();
  },
  /** an answer: counted for the day, with about how long it took (the time since the last answer, up to 2½
      minutes; the first answer of a sitting counts half a minute) */
  countAnswer(correct: boolean): void {
    const s = load(),
      d = todayLog(s),
      now = Date.now(),
      gap = (now - lastAnswer) / 1000;
    d.q += 1;
    if (correct) d.right += 1;
    d.sec = (d.sec || 0) + Math.round(lastAnswer && gap > 0 && gap < 600 ? Math.min(gap, 150) : 30);
    lastAnswer = now;
    save();
  },
  /** minutes spent on a day: timed since November 2026, and before that about 36 seconds a question */
  minutes(d?: DayLog | null): number {
    return !d ? 0 : d.sec != null ? Math.round(d.sec / 60) : Math.round((d.q || 0) * 0.6);
  },
  /** inside the learner's quiet hours (profile.quiet = { from, to } in hours): no sounds and no nudges */
  quietNow(at?: Date): boolean {
    const q = load().profile.quiet;
    if (!q || q.from == null || q.to == null || q.from === q.to) return false;
    const h = (at || new Date()).getHours();
    return q.from < q.to ? h >= q.from && h < q.to : h >= q.from || h < q.to;
  },
  /** the copies kept on this device, newest first */
  copies(): { t: number; size: number }[] {
    return bget().map((b) => ({ t: b.t, size: b.data.length }));
  },
  copyNow(): void {
    copyNow();
  },
  /** go back to a copy kept on this device (the one being replaced is kept as the newest copy first) */
  restoreCopy(i: number): Learner {
    const b = bget()[i];
    if (!b) throw new Error('That copy isn’t here any more.');
    const data: unknown = JSON.parse(b.data);
    copyNow();
    state = migrate(data);
    save();
    return state;
  },
  logEvent(e: Partial<LogEvent> & Pick<LogEvent, 'kind' | 'right' | 'total'>): void {
    const s = load();
    s.log.unshift(Object.assign({ t: Date.now() }, e));
    if (s.log.length > 500) s.log.length = 500;
    save();
  },
  /** a slip the coach noticed, counted by kind and skill */
  noteMistake(kind: string, skillId?: string): void {
    const s = load(),
      m = s.mistakes[kind] || (s.mistakes[kind] = { n: 0, skills: {} });
    m.n += 1;
    if (skillId) m.skills[skillId] = (m.skills[skillId] || 0) + 1;
    save();
  },
  setWord(id: string, data: Partial<WordProgress>): void {
    const s = load();
    s.words[id] = Object.assign({}, s.words[id], data);
    save();
  },
  /** a note on a skill's lesson; an empty note is a deletion, so the newer one wins when two computers merge */
  setNote(id: string, text: unknown): void {
    const s = load(),
      t = String(text || '').slice(0, 4000);
    s.notes[id] = { text: t.trim() ? t : '', t: Date.now() };
    save();
  },
  note(id: string): string {
    return load().notes[id]?.text ?? '';
  },
  earnBadges(ids: string[]): void {
    const s = load();
    ids.forEach((id) => {
      if (!s.badges[id]) s.badges[id] = Date.now();
    });
    save();
  },
  setFlag(k: string): void {
    const s = load();
    if (!s.flags[k]) {
      s.flags[k] = Date.now();
      save();
    }
  },
  /** today's practice was done (counted, so a second round shows too) */
  markDaily(): void {
    const d = todayLog(load());
    d.daily = (d.daily || 0) + 1;
    save();
  },
  touchRecent(skillId: string): void {
    const s = load();
    s.recent = [skillId].concat(s.recent.filter((x) => x !== skillId)).slice(0, 12);
    save();
  },
  /** a question to review later; slip is the kind of mistake the coach saw in it (sign, flip, …), if any */
  addMissed(skillId: string, seed: string | number, slip?: string): void {
    const s = load(),
      m = s.missed.find((x) => x.skill === skillId && x.seed === seed);
    if (m) {
      if (slip && m.slip !== slip) {
        m.slip = slip;
        save();
      }
      return;
    }
    s.missed.unshift(Object.assign({ skill: skillId, seed, t: Date.now() }, slip ? { slip } : {}));
    if (s.missed.length > 200) s.missed.length = 200;
    save();
  },
  clearMissed(skillId: string, seed: string | number): void {
    const s = load();
    s.missed = s.missed.filter((m) => !(m.skill === skillId && m.seed === seed));
    save();
  },
  enroll(courseId: string, on: boolean): void {
    const s = load();
    s.profile.enrolled = s.profile.enrolled.filter((c) => c !== courseId);
    if (on) s.profile.enrolled.unshift(courseId);
    save();
  },
  /** put saved courses in a new order (ids not given keep their place at the end) */
  reorderEnrolled(ids?: string[] | null): void {
    const s = load(),
      have = s.profile.enrolled;
    const first = (ids || []).filter((id, i, a) => have.includes(id) && a.indexOf(id) === i);
    s.profile.enrolled = first.concat(have.filter((id) => !first.includes(id)));
    save();
  },
  setProfile(patch: Partial<Profile>): void {
    Object.assign(load().profile, patch);
    save();
  },
  streak,
  /** streak savers, so one missed day doesn't undo weeks of practice: every 7 days of streak earns one (up to
      2 held); a missed day (or two, with two savers) right before today is kept by savers, if the streak was
      alive before it. Returns what happened: { used: [days kept], earned }. */
  keepStreak(): { used: string[]; earned: number } {
    const s = load(),
      sv = s.savers,
      did = (d: string) => !!s.days[d]?.q,
      rest = restOf(s),
      out: { used: string[]; earned: number } = { used: [], earned: 0 };
    const gap: string[] = [];
    let d = dayShift(today(), -1);
    while (!did(d) && !sv.used[d] && gap.length <= 2) {
      if (!rest(d)) gap.push(d);
      d = dayShift(d, -1);
    } // a rest day needs no saver
    if (gap.length && gap.length <= sv.n && (did(d) || sv.used[d])) {
      gap.forEach((x) => {
        sv.used[x] = true;
      });
      sv.n -= gap.length;
      out.used = gap;
    }
    const days = streak().days;
    let changed = out.used.length > 0;
    if (days < sv.mark) {
      sv.mark = 0;
      changed = true;
    } // a new streak earns savers again
    const step = Math.floor(days / 7) * 7;
    if (step > sv.mark) {
      out.earned = Math.max(0, Math.min(2 - sv.n, (step - sv.mark) / 7));
      sv.n += out.earned;
      sv.mark = step;
      changed = true;
    }
    if (changed) save();
    return out;
  },
  /** a backup: everything but the secret fields */
  exportJSON(): string {
    const s: Learner = JSON.parse(JSON.stringify(load()));
    SECRET.forEach((k) => delete s.profile[k]);
    return JSON.stringify({ app: 'procademy', exported: new Date().toISOString(), data: s }, null, 2);
  },
  importJSON(text: string): Learner {
    const parsed: unknown = JSON.parse(text);
    const data =
      isRecord(parsed) && (parsed.app === 'procademy' || parsed.app === 'academy') && parsed.data
        ? parsed.data
        : parsed;
    if (!isRecord(data) || !data.skills)
      throw new Error(
        'That file isn’t a Procademy backup. Choose a file made with Save a copy (its name starts with procademy-backup).',
      );
    const keep: Record<string, unknown> = {};
    SECRET.forEach((k) => {
      keep[k] = load().profile[k];
    });
    state = migrate(data);
    Object.assign(state.profile, keep);
    save();
    return state;
  },
  reset(): void {
    state = blank();
    save();
  },
  /** be told after every save */
  onChange(fn: Listener): () => boolean {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** replace everything with another state (an account's progress); quiet: don't tell the listeners */
  replace(data: unknown, opts?: { quiet?: boolean }): Learner {
    state = migrate(JSON.parse(JSON.stringify(data)));
    quiet = !!opts?.quiet;
    try {
      save();
    } finally {
      quiet = false;
    }
    return state;
  },
  blank,
  migrate,
  /** a time limit (ms) as the learner wants it (profile.timeLimits): more time, twice as long, or none (0) */
  timeLimit(ms: unknown): number {
    const n = Number(ms) || 0;
    const k = load().profile.timeLimits;
    return !n || k === 'off' ? 0 : Math.round(n * (k === 'more' ? 1.5 : k === 'double' ? 2 : 1));
  },
  /** after progress couldn't be read: { from: when the copy gone back to was made (0: none), at }, else null */
  recovered: () => recovered,
  /** the progress that couldn't be read, as it was, or null */
  damaged(): { t: number; text: string } | null {
    try {
      const d = JSON.parse(raw.get(DAMAGED) || 'null');
      return d && typeof d.text === 'string' ? d : null;
    } catch {
      return null;
    }
  },
  /** told true when progress can't be saved for lack of room, and false once it can again */
  onFull(fn: (full: boolean) => void): () => boolean {
    fullFns.add(fn);
    return () => fullFns.delete(fn);
  },
  isFull: (): boolean => !!fullSince,
  /** what Procademy keeps on this device, biggest first (size in characters; spare: it can go) */
  usage(): { label: string; size: number; spare: boolean }[] {
    const out = new Map<string, number>();
    raw
      .keys()
      .filter((k) => /^procademy/.test(k))
      .forEach((k) => {
        const label = USAGE_KINDS.find(([t]) => t(k))?.[1] ?? 'Everything else';
        out.set(label, (out.get(label) || 0) + k.length + (raw.get(k) || '').length);
      });
    return [...out]
      .map(([label, size]) => ({ label, size, spare: label === 'Things Procademy can rebuild' }))
      .sort((a, b) => b.size - a.size);
  },
  /** remove what Procademy can rebuild (never progress, copies, chats or drawings); returns the characters freed */
  freeUp(): number {
    let n = 0;
    spareKeys().forEach((k) => {
      n += k.length + (raw.get(k) || '').length;
      raw.remove(k);
    });
    if (fullSince) save();
    return n;
  },
  /** tests call this so they never touch the real data; opts.seed: { key: text } to start with, opts.limit: how
      many characters fit before the stand-in storage is full */
  useMemory(on: boolean, opts?: { seed?: Record<string, string>; limit?: number }): void {
    memory = on ? new Map(Object.entries(opts?.seed || {})) : null;
    memLimit = (on && opts?.limit) || 0;
    state = null;
    newestCopy = null;
    lastAnswer = 0;
    recovered = null;
    if (fullSince) {
      fullSince = 0;
      tellFull(false);
    }
  },
};

if (typeof window !== 'undefined') window.STORE = STORE;
