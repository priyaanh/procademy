/*
 * The app as the browser tests load it: everything main.ts loads except the account settings (so no real
 * sign-in service is reached), with every tool loaded up front instead of when its page first opens, and the
 * store kept in memory (memory-store.ts runs straight after store.ts, before anything reads saved data).
 */
import './memory-store.ts';
import '../src/app-modules.ts';
import '../src/tools/calc.js';
import '../src/tools/calculator.js';
import '../src/tools/shapes.js';
import '../src/tools/geometry.js';
import '../src/tools/measure.js';
import '../src/tools/numbers.js';
import '../src/tools/data.js';
import '../src/tools/percent.js';
import '../src/tools/fractions.js';
import '../src/tools/integers.js';
import '../src/tools/chance.js';
import '../src/tools/tiles.js';
import '../src/practice/setup.js';
import '../src/tools/leap.js';
import '../src/tutor/tutor-check.js';
import '../src/shell/app.js';
