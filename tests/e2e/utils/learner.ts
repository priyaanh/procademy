/* The learners a journey can start as: a new learner (nothing saved), or Sam, the returning learner of
   tests/fixtures/learner.json (three weeks of saved progress, and the links this version makes). */
import fs from 'node:fs';
import path from 'node:path';

export type Learner = 'new' | 'sam';

/** the same afternoon as the parity checks: Wednesday 14 October 2026, 15:30 UTC */
export const NOW = new Date('2026-10-14T15:30:00Z');

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'fixtures', 'learner.json'), 'utf8')) as {
  storage: Record<string, string>;
  links: Record<string, string>;
};

/** Sam's saved progress, as localStorage keys and values */
export const SAM_STORAGE = fixture.storage;

/** links Sam made (a challenge, a move link, a shared tutor chat), as hash routes */
export const LINKS = fixture.links as { challenge: string; move: string; sharedChat: string } & Record<string, string>;
