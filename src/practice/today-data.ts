import { ACADEMY } from '../core/content.ts';
import { COURSE_FOR } from '../core/course-data.ts';
import { ENGINE } from '../core/engine.ts';
import { type Learner, type Profile, STORE } from '../core/store.ts';
import { hasPractice, lessonPracticeHref } from '../cpm/book-data.ts';

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const weekday = (day: string) => new Date(`${day}T12:00`).getDay();
export const dayLabel = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

/** The course for the weekly challenge and the first choice for independent practice. */
export function myCourse(profile = STORE.get().profile) {
  for (const id of profile.enrolled) {
    const course = ACADEMY.courseById(id);
    if (course) return course;
  }
  if (profile.grade != null) return ACADEMY.courseById(COURSE_FOR[profile.grade] ?? '');
  return profile.adult ? ACADEMY.courseById('math-6') : null;
}

export function weeklyRun(profile = STORE.get().profile): number {
  const completed = profile.weekly ?? {};
  let week = ENGINE.weekOf();
  if (!completed[week]) week = STORE.dayShift(week, -7);
  let count = 0;
  while (completed[week]) {
    count++;
    week = STORE.dayShift(week, -7);
  }
  return count;
}

/** Pick a new skill consistently for the day, from a saved course or the learner's grade. */
export function somethingNew() {
  const { profile } = STORE.get();
  const saved = profile.enrolled.map(ACADEMY.courseById).find((course) => course !== null);
  const course = saved ?? ACADEMY.courseById(COURSE_FOR[profile.grade ?? -1] ?? '');
  if (!course) return null;
  const untried = ENGINE.courseOrder(course)
    .filter((id) => ACADEMY.skills[id] && STORE.skill(id).tries === 0)
    .slice(0, 5);
  if (!untried.length) return null;
  let hash = 0;
  for (const char of STORE.today()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return untried[hash % untried.length] ?? null;
}

export function homework(profile = STORE.get().profile, today = STORE.today()) {
  const plan = profile.homework;
  if (!plan?.due || plan.due < today) return null;
  const found = plan.book && plan.lesson ? ACADEMY.cpmLesson(plan.book, plan.lesson) : null;
  return {
    what: plan.what || (found ? `${found.book.short} ${found.lesson.id}` : 'your homework'),
    when: plan.due === today ? 'today' : plan.due === STORE.dayShift(today, 1) ? 'tomorrow' : dayLabel(plan.due),
    lesson: found && hasPractice(found.lesson) ? lessonPracticeHref(found.book, found.lesson) : null,
  };
}

export function restoreDailyGoal() {
  const { busy } = STORE.get().profile;
  if (busy && busy.day !== STORE.today()) STORE.setProfile({ goal: busy.goal, busy: null });
}

export function restDay(profile: Profile) {
  const value = profile.restDay;
  if (value == null || value === '') return null;
  const day = Number(value);
  return Number.isInteger(day) && day >= 0 && day < DAY_NAMES.length ? day : null;
}

export function practiceDays(state: Learner, today: string) {
  const rest = restDay(state.profile);
  return Array.from({ length: 7 }, (_, index) => {
    const day = STORE.dayShift(today, index - 6);
    const did = !!state.days[day]?.q;
    return {
      day,
      did,
      kept: !!state.savers.used[day],
      rest: !did && weekday(day) === rest,
      today: index === 6,
      label: new Date(`${day}T12:00`).toLocaleDateString(undefined, { weekday: 'narrow' }),
    };
  });
}

export function dayDetail(state: Learner, day: string) {
  const from = new Date(`${day}T00:00`).getTime();
  const until = new Date(`${STORE.dayShift(day, 1)}T00:00`).getTime();
  const skills = new Set<string>();
  const count = state.days[day];
  if (count?.q) {
    for (const event of state.log) {
      if (event.t < from || event.t >= until) continue;
      for (const id of [event.skill, ...(event.changes ?? []).map((change) => change.skillId)]) {
        if (id && ACADEMY.skills[id]) skills.add(id);
      }
    }
  }
  return { count, kept: !!state.savers.used[day], skills: [...skills] };
}

export function weekProgress(state: Learner, today: string) {
  const goal = state.profile.weekGoal || 5;
  const monday = ENGINE.weekOf(today);
  let days = 0;
  for (let index = 0; index < 7; index++) {
    if (state.days[STORE.dayShift(monday, index)]?.q) days++;
  }
  return { goal, days };
}

const POD_KEY = 'procademy.pod.v1';

function rememberedProblem(): { day?: string; skill?: string } {
  try {
    return JSON.parse(localStorage.getItem(POD_KEY) ?? 'null') ?? {};
  } catch {
    return {};
  }
}

/** Keep the same skill when the learner finishes the day's problem. */
export function rememberDailyProblem(today: string) {
  if (rememberedProblem().day === today) return;
  const skill = window.UNLIMITED?.pool('day')?.skills[0];
  if (!skill) return;
  try {
    localStorage.setItem(POD_KEY, JSON.stringify({ day: today, skill }));
  } catch {
    /* Practice still works when local storage is unavailable. */
  }
}

export function dailyWorkedProblem(today: string) {
  const saved = rememberedProblem();
  const skill =
    saved.day === today && saved.skill && ACADEMY.skills[saved.skill]
      ? saved.skill
      : window.UNLIMITED?.pool('day')?.skills[0];
  if (!skill) return null;
  try {
    return ENGINE.endless({ skills: [skill], seed: `pod:${today}` }).items[0]?.q ?? null;
  } catch {
    return null;
  }
}

function puzzleDays(key: string): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')?.daily ?? {};
  } catch {
    return {};
  }
}

