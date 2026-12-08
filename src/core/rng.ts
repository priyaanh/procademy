/* Seeded random numbers. Every question on the site is rebuilt from (skill id, seed), so the same
   seed always gives the same question: that is what lets a missed question be asked again later
   without storing it, and what lets the tests re-derive every answer. */

export interface Rng {
  next(): number;
  /** integer in [a, b], both ends included */
  int(a: number, b: number): number;
  /** non-zero integer in [a, b] */
  nz(a: number, b: number): number;
  pick<T>(arr: readonly T[]): T;
  chance(p: number): boolean;
  bool(): boolean;
  sign(): 1 | -1;
  /** a shuffled copy */
  shuffle<T>(arr: readonly T[]): T[];
  /** k distinct items */
  sample<T>(arr: readonly T[], k: number): T[];
  /** a float in [a, b) rounded to `places` decimals */
  dec(a: number, b: number, places?: number): number;
}

// FNV-1a, 32-bit: turns a string like "math7.percent-of:12" into a seed.
export function hash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function make(seed: string | number): Rng {
  const next = mulberry32(typeof seed === 'string' ? hash(seed) : Number(seed) >>> 0);
  const rng: Rng = {
    next,
    int(a, b) {
      return a + Math.floor(next() * (b - a + 1));
    },
    nz(a, b) {
      let v: number;
      do {
        v = rng.int(a, b);
      } while (v === 0);
      return v;
    },
    pick(arr) {
      return arr[Math.floor(next() * arr.length)]!;
    },
    chance(p) {
      return next() < p;
    },
    bool() {
      return next() < 0.5;
    },
    sign() {
      return next() < 0.5 ? -1 : 1;
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      return a;
    },
    sample(arr, k) {
      return rng.shuffle(arr).slice(0, k);
    },
    dec(a, b, places) {
      const p = Math.pow(10, places || 1);
      return Math.round((a + next() * (b - a)) * p) / p;
    },
  };
  return rng;
}

export const RNG = { hash, make };
