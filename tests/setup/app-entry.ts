/*
 * The app as the browser tests load it: everything main.ts loads except the account settings (so no real
 * sign-in service is reached), with every tool loaded up front instead of when its page first opens, and the
 * store kept in memory (memory-store.ts runs straight after store.ts, before anything reads saved data).
 */
import './memory-store.ts';
import '../../src/app-modules.ts';
import '../../src/tools/calc.ts';
import '../../src/tools/calculator.ts';
import '../../src/tools/shapes.ts';
import '../../src/tools/geometry.ts';
import '../../src/tools/measure.ts';
import '../../src/tools/numbers.ts';
import '../../src/tools/data.ts';
import '../../src/tools/percent.ts';
import '../../src/tools/fractions.ts';
import '../../src/tools/integers.ts';
import '../../src/tools/chance.ts';
import '../../src/tools/tiles.ts';
import '../../src/practice/setup.ts';
import '../../src/tools/leap.ts';
import '../../src/tutor/tutor-check.ts';
import { startShell } from '../../src/shell/shell.ts';

startShell();
