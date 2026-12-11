/*
 * What every journey shares: the same afternoon as the parity checks (Wednesday 14 October 2026, 15:30 UTC),
 * nothing outside this computer (no AI services, CDN libraries or sign-in), and either a new learner or Sam, the
 * returning learner of tests/fixtures/learner.json (three weeks of saved progress).
 *   test.use({ learner: 'sam' })
 * Tests find things the way a person does (roles, labels, words on screen), so they keep passing when a screen is
 * rebuilt; the one exception is currentQuestion(), which reads the answer so a test can play a set.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';

const NOW = new Date('2026-10-14T15:30:00Z');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'learner.json'), 'utf8')) as {
  storage: Record<string, string>;
  links: Record<string, string>;
};

export const links = fixture.links;

export const test = base.extend<{ learner: 'new' | 'sam'; setup: undefined }>({
  learner: ['new', { option: true }],
  setup: [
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
        }, fixture.storage);
      }
      await use();
    },
    { auto: true },
  ],
});

export { expect };

/** open the site at a page and wait until the app has drawn it */
export async function open(page: Page, hash = '#/') {
  await page.goto('./' + hash);
  await ready(page);
}

export async function ready(page: Page) {
  await expect(page.locator('main')).not.toBeEmpty();
  await expect(page.locator('main .boot-wait')).toHaveCount(0);
}

export interface Question {
  type: 'number' | 'choice' | 'text';
  answer: number | string;
  answerIndex?: number;
  choices?: string[];
}

/** the question on screen, from the practice player (the only peek inside the app) */
export async function currentQuestion(page: Page): Promise<Question> {
  return page.evaluate(() => {
    const s = (document.getElementById('main') as HTMLElement & { __session?: { items: { q: unknown }[]; i: number } })
      .__session;
    if (!s) throw new Error('no practice set on screen');
    return JSON.parse(JSON.stringify(s.items[s.i]!.q));
  });
}

/** answer the question on screen, right or wrong, as a learner would: type it, or pick a choice */
export async function answer(page: Page, right: boolean) {
  const q = await currentQuestion(page);
  if (q.type === 'choice') {
    const k = right ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await page.locator(`#choices button[data-k="${k}"]`).click();
  } else {
    const typed =
      q.type === 'number' ? String(right ? q.answer : (q.answer as number) + 1) : right ? String(q.answer) : 'not it';
    await page.locator('#ans').fill(typed);
  }
  await page.getByRole('button', { name: /^Check/ }).click();
}