interface Activity {
  done: boolean;
  icon: string;
  title: string;
  summary: string;
  href: string;
  start: string;
  again: string;
  morePuzzles?: boolean;
}

function todayPuzzle(profile: Profile, today: string): Activity {
  if (profile.grade != null && profile.grade < 3) {
    const last = window.SPRINT?.deckState('add').last;
    return {
      done: !!last && STORE.today(new Date(last)) === today,
      icon: 'timer',
      title: 'Facts round',
      summary: 'One minute of addition facts. Try to beat your best.',
      href: '#/sprint/add',
      start: 'Play',
      again: 'Play again',
    };
  }
  const leapDone = !!puzzleDays('procademy.leap.v1')[today];
  const puzzle = window.PUZZLES?.todayPick();
  if (puzzle)
    return {
      done: puzzle.done || leapDone,
      icon: puzzle.icon,
      title: 'Puzzle of the day',
      summary: puzzle.sub,
      href: puzzle.href,
      start: 'Play',
      again: 'See it again',
      morePuzzles: puzzle.done,
    };
  const balance = window.BALANCE;
  const calendarDay = Math.floor(Date.parse(today) / 864e5);
  if (balance && calendarDay % 2 === 1)
    return {
      done: balance.dailyDone(),
      icon: 'balance',
      title: 'Puzzle of the day',
      summary: 'Today’s Balance puzzle: place every weight so the seesaw is level.',
      href: '#/balance/daily',
      start: 'Play',
      again: 'See it again',
    };
  return {
    done: leapDone,
    icon: 'flag',
    title: 'Puzzle of the day',
    summary: 'Today’s Leap puzzle: reach the flag using every card once.',
    href: '#/leap/daily',
    start: 'Play',
    again: 'See it again',
  };
}

