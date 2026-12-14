/*
 * What every journey shares. Each test has a browser context of its own (its own saved progress), so tests never
 * see each other's data and Playwright runs them side by side across workers. Every test starts on the same stopped
 * afternoon with nothing outside this computer (no AI services, CDN libraries or sign-in), as a new learner or Sam:
 *   test.use({ learner: 'sam' })
 * and gets the helpers it asks for:
 *   test('…', async ({ pageHelper, practiceHelper }) => { await pageHelper.goto('#/practice/math7.add-negatives'); … })
 */
import { test as base } from '@playwright/test';
import { PageHelper } from '../helpers/PageHelper.ts';
import { PracticeHelper } from '../helpers/PracticeHelper.ts';
import { TutorHelper } from '../helpers/TutorHelper.ts';
import { type Learner, NOW, SAM_STORAGE } from './learner.ts';

interface Fixtures {
  /** who is learning: a new learner (the default) or Sam */
  learner: Learner;
  /** the same start for every test, set up before the page opens */
  isolation: undefined;
  pageHelper: PageHelper;
  practiceHelper: PracticeHelper;
  tutorHelper: TutorHelper;
}

export const test = base.extend<Fixtures>({
  learner: ['new', { option: true }],
  isolation: [
    async ({ page, context, learner }, use) => {
      await context.route(
        (url) => !['127.0.0.1', 'localhost'].includes(url.hostname),
        (route) => route.abort(),
      );
      await page.clock.install({ time: NOW });
      if (learner === 'sam') {
        // once per tab, before the app reads it: a reload keeps whatever the test did since
        await page.addInitScript((data) => {
          if (sessionStorage.getItem('e2e-seeded')) return;
          localStorage.clear();
          for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
          sessionStorage.setItem('e2e-seeded', '1');
        }, SAM_STORAGE);
      }
      // PREVIEW=practice: the screens named are switched on (after any seeding, which starts from an empty storage)
      const preview = process.env.PREVIEW;
      if (preview)
        await page.addInitScript(
          (names) => localStorage.setItem('procademy.preview.v1', names),
          JSON.stringify(preview.split(',')),
        );
      await use(undefined);
    },
    { auto: true },
  ],
  pageHelper: async ({ page }, use) => {
    await use(new PageHelper(page));
  },
  practiceHelper: async ({ page }, use) => {
    await use(new PracticeHelper(page));
  },
  tutorHelper: async ({ page }, use) => {
    await use(new TutorHelper(page));
  },
});
