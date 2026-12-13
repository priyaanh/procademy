import { expect, type Locator, type Page } from '@playwright/test';

export interface Question {
  type: 'number' | 'choice' | 'text';
  answer: number | string;
  answerIndex?: number;
  choices?: string[];
}

/** The practice player: read the question on screen, answer it right or wrong as a learner would, and go on. */
export class PracticeHelper {
  constructor(readonly page: Page) {}

  /** the answer box or the choices: on screen once a question is */
  get answerArea(): Locator {
    return this.page.locator('#ans, #choices').first();
  }

  get checkButton(): Locator {
    return this.page.getByRole('button', { name: /^Check/ });
  }

  get goodFeedback(): Locator {
    return this.page.locator('.feedback.good');
  }

  get badFeedback(): Locator {
    return this.page.locator('.feedback.bad');
  }

  /** the question on screen, from the practice player: the only peek inside the app, so a test can play a set */
  async currentQuestion(): Promise<Question> {
    return this.page.evaluate(() => {
      const s = (
        document.getElementById('main') as HTMLElement & { __session?: { items: { q: unknown }[]; i: number } }
      ).__session;
      if (!s) throw new Error('no practice set on screen');
      return JSON.parse(JSON.stringify(s.items[s.i]!.q));
    });
  }

  /** answer the question on screen, right or wrong: type it, or pick a choice, then Check */
  async answer(right: boolean): Promise<void> {
    const q = await this.currentQuestion();
    if (q.type === 'choice') {
      const k = right ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
      await this.page.locator(`#choices button[data-k="${k}"]`).click();
    } else {
      const typed =
        q.type === 'number' ? String(right ? q.answer : (q.answer as number) + 1) : right ? String(q.answer) : 'not it';
      await this.page.locator('#ans').fill(typed);
    }
    await this.checkButton.click();
  }

  /** on to the next question, or the results after the last */
  async next(): Promise<void> {
    await this.page.getByRole('button', { name: /^(Next|See results|Finish)/ }).click();
  }

  /** answer every question of a set of n right, going on after each */
  async playSet(n: number): Promise<void> {
    for (let i = 0; i < n; i++) {
      await this.answer(true);
      await expect(this.goodFeedback).toBeVisible();
      await this.next();
    }
  }
}
