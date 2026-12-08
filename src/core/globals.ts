/*
 * The typed core on window, for the parts of the app that still read RNG, M and ACADEMY from there (every
 * view, tool and the tutor). Imported before them; new code imports from the modules instead.
 */
import { ACADEMY as academy } from './content.ts';
import { M as math } from './math.ts';
import { RNG as rng } from './rng.ts';

declare global {
  var RNG: typeof import('./rng.ts').RNG;
  var M: typeof import('./math.ts').M;
  var ACADEMY: typeof import('./content.ts').ACADEMY;
}

Object.assign(globalThis, { RNG: rng, M: math, ACADEMY: academy });