export function todayActivities(state: Learner, today: string, plan: ReturnType<typeof ENGINE.dailyPlan>): Activity[] {
  const plural = (count: number, noun: string) => `${count} ${count === 1 ? noun : `${noun}s`}`;
  const parts = [
    plan.due.length &&
      `${plural(plan.due.length, 'skill')} to review before ${plan.due.length === 1 ? 'it slips' : 'they slip'}`,
    plan.missed.length && `${plural(plan.missed.length, 'mistake')} to correct`,
    plan.fresh.length && plural(plan.fresh.length, 'new skill'),
  ].filter(Boolean);
  const solved = state.profile.pod === today;
  const items: Activity[] = [
    {
      done: !!state.days[today]?.daily,
      icon: 'calendar',
      title: 'Today’s practice',
      summary: plan.total
        ? `${plural(plan.total, 'question')} · about ${Math.max(3, Math.round(plan.total * 0.7))} minutes${parts.length ? ` · ${parts.join(' · ')}` : ''}`
        : 'Save a course to get a practice plan made for you.',
      href: plan.total ? '#/daily' : '#/courses',
      start: plan.total ? 'Start' : 'Choose a course',
      again: 'Practice again',
    },
    todayPuzzle(state.profile, today),
    {
      done: solved,
      icon: 'target',
      title: 'Problem of the day',
      summary: solved ? 'Solved. Here’s how it works, step by step.' : 'One new question at your level, every day.',
      href: '#/unlimited/day',
      start: 'Solve',
      again: 'See it again',
    },
  ];
  return items.sort((a, b) => Number(a.done) - Number(b.done));
}

export function firstWeekTasks(state: Learner, today: string) {
  if (state.profile.firstWeekDone) return [];
  const cutoff = STORE.dayShift(today, -6);
  if (Object.keys(state.days).some((date) => date < cutoff && state.days[date]?.q)) return [];
  const puzzles = window.PUZZLES;
  const balance = window.BALANCE;
  const tasks = [
    { label: 'Try a practice set', done: state.log.length > 0, href: '#/daily' },
    { label: 'Ask the tutor a question', done: !!state.flags.tutor, href: '#/tutor' },
    {
      label: 'Solve a puzzle',
      done:
        !!state.flags.leap ||
        Object.keys(puzzleDays('procademy.leap.v1')).length > 0 ||
        (!!balance && Object.keys(puzzleDays(balance.KEY)).length > 0) ||
        !!puzzles?.solvedDays().length,
      href: puzzles ? '#/puzzles' : '#/leap/daily',
    },
    { label: 'Set a daily goal', done: state.profile.goal != null, href: '#/settings' },
  ];
  return tasks.every((task) => task.done) ? [] : tasks;
}

const GRADE_PICKS = [
  [
    2,
    [
      ['#/sprint/add', 'Addition facts'],
      ['#/leap', 'Leap'],
      ['#/shapes', 'Shapes'],
    ],
  ],
  [
    4,
    [
      ['#/sprint', 'Times tables'],
      ['#/fractions', 'Fraction lab'],
      ['#/balance', 'Balance'],
    ],
  ],
  [
    5,
    [
      ['#/fractions', 'Fraction lab'],
      ['#/shapes', 'Volume and area'],
      ['#/leap', 'Leap'],
    ],
  ],
  [
    6,
    [
      ['#/percent', 'Ratios and percents'],
      ['#/integers', 'Integer tiles'],
      ['#/data', 'Data and statistics'],
    ],
  ],
  [
    7,
    [
      ['#/integers', 'Integer tiles'],
      ['#/percent', 'Percents and money'],
      ['#/tiles', 'Algebra tiles'],
    ],
  ],
  [
    8,
    [
      ['#/graph', 'Graphing calculator'],
      ['#/geometry', 'Geometry lab'],
      ['#/numbers', 'Scientific notation'],
    ],
  ],
  [
    12,
    [
      ['#/graph', 'Graphing calculator'],
      ['#/steps', 'Solve step by step'],
      ['#/calc', 'Calculator'],
    ],
  ],
] as const;

export function gradeSuggestions(profile: Profile) {
  if (profile.adult)
    return [
      ['#/percent', 'Percents and money'],
      ['#/measure', 'Units and scale'],
      ['#/calc', 'Calculator'],
    ] as const;
  const grade = profile.grade;
  return grade == null ? [] : (GRADE_PICKS.find(([maximum]) => grade <= maximum)?.[1] ?? []);
}
