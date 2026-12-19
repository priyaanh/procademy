import { AVATAR_HUES } from './avatar.ts';
import { ACADEMY } from './content.ts';
import { COURSE_FOR } from './course-data.ts';
import { type Profile, STORE, type WelcomeDraft, type WelcomeMode } from './store.ts';

export const HOME_NEWS = 'n12';

export const WELCOME_MODES = [
  ['practice', 'target', 'Practice at my level', 'A plan made for you, every day'],
  ['tutor', 'sparkle', 'Get homework help', 'Ask the tutor about any question'],
  ['cpm', 'bookmark', 'Find my class lesson', 'Type the CPM lesson number'],
  ['parent', 'person', 'Set it up for my child', 'Their grade, a goal and their progress'],
] as const;

export const WELCOME_GOALS = [
  [10, 'Casual'],
  [20, 'Regular'],
  [30, 'Serious'],
  [50, 'Intense'],
] as const;

export interface WelcomeChoices {
  mode: WelcomeMode;
  level: string | null;
  goal: number;
  name: string;
  hue: number;
  tried: boolean;
}

export function welcomeCourse(level: string | null) {
  if (level == null) return null;
  const id = level === 'adult-basics' ? 'math-6' : level === 'adult-algebra' ? 'algebra-1' : COURSE_FOR[Number(level)];
  return id ? ACADEMY.courseById(id) : null;
}

export function readWelcomeChoices(draft: WelcomeDraft | null | undefined): WelcomeChoices {
  const level = typeof draft?.level === 'number' || typeof draft?.level === 'string' ? String(draft.level) : '';
  return {
    mode: WELCOME_MODES.find(([id]) => id === draft?.mode)?.[0] ?? 'practice',
    level: /^(?:[0-9]|1[0-2]|adult-basics|adult-algebra)$/.test(level) ? level : null,
    goal: WELCOME_GOALS.find(([goal]) => goal === draft?.goal)?.[0] ?? 20,
    name: typeof draft?.name === 'string' ? draft.name.slice(0, 40) : '',
    hue: AVATAR_HUES.find((hue) => hue === draft?.hue) ?? 215,
    tried: !!draft?.tried,
  };
}

export function saveWelcomeDraft(choices: WelcomeChoices): void {
  STORE.setProfile({ wlDraft: { ...choices, name: choices.name.trim().slice(0, 40), t: Date.now() } });
}

const completed = { welcomed: true, seenNews: HOME_NEWS, tourNext: true, wlDraft: null } as const;

export function skipWelcome(): void {
  STORE.setProfile({ ...completed, tourNext: false });
}

export function finishWelcome(choices: WelcomeChoices, extra: Pick<Profile, 'parentSetup' | 'cpm'> = {}) {
  const profile = STORE.get().profile;
  const { level, goal, hue } = choices;
  const name = choices.name.trim().slice(0, 40);
  const adult = level?.startsWith('adult') ?? false;
  const course = welcomeCourse(level);
  const save = [extra.cpm && `cpm:${extra.cpm.book}`, course?.id].filter(
    (id): id is string => !!id && !profile.enrolled.includes(id),
  );
  STORE.setProfile({
    ...completed,
    goal,
    ...(level == null ? {} : { grade: adult ? null : Number(level), adult }),
    ...(name ? { name } : {}),
    ...(hue !== 215 || name ? { avatar: { ...profile.avatar, hue } } : {}),
    ...(save.length ? { enrolled: [...save, ...profile.enrolled] } : {}),
    ...extra,
  });
  return course;
}
