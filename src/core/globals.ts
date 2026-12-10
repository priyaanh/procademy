/*
 * The typed core on window, for the parts of the app that still read RNG, M and ACADEMY from there (every
 * view, tool and the tutor). Imported before them; new code imports from the modules instead.
 * Typed modules that put themselves on window (STORE, PREREQ…) declare their global here too.
 */
import { ACADEMY as academy } from './content.ts';
import { M as math } from './math.ts';
import { RNG as rng } from './rng.ts';

declare global {
  var RNG: typeof import('./rng.ts').RNG;
  var M: typeof import('./math.ts').M;
  var ACADEMY: typeof import('./content.ts').ACADEMY;
  var STORE: typeof import('./store.ts').STORE;
  var PREREQ: typeof import('./prereq.ts').PREREQ;
  var ENGINE: typeof import('./engine.ts').ENGINE;
  var DRAW: typeof import('./draw.ts').DRAW;
  var ACCOUNT: typeof import('../account/account.ts').ACCOUNT;
  var MOVE: typeof import('../account/move.ts').MOVE;
  var LEARNERS: typeof import('../account/learners.ts').LEARNERS;
  var FAMILY: typeof import('../account/family.ts').FAMILY;
  var ICONS: typeof import('../shell/icons.ts').ICONS;
  var WHATSNEW: typeof import('../shell/whatsnew.ts').WHATSNEW;
  var ESQ: typeof import('../shell/es-questions.ts').ESQ;
  var INSTALL: typeof import('../shell/install.ts').INSTALL;
  var HELP: typeof import('../shell/help.ts').HELP;
  var LANG: typeof import('../shell/lang.ts').LANG;
  var TUTOR: typeof import('../tutor/tutor.ts').TUTOR;
  var TUTORUI: typeof import('../tutor/tutor-ui.ts').TUTORUI;
  var TUTORPAGE: typeof import('../tutor/tutor-page.ts').TUTORPAGE;
  var FILES: typeof import('../tutor/files.ts').FILES;
  var PICTURES: typeof import('../tutor/pictures.ts').PICTURES;
  var TUTORCHECK: typeof import('../tutor/tutor-check.ts').TUTORCHECK;
  var BADGES: typeof import('../practice/badges.ts').BADGES;
  var CHALLENGE: typeof import('../practice/challenge.ts').CHALLENGE;
  var COACH: typeof import('../practice/coach.ts').COACH;
  var PLACEMENT: typeof import('../practice/placement.ts').PLACEMENT;
  var PREP: typeof import('../practice/prep.ts').PREP;
  var REPORT: typeof import('../practice/report.ts').REPORT;
  var SETUP: typeof import('../practice/setup.ts').SETUP;
  var SPRINT: typeof import('../practice/sprint.ts').SPRINT;
  var STEPS: typeof import('../practice/steps.ts').STEPS;
  var TOPIC_BANK: typeof import('../practice/topicbank.ts').TOPIC_BANK;
  var TOPICS: typeof import('../practice/topics.ts').TOPICS;
  var TROPHIES: typeof import('../practice/trophies.ts').TROPHIES;
  var UNLIMITED: typeof import('../practice/unlimited.ts').UNLIMITED;
  var VOCAB: typeof import('../practice/vocab.ts').VOCAB;
  var WORDS: typeof import('../practice/words.ts').WORDS;
  var WORKSHEET: typeof import('../practice/worksheet.ts').WORKSHEET;
  var BALANCE: typeof import('../tools/balance.ts').BALANCE;
  var CALC: typeof import('../tools/calc.ts').CALC;
  var CALCULATOR: typeof import('../tools/calculator.ts').CALCULATOR;
  var CALENDAR: typeof import('../tools/calendar.ts').CALENDAR;
  var CHANCE: typeof import('../tools/chance.ts').CHANCE;
  var DATA: typeof import('../tools/data.ts').DATA;
  var FRACTIONS: typeof import('../tools/fractions.ts').FRACTIONS;
  var GEOMETRY: typeof import('../tools/geometry.ts').GEOMETRY;
  var INTEGERS: typeof import('../tools/integers.ts').INTEGERS;
  var LAB: typeof import('../tools/lab.ts').LAB;
  var LEAP: typeof import('../tools/leap.ts').LEAP;
  var MEASURE: typeof import('../tools/measure.ts').MEASURE;
  var NUMBERS: typeof import('../tools/numbers.ts').NUMBERS;
  var PERCENT: typeof import('../tools/percent.ts').PERCENT;
  var PIANO: typeof import('../tools/piano.ts').PIANO;
  var PUZZLES: typeof import('../tools/puzzles.ts').PUZZLES;
  var SHAPES: typeof import('../tools/shapes.ts').SHAPES;
  var TILES: typeof import('../tools/tiles.ts').TILES;
  var SCOUTS: typeof import('../tools/tracker.ts').SCOUTS;
  var TYPING: typeof import('../tools/typing.ts').TYPING;
}

Object.assign(globalThis, { RNG: rng, M: math, ACADEMY: academy });
