/*
 * The shapes the content is made of. A course holds units, a unit lists skill ids, and a skill is a generator:
 * make(rng) returns a question, and the same (skill, seed) always gives the same question.
 * Generators may put more on a question or a skill than is listed here (params for verify(), a picture, a
 * unit…), so each shape stays open with an index signature.
 */
import type { Rng } from './rng.ts';

export type QuestionType = 'number' | 'choice' | 'text';

export type Params = Record<string, unknown>;

/** P: the shape of params, which a skill's make() fixes and its verify() reads */
export interface Question<P extends object = Params> {
  prompt: string;
  type: QuestionType;
  /** a number for 'number', the right choice's text for 'choice', the expected words for 'text' */
  answer: number | string;
  hints: string[];
  choices?: string[];
  /** other spellings a 'text' answer accepts */
  accept?: string[];
  /** how far a 'number' answer may be off */
  tolerance?: number;
  unit?: string;
  answerText?: string | number;
  /** keep the choices in the order given (otherwise they are shuffled) */
  keepOrder?: boolean;
  /** what verify() needs to work the answer out again */
  params?: P;
  /** set by ACADEMY.question() */
  answerIndex?: number;
  skillId?: string;
  seed?: string | number;
  [extra: string]: unknown;
}

export interface Skill<P extends object = Params> {
  id: string;
  title: string;
  /** the Learn article, as HTML */
  learn?: string;
  make(rng: Rng): Question<P>;
  /** a harder question with the same shape, which still passes verify() */
  challenge?(rng: Rng): Question<P>;
  /** works the answer out a second way; the content check runs it on hundreds of seeds */
  /** true when it agrees; false, or a message saying what went wrong (the content check prints it), when not */
  verify?(q: Question<P> & { params: P }): boolean | string;
  [extra: string]: unknown;
}

export interface Unit {
  id: string;
  title: string;
  blurb?: string;
  skills: string[];
  [extra: string]: unknown;
}

/** a course whose test has a format of its own (the AMC contests): how many questions, how long, how it is scored,
    and the contest's blueprint, so a practice test has the real one's mix of topics in its order */
export interface CourseExam {
  n: number;
  minutes: number;
  name: string;
  /** amc8: a point for each right answer; amc10 and amc12: 6 for each right answer and 1.5 for each blank */
  score?: 'amc8' | 'amc10' | 'amc12';
  /** one entry per question, easiest first: a skill, or several that take turns from test to test */
  blueprint?: (string | string[])[];
  /** where the easy questions end and the hard ones begin, counted in questions: [8, 17] puts 1–8 easy, 9–17 in
      the middle and 18–25 hard */
  bands?: [number, number];
}

export interface Course {
  id: string;
  title: string;
  subject?: string;
  area?: string;
  added?: string;
  grade?: number;
  icon?: string;
  hue?: number;
  blurb?: string;
  units: Unit[];
  exam?: CourseExam;
  [extra: string]: unknown;
}

export interface CpmLesson {
  id: string;
  /** null when the book gives the lesson no title of its own */
  title?: string | null;
  skills: string[];
  /** one sentence on what the lesson is about (the CPM checks require it) */
  topic?: string;
  /** set by ACADEMY.cpmBook() */
  chapter?: number;
  [extra: string]: unknown;
}

export interface CpmChapter {
  n: number;
  title?: string;
  lessons: CpmLesson[];
  [extra: string]: unknown;
}

export interface CpmBook {
  id: string;
  title: string;
  short: string;
  band: string;
  grade?: number;
  homework: string;
  icon?: string;
  hue?: number | null;
  chapters: CpmChapter[];
  [extra: string]: unknown;
}

export interface CheckResult {
  correct: boolean;
  value: number | string;
  unreadable?: boolean;
}
