/* Everything a scenario imports: import { expect, test } from '../../utils/index.ts' */
export { expect } from '@playwright/test';
export { PageHelper } from '../helpers/PageHelper.ts';
export { PracticeHelper, type Question } from '../helpers/PracticeHelper.ts';
export { type Sent, TutorHelper } from '../helpers/TutorHelper.ts';
export { test } from './fixtures.ts';
export { LINKS, NOW } from './learner.ts';

/** tags for tests that only make sense on one kind of device (playwright.config.ts runs each where it belongs) */
export const PHONE = '@phone';
export const COMPUTER = '@computer';
